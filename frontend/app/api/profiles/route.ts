import { NextResponse } from "next/server";
import { type Hex, zeroAddress } from "viem";
import { publicClient } from "../../../lib/publicClient";
import { heartLinkAbi, heartLinkAddress } from "../../../lib/contract";
import { irysTestnet } from "../../../lib/chain";
import { parseProfileLogs } from "../../../lib/events";
import { cacheManager } from "../../../lib/cache";

const FALLBACK_FROM_BLOCK = process.env.IRYS_PROFILE_FROM_BLOCK
  ? BigInt(process.env.IRYS_PROFILE_FROM_BLOCK)
  : BigInt(0);

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;

// 缓存配置
const CACHE_TTL = 2 * 60 * 1000; // 2分钟缓存
const CACHE_KEY_PREFIX = 'profiles';
const FULL_CACHE_KEY = `${CACHE_KEY_PREFIX}:full`;
const BLOCK_SCAN_LIMIT = BigInt(5000); // 最多扫描5000个区块

export async function GET(request: Request) {
  if (!targetAddress) {
    return NextResponse.json(
      { error: "未配置 HeartLinkLike 合约地址" },
      { status: 500 }
    );
  }

  try {
    // 检查缓存
    const cached = await cacheManager.get(FULL_CACHE_KEY, CACHE_TTL);
    const currentBlock = await publicClient.getBlockNumber();

    // 如果有缓存且不太旧，直接返回
    if (cached && (currentBlock - cached.blockNumber) < BigInt(10)) {
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          'X-Cache-Status': 'HIT',
          'X-Cache-Block': cached.blockNumber.toString()
        }
      });
    }

    // 确定扫描范围
    let fromBlock: bigint;
    let isIncremental = false;

    if (cached) {
      // 增量更新：从缓存的最新区块开始
      fromBlock = cached.blockNumber + BigInt(1);
      isIncremental = true;
    } else {
      // 全量更新：扫描最近的区块
      fromBlock = currentBlock > BLOCK_SCAN_LIMIT ? currentBlock - BLOCK_SCAN_LIMIT : FALLBACK_FROM_BLOCK;
    }

    // 获取新的日志
    const logs = await publicClient.getLogs({
      address: targetAddress,
      event: {
        type: "event",
        name: "ProfileUpdated",
        inputs: heartLinkAbi.find((item) => item.type === "event" && item.name === "ProfileUpdated")?.inputs ?? []
      },
      fromBlock,
      toBlock: currentBlock
    });

    // 解析新日志
    const newParsed = parseProfileLogs(
      logs.map((log) => ({
        data: log.data,
        topics: log.topics as Hex[],
        address: (log.address ?? zeroAddress) as `0x${string}`,
        blockNumber: log.blockNumber ?? BigInt(0),
        transactionHash: (log.transactionHash ?? zeroAddress) as Hex
      }))
    );

    // 合并数据
    let allProfiles: typeof newParsed;

    if (isIncremental && cached) {
      // 增量更新：合并缓存数据和新数据
      const cachedData = cached.data as any;
      const cachedProfiles = cachedData.profiles || [];
      const existingMap = new Map(cachedProfiles.map((p: any) => [p.address, p]));

      // 更新现有数据
      for (const newProfile of newParsed) {
        const existing = existingMap.get(newProfile.user) as any;
        if (!existing || BigInt(existing.blockNumber) < newProfile.blockNumber) {
          existingMap.set(newProfile.user, {
            address: newProfile.user,
            publicHash: newProfile.publicHash,
            minTip: newProfile.minTip.toString(),
            transactionHash: newProfile.transactionHash,
            blockNumber: newProfile.blockNumber.toString()
          });
        }
      }

      allProfiles = Array.from(existingMap.values()).map((p: any) => ({
        user: p.address,
        publicHash: p.publicHash,
        minTip: BigInt(p.minTip),
        transactionHash: p.transactionHash,
        blockNumber: BigInt(p.blockNumber)
      }));
    } else {
      // 全量更新：只使用新数据
      allProfiles = newParsed;
    }

    // 去重并排序
    const latestByUser = new Map<string, typeof allProfiles[number]>();
    for (const item of allProfiles) {
      const existing = latestByUser.get(item.user);
      if (!existing || item.blockNumber > existing.blockNumber) {
        latestByUser.set(item.user, item);
      }
    }

    const explorerBase = irysTestnet.blockExplorers?.default?.url;

    const profiles = Array.from(latestByUser.values())
      .sort((a, b) => Number(b.blockNumber - a.blockNumber))
      .slice(0, 40)
      .map((item) => ({
        address: item.user,
        publicHash: item.publicHash,
        minTip: item.minTip.toString(),
        transactionHash: item.transactionHash,
        explorerUrl: explorerBase ? `${explorerBase}/tx/${item.transactionHash}` : null,
        blockNumber: item.blockNumber.toString()
      }));

    // 缓存结果
    const result = {
      profiles,
      lastUpdated: Date.now(),
      totalProfiles: profiles.length,
      isIncremental
    };

    await cacheManager.set(FULL_CACHE_KEY, result, currentBlock, CACHE_TTL);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'X-Cache-Status': 'MISS',
        'X-Cache-Block': currentBlock.toString(),
        'X-Update-Type': isIncremental ? 'incremental' : 'full'
      }
    });
  } catch (error) {
    console.error("[iSwipe] 拉取 ProfileUpdated 日志失败", error);

    // 如果有缓存，在错误时返回缓存数据
    const cached = await cacheManager.get(FULL_CACHE_KEY);
    if (cached) {
      return NextResponse.json(cached.data, {
        headers: {
          'X-Cache-Status': 'ERROR-FALLBACK',
          'X-Error': 'true'
        }
      });
    }

    return NextResponse.json({
      error: "获取资料失败",
      profiles: [],
      lastUpdated: Date.now(),
      totalProfiles: 0
    }, { status: 200 });
  }
}
