import { NextResponse } from "next/server";
import { cacheManager } from "../../../lib/cache";

export async function GET() {
  try {
    const stats = cacheManager.getStats();
    const latestBlock = cacheManager.getLatestBlockNumber('profiles');
    
    return NextResponse.json({
      stats,
      latestBlock: latestBlock?.toString() || null,
      timestamp: Date.now()
    });
  } catch (error) {
    console.error("[Cache API] 获取缓存状态失败", error);
    return NextResponse.json(
      { error: "获取缓存状态失败" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await cacheManager.delete('profiles:full');
    
    return NextResponse.json({
      success: true,
      message: "缓存已清除",
      timestamp: Date.now()
    });
  } catch (error) {
    console.error("[Cache API] 清除缓存失败", error);
    return NextResponse.json(
      { error: "清除缓存失败" },
      { status: 500 }
    );
  }
}
