'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';

interface CacheStats {
  memorySize: number;
  hasKV: boolean;
  latestBlock?: string;
  timestamp: number;
}

export function useCache() {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<CacheStats | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/cache');
      if (!response.ok) throw new Error('获取缓存状态失败');
      
      const data = await response.json();
      setStats(data);
      return data;
    } catch (error) {
      console.error('获取缓存状态失败:', error);
      toast.error('获取缓存状态失败');
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearCache = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/cache', { method: 'DELETE' });
      if (!response.ok) throw new Error('清除缓存失败');
      
      const data = await response.json();
      toast.success('缓存已清除');
      
      // 刷新状态
      await fetchStats();
      return data;
    } catch (error) {
      console.error('清除缓存失败:', error);
      toast.error('清除缓存失败');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [fetchStats]);

  return {
    stats,
    loading,
    fetchStats,
    clearCache
  };
}
