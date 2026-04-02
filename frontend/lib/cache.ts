/**
 * 缓存管理工具
 * 支持内存缓存和可选的 Vercel KV 缓存
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  blockNumber: bigint;
}

interface CacheOptions {
  ttl?: number; // 缓存时间（毫秒）
  maxEntries?: number; // 最大缓存条目数
}

class MemoryCache {
  private cache = new Map<string, CacheEntry<any>>();
  private readonly maxEntries: number;
  private readonly defaultTTL: number;

  constructor(options: CacheOptions = {}) {
    this.maxEntries = options.maxEntries || 100;
    this.defaultTTL = options.ttl || 5 * 60 * 1000; // 5分钟默认
  }

  set<T>(key: string, data: T, blockNumber: bigint, ttl?: number): void {
    // 如果缓存已满，删除最旧的条目
    if (this.cache.size >= this.maxEntries) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      blockNumber
    });
  }

  get<T>(key: string, ttl?: number): CacheEntry<T> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const maxAge = ttl || this.defaultTTL;
    if (Date.now() - entry.timestamp > maxAge) {
      this.cache.delete(key);
      return null;
    }

    return entry as CacheEntry<T>;
  }

  has(key: string, ttl?: number): boolean {
    return this.get(key, ttl) !== null;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  // 获取缓存的最新区块号
  getLatestBlockNumber(keyPrefix: string): bigint | null {
    let latest: bigint | null = null;
    
    for (const [key, entry] of this.cache.entries()) {
      if (key.startsWith(keyPrefix)) {
        if (latest === null || entry.blockNumber > latest) {
          latest = entry.blockNumber;
        }
      }
    }
    
    return latest;
  }
}

// 全局内存缓存实例
const memoryCache = new MemoryCache({
  ttl: 5 * 60 * 1000, // 5分钟
  maxEntries: 50
});

// Vercel KV 缓存接口（可选）
interface VercelKVCache {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, options?: { ttl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

let kvCache: VercelKVCache | null = null;

// 尝试初始化 Vercel KV
async function initKVCache(): Promise<VercelKVCache | null> {
  if (kvCache !== null) return kvCache;

  try {
    // 检查环境变量是否配置
    if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
      console.log('[Cache] KV environment variables not configured, using memory cache only');
      return null;
    }

    // 动态导入 @vercel/kv
    const { kv } = await import('@vercel/kv');

    // 测试连接
    await kv.get('test-connection');

    kvCache = kv as unknown as VercelKVCache;
    console.log('[Cache] Vercel KV initialized successfully');
    return kvCache;
  } catch (error) {
    console.log('[Cache] Vercel KV not available, using memory cache only:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

// 统一缓存接口
export class CacheManager {
  private static instance: CacheManager;
  private kv: VercelKVCache | null = null;
  private initialized = false;

  private constructor() {}

  static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  private async init(): Promise<void> {
    if (this.initialized) return;
    this.kv = await initKVCache();
    this.initialized = true;
  }

  async get<T>(key: string, ttl?: number): Promise<CacheEntry<T> | null> {
    await this.init();

    // 先尝试内存缓存
    const memoryResult = memoryCache.get<T>(key, ttl);
    if (memoryResult) {
      return memoryResult;
    }

    // 如果有 KV 缓存，尝试从 KV 获取
    if (this.kv) {
      try {
        const kvResult = await this.kv.get<CacheEntry<T>>(key);
        if (kvResult) {
          const maxAge = ttl || 5 * 60 * 1000;
          if (Date.now() - kvResult.timestamp <= maxAge) {
            // 将 KV 结果同步到内存缓存
            memoryCache.set(key, kvResult.data, kvResult.blockNumber, ttl);
            return kvResult;
          } else {
            // KV 缓存过期，删除
            await this.kv.delete(key);
          }
        }
      } catch (error) {
        console.warn('[Cache] KV cache read error:', error);
      }
    }

    return null;
  }

  async set<T>(key: string, data: T, blockNumber: bigint, ttl?: number): Promise<void> {
    await this.init();

    // 设置内存缓存
    memoryCache.set(key, data, blockNumber, ttl);

    // 如果有 KV 缓存，也设置 KV
    if (this.kv) {
      try {
        const entry: CacheEntry<T> = {
          data,
          timestamp: Date.now(),
          blockNumber
        };
        await this.kv.set(key, entry, { ttl: Math.floor((ttl || 5 * 60 * 1000) / 1000) });
      } catch (error) {
        console.warn('[Cache] KV cache write error:', error);
      }
    }
  }

  async has(key: string, ttl?: number): Promise<boolean> {
    const result = await this.get(key, ttl);
    return result !== null;
  }

  async delete(key: string): Promise<void> {
    await this.init();
    
    memoryCache.delete(key);
    
    if (this.kv) {
      try {
        await this.kv.delete(key);
      } catch (error) {
        console.warn('[Cache] KV cache delete error:', error);
      }
    }
  }

  getLatestBlockNumber(keyPrefix: string): bigint | null {
    return memoryCache.getLatestBlockNumber(keyPrefix);
  }

  // 获取缓存统计信息
  getStats() {
    return {
      memorySize: memoryCache.size(),
      hasKV: this.kv !== null
    };
  }
}

export const cacheManager = CacheManager.getInstance();
