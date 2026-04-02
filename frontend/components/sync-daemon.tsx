'use client';

import { useEffect, useState, useRef } from 'react';

/**
 * 同步守护进程组件
 * 
 * 这个组件会在后台持续调用同步 API,实现类似 daemon 的效果
 * 
 * 工作原理:
 * 1. 组件挂载后开始同步循环
 * 2. 每次调用 /api/sync/daemon
 * 3. 等待响应后,延迟一段时间再次调用
 * 4. 如果有更多数据需要同步,立即调用;否则等待较长时间
 */
export function SyncDaemon() {
  const [isRunning, setIsRunning] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [stats, setStats] = useState({
    profileUpdated: 0,
    likePaid: 0,
    matched: 0,
    totalSyncs: 0
  });
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 同步函数
  const sync = async () => {
    try {
      abortControllerRef.current = new AbortController();
      
      const response = await fetch('/api/sync/daemon', {
        method: 'POST',
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`同步失败: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setLastSync(new Date());
        setStats(prev => ({
          profileUpdated: prev.profileUpdated + data.results.profileUpdated,
          likePaid: prev.likePaid + data.results.likePaid,
          matched: prev.matched + data.results.matched,
          totalSyncs: prev.totalSyncs + 1
        }));
        setError(null);

        // 如果还有更多数据,立即继续同步;否则等待 30 秒
        const delay = data.results.hasMore ? 1000 : 30000;
        
        if (isRunning) {
          timeoutRef.current = setTimeout(() => {
            sync();
          }, delay);
        }
      } else {
        throw new Error(data.error || '同步失败');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        console.log('[SyncDaemon] 同步已取消');
        return;
      }
      
      const errorMsg = err instanceof Error ? err.message : '未知错误';
      console.error('[SyncDaemon] 同步错误:', errorMsg);
      setError(errorMsg);

      // 出错后等待 60 秒再重试
      if (isRunning) {
        timeoutRef.current = setTimeout(() => {
          sync();
        }, 60000);
      }
    }
  };

  // 启动同步
  const start = () => {
    setIsRunning(true);
    sync();
  };

  // 停止同步
  const stop = () => {
    setIsRunning(false);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  // 组件挂载时自动启动
  useEffect(() => {
    // 延迟 5 秒启动,避免页面加载时的性能影响
    const startTimeout = setTimeout(() => {
      start();
    }, 5000);

    return () => {
      clearTimeout(startTimeout);
      stop();
    };
  }, []);

  // 开发环境下显示同步状态
  if (process.env.NODE_ENV === 'development') {
    return (
      <div className="fixed bottom-4 right-4 bg-black/80 text-white p-4 rounded-lg text-xs font-mono z-50 max-w-xs">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold">🔄 Sync Daemon</span>
          <div className="flex gap-2">
            {!isRunning ? (
              <button
                onClick={start}
                className="px-2 py-1 bg-green-600 hover:bg-green-700 rounded"
              >
                启动
              </button>
            ) : (
              <button
                onClick={stop}
                className="px-2 py-1 bg-red-600 hover:bg-red-700 rounded"
              >
                停止
              </button>
            )}
          </div>
        </div>
        
        <div className="space-y-1">
          <div className="flex justify-between">
            <span>状态:</span>
            <span className={isRunning ? 'text-green-400' : 'text-red-400'}>
              {isRunning ? '运行中' : '已停止'}
            </span>
          </div>
          
          {lastSync && (
            <div className="flex justify-between">
              <span>上次同步:</span>
              <span className="text-blue-400">
                {lastSync.toLocaleTimeString()}
              </span>
            </div>
          )}
          
          <div className="border-t border-white/20 my-2"></div>
          
          <div className="flex justify-between">
            <span>Profile:</span>
            <span className="text-yellow-400">{stats.profileUpdated}</span>
          </div>
          
          <div className="flex justify-between">
            <span>Like:</span>
            <span className="text-yellow-400">{stats.likePaid}</span>
          </div>
          
          <div className="flex justify-between">
            <span>Match:</span>
            <span className="text-yellow-400">{stats.matched}</span>
          </div>
          
          <div className="flex justify-between">
            <span>总同步次数:</span>
            <span className="text-yellow-400">{stats.totalSyncs}</span>
          </div>
          
          {error && (
            <>
              <div className="border-t border-white/20 my-2"></div>
              <div className="text-red-400 text-xs break-words">
                错误: {error}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // 生产环境下不显示 UI,静默运行
  return null;
}

