import { NextRequest, NextResponse } from 'next/server';
import { publicClient } from '../../../lib/publicClient';
import { heartLinkAddress } from '../../../lib/contract';
import { prisma } from '../../../lib/prisma';

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;
const FALLBACK_FROM_BLOCK = process.env.IRYS_MATCH_FROM_BLOCK
  ? BigInt(process.env.IRYS_MATCH_FROM_BLOCK)
  : BigInt(0);

/**
 * 优化的 Matches API - 使用数据库缓存
 * 
 * 优势：
 * 1. 只需扫描新区块（增量更新）
 * 2. 查询速度快（数据库索引）
 * 3. 不受区块扫描限制
 * 4. 支持复杂查询和分页
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!targetAddress) {
      return NextResponse.json({ error: 'Contract address not configured' }, { status: 500 });
    }

    // 1. 同步链上数据到数据库（增量更新）
    await syncMatchEvents();

    // 2. 从数据库查询匹配
    let matches;
    let totalMatches;

    if (userAddress) {
      // 查询特定用户的匹配
      const userAddressLower = userAddress.toLowerCase();
      
      [matches, totalMatches] = await Promise.all([
        prisma.matchEvent.findMany({
          where: {
            OR: [
              { userA: { equals: userAddressLower, mode: 'insensitive' } },
              { userB: { equals: userAddressLower, mode: 'insensitive' } }
            ]
          },
          orderBy: { blockNumber: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.matchEvent.count({
          where: {
            OR: [
              { userA: { equals: userAddressLower, mode: 'insensitive' } },
              { userB: { equals: userAddressLower, mode: 'insensitive' } }
            ]
          }
        })
      ]);
    } else {
      // 查询所有匹配
      [matches, totalMatches] = await Promise.all([
        prisma.matchEvent.findMany({
          orderBy: { blockNumber: 'desc' },
          take: limit,
          skip: offset
        }),
        prisma.matchEvent.count()
      ]);
    }

    return NextResponse.json({
      matches: matches.map(match => ({
        userA: match.userA,
        userB: match.userB,
        latestAmount: match.latestAmount,
        transactionHash: match.transactionHash,
        blockNumber: match.blockNumber.toString(),
        timestamp: match.timestamp.toISOString()
      })),
      totalMatches,
      limit,
      offset,
      hasMore: offset + matches.length < totalMatches,
      lastUpdated: Date.now(),
      source: 'database'
    });

  } catch (error) {
    console.error('[Matches API Optimized] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch matches' },
      { status: 500 }
    );
  }
}

/**
 * 同步链上的 Matched 事件到数据库
 * 只扫描新区块（增量更新）
 */
async function syncMatchEvents() {
  try {
    if (!targetAddress) return;

    // 获取当前区块
    const currentBlock = await publicClient.getBlockNumber();

    // 获取上次扫描的区块
    let scanProgress = await prisma.scanProgress.findUnique({
      where: { eventType: 'Matched' }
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

    if (logs.length > 0) {
      // 批量插入或更新数据库
      for (const log of logs) {
        await prisma.matchEvent.upsert({
          where: { transactionHash: log.transactionHash },
          update: {
            latestAmount: log.args.latestAmount!.toString(),
            blockNumber: log.blockNumber!,
            timestamp: new Date()
          },
          create: {
            userA: log.args.userA!.toLowerCase(),
            userB: log.args.userB!.toLowerCase(),
            latestAmount: log.args.latestAmount!.toString(),
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber!,
            timestamp: new Date()
          }
        });
      }
    }

    // 更新扫描进度
    await prisma.scanProgress.upsert({
      where: { eventType: 'Matched' },
      update: { lastBlock: currentBlock },
      create: {
        eventType: 'Matched',
        lastBlock: currentBlock
      }
    });

  } catch (error) {
    console.error('[Matches Sync] Error:', error);
    throw error;
  }
}

