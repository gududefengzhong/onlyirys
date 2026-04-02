import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/database';

/**
 * 用户管理 API
 * 用于添加和更新用户资料到数据库
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, address, profileId, displayName, tagline, bio, avatar, minTip, gender, age, occupation, education, images } = body;

    if (!address) {
      return NextResponse.json({
        error: '缺少必需参数: address'
      }, { status: 400 });
    }

    const normalizedAddress = address.toLowerCase();

    if (action === 'add') {
      // 添加新用户
      console.log(`[Users API] 添加用户: ${normalizedAddress}`);

      const user = await prisma.user.upsert({
        where: { address: normalizedAddress },
        update: {
          profileId,
          displayName,
          tagline: tagline || '',
          bio: bio || '',
          avatar,
          minTip: minTip || '0',
          gender,
          age,
          occupation,
          education,
          updatedAt: new Date()
        },
        create: {
          address: normalizedAddress,
          profileId,
          displayName,
          tagline: tagline || '',
          bio: bio || '',
          avatar,
          minTip: minTip || '0',
          gender,
          age,
          occupation,
          education
        }
      });

      // 处理图片 - 使用 user.id 而不是 address
      if (images && Array.isArray(images)) {
        // 删除旧图片
        await prisma.userImage.deleteMany({
          where: { userId: user.id }
        });

        // 添加新图片
        for (const img of images) {
          await prisma.userImage.create({
            data: {
              userId: user.id,
              irysId: img.irysId,
              url: img.url,
              order: img.order
            }
          });
        }
      }

      return NextResponse.json({
        success: true,
        user
      });

    } else if (action === 'update') {
      // 更新用户
      console.log(`[Users API] 更新用户: ${normalizedAddress}`);

      const user = await prisma.user.update({
        where: { address: normalizedAddress },
        data: {
          profileId,
          displayName,
          tagline: tagline || '',
          bio: bio || '',
          avatar,
          minTip: minTip || '0',
          gender,
          age,
          occupation,
          education,
          updatedAt: new Date()
        }
      });

      // 处理图片 - 使用 user.id 而不是 address
      if (images && Array.isArray(images)) {
        // 删除旧图片
        await prisma.userImage.deleteMany({
          where: { userId: user.id }
        });

        // 添加新图片
        for (const img of images) {
          await prisma.userImage.create({
            data: {
              userId: user.id,
              irysId: img.irysId,
              url: img.url,
              order: img.order
            }
          });
        }
      }

      return NextResponse.json({
        success: true,
        user
      });

    } else {
      return NextResponse.json({
        error: '无效的 action 参数'
      }, { status: 400 });
    }

  } catch (error) {
    console.error('[Users API] 错误:', error);
    
    return NextResponse.json({
      error: '操作失败',
      message: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

/**
 * 获取用户信息或用户列表
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address');
    const limit = parseInt(searchParams.get('limit') || '20');
    const page = parseInt(searchParams.get('page') || '1');

    // 如果提供了 address,返回单个用户
    if (address) {
      const normalizedAddress = address.toLowerCase();

      const user = await prisma.user.findUnique({
        where: { address: normalizedAddress },
        include: {
          images: {
            orderBy: { order: 'asc' }
          }
        }
      });

      if (!user) {
        return NextResponse.json({
          error: '用户不存在'
        }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        user
      });
    }

    // 否则返回用户列表
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: {
          profileId: {
            not: null
          }
        },
        include: {
          images: {
            orderBy: { order: 'asc' }
          }
        },
        orderBy: {
          updatedAt: 'desc'
        },
        take: limit,
        skip
      }),
      prisma.user.count({
        where: {
          profileId: {
            not: null
          }
        }
      })
    ]);

    console.log(`[Users API] 返回 ${users.length} 个用户 (总共 ${total} 个)`);

    return NextResponse.json({
      success: true,
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error('[Users API] 查询错误:', error);

    return NextResponse.json({
      error: '查询失败',
      message: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

