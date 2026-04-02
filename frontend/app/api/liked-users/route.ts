/**
 * 获取用户已经like过的用户列表
 */

import { NextRequest, NextResponse } from "next/server";
import { publicClient } from "../../../lib/publicClient";
import { heartLinkAbi, assertHeartLinkAddress } from "../../../lib/contract";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get('user') as `0x${string}` | null;

    if (!userAddress) {
      return NextResponse.json({ error: 'User address is required' }, { status: 400 });
    }

    const contractAddress = assertHeartLinkAddress();

    // 获取用户已发送的like记录
    const response = await fetch(`${request.nextUrl.origin}/api/likes?user=${userAddress}&type=sent&limit=1000`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch likes');
    }

    const data = await response.json();
    const likedUsers = data.likes?.map((like: any) => like.creator.toLowerCase()) || [];

    return NextResponse.json({
      success: true,
      likedUsers,
      count: likedUsers.length,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('[Liked Users API] 错误:', error);
    
    return NextResponse.json({
      error: "获取已like用户列表失败",
      details: error instanceof Error ? error.message : "未知错误"
    }, { status: 500 });
  }
}
