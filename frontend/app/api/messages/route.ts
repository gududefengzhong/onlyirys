import { NextRequest, NextResponse } from 'next/server';
import { publicClient } from '../../../lib/publicClient';
import { heartLinkAbi, heartLinkAddress } from '../../../lib/contract';
import { CacheManager } from '../../../lib/cache';
import { generateConversationId } from '../../../lib/chat';
import type { Hex } from 'viem';

const FALLBACK_FROM_BLOCK = process.env.IRYS_MESSAGE_FROM_BLOCK
  ? BigInt(process.env.IRYS_MESSAGE_FROM_BLOCK)
  : BigInt(0);

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;

// 缓存配置
const CACHE_TTL = 1 * 60 * 1000; // 1分钟缓存
const CACHE_KEY_PREFIX = 'messages';
const BLOCK_SCAN_LIMIT = BigInt(5000); // 最多扫描5000个区块

interface MessagePointerEvent {
  from: `0x${string}`;
  to: `0x${string}`;
  conversationId: string; // 直接的字符串
  irysId: string; // 直接的 Irys ID
  transactionHash: string;
  blockNumber: bigint;
  timestamp?: number;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const conversationId = searchParams.get('conversationId');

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
    if (conversationId) {
      cacheKey = `${CACHE_KEY_PREFIX}:conversation:${conversationId}`;
    }

    // 检查缓存
    const cached = await cacheManager.get<{
      messages: MessagePointerEvent[];
      totalMessages: number;
      lastUpdated: number;
      isIncremental: boolean;
    }>(cacheKey);

    let isIncremental = false;
    let fromBlock: bigint;

    // 如果有缓存且不太旧，直接返回
    if (cached && (currentBlock - cached.blockNumber) < BigInt(10)) {
      console.log(`[Messages API] 返回缓存数据，缓存键: ${cacheKey}`);
      
      return NextResponse.json({
        messages: cached.data.messages,
        totalMessages: cached.data.totalMessages,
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
      console.log(`[Messages API] 增量更新从区块 ${fromBlock} 开始`);
    } else {
      // 全量更新：扫描最近的区块
      fromBlock = currentBlock > BLOCK_SCAN_LIMIT ? currentBlock - BLOCK_SCAN_LIMIT : FALLBACK_FROM_BLOCK;
      console.log(`[Messages API] 全量更新从区块 ${fromBlock} 开始`);
    }

    // 获取 MessagePointer 事件
    const logs = await publicClient.getLogs({
      address: targetAddress,
      event: {
        type: 'event',
        name: 'MessagePointer',
        inputs: [
          { name: 'from', type: 'address', indexed: true },
          { name: 'to', type: 'address', indexed: true },
          { name: 'conversationId', type: 'string', indexed: false },
          { name: 'irysId', type: 'string', indexed: false }
        ]
      } as const,
      fromBlock,
      toBlock: currentBlock
    });

    console.log(`[Messages API] 找到 ${logs.length} 个 MessagePointer 事件`);

    // 解析事件并获取时间戳
    const newParsed: MessagePointerEvent[] = await Promise.all(
      logs.map(async (log) => {
        // 获取区块信息以获取时间戳
        const block = await publicClient.getBlock({ blockNumber: log.blockNumber! });



        return {
          from: log.args.from!,
          to: log.args.to!,
          conversationId: log.args.conversationId!, // 直接的字符串
          irysId: log.args.irysId!, // 直接的 Irys ID
          transactionHash: log.transactionHash,
          blockNumber: log.blockNumber!,
          timestamp: Number(block.timestamp)
        };
      })
    );

    let allMessages: MessagePointerEvent[];

    if (isIncremental && cached) {
      // 增量更新：合并缓存数据和新数据
      const cachedData = cached.data as any;
      const cachedMessages = cachedData.messages || [];
      const existingMap = new Map(cachedMessages.map((m: any) => [m.irysId, m]));

      // 更新现有数据
      for (const newMessage of newParsed) {
        const existing = existingMap.get(newMessage.irysId) as any;
        if (!existing || BigInt(existing.blockNumber) < newMessage.blockNumber) {
          existingMap.set(newMessage.irysId, {
            from: newMessage.from,
            to: newMessage.to,
            conversationId: newMessage.conversationId,
            irysId: newMessage.irysId,
            transactionHash: newMessage.transactionHash,
            blockNumber: newMessage.blockNumber.toString(),
            timestamp: newMessage.timestamp
          });
        }
      }

      allMessages = Array.from(existingMap.values()).map((m: any) => ({
        from: m.from,
        to: m.to,
        conversationId: m.conversationId,
        irysId: m.irysId,
        transactionHash: m.transactionHash,
        blockNumber: BigInt(m.blockNumber),
        timestamp: m.timestamp
      }));
    } else {
      // 全量更新
      allMessages = newParsed;
    }

    // 根据查询参数过滤消息
    let filteredMessages = allMessages;

    if (userAddress) {
      filteredMessages = allMessages.filter(
        msg => msg.from.toLowerCase() === userAddress.toLowerCase() || 
               msg.to.toLowerCase() === userAddress.toLowerCase()
      );
    }

    if (conversationId) {
      // 直接使用 conversationId 进行比较
      filteredMessages = allMessages.filter(
        msg => msg.conversationId === conversationId
      );
    }

    // 按时间排序（最新的在前）
    filteredMessages.sort((a, b) => Number(b.blockNumber - a.blockNumber));

    const responseData = {
      messages: filteredMessages.map(msg => ({
        from: msg.from,
        to: msg.to,
        conversationId: msg.conversationId, // 直接使用 conversationId
        messageId: msg.irysId, // 直接使用 Irys ID
        transactionHash: msg.transactionHash,
        blockNumber: msg.blockNumber.toString(),
        timestamp: msg.timestamp
      })),
      totalMessages: filteredMessages.length,
      lastUpdated: Date.now(),
      isIncremental
    };

    // 更新缓存
    await cacheManager.set(cacheKey, responseData, currentBlock);
    console.log(`[Messages API] 缓存已更新，键: ${cacheKey}，消息数: ${filteredMessages.length}`);

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
        'X-Cache-Status': 'MISS'
      }
    });

  } catch (error) {
    console.error('[Messages API] 错误:', error);
    
    // 尝试返回缓存数据作为降级
    const cacheManager = CacheManager.getInstance();
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;
    const conversationId = searchParams.get('conversationId');
    
    let cacheKey = `${CACHE_KEY_PREFIX}:all`;
    if (userAddress) {
      cacheKey = `${CACHE_KEY_PREFIX}:user:${userAddress}`;
    }
    if (conversationId) {
      cacheKey = `${CACHE_KEY_PREFIX}:conversation:${conversationId}`;
    }

    const cached = await cacheManager.get(cacheKey);
    if (cached) {
      console.log('[Messages API] 返回缓存数据作为错误降级');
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
      { error: error instanceof Error ? error.message : 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
