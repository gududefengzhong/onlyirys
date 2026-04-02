import { prisma, ContractStatus, type User, type UserImage, type ContractStatusType } from './database';

export interface CreateUserData {
  address: string;
  profileId: string;
  displayName: string;
  tagline?: string;
  bio?: string;
  avatar?: string;
  minTip: string;
  // 新增个人信息字段
  gender?: string;
  age?: number;
  occupation?: string;
  education?: string;
  images?: Array<{
    irysId: string;
    url: string;
    order: number;
  }>;
}

export interface UserWithImages extends User {
  images: UserImage[];
}

export class UserService {
  /**
   * 创建用户资料 - 初始状态为 PENDING
   */
  static async createUser(data: CreateUserData): Promise<UserWithImages> {
    return await prisma.$transaction(async (tx) => {
      // 1. 创建用户记录
      const user = await tx.user.create({
        data: {
          address: data.address.toLowerCase(),
          profileId: data.profileId,
          displayName: data.displayName,
          tagline: data.tagline || null,
          bio: data.bio || null,
          avatar: data.avatar || null,
          minTip: data.minTip,
          // 新增个人信息字段
          gender: data.gender || null,
          age: data.age || null,
          occupation: data.occupation || null,
          education: data.education || null,
          contractStatus: ContractStatus.PENDING,
          lastSeen: new Date()
        }
      });

      // 2. 创建图片记录
      if (data.images && data.images.length > 0) {
        await tx.userImage.createMany({
          data: data.images.map(img => ({
            userId: user.id,
            irysId: img.irysId,
            url: img.url,
            order: img.order
          }))
        });
      }

      // 3. 返回完整用户数据
      return await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        include: { images: { orderBy: { order: 'asc' } } }
      });
    });
  }

  /**
   * 更新用户资料
   */
  static async updateUser(address: string, data: {
    profileId?: string;
    displayName?: string;
    tagline?: string;
    bio?: string;
    avatar?: string;
    minTip?: string;
    gender?: string;
    age?: number;
    occupation?: string;
    education?: string;
    images?: Array<{
      irysId: string;
      url: string;
      order: number;
    }>;
  }): Promise<UserWithImages> {
    return await prisma.$transaction(async (tx) => {
      // 1. 更新用户基本信息
      const user = await tx.user.update({
        where: { address: address.toLowerCase() },
        data: {
          profileId: data.profileId,
          displayName: data.displayName,
          tagline: data.tagline,
          bio: data.bio,
          avatar: data.avatar,
          minTip: data.minTip,
          gender: data.gender,
          age: data.age,
          occupation: data.occupation,
          education: data.education,
          updatedAt: new Date()
        }
      });

      // 2. 更新图片信息
      if (data.images) {
        // 删除现有图片
        await tx.userImage.deleteMany({
          where: { userId: user.id }
        });

        // 添加新图片
        if (data.images.length > 0) {
          await tx.userImage.createMany({
            data: data.images.map(img => ({
              userId: user.id,
              irysId: img.irysId,
              url: img.url,
              order: img.order
            }))
          });
        }
      }

      // 3. 返回更新后的用户信息（包含图片）
      return await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        include: {
          images: {
            orderBy: { order: 'asc' }
          }
        }
      });
    });
  }

  /**
   * 更新用户合约状态
   */
  static async updateContractStatus(
    address: string,
    status: ContractStatusType,
    txHash?: string,
    error?: string
  ): Promise<void> {
    const updateData: any = {
      contractStatus: status,
      lastContractTry: new Date()
    };

    if (status === ContractStatus.SUCCESS && txHash) {
      updateData.contractTxHash = txHash;
      updateData.contractError = null;
      updateData.contractRetryCount = 0;
    } else if (status === ContractStatus.FAILED || status === ContractStatus.RETRY) {
      updateData.contractError = error;
      updateData.contractRetryCount = { increment: 1 };
    } else if (status === ContractStatus.PROCESSING) {
      updateData.contractError = null;
    }

    await prisma.user.update({
      where: { address: address.toLowerCase() },
      data: updateData
    });
  }

  /**
   * 获取用户资料
   */
  static async getUser(address: string): Promise<UserWithImages | null> {
    return await prisma.user.findUnique({
      where: { address: address.toLowerCase() },
      include: { images: { orderBy: { order: 'asc' } } }
    });
  }

  /**
   * 获取心动广场用户列表 - 只返回合约注册成功的用户
   * 解决 isActive 不准确的问题
   */
  static async getActiveUsers(params: {
    page?: number;
    limit?: number;
    keyword?: string;
    minTip?: string;
  } = {}): Promise<{
    users: UserWithImages[];
    total: number;
    hasMore: boolean;
  }> {
    const { page = 1, limit = 20, keyword, minTip } = params;
    const skip = (page - 1) * limit;

    // 构建查询条件
    const where: any = {
      // 🔑 关键：只显示合约注册成功的用户
      contractStatus: ContractStatus.SUCCESS
    };

    if (keyword) {
      where.OR = [
        { displayName: { contains: keyword, mode: 'insensitive' } },
        { tagline: { contains: keyword, mode: 'insensitive' } },
        { bio: { contains: keyword, mode: 'insensitive' } }
      ];
    }

    if (minTip) {
      where.minTip = { gte: minTip };
    }

    // 并行查询用户和总数
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: { images: { orderBy: { order: 'asc' } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.user.count({ where })
    ]);

    return {
      users,
      total,
      hasMore: total > skip + users.length
    };
  }

  /**
   * 获取需要重试合约注册的用户
   */
  static async getUsersForContractRetry(): Promise<User[]> {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    return await prisma.user.findMany({
      where: {
        OR: [
          { contractStatus: ContractStatus.PENDING },
          {
            contractStatus: ContractStatus.RETRY,
            lastContractTry: { lt: fiveMinutesAgo }
          },
          {
            contractStatus: ContractStatus.FAILED,
            contractRetryCount: { lt: 3 }, // 最多重试3次
            lastContractTry: { lt: fiveMinutesAgo }
          }
        ]
      },
      orderBy: { createdAt: 'asc' }
    });
  }

  /**
   * 获取系统统计
   */
  static async getSystemStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    successRate: number;
  }> {
    const [total, statusCounts] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({
        by: ['contractStatus'],
        _count: true
      })
    ]);

    const byStatus: Record<string, number> = {};
    let successCount = 0;

    statusCounts.forEach(item => {
      byStatus[item.contractStatus] = item._count;
      if (item.contractStatus === ContractStatus.SUCCESS) {
        successCount = item._count;
      }
    });

    return {
      total,
      byStatus,
      successRate: total > 0 ? (successCount / total) * 100 : 0
    };
  }

  /**
   * 更新用户最后活跃时间
   */
  static async updateLastSeen(address: string): Promise<void> {
    await prisma.user.update({
      where: { address: address.toLowerCase() },
      data: { lastSeen: new Date() }
    });
  }

  /**
   * 检查用户是否存在且合约注册成功
   */
  static async isUserContractReady(address: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
      where: { address: address.toLowerCase() },
      select: { contractStatus: true }
    });

    return user?.contractStatus === ContractStatus.SUCCESS;
  }
}
