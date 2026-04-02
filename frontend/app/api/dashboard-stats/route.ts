import { NextResponse } from "next/server";
import { type Hex, zeroAddress } from "viem";
import { publicClient } from "../../../lib/publicClient";
import { heartLinkAbi, heartLinkAddress } from "../../../lib/contract";
import { chainList } from "../../../lib/chain";
import { parseProfileLogs, parseLikeLogs, parseMatchLogs } from "../../../lib/events";
import { cacheManager } from "../../../lib/cache";

const FALLBACK_FROM_BLOCK = process.env.IRYS_PROFILE_FROM_BLOCK
  ? BigInt(process.env.IRYS_PROFILE_FROM_BLOCK)
  : BigInt(0);

const targetAddress = (process.env.HEARTLINK_ADDRESS || heartLinkAddress) as `0x${string}` | undefined;

// 缓存配置
const CACHE_TTL = 5 * 60 * 1000; // 5分钟缓存
const CACHE_KEY = 'dashboard:stats';
const BLOCK_SCAN_LIMIT = BigInt(10000); // 最多扫描10000个区块

interface DashboardStats {
  totalUsers: number;
  totalHearts: number;
  totalMatches: number;
  totalMessages: number;
  dailyActive: number;
  weeklyGrowth: number;
  lastUpdated: number;
  blockNumber: string;
}

export async function GET(request: Request) {
  if (!targetAddress) {
    return NextResponse.json(
      { error: "未配置 HeartLinkLike 合约地址" },
      { status: 500 }
    );
  }

  try {
    // 检查缓存
    const cached = await cacheManager.get(CACHE_KEY, CACHE_TTL);
    const currentBlock = await publicClient.getBlockNumber();

    // 如果有缓存且不太旧，直接返回
    if (cached && (currentBlock - cached.blockNumber) < BigInt(50)) {
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
          'X-Cache-Status': 'HIT',
          'X-Cache-Block': cached.blockNumber.toString()
        }
      });
    }

    // 确定扫描范围
    const fromBlock = currentBlock > BLOCK_SCAN_LIMIT ? currentBlock - BLOCK_SCAN_LIMIT : FALLBACK_FROM_BLOCK;

    // 并行获取所有事件日志
    const [profileLogs, likeLogs, matchLogs] = await Promise.all([
      // ProfileUpdated 事件
      publicClient.getLogs({
        address: targetAddress,
        event: {
          type: "event",
          name: "ProfileUpdated",
          inputs: heartLinkAbi.find((item) => item.type === "event" && item.name === "ProfileUpdated")?.inputs ?? []
        },
        fromBlock,
        toBlock: currentBlock
      }),
      
      // LikeSent 事件
      publicClient.getLogs({
        address: targetAddress,
        event: {
          type: "event",
          name: "LikePaid",
          inputs: heartLinkAbi.find((item) => item.type === "event" && item.name === "LikePaid")?.inputs ?? []
        },
        fromBlock,
        toBlock: currentBlock
      }),
      
      // Matched 事件
      publicClient.getLogs({
        address: targetAddress,
        event: {
          type: "event",
          name: "Matched",
          inputs: heartLinkAbi.find((item) => item.type === "event" && item.name === "Matched")?.inputs ?? []
        },
        fromBlock,
        toBlock: currentBlock
      })
    ]);

    // 解析事件数据
    const profiles = parseProfileLogs(
      profileLogs.map((log) => ({
        data: log.data,
        topics: log.topics as Hex[],
        address: (log.address ?? zeroAddress) as `0x${string}`,
        blockNumber: log.blockNumber ?? BigInt(0),
        transactionHash: (log.transactionHash ?? zeroAddress) as Hex
      }))
    );

    const likes = parseLikeLogs(
      likeLogs.map((log) => ({
        data: log.data,
        topics: log.topics as Hex[],
        address: (log.address ?? zeroAddress) as `0x${string}`,
        blockNumber: log.blockNumber ?? BigInt(0),
        transactionHash: (log.transactionHash ?? zeroAddress) as Hex
      }))
    );

    const matches = parseMatchLogs(
      matchLogs.map((log) => ({
        data: log.data,
        topics: log.topics as Hex[],
        address: (log.address ?? zeroAddress) as `0x${string}`,
        blockNumber: log.blockNumber ?? BigInt(0),
        transactionHash: (log.transactionHash ?? zeroAddress) as Hex
      }))
    );

    // 计算统计数据
    const uniqueUsers = new Set<string>();
    profiles.forEach(p => uniqueUsers.add(p.user));
    likes.forEach(l => {
      uniqueUsers.add(l.liker);
      uniqueUsers.add(l.target);
    });

    // 计算日活跃用户（最近24小时）
    const oneDayAgo = currentBlock - BigInt(Math.floor(24 * 60 * 60 / 12)); // 假设12秒一个区块
    const recentLikes = likes.filter(l => l.blockNumber > oneDayAgo);
    const dailyActiveUsers = new Set<string>();
    recentLikes.forEach(l => {
      dailyActiveUsers.add(l.liker);
      dailyActiveUsers.add(l.target);
    });

    // 计算周增长率（简化版本，基于最近的活动）
    const oneWeekAgo = currentBlock - BigInt(Math.floor(7 * 24 * 60 * 60 / 12));
    const weeklyLikes = likes.filter(l => l.blockNumber > oneWeekAgo);
    const previousWeekLikes = likes.filter(l => 
      l.blockNumber > oneWeekAgo - BigInt(Math.floor(7 * 24 * 60 * 60 / 12)) && 
      l.blockNumber <= oneWeekAgo
    );
    
    const weeklyGrowth = previousWeekLikes.length > 0 
      ? ((weeklyLikes.length - previousWeekLikes.length) / previousWeekLikes.length) * 100
      : weeklyLikes.length > 0 ? 100 : 0;

    const stats: DashboardStats = {
      totalUsers: uniqueUsers.size,
      totalHearts: likes.length,
      totalMatches: matches.length,
      totalMessages: 0, // TODO: 实现消息统计
      dailyActive: dailyActiveUsers.size,
      weeklyGrowth: Math.round(weeklyGrowth * 10) / 10, // 保留一位小数
      lastUpdated: Date.now(),
      blockNumber: currentBlock.toString()
    };

    // 缓存结果
    await cacheManager.set(CACHE_KEY, stats, currentBlock, CACHE_TTL);

    return NextResponse.json(stats, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Cache-Status': 'MISS',
        'X-Cache-Block': currentBlock.toString()
      }
    });
  } catch (error) {
    console.error("[Dashboard Stats] 获取统计数据失败", error);

    // 如果有缓存，在错误时返回缓存数据
    const cached = await cacheManager.get(CACHE_KEY);
    if (cached) {
      return NextResponse.json(cached.data, {
        headers: {
          'X-Cache-Status': 'ERROR-FALLBACK',
          'X-Error': 'true'
        }
      });
    }

    // 返回默认的空数据
    const defaultStats: DashboardStats = {
      totalUsers: 0,
      totalHearts: 0,
      totalMatches: 0,
      totalMessages: 0,
      dailyActive: 0,
      weeklyGrowth: 0,
      lastUpdated: Date.now(),
      blockNumber: "0"
    };

    return NextResponse.json(defaultStats, { 
      status: 200,
      headers: {
        'X-Cache-Status': 'ERROR-DEFAULT'
      }
    });
  }
}
