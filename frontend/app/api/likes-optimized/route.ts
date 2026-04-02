import { NextRequest, NextResponse } from 'next/server';
import { publicClient } from '../../../lib/publicClient';
import { heartLinkAddress } from '../../../lib/contract';
import { prisma } from '../../../lib/prisma';

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;
const FALLBACK_FROM_BLOCK = process.env.IRYS_LIKE_FROM_BLOCK
  ? BigInt(process.env.IRYS_LIKE_FROM_BLOCK)
  : BigInt(0);

/**
 * 优化的 Likes API - 使用数据库缓存
 * 
 * 优势：
 * 1. 只需扫描新区块（增量更新）
 * 2. 查询速度快（数据库索引）
 * 3. 支持复杂过滤和分页
 * 4. 不受区块扫描限制
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const type = searchParams.get('type') || 'all'; // 'all', 'sent', 'received'
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!targetAddress) {
      return NextResponse.json({ error: 'Contract address not configured' }, { status: 500 });
    }

    if (!userAddress) {
      return NextResponse.json({ error: 'User address is required' }, { status: 400 });
    }

    // 1. 同步链上数据到数据库（增量更新）
    await syncLikeEvents();

    // 2. 从数据库查询 likes
    const userAddressLower = userAddress.toLowerCase();
    let whereClause: any = {};

    switch (type) {
      case 'sent':
        whereClause = { liker: { equals: userAddressLower, mode: 'insensitive' } };
        break;
      case 'received':
        whereClause = { creator: { equals: userAddressLower, mode: 'insensitive' } };
        break;
      case 'all':
      default:
        whereClause = {
          OR: [
            { liker: { equals: userAddressLower, mode: 'insensitive' } },
            { creator: { equals: userAddressLower, mode: 'insensitive' } }
          ]
        };
        break;
    }

    const [likes, totalLikes] = await Promise.all([
      prisma.likeEvent.findMany({
        where: whereClause,
        orderBy: { blockNumber: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.likeEvent.count({ where: whereClause })
    ]);

    return NextResponse.json({
      likes: likes.map(like => ({
        liker: like.liker,
        creator: like.creator,
        amount: like.amount,
        platformFee: like.platformFee,
        rewardShare: like.rewardShare,
        transactionHash: like.transactionHash,
        blockNumber: like.blockNumber.toString(),
        timestamp: like.timestamp.toISOString()
      })),
      totalLikes,
      type,
      limit,
      offset,
      hasMore: offset + likes.length < totalLikes,
      lastUpdated: Date.now(),
      source: 'database'
    });

  } catch (error) {
    console.error('[Likes API Optimized] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch likes' },
      { status: 500 }
    );
  }
}

/**
 * 同步链上的 LikePaid 事件到数据库
 * 只扫描新区块（增量更新）
 */
async function syncLikeEvents() {
  try {
    if (!targetAddress) return;

    // 获取当前区块
    const currentBlock = await publicClient.getBlockNumber();

    // 获取上次扫描的区块
    let scanProgress = await prisma.scanProgress.findUnique({
      where: { eventType: 'LikePaid' }
    });

    let fromBlock: bigint;

    if (scanProgress) {
      // 增量更新：从上次扫描的下一个区块开始
      fromBlock = scanProgress.lastBlock + BigInt(1);
    } else {
      // 首次扫描：从配置的起始区块开始
      fromBlock = FALLBACK_FROM_BLOCK;
    }

    // 如果没有新区块，直接返回
    if (fromBlock > currentBlock) {
      return;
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

    if (logs.length > 0) {
      // 批量插入或更新数据库
      for (const log of logs) {
        await prisma.likeEvent.upsert({
          where: { transactionHash: log.transactionHash },
          update: {
            amount: log.args.amount!.toString(),
            platformFee: log.args.platformFee!.toString(),
            rewardShare: log.args.rewardShare!.toString(),
            blockNumber: log.blockNumber!,
            timestamp: new Date()
          },
          create: {
            liker: log.args.liker!.toLowerCase(),
            creator: log.args.creator!.toLowerCase(),
            amount: log.args.amount!.toString(),
            platformFee: log.args.platformFee!.toString(),
            rewardShare: log.args.rewardShare!.toString(),
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber!,
            timestamp: new Date()
          }
        });
      }
    }

    // 更新扫描进度
    await prisma.scanProgress.upsert({
      where: { eventType: 'LikePaid' },
      update: { lastBlock: currentBlock },
      create: {
        eventType: 'LikePaid',
        lastBlock: currentBlock
      }
    });

  } catch (error) {
    console.error('[Likes Sync] Error:', error);
    throw error;
  }
}

