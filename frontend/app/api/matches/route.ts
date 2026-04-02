import { NextRequest, NextResponse } from 'next/server';
import { publicClient } from '../../../lib/publicClient';
import { heartLinkAbi, heartLinkAddress } from '../../../lib/contract';
import { CacheManager } from '../../../lib/cache';
import type { Hex } from 'viem';

const FALLBACK_FROM_BLOCK = process.env.IRYS_MATCH_FROM_BLOCK
  ? BigInt(process.env.IRYS_MATCH_FROM_BLOCK)
  : BigInt(0);

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;

// Debug: Log environment variable
console.log('[Matches API] IRYS_MATCH_FROM_BLOCK env:', process.env.IRYS_MATCH_FROM_BLOCK);
console.log('[Matches API] FALLBACK_FROM_BLOCK:', FALLBACK_FROM_BLOCK.toString());

// 缓存配置
const CACHE_TTL = 2 * 60 * 1000; // 2分钟缓存
const CACHE_KEY_PREFIX = 'matches';
const BLOCK_SCAN_LIMIT = BigInt(5000); // 最多扫描5000个区块

interface MatchedEvent {
  userA: `0x${string}`;
  userB: `0x${string}`;
  latestAmount: bigint;
  transactionHash: string;
  blockNumber: bigint;
  timestamp?: number;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;

    if (!targetAddress) {
      return NextResponse.json({ error: 'Contract address not configured' }, { status: 500 });
    }

    const cacheManager = CacheManager.getInstance();
    const currentBlock = await publicClient.getBlockNumber();
    
    // 构建缓存键
    let cacheKey = `${CACHE_KEY_PREFIX}:all`;
    if (userAddress) {
      cacheKey = `${CACHE_KEY_PREFIX}:user:${userAddress}`;
    }

    // 检查缓存
    const cached = await cacheManager.get<{
      matches: MatchedEvent[];
      totalMatches: number;
      lastUpdated: number;
      isIncremental: boolean;
    }>(cacheKey);

    let isIncremental = false;
    let fromBlock: bigint;

    // 如果有缓存且不太旧，直接返回
    if (cached && (currentBlock - cached.blockNumber) < BigInt(10)) {
      console.log(`[Matches API] 返回缓存数据，缓存键: ${cacheKey}`);
      
      return NextResponse.json({
        matches: cached.data.matches,
        totalMatches: cached.data.totalMatches,
        lastUpdated: cached.data.lastUpdated,
        isIncremental: cached.data.isIncremental,
        cacheHit: true
      }, {
        headers: {
          'Cache-Control': 'public, max-age=120, stale-while-revalidate=240',
          'X-Cache-Status': 'HIT'
        }
      });
    }

    // 确定扫描起始区块
    if (cached) {
      // 增量更新：从缓存的最新区块开始
      fromBlock = cached.blockNumber + BigInt(1);
      isIncremental = true;
      console.log(`[Matches API] 增量更新从区块 ${fromBlock} 开始`);
    } else {
      // 全量更新：使用配置的起始区块或最近的区块（取较小值）
      const recentBlock = currentBlock > BLOCK_SCAN_LIMIT ? currentBlock - BLOCK_SCAN_LIMIT : BigInt(0);
      fromBlock = FALLBACK_FROM_BLOCK > BigInt(0) ? FALLBACK_FROM_BLOCK : recentBlock;
      console.log(`[Matches API] 全量更新从区块 ${fromBlock} 开始 (FALLBACK: ${FALLBACK_FROM_BLOCK}, RECENT: ${recentBlock})`);
    }

    // 获取 Matched 事件
    const logs = await publicClient.getLogs({
      address: targetAddress,
      event: {
        type: 'event',
        name: 'Matched',
        inputs: [
          { name: 'userA', type: 'address', indexed: true },
          { name: 'userB', type: 'address', indexed: true },
          { name: 'latestAmount', type: 'uint256', indexed: false }
        ]
      } as const,
      fromBlock,
      toBlock: currentBlock
    });

    console.log(`[Matches API] 找到 ${logs.length} 个 Matched 事件`);

    // 解析事件
    const newParsed: MatchedEvent[] = logs.map(log => ({
      userA: log.args.userA!,
      userB: log.args.userB!,
      latestAmount: log.args.latestAmount!,
      transactionHash: log.transactionHash,
      blockNumber: log.blockNumber!
    }));

    let allMatches: MatchedEvent[];

    if (isIncremental && cached) {
      // 增量更新：合并缓存数据和新数据
      const cachedData = cached.data as any;
      const cachedMatches = cachedData.matches || [];
      const existingMap = new Map(cachedMatches.map((m: any) => [`${m.userA}:${m.userB}`, m]));

      // 更新现有数据
      for (const newMatch of newParsed) {
        const key = `${newMatch.userA}:${newMatch.userB}`;
        const reverseKey = `${newMatch.userB}:${newMatch.userA}`;
        
        const existing = existingMap.get(key) || existingMap.get(reverseKey) as any;
        if (!existing || BigInt(existing.blockNumber) < newMatch.blockNumber) {
          existingMap.set(key, {
            userA: newMatch.userA,
            userB: newMatch.userB,
            latestAmount: newMatch.latestAmount.toString(),
            transactionHash: newMatch.transactionHash,
            blockNumber: newMatch.blockNumber.toString()
          });
        }
      }

      allMatches = Array.from(existingMap.values()).map((m: any) => ({
        userA: m.userA,
        userB: m.userB,
        latestAmount: BigInt(m.latestAmount),
        transactionHash: m.transactionHash,
        blockNumber: BigInt(m.blockNumber)
      }));
    } else {
      // 全量更新
      allMatches = newParsed;
    }

    // 根据查询参数过滤匹配
    let filteredMatches = allMatches;

    if (userAddress) {
      filteredMatches = allMatches.filter(
        match => match.userA.toLowerCase() === userAddress.toLowerCase() || 
                 match.userB.toLowerCase() === userAddress.toLowerCase()
      );
    }

    // 按时间排序（最新的在前）
    filteredMatches.sort((a, b) => Number(b.blockNumber - a.blockNumber));

    const responseData = {
      matches: filteredMatches.map(match => ({
        userA: match.userA,
        userB: match.userB,
        latestAmount: match.latestAmount.toString(),
        transactionHash: match.transactionHash,
        blockNumber: match.blockNumber.toString()
      })),
      totalMatches: filteredMatches.length,
      lastUpdated: Date.now(),
      isIncremental
    };

    // 更新缓存
    await cacheManager.set(cacheKey, responseData, currentBlock);
    console.log(`[Matches API] 缓存已更新，键: ${cacheKey}，匹配数: ${filteredMatches.length}`);

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=120, stale-while-revalidate=240',
        'X-Cache-Status': 'MISS'
      }
    });

  } catch (error) {
    console.error('[Matches API] 错误:', error);
    
    // 尝试返回缓存数据作为降级
    const cacheManager = CacheManager.getInstance();
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    
    let cacheKey = `${CACHE_KEY_PREFIX}:all`;
    if (userAddress) {
      cacheKey = `${CACHE_KEY_PREFIX}:user:${userAddress}`;
    }

    const cached = await cacheManager.get(cacheKey);
    if (cached) {
      console.log('[Matches API] 返回缓存数据作为错误降级');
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
      { error: error instanceof Error ? error.message : 'Failed to fetch matches' },
      { status: 500 }
    );
  }
}
