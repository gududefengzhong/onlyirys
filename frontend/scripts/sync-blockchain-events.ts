/**
 * 后台同步服务 - 定期同步链上事件到数据库
 * 
 * 功能：
 * 1. 定期扫描新区块
 * 2. 同步 LikePaid 和 Matched 事件
 * 3. 增量更新，只扫描新区块
 * 4. 可作为 cron job 或后台服务运行
 * 
 * Usage:
 * cd frontend
 * npx tsx scripts/sync-blockchain-events.ts
 * 
 * 或作为后台服务：
 * npx tsx scripts/sync-blockchain-events.ts --daemon --interval 30
 */

import { createPublicClient, http } from 'viem';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const RPC_URL = process.env.NEXT_PUBLIC_IRYS_RPC_URL || 'https://testnet-rpc.irys.xyz/v1/execution-rpc';
const CONTRACT_ADDRESS = (process.env.HEARTLINK_ADDRESS || process.env.NEXT_PUBLIC_HEARTLINK_ADDRESS) as `0x${string}`;
const LIKE_FROM_BLOCK = process.env.IRYS_LIKE_FROM_BLOCK ? BigInt(process.env.IRYS_LIKE_FROM_BLOCK) : BigInt(0);
const MATCH_FROM_BLOCK = process.env.IRYS_MATCH_FROM_BLOCK ? BigInt(process.env.IRYS_MATCH_FROM_BLOCK) : BigInt(0);

const publicClient = createPublicClient({
  transport: http(RPC_URL),
});

// 解析命令行参数
const args = process.argv.slice(2);
const isDaemon = args.includes('--daemon');
const intervalIndex = args.indexOf('--interval');
const syncInterval = intervalIndex !== -1 && args[intervalIndex + 1]
  ? parseInt(args[intervalIndex + 1]) * 1000
  : 60000; // 默认 60 秒

/**
 * 同步 LikePaid 事件
 */
async function syncLikeEvents() {
  try {
    console.log('\n[LikePaid Sync] 开始同步...');
    
    const currentBlock = await publicClient.getBlockNumber();
    console.log(`[LikePaid Sync] 当前区块: ${currentBlock}`);

    // 获取上次扫描的区块
    let scanProgress = await prisma.scanProgress.findUnique({
      where: { eventType: 'LikePaid' }
    });

    let fromBlock: bigint;

    if (scanProgress) {
      fromBlock = scanProgress.lastBlock + BigInt(1);
      console.log(`[LikePaid Sync] 增量更新从区块 ${fromBlock}`);
    } else {
      fromBlock = LIKE_FROM_BLOCK;
      console.log(`[LikePaid Sync] 首次扫描从区块 ${fromBlock}`);
    }

    if (fromBlock > currentBlock) {
      console.log(`[LikePaid Sync] 没有新区块`);
      return 0;
    }

    // 获取事件
    const logs = await publicClient.getLogs({
      address: CONTRACT_ADDRESS,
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

    console.log(`[LikePaid Sync] 找到 ${logs.length} 个新事件`);

    if (logs.length > 0) {
      let syncedCount = 0;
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
        syncedCount++;
      }
      console.log(`[LikePaid Sync] 已同步 ${syncedCount} 个事件`);
    }

    // 更新进度
    await prisma.scanProgress.upsert({
      where: { eventType: 'LikePaid' },
      update: { lastBlock: currentBlock },
      create: {
        eventType: 'LikePaid',
        lastBlock: currentBlock
      }
    });

    console.log(`[LikePaid Sync] 进度已更新到区块 ${currentBlock}`);
    return logs.length;

  } catch (error) {
    console.error('[LikePaid Sync] 错误:', error);
    throw error;
  }
}

/**
 * 同步 Matched 事件
 */
async function syncMatchEvents() {
  try {
    console.log('\n[Matched Sync] 开始同步...');
    
    const currentBlock = await publicClient.getBlockNumber();
    console.log(`[Matched Sync] 当前区块: ${currentBlock}`);

    // 获取上次扫描的区块
    let scanProgress = await prisma.scanProgress.findUnique({
      where: { eventType: 'Matched' }
    });

    let fromBlock: bigint;

    if (scanProgress) {
      fromBlock = scanProgress.lastBlock + BigInt(1);
      console.log(`[Matched Sync] 增量更新从区块 ${fromBlock}`);
    } else {
      fromBlock = MATCH_FROM_BLOCK;
      console.log(`[Matched Sync] 首次扫描从区块 ${fromBlock}`);
    }

    if (fromBlock > currentBlock) {
      console.log(`[Matched Sync] 没有新区块`);
      return 0;
    }

    // 获取事件
    const logs = await publicClient.getLogs({
      address: CONTRACT_ADDRESS,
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

    console.log(`[Matched Sync] 找到 ${logs.length} 个新事件`);

    if (logs.length > 0) {
      let syncedCount = 0;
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
        syncedCount++;
      }
      console.log(`[Matched Sync] 已同步 ${syncedCount} 个事件`);
    }

    // 更新进度
    await prisma.scanProgress.upsert({
      where: { eventType: 'Matched' },
      update: { lastBlock: currentBlock },
      create: {
        eventType: 'Matched',
        lastBlock: currentBlock
      }
    });

    console.log(`[Matched Sync] 进度已更新到区块 ${currentBlock}`);
    return logs.length;

  } catch (error) {
    console.error('[Matched Sync] 错误:', error);
    throw error;
  }
}

/**
 * 执行一次完整同步
 */
async function runSync() {
  const startTime = Date.now();
  console.log('\n' + '='.repeat(80));
  console.log(`开始同步 - ${new Date().toISOString()}`);
  console.log('='.repeat(80));

  try {
    const [likeCount, matchCount] = await Promise.all([
      syncLikeEvents(),
      syncMatchEvents()
    ]);

    const duration = Date.now() - startTime;
    console.log('\n' + '='.repeat(80));
    console.log('同步完成');
    console.log(`- LikePaid 事件: ${likeCount} 个`);
    console.log(`- Matched 事件: ${matchCount} 个`);
    console.log(`- 耗时: ${duration}ms`);
    console.log('='.repeat(80));

  } catch (error) {
    console.error('\n同步失败:', error);
    throw error;
  }
}

/**
 * 主函数
 */
async function main() {
  console.log('区块链事件同步服务');
  console.log(`合约地址: ${CONTRACT_ADDRESS}`);
  console.log(`RPC URL: ${RPC_URL}`);
  console.log(`模式: ${isDaemon ? '后台服务' : '单次运行'}`);
  if (isDaemon) {
    console.log(`同步间隔: ${syncInterval / 1000} 秒`);
  }

  if (isDaemon) {
    // 后台服务模式
    console.log('\n启动后台同步服务...');
    
    // 立即执行一次
    await runSync();

    // 定期执行
    setInterval(async () => {
      try {
        await runSync();
      } catch (error) {
        console.error('同步错误:', error);
      }
    }, syncInterval);

    console.log('\n后台服务运行中... (按 Ctrl+C 停止)');

  } else {
    // 单次运行模式
    await runSync();
    await prisma.$disconnect();
    process.exit(0);
  }
}

// 处理退出信号
process.on('SIGINT', async () => {
  console.log('\n\n收到退出信号，正在关闭...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\n收到终止信号，正在关闭...');
  await prisma.$disconnect();
  process.exit(0);
});

// 运行
main().catch(async (error) => {
  console.error('致命错误:', error);
  await prisma.$disconnect();
  process.exit(1);
});

