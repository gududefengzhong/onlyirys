/**
 * Irys GraphQL 查询工具
 * 用于查询用户上传的数据
 */

const IRYS_GRAPHQL_URL = process.env.NEXT_PUBLIC_IRYS_GRAPHQL_URL || 'https://uploader.irys.xyz/graphql';

export interface IrysTransaction {
  id: string;
  address: string;
  timestamp: number;
  tags: Array<{
    name: string;
    value: string;
  }>;
}

export interface QueryOptions {
  userAddress?: string;
  appName?: string;
  dataType?: string;
  limit?: number;
  offset?: number;
}

/**
 * 查询用户的 Irys 交易
 */
export async function queryUserTransactions(options: QueryOptions): Promise<IrysTransaction[]> {
  const {
    userAddress,
    appName = 'iSwipe',
    dataType,
    limit = 10,
    offset = 0
  } = options;

  // 构建 GraphQL 查询
  const query = `
    query GetTransactions($tags: [TagFilter!], $limit: Int, $offset: Int) {
      transactions(
        tags: $tags
        first: $limit
        after: "${offset > 0 ? btoa(`arrayconnection:${offset - 1}`) : ''}"
        order: DESC
      ) {
        edges {
          node {
            id
            address
            timestamp
            tags {
              name
              value
            }
          }
        }
      }
    }
  `;

  // 构建标签过滤器
  const tags: Array<{ name: string; values: string[] }> = [
    { name: "App-Name", values: [appName] }
  ];

  if (userAddress) {
    tags.push({ name: "User-Address", values: [userAddress.toLowerCase()] });
  }

  if (dataType) {
    tags.push({ name: "Data-Type", values: [dataType] });
  }

  const variables = {
    tags,
    limit,
    offset
  };

  try {
    const response = await fetch(IRYS_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables
      })
    });

    if (!response.ok) {
      throw new Error(`GraphQL query failed: ${response.status}`);
    }

    const result = await response.json();
    
    if (result.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
    }

    return result.data.transactions.edges.map((edge: any) => ({
      id: edge.node.id,
      address: edge.node.address,
      timestamp: edge.node.timestamp,
      tags: edge.node.tags
    }));
  } catch (error) {
    console.error('Irys GraphQL query failed:', error);
    return [];
  }
}

/**
 * 获取用户最新的个人资料
 */
export async function getUserLatestProfile(userAddress: string): Promise<string | null> {
  const transactions = await queryUserTransactions({
    userAddress,
    dataType: 'profile',
    limit: 1
  });

  return transactions.length > 0 ? transactions[0].id : null;
}

/**
 * 获取用户的所有图片
 */
export async function getUserImages(userAddress: string, limit = 20): Promise<IrysTransaction[]> {
  return queryUserTransactions({
    userAddress,
    dataType: 'profile-image',
    limit
  });
}

/**
 * 检查数据是否已删除
 */
export async function isProfileDeleted(profileId: string, userAddress: string): Promise<boolean> {
  const deleteMarkers = await queryUserTransactions({
    userAddress,
    dataType: 'profile-delete',
    limit: 10
  });

  return deleteMarkers.some(tx => {
    const targetTag = tx.tags.find(tag => tag.name === 'Target-Profile');
    return targetTag?.value === profileId;
  });
}

/**
 * 获取用户的个人资料历史版本
 */
export async function getProfileHistory(userAddress: string, limit = 5): Promise<IrysTransaction[]> {
  return queryUserTransactions({
    userAddress,
    dataType: 'profile',
    limit
  });
}

/**
 * 简化的查询接口 - 获取用户完整资料
 */
export async function getUserCompleteProfile(userAddress: string) {
  try {
    // 从数据库获取用户资料，而不是从 Irys 查询
    const { prisma } = await import('./database');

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

    if (!user || !user.profileId) {
      console.log(`[getUserCompleteProfile] 用户 ${userAddress} 没有资料或 profileId`);
      return null;
    }

    // 如果有 profileId，尝试从 Irys 获取详细数据
    try {
      const profileResponse = await fetch(`https://gateway.irys.xyz/${user.profileId}`);
      if (!profileResponse.ok) {
        console.log(`[getUserCompleteProfile] Irys 资料 ${user.profileId} 不可访问`);
        return null;
      }

      const profileData = await profileResponse.json();

      return {
        profileId: user.profileId,
        data: profileData,
        images: user.images.map(img => ({
          id: img.irysId,
          url: img.url,
          timestamp: Date.now(),
          tags: []
        }))
      };
    } catch (irysError) {
      console.error(`[getUserCompleteProfile] Irys 访问失败:`, irysError);
      return null;
    }
  } catch (error) {
    console.error('Failed to get user complete profile:', error);
    return null;
  }
}

/**
 * 批量获取多个用户的最新资料 ID
 */
export async function getBatchUserProfiles(userAddresses: string[]): Promise<Record<string, string | null>> {
  const result: Record<string, string | null> = {};

  // 为了避免 GraphQL 查询过于复杂，我们逐个查询
  // 在生产环境中，可以考虑优化为批量查询
  for (const address of userAddresses) {
    try {
      const profileId = await getUserLatestProfile(address);
      result[address.toLowerCase()] = profileId;
    } catch (error) {
      console.error(`Failed to get profile for ${address}:`, error);
      result[address.toLowerCase()] = null;
    }
  }

  return result;
}
