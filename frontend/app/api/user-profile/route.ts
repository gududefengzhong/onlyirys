import { NextResponse } from "next/server";
import { prisma } from "../../../lib/database";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userAddress = searchParams.get('user');

  if (!userAddress) {
    return NextResponse.json({
      error: "请提供 user 参数"
    }, { status: 400 });
  }

  try {
    // 直接从数据库获取用户资料，避免Irys网关请求
    const user = await prisma.user.findUnique({
      where: {
        address: userAddress.toLowerCase()
      },
      include: {
        images: {
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!user) {
      return NextResponse.json({
        error: "未找到用户资料",
        user: userAddress
      }, { status: 404 });
    }

    // 构造响应数据，格式与原API保持一致
    const profileData = {
      displayName: user.displayName,
      tagline: user.tagline,
      bio: user.bio,
      minTip: user.minTip,
      gender: user.gender,
      age: user.age,
      occupation: user.occupation,
      education: user.education,
      images: user.images.map(img => ({
        id: img.irysId,
        filename: `image_${img.order}`,
        contentType: "image/jpeg",
        size: 0,
        uploadedAt: Date.now()
      })),
      updatedAt: user.updatedAt?.getTime() || Date.now()
    };

    const photos = user.images.map(img => img.url);

    return NextResponse.json({
      user: userAddress,
      profileId: user.profileId,
      data: profileData,
      photos,
      source: 'database',
      timestamp: Date.now()
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60'
      }
    });

  } catch (error) {
    console.error("[User Profile API] 查询失败:", error);
    
    return NextResponse.json({
      error: "查询失败",
      message: error instanceof Error ? error.message : "未知错误",
      timestamp: Date.now()
    }, { status: 500 });
  }
}
