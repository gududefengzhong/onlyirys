/**
 * Irys Complete Toolkit for iSwipe
 * 基于官方 Web SDK 的完整 Irys 集成
 */

import { WebUploader } from "@irys/web-upload";
import { WebEthereum } from "@irys/web-upload-ethereum";
import { ethers } from "ethers";

// 扩展 Window 接口以包含 ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

// 支持的代币配置
export const SUPPORTED_TOKENS = {
  ethereum: {
    name: 'Ethereum',
    symbol: 'ETH',
    decimals: 18,
    type: 'EVM',
    packageName: '@irys/web-upload-ethereum'
  },
  matic: {
    name: 'Polygon',
    symbol: 'MATIC',
    decimals: 18,
    type: 'EVM',
    packageName: '@irys/web-upload-ethereum'
  },
  arbitrum: {
    name: 'Arbitrum',
    symbol: 'ETH',
    decimals: 18,
    type: 'EVM',
    packageName: '@irys/web-upload-ethereum'
  },
  'base-eth': {
    name: 'Base Ethereum',
    symbol: 'ETH',
    decimals: 18,
    type: 'EVM',
    packageName: '@irys/web-upload-ethereum'
  }
} as const;

export type SupportedToken = keyof typeof SUPPORTED_TOKENS;

// Irys 网络配置
export const IRYS_CONFIG = {
  devnet: {
    url: "https://node1.irys.xyz",
    gateway: "https://gateway.irys.xyz",
    graphql: "https://uploader.irys.xyz/graphql",
    rpc: "https://node1.irys.xyz",
    explorer: "https://devnet-explorer.irys.xyz"
  },
  testnet: {
    url: "https://node1.irys.xyz",
    gateway: "https://gateway.irys.xyz",
    graphql: "https://uploader.irys.xyz/graphql",
    rpc: "https://node1.irys.xyz",
    explorer: "https://testnet-explorer.irys.xyz"
  }
} as const;

// 错误类型
export class IrysError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'IrysError';
  }
}

export class InsufficientFundsError extends IrysError {
  constructor(message: string) {
    super(message, 'INSUFFICIENT_FUNDS');
    this.name = 'InsufficientFundsError';
  }
}

// 上传选项
export interface UploadOptions {
  tags?: Array<{ name: string; value: string }>;
}

// 上传结果
export interface UploadResult {
  id: string;
  timestamp: number;
  version: string;
  public: string;
  signature: string;
  deadlineHeight: number;
  block: number;
  validatorSignatures: any[];
  verify: () => Promise<boolean>;
}

// Irys 配置
export interface IrysConfig {
  token: SupportedToken;
  network: 'devnet';
  wallet: any;
}

// Irys Web SDK 接口
export interface IrysWebSDK {
  upload: (data: string | Buffer | Uint8Array, options?: UploadOptions) => Promise<UploadResult>;
  uploadFile: (file: File, options?: UploadOptions) => Promise<UploadResult>;
  getBalance: () => Promise<string>;
  fund: (amount: string | number) => Promise<any>;
  getPrice: (bytes: number) => Promise<string>;
  address: string;
  initialize: () => Promise<void>;

  // 添加 uploader 属性用于 manifest 生成
  uploader: {
    generateFolder: (options: { items: Map<string, string> }) => Promise<any>;
  };

  // GraphQL 查询方法
  getLikeHistory: (params: { userAddress: string; dataType: string; limit: number }) => Promise<any[]>;
  getChatHistory: (params: { conversationId: string; dataType: string; limit: number }) => Promise<any[]>;
  getProfileHistory: (userAddress: string) => Promise<any[]>;
  getMatchHistory: (userAddress: string) => Promise<any[]>;
}

/**
 * 创建 Irys Web SDK 实例
 */
export function createIrysWebSDK(config: IrysConfig): IrysWebSDK {
  let irys: any | null = null;

  return {
    async upload(data: string | Buffer | Uint8Array, options?: UploadOptions) {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }

      // Convert data to Buffer if needed
      let uploadData: Buffer;
      if (data instanceof Uint8Array) {
        uploadData = Buffer.from(data);
      } else if (typeof data === 'string') {
        uploadData = Buffer.from(data);
      } else {
        uploadData = data;
      }

      // Add tags if provided
      const tags = options?.tags || [];

      try {
        const result = await irys.upload(uploadData, { tags });
        return result;
      } catch (error: any) {
        console.error('[IrysSDK] Upload failed:', error);

        // 如果是签名错误，尝试重新初始化
        if (error.message?.includes('Invalid signature') || error.message?.includes('400')) {
          console.log('[IrysSDK] 检测到签名错误，尝试重新初始化...');
          try {
            await this.initialize();
            console.log('[IrysSDK] 重新初始化成功，重试上传...');
            const result = await irys.upload(uploadData, { tags });
            return result;
          } catch (retryError) {
            console.error('[IrysSDK] 重试上传失败:', retryError);
            throw new IrysError(`上传失败，重试后仍然失败: ${retryError}`);
          }
        }

        throw new IrysError(`上传失败: ${error.message || error}`);
      }
    },

    async uploadFile(file: File, options?: UploadOptions) {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }
      
      // Convert File to Buffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // Add file-specific tags
      const tags = [
        { name: 'Content-Type', value: file.type },
        { name: 'File-Name', value: file.name },
        { name: 'File-Size', value: file.size.toString() },
        ...(options?.tags || [])
      ];
      
      const result = await irys.upload(buffer, { tags });
      return result;
    },

    async getBalance() {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }
      const balance = await irys.getBalance();
      return balance.toString();
    },

    async fund(amount: string | number) {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }
      return await irys.fund(amount);
    },

    async getPrice(bytes: number) {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }
      const price = await irys.getPrice(bytes);
      return price.toString();
    },

    get address() {
      if (!irys) {
        throw new IrysError('Irys not initialized. Call initialize() first.');
      }
      return irys.address;
    },

    async initialize() {
      try {
        // 验证代币支持
        const tokenConfig = SUPPORTED_TOKENS[config.token];
        if (!tokenConfig) {
          throw new IrysError(`Unsupported token: ${config.token}`);
        }

        // 验证浏览器环境
        if (typeof window === 'undefined') {
          throw new IrysError('Irys Web SDK can only be used in browser environment');
        }

        if (!window.ethereum) {
          throw new IrysError('No Ethereum wallet found. Please install MetaMask or another Web3 wallet.');
        }

        // 使用官方 Web SDK 模式
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        irys = await WebUploader(WebEthereum).withProvider(provider);

        console.log('Irys initialized successfully with address:', irys.address);
      } catch (error) {
        console.error('Failed to initialize Irys:', error);
        throw new IrysError(`Failed to initialize Irys: ${error}`);
      }
    },

    // 添加 uploader 属性
    uploader: {
      async generateFolder(options: { items: Map<string, string> }) {
        if (!irys) {
          throw new IrysError('Irys not initialized. Call initialize() first.');
        }

        // 检查 irys 实例是否有 generateFolder 方法
        if (typeof irys.generateFolder === 'function') {
          return await irys.generateFolder(options);
        } else {
          // 手动创建 manifest 结构
          const manifest = {
            manifest: "arweave/paths",
            version: "0.1.0",
            index: {
              path: "metadata.json"
            },
            paths: {} as Record<string, { id: string }>
          };

          // 添加路径映射
          for (const [path, id] of options.items.entries()) {
            manifest.paths[path] = { id };
          }

          return manifest;
        }
      }
    },

    // GraphQL 查询方法 (简化版本)
    async getLikeHistory(params: { userAddress: string; dataType: string; limit: number }) {
      // 这里应该实现 GraphQL 查询
      // 暂时返回空数组
      return [];
    },

    async getChatHistory(params: { conversationId: string; dataType: string; limit: number }) {
      // 这里应该实现 GraphQL 查询
      // 暂时返回空数组
      return [];
    },

    async getProfileHistory(userAddress: string) {
      // 这里应该实现 GraphQL 查询
      // 暂时返回空数组
      return [];
    },

    async getMatchHistory(userAddress: string) {
      // 这里应该实现 GraphQL 查询
      // 暂时返回空数组
      return [];
    }
  };
}

/**
 * GraphQL 查询客户端 (简化版本)
 */
export class GraphQLClient {
  private endpoint: string;

  constructor(endpoint: string = IRYS_CONFIG.devnet.graphql) {
    this.endpoint = endpoint;
  }

  async query(query: string, variables?: any): Promise<any> {
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          variables,
        }),
      });

      if (!response.ok) {
        throw new Error(`GraphQL request failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.errors) {
        throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
      }

      return result.data;
    } catch (error) {
      console.error('GraphQL query failed:', error);
      throw new IrysError(`GraphQL query failed: ${error}`);
    }
  }
}

/**
 * 获取交易数据
 */
export async function getTransactionData(txId: string): Promise<any> {
  try {
    const response = await fetch(`${IRYS_CONFIG.devnet.gateway}/${txId}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch transaction data: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    throw new IrysError(`Failed to get transaction data: ${error}`);
  }
}

/**
 * 验证交易
 */
export async function verifyTransaction(txId: string): Promise<boolean> {
  try {
    const data = await getTransactionData(txId);
    return !!data;
  } catch (error) {
    console.error('Transaction verification failed:', error);
    return false;
  }
}
