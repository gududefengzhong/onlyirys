import { NextResponse } from "next/server";
import { getUserCompleteProfile, getBatchUserProfiles } from "../../../lib/irys-query";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userAddress = searchParams.get('user');
  const batchAddresses = searchParams.get('batch');

  try {
    if (batchAddresses) {
      // 批量查询模式
      const addresses = batchAddresses.split(',').map(addr => addr.trim()).filter(Boolean);
      if (addresses.length === 0) {
        return NextResponse.json({ error: "无效的地址列表" }, { status: 400 });
      }

      const profiles = await getBatchUserProfiles(addresses);
      
      return NextResponse.json({
        profiles,
        count: Object.keys(profiles).length,
        timestamp: Date.now()
      });
    } else if (userAddress) {
      // 单个用户查询模式
      const profile = await getUserCompleteProfile(userAddress);
      
      if (!profile) {
        return NextResponse.json({
          error: "未找到用户资料",
          user: userAddress
        }, { status: 404 });
      }

      return NextResponse.json({
        user: userAddress,
        profileId: profile.profileId,
        data: profile.data,
        images: profile.images,
        timestamp: Date.now()
      });
    } else {
      return NextResponse.json({
        error: "请提供 user 参数（单个查询）或 batch 参数（批量查询）"
      }, { status: 400 });
    }
  } catch (error) {
    console.error("[Irys Profiles API] 查询失败:", error);
    
    return NextResponse.json({
      error: "查询失败",
      message: error instanceof Error ? error.message : "未知错误",
      timestamp: Date.now()
    }, { status: 500 });
  }
}
