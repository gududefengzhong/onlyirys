import { NextRequest, NextResponse } from 'next/server';
import { publicClient } from '../../../lib/publicClient';
import { heartLinkAbi, heartLinkAddress } from '../../../lib/contract';
import { CacheManager } from '../../../lib/cache';
import { formatEther } from 'viem';
import type { Hex } from 'viem';

const FALLBACK_FROM_BLOCK = process.env.IRYS_LIKE_FROM_BLOCK
  ? BigInt(process.env.IRYS_LIKE_FROM_BLOCK)
  : BigInt(0);

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;

// 缓存配置
const CACHE_TTL = 1 * 60 * 1000; // 1分钟缓存
const CACHE_KEY_PREFIX = 'likes';
const BLOCK_SCAN_LIMIT = BigInt(5000); // 最多扫描5000个区块

interface LikePaidEvent {
  liker: `0x${string}`;
  creator: `0x${string}`;
  amount: bigint;
  platformFee: bigint;
  rewardShare: bigint;
  transactionHash: string;
  blockNumber: bigint;
  timestamp?: number;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const type = searchParams.get('type'); // 'sent' | 'received' | 'all'
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!targetAddress) {
      return NextResponse.json({ error: 'Contract address not configured' }, { status: 500 });
    }

    const cacheManager = CacheManager.getInstance();
    const currentBlock = await publicClient.getBlockNumber();
    
    // 构建缓存键
    let cacheKey = `${CACHE_KEY_PREFIX}:all`;
    if (userAddress) {
      cacheKey = `${CACHE_KEY_PREFIX}:user:${userAddress}:${type || 'all'}`;
    }

    // 检查缓存
    const cached = await cacheManager.get<{
      likes: LikePaidEvent[];
      totalLikes: number;
      lastUpdated: number;
      isIncremental: boolean;
    }>(cacheKey);

    let isIncremental = false;
    let fromBlock: bigint;

    // 如果有缓存且不太旧，直接返回
    if (cached && (currentBlock - cached.blockNumber) < BigInt(5)) {
      return NextResponse.json({
        likes: cached.data.likes,
        totalLikes: cached.data.totalLikes,
        lastUpdated: cached.data.lastUpdated,
        isIncremental: cached.data.isIncremental,
        cacheHit: true
      }, {
        headers: {
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
          'X-Cache-Status': 'HIT'
        }
      });
    }

    // 确定扫描起始区块
    if (cached) {
      // 增量更新：从缓存的最新区块开始
      fromBlock = cached.blockNumber + BigInt(1);
      isIncremental = true;
    } else {
      // 全量更新：扫描最近的区块
      fromBlock = currentBlock > BLOCK_SCAN_LIMIT ? currentBlock - BLOCK_SCAN_LIMIT : FALLBACK_FROM_BLOCK;
    }

    // 获取 LikePaid 事件
    const logs = await publicClient.getLogs({
      address: targetAddress,
      event: {
        type: 'event',
        name: 'LikePaid',
        inputs: [
          { name: 'liker', type: 'address', indexed: true },
          { name: 'creator', type: 'address', indexed: true },
          { name: 'amount', type: 'uint256', indexed: false },
          { name: 'platformFee', type: 'uint256', indexed: false },
          { name: 'rewardShare', type: 'uint256', indexed: false }
        ]
      } as const,
      fromBlock,
      toBlock: currentBlock
    });

    // 解析事件并获取时间戳
    const newParsed: LikePaidEvent[] = await Promise.all(
      logs.map(async (log) => {
        // 获取区块信息以获取时间戳
        const block = await publicClient.getBlock({ blockNumber: log.blockNumber! });
        return {
          liker: log.args.liker!,
          creator: log.args.creator!,
          amount: log.args.amount!,
          platformFee: log.args.platformFee!,
          rewardShare: log.args.rewardShare!,
          transactionHash: log.transactionHash,
          blockNumber: log.blockNumber!,
          timestamp: Number(block.timestamp)
        };
      })
    );

    let allLikes: LikePaidEvent[];

    if (isIncremental && cached) {
      // 增量更新：合并缓存数据和新数据
      const cachedData = cached.data as any;
      const cachedLikes = cachedData.likes || [];
      const existingMap = new Map(cachedLikes.map((l: any) => [l.transactionHash, l]));

      // 添加新数据
      for (const newLike of newParsed) {
        existingMap.set(newLike.transactionHash, {
          liker: newLike.liker,
          creator: newLike.creator,
          amount: newLike.amount.toString(),
          platformFee: newLike.platformFee.toString(),
          rewardShare: newLike.rewardShare.toString(),
          transactionHash: newLike.transactionHash,
          blockNumber: newLike.blockNumber.toString(),
          timestamp: newLike.timestamp
        });
      }

      allLikes = Array.from(existingMap.values()).map((l: any) => ({
        liker: l.liker,
        creator: l.creator,
        amount: BigInt(l.amount),
        platformFee: BigInt(l.platformFee),
        rewardShare: BigInt(l.rewardShare),
        transactionHash: l.transactionHash,
        blockNumber: BigInt(l.blockNumber),
        timestamp: l.timestamp
      }));
    } else {
      // 全量更新
      allLikes = newParsed;
    }

    // 根据查询参数过滤 likes
    let filteredLikes = allLikes;

    if (userAddress) {
      if (type === 'sent') {
        filteredLikes = allLikes.filter(
          like => like.liker.toLowerCase() === userAddress.toLowerCase()
        );
      } else if (type === 'received') {
        filteredLikes = allLikes.filter(
          like => like.creator.toLowerCase() === userAddress.toLowerCase()
        );
      } else {
        // 'all' or undefined - both sent and received
        filteredLikes = allLikes.filter(
          like => like.liker.toLowerCase() === userAddress.toLowerCase() || 
                  like.creator.toLowerCase() === userAddress.toLowerCase()
        );
      }
    }

    // 按时间排序（最新的在前）并限制数量
    filteredLikes.sort((a, b) => Number(b.blockNumber - a.blockNumber));
    filteredLikes = filteredLikes.slice(0, limit);

    const responseData = {
      likes: filteredLikes.map(like => ({
        liker: like.liker,
        creator: like.creator,
        amount: like.amount.toString(),
        amountFormatted: formatEther(like.amount),
        platformFee: like.platformFee.toString(),
        platformFeeFormatted: formatEther(like.platformFee),
        rewardShare: like.rewardShare.toString(),
        rewardShareFormatted: formatEther(like.rewardShare),
        transactionHash: like.transactionHash,
        blockNumber: like.blockNumber.toString(),
        timestamp: like.timestamp
      })),
      totalLikes: filteredLikes.length,
      lastUpdated: Date.now(),
      isIncremental
    };

    // 更新缓存
    await cacheManager.set(cacheKey, responseData, currentBlock);

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
        'X-Cache-Status': 'MISS'
      }
    });

  } catch (error) {
    console.error('[Likes API] 错误:', error);
    
    // 尝试返回缓存数据作为降级
    const cacheManager = CacheManager.getInstance();
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const type = searchParams.get('type');
    
    let cacheKey = `${CACHE_KEY_PREFIX}:all`;
    if (userAddress) {
      cacheKey = `${CACHE_KEY_PREFIX}:user:${userAddress}:${type || 'all'}`;
    }

    const cached = await cacheManager.get(cacheKey);
    if (cached) {
      const cachedData = cached.data as any;
      return NextResponse.json({
        ...cachedData,
        cacheHit: true,
        error: 'API error, serving cached data'
      }, {
        headers: {
          'Cache-Control': 'public, max-age=60',
          'X-Cache-Status': 'ERROR-FALLBACK'
        }
      });
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch likes' },
      { status: 500 }
    );
  }
}
