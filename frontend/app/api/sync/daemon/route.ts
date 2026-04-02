import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/database';
import { publicClient } from '../../../../lib/publicClient';
import { heartLinkAbi, heartLinkAddress } from '../../../../lib/contract';
import { formatEther } from 'viem';

const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}`;

/**
 * 同步守护进程 API
 * 
 * 这个 API 会在后台持续运行,定期同步区块链数据
 * 使用方式:
 * 1. 在客户端调用一次启动同步
 * 2. 每次 API 调用会同步一批数据,然后返回
 * 3. 客户端收到响应后,等待一段时间再次调用
 * 
 * 这样可以绕过 Vercel 的 Cron Job 限制
 */
export async function POST(request: NextRequest) {
  try {
    console.log('[Sync Daemon] 开始同步...');

    const results = {
      profileUpdated: 0,
      likePaid: 0,
      matched: 0,
      errors: [] as string[],
      hasMore: false
    };

    // 1. 同步 ProfileUpdated 事件
    try {
      const profileResult = await syncProfileUpdatedEvents();
      results.profileUpdated = profileResult.count;
      results.hasMore = results.hasMore || profileResult.hasMore;
      console.log(`[Sync Daemon] ProfileUpdated: ${profileResult.count} 个事件`);
    } catch (error) {
      const errorMsg = `ProfileUpdated 同步失败: ${error instanceof Error ? error.message : '未知错误'}`;
      console.error(`[Sync Daemon] ${errorMsg}`);
      results.errors.push(errorMsg);
    }

    // 2. 同步 LikePaid 事件
    try {
      const likeResult = await syncLikePaidEvents();
      results.likePaid = likeResult.count;
      results.hasMore = results.hasMore || likeResult.hasMore;
      console.log(`[Sync Daemon] LikePaid: ${likeResult.count} 个事件`);
    } catch (error) {
      const errorMsg = `LikePaid 同步失败: ${error instanceof Error ? error.message : '未知错误'}`;
      console.error(`[Sync Daemon] ${errorMsg}`);
      results.errors.push(errorMsg);
    }

    // 3. 同步 Matched 事件
    try {
      const matchResult = await syncMatchedEvents();
      results.matched = matchResult.count;
      results.hasMore = results.hasMore || matchResult.hasMore;
      console.log(`[Sync Daemon] Matched: ${matchResult.count} 个事件`);
    } catch (error) {
      const errorMsg = `Matched 同步失败: ${error instanceof Error ? error.message : '未知错误'}`;
      console.error(`[Sync Daemon] ${errorMsg}`);
      results.errors.push(errorMsg);
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results
    });

  } catch (error) {
    console.error('[Sync Daemon] 同步失败:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

/**
 * 同步 ProfileUpdated 事件
 */
async function syncProfileUpdatedEvents() {
  const progress = await prisma.scanProgress.findUnique({
    where: { eventType: 'ProfileUpdated' }
  });

  const currentBlock = await publicClient.getBlockNumber();
  // 使用环境变量配置的起始区块，默认为合约部署区块
  const defaultFromBlock = process.env.IRYS_PROFILE_FROM_BLOCK
    ? BigInt(process.env.IRYS_PROFILE_FROM_BLOCK)
    : await publicClient.getBlockNumber(); // 如果没有配置，从当前区块开始
  const fromBlock = progress?.lastBlock ? BigInt(progress.lastBlock) + 1n : defaultFromBlock;

  if (fromBlock > currentBlock) {
    return { count: 0, hasMore: false };
  }

  // 每次只扫描 1000 个区块,避免超时
  const maxBlockRange = 1000n;
  const toBlock = fromBlock + maxBlockRange > currentBlock ? currentBlock : fromBlock + maxBlockRange;
  const hasMore = toBlock < currentBlock;

  console.log(`[ProfileUpdated] 扫描区块: ${fromBlock} -> ${toBlock}`);

  const logs = await publicClient.getContractEvents({
    address: CONTRACT_ADDRESS,
    abi: heartLinkAbi,
    eventName: 'ProfileUpdated',
    fromBlock,
    toBlock
  });

  console.log(`[ProfileUpdated] 找到 ${logs.length} 个事件`);

  let syncedCount = 0;
  for (const log of logs) {
    const { user, publicHash, minTip } = log.args;

    if (!user || !publicHash) continue;

    const userAddress = user.toLowerCase();

    // 将 Wei 格式的 minTip 转换为 Ether 格式
    const minTipEther = minTip ? formatEther(minTip) : '0';

    await prisma.user.upsert({
      where: { address: userAddress },
      update: {
        profileId: publicHash as string,
        minTip: minTipEther,
        updatedAt: new Date()
      },
      create: {
        address: userAddress,
        profileId: publicHash as string,
        displayName: userAddress.slice(0, 10) + '...',
        minTip: minTipEther
      }
    });

    syncedCount++;
  }

  console.log(`[ProfileUpdated] 实际同步 ${syncedCount} 个用户`);


  await prisma.scanProgress.upsert({
    where: { eventType: 'ProfileUpdated' },
    update: { lastBlock: Number(toBlock) },
    create: {
      eventType: 'ProfileUpdated',
      lastBlock: Number(toBlock)
    }
  });

  return { count: logs.length, hasMore };
}

/**
 * 同步 LikePaid 事件
 */
async function syncLikePaidEvents() {
  const progress = await prisma.scanProgress.findUnique({
    where: { eventType: 'LikePaid' }
  });

  const currentBlock = await publicClient.getBlockNumber();
  // 使用环境变量配置的起始区块
  const defaultFromBlock = process.env.IRYS_LIKE_FROM_BLOCK
    ? BigInt(process.env.IRYS_LIKE_FROM_BLOCK)
    : await publicClient.getBlockNumber();
  const fromBlock = progress?.lastBlock ? BigInt(progress.lastBlock) + 1n : defaultFromBlock;
  
  if (fromBlock > currentBlock) {
    return { count: 0, hasMore: false };
  }

  const maxBlockRange = 1000n;
  const toBlock = fromBlock + maxBlockRange > currentBlock ? currentBlock : fromBlock + maxBlockRange;
  const hasMore = toBlock < currentBlock;

  console.log(`[LikePaid] 扫描区块: ${fromBlock} -> ${toBlock}`);

  const logs = await publicClient.getContractEvents({
    address: CONTRACT_ADDRESS,
    abi: heartLinkAbi,
    eventName: 'LikePaid',
    fromBlock,
    toBlock
  });

  console.log(`[LikePaid] 找到 ${logs.length} 个事件`);

  for (const log of logs) {
    const { liker, creator, amount, platformFee, rewardShare } = log.args;

    if (!liker || !creator || !amount) continue;

    const blockNum = log.blockNumber ? BigInt(log.blockNumber) : 0n;

    await prisma.likeEvent.upsert({
      where: { transactionHash: log.transactionHash },
      update: {
        amount: amount.toString(),
        platformFee: platformFee?.toString() || '0',
        rewardShare: rewardShare?.toString() || '0',
        blockNumber: blockNum,
        timestamp: new Date()
      },
      create: {
        liker: liker.toLowerCase(),
        creator: creator.toLowerCase(),
        amount: amount.toString(),
        platformFee: platformFee?.toString() || '0',
        rewardShare: rewardShare?.toString() || '0',
        transactionHash: log.transactionHash,
        blockNumber: blockNum,
        timestamp: new Date()
      }
    });
  }

  await prisma.scanProgress.upsert({
    where: { eventType: 'LikePaid' },
    update: { lastBlock: Number(toBlock) },
    create: {
      eventType: 'LikePaid',
      lastBlock: Number(toBlock)
    }
  });

  return { count: logs.length, hasMore };
}

/**
 * 同步 Matched 事件
 */
async function syncMatchedEvents() {
  const progress = await prisma.scanProgress.findUnique({
    where: { eventType: 'Matched' }
  });

  const currentBlock = await publicClient.getBlockNumber();
  // 使用环境变量配置的起始区块
  const defaultFromBlock = process.env.IRYS_MATCH_FROM_BLOCK
    ? BigInt(process.env.IRYS_MATCH_FROM_BLOCK)
    : await publicClient.getBlockNumber();
  const fromBlock = progress?.lastBlock ? BigInt(progress.lastBlock) + 1n : defaultFromBlock;
  
  if (fromBlock > currentBlock) {
    return { count: 0, hasMore: false };
  }

  const maxBlockRange = 1000n;
  const toBlock = fromBlock + maxBlockRange > currentBlock ? currentBlock : fromBlock + maxBlockRange;
  const hasMore = toBlock < currentBlock;

  console.log(`[Matched] 扫描区块: ${fromBlock} -> ${toBlock}`);

  const logs = await publicClient.getContractEvents({
    address: CONTRACT_ADDRESS,
    abi: heartLinkAbi,
    eventName: 'Matched',
    fromBlock,
    toBlock
  });

  console.log(`[Matched] 找到 ${logs.length} 个事件`);

  for (const log of logs) {
    const { userA, userB, latestAmount } = log.args;

    if (!userA || !userB || !latestAmount) continue;

    const blockNum = log.blockNumber ? BigInt(log.blockNumber) : 0n;

    await prisma.matchEvent.upsert({
      where: { transactionHash: log.transactionHash },
      update: {
        latestAmount: latestAmount.toString(),
        blockNumber: blockNum,
        timestamp: new Date()
      },
      create: {
        userA: userA.toLowerCase(),
        userB: userB.toLowerCase(),
        latestAmount: latestAmount.toString(),
        transactionHash: log.transactionHash,
        blockNumber: blockNum,
        timestamp: new Date()
      }
    });
  }

  await prisma.scanProgress.upsert({
    where: { eventType: 'Matched' },
    update: { lastBlock: Number(toBlock) },
    create: {
      eventType: 'Matched',
      lastBlock: Number(toBlock)
    }
  });

  return { count: logs.length, hasMore };
}

// 支持 GET 请求查看状态
export async function GET() {
  try {
    const progress = await prisma.scanProgress.findMany();
    const currentBlock = await publicClient.getBlockNumber();

    return NextResponse.json({
      currentBlock: Number(currentBlock),
      progress: progress.map(p => ({
        eventType: p.eventType,
        lastBlock: p.lastBlock,
        updatedAt: p.updatedAt,
        blocksRemaining: Number(currentBlock) - p.lastBlock
      }))
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

