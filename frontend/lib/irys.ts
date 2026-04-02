import {
  createIrysWebSDK,
  IrysWebSDK,
  IrysConfig,
  SupportedToken,
  UploadOptions as IrysUploadOptions,
  UploadResult,
  IrysError,
  InsufficientFundsError
} from './irys-toolkit';

// 扩展 Window 接口以包含 ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

export const IRYS_SIZE_LIMIT = 100 * 1024; // 100 KB 默认压缩目标

// 兼容性接口
interface UploadOptions {
  tags?: Array<{ name: string; value: string }>;
  contentType?: string;
}

export interface UploadReceipt {
  id: string;
  size: number;
  priceAtomic: bigint;
  priceFormatted: string;
}

export interface IrysUploaderClient {
  upload: (data: Uint8Array, options?: UploadOptions) => Promise<UploadReceipt>;
  estimateCost: (byteSize: number) => Promise<UploadReceipt>;
  formatAtomic: (value: bigint) => string;
  token: string;
}

// 导出新的类型和错误
export { IrysError, InsufficientFundsError, type SupportedToken };

// 全局 Irys 实例
let irysInstance: IrysWebSDK | null = null;

/**
 * 清除 Irys 实例缓存（用于错误恢复）
 */
export function clearIrysCache() {
  console.log('[Irys] 清除实例缓存');
  irysInstance = null;
}

function ensureWithinLimit(bytes: number) {
  if (bytes > IRYS_SIZE_LIMIT) {
    throw new Error(`单次上传内容超过 100KB（实际 ${Math.ceil(bytes / 1024)}KB），请拆分后再试`);
  }
}

function normalizeAtomic(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.trunc(value));
  const asString = value?.toString();
  if (!asString) {
    throw new Error("无法解析 Irys 费用");
  }
  return BigInt(asString);
}

/**
 * 获取或创建 Irys 实例
 */
export async function getIrys(token: SupportedToken = 'ethereum'): Promise<IrysWebSDK> {
  if (irysInstance) {
    return irysInstance;
  }

  if (typeof window === 'undefined') {
    throw new IrysError('Irys Web SDK can only be used in browser environment');
  }

  if (!window.ethereum) {
    throw new IrysError('No Ethereum wallet found. Please install MetaMask or another Web3 wallet.');
  }

  try {
    const config: IrysConfig = {
      token,
      network: 'devnet' as const,
      wallet: window.ethereum
    };

    const irys = createIrysWebSDK(config);
    await irys.initialize();

    irysInstance = irys;
    return irys;
  } catch (error) {
    console.error('Failed to initialize Irys:', error);
    throw error;
  }
}

/**
 * 重置 Irys 实例（用于切换钱包或网络）
 */
export function resetIrys(): void {
  irysInstance = null;
}

/**
 * 创建兼容的 Irys 上传客户端（向后兼容）
 */
export async function createIrysUploader(): Promise<IrysUploaderClient> {
  const token = (process.env.NEXT_PUBLIC_IRYS_UPLOAD_TOKEN || "ethereum") as SupportedToken;
  const irys = await getIrys(token);

  const formatAtomic = (amount: bigint) => {
    // 简单的格式化，假设是 MATIC (18 decimals)
    const divisor = BigInt(10 ** 18);
    const whole = amount / divisor;
    const fraction = amount % divisor;
    return `${whole}.${fraction.toString().padStart(18, '0').replace(/0+$/, '') || '0'}`;
  };

  const coreUpload = async (data: Uint8Array, options?: UploadOptions) => {
    ensureWithinLimit(data.byteLength);

    // 转换选项格式
    const irysOptions: IrysUploadOptions = {
      tags: options?.tags || []
    };

    // 如果有 contentType，添加到 tags
    if (options?.contentType) {
      irysOptions.tags = [
        { name: 'Content-Type', value: options.contentType },
        ...(irysOptions.tags || [])
      ];
    }

    try {
      // 详细调试 data 对象
      console.log(`[Irys Upload] 数据对象调试:`, {
        'data': data,
        'data.byteLength': data.byteLength,
        'data.length': (data as any).length,
        'typeof data.byteLength': typeof data.byteLength,
        'data instanceof Uint8Array': data instanceof Uint8Array,
        'data instanceof ArrayBuffer': data instanceof ArrayBuffer,
        'data.constructor.name': data.constructor.name
      });

      // 获取数据大小 - 这里 data 应该是 Uint8Array
      const byteSize = data.length;

      // 验证数据类型
      if (!(data instanceof Uint8Array)) {
        throw new Error(`期望 Uint8Array 类型，但收到: ${typeof data}, constructor: ${(data as any).constructor?.name}`);
      }

      console.log(`[Irys Upload] 准备上传 ${byteSize} 字节的数据`);

      // 验证 byteSize 有效性
      if (isNaN(byteSize) || byteSize <= 0) {
        throw new Error(`无效的数据大小: ${byteSize}, 数据类型: ${typeof data}`);
      }

      const price = await irys.getPrice(byteSize);
      console.log(`[Irys Upload] 获取价格成功: ${price}`);

      const priceAtomic = BigInt(Math.floor(parseFloat(price) * 10 ** 18));

      const result = await irys.upload(data, irysOptions);
      console.log(`[Irys Upload] 上传成功: ${result.id}`);

      return {
        id: result.id,
        size: byteSize,
        priceAtomic,
        priceFormatted: formatAtomic(priceAtomic)
      };
    } catch (error: any) {
      console.error('[Irys Upload] 上传失败:', error);

      // 如果是签名错误或 400 错误，尝试重新获取 Irys 实例
      if (error.message?.includes('Invalid signature') ||
          error.message?.includes('400') ||
          error.status === 400) {
        console.log('[Irys Upload] 检测到签名错误，尝试重新获取 Irys 实例...');
        try {
          // 清除缓存的实例，强制重新初始化
          irysInstance = null;
          const newIrys = await getIrys();
          console.log('[Irys Upload] 重新获取 Irys 成功，重试上传...');

          const result = await newIrys.upload(data, irysOptions);
          console.log(`[Irys Upload] 重试上传成功: ${result.id}`);

          return {
            id: result.id,
            size: Math.floor(data.byteLength),
            priceAtomic: BigInt(Math.floor(parseFloat(await newIrys.getPrice(Math.floor(data.byteLength))) * 10 ** 18)),
            priceFormatted: formatAtomic(BigInt(Math.floor(parseFloat(await newIrys.getPrice(Math.floor(data.byteLength))) * 10 ** 18)))
          };
        } catch (retryError) {
          console.error('[Irys Upload] 重试上传失败:', retryError);
          throw new Error(`上传失败，重试后仍然失败: ${retryError instanceof Error ? retryError.message : retryError}`);
        }
      }

      if (error instanceof InsufficientFundsError) {
        throw new Error(`余额不足：需要 ${error.message}`);
      }

      // 提供更详细的错误信息
      if (error instanceof Error) {
        if (error.message.includes('Size must be an integer')) {
          throw new Error(`文件大小参数错误，请重试`);
        }
        if (error.message.includes('400')) {
          throw new Error(`上传参数错误，请检查网络连接或重试`);
        }
        if (error.message.includes('Invalid signature')) {
          throw new Error(`签名验证失败，请重新连接钱包后重试`);
        }
      }

      throw error;
    }
  };

  return {
    token,
    formatAtomic,
    upload: coreUpload,
    estimateCost: async (byteSize: number) => {
      // 确保 byteSize 是整数
      const size = Math.floor(byteSize);
      ensureWithinLimit(size);
      try {
        const price = await irys.getPrice(size);
        const priceAtomic = BigInt(Math.floor(parseFloat(price) * 10 ** 18));

        return {
          id: "",
          size,
          priceAtomic,
          priceFormatted: formatAtomic(priceAtomic)
        };
      } catch (error) {
        throw new Error(`获取价格失败: ${error}`);
      }
    }
  };
}

/**
 * 上传文件到 Irys
 */
export async function uploadFile(file: File, options?: { tags?: Array<{ name: string; value: string }> }): Promise<UploadResult> {
  const irys = await getIrys();
  return irys.uploadFile(file, options);
}

/**
 * 上传数据到 Irys
 */
export async function uploadData(data: string | Buffer | Uint8Array, options?: IrysUploadOptions): Promise<UploadResult> {
  const irys = await getIrys();
  return irys.upload(data, options);
}

/**
 * 获取账户余额
 */
export async function getBalance(): Promise<string> {
  const irys = await getIrys();
  return irys.getBalance();
}

/**
 * 充值账户
 */
export async function fundAccount(amount: string | number): Promise<any> {
  const irys = await getIrys();
  return irys.fund(amount);
}

/**
 * 获取上传价格
 */
export async function getUploadPrice(bytes: number): Promise<string> {
  const irys = await getIrys();
  return irys.getPrice(bytes);
}

/**
 * 获取用户 Like 历史 (使用 GraphQL + Tag 查询)
 */
export async function getUserLikeHistory(userAddress: string, limit = 50): Promise<any[]> {
  const irys = await getIrys();
  return await irys.getLikeHistory({
    userAddress,
    dataType: 'like',
    limit
  });
}

/**
 * 获取聊天历史 (使用 GraphQL + Tag 查询)
 */
export async function getChatHistory(conversationId: string, limit = 50): Promise<any[]> {
  const irys = await getIrys();
  return await irys.getChatHistory({
    conversationId,
    dataType: 'message',
    limit
  });
}

/**
 * 获取用户资料历史
 */
export async function getProfileHistory(userAddress: string): Promise<any[]> {
  const irys = await getIrys();
  return await irys.getProfileHistory(userAddress);
}

/**
 * 获取匹配历史
 */
export async function getMatchHistory(userAddress: string): Promise<any[]> {
  const irys = await getIrys();
  return await irys.getMatchHistory(userAddress);
}

/**
 * 上传 Like 数据 (带标准 Tags)
 */
export async function uploadLikeData(likeData: {
  from: string;
  to: string;
  amount: string;
  timestamp: number;
  txHash?: string;
}): Promise<any> {
  const irys = await getIrys();
  const likeJson = JSON.stringify(likeData);
  const likeBytes = new TextEncoder().encode(likeJson);
  return await irys.upload(likeBytes, {
    tags: [
      { name: "Content-Type", value: "application/json" },
      { name: "App-Name", value: "iSwipe" },
      { name: "Data-Type", value: "like" },
      { name: "From", value: likeData.from },
      { name: "To", value: likeData.to },
      { name: "Amount", value: likeData.amount },
      { name: "Timestamp", value: likeData.timestamp.toString() },
      ...(likeData.txHash ? [{ name: "TX-Hash", value: likeData.txHash }] : [])
    ]
  });
}

/**
 * 上传聊天消息 (带标准 Tags)
 */
export async function uploadChatMessage(messageData: {
  content: string;
  from: string;
  to: string;
  conversationId: string;
  timestamp: number;
  messageType?: string;
}): Promise<any> {
  const irys = await getIrys();
  const messageJson = JSON.stringify(messageData);
  const messageBytes = new TextEncoder().encode(messageJson);
  return await irys.upload(messageBytes, {
    tags: [
      { name: "Content-Type", value: "application/json" },
      { name: "App-Name", value: "iSwipe" },
      { name: "Data-Type", value: "message" },
      { name: "From", value: messageData.from },
      { name: "To", value: messageData.to },
      { name: "Conversation-Id", value: messageData.conversationId },
      { name: "Timestamp", value: messageData.timestamp.toString() },
      { name: "Message-Type", value: messageData.messageType || "text" }
    ]
  });
}

/**
 * 上传用户资料 (带标准 Tags)
 */
export async function uploadUserProfile(profileData: {
  name: string;
  bio: string;
  avatar?: string;
  interests: string[];
  location?: string;
  userAddress: string;
  timestamp: number;
}): Promise<any> {
  const irys = await getIrys();
  const profileJson = JSON.stringify(profileData);
  const profileBytes = new TextEncoder().encode(profileJson);
  return await irys.upload(profileBytes, {
    tags: [
      { name: "Content-Type", value: "application/json" },
      { name: "App-Name", value: "iSwipe" },
      { name: "Data-Type", value: "profile" },
      { name: "User-Address", value: profileData.userAddress },
      { name: "Name", value: profileData.name },
      { name: "Timestamp", value: profileData.timestamp.toString() },
      ...(profileData.location ? [{ name: "Location", value: profileData.location }] : []),
      ...profileData.interests.map(interest => ({ name: "Interest", value: interest }))
    ]
  });
}
