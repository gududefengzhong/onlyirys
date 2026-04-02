'use client';

import { AlertTriangle, Info, Zap } from "lucide-react";

export function DevelopmentNotice() {
  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm">
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <Zap className="h-5 w-5 text-amber-500" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-medium text-amber-200">
              开发模式
            </h3>
            <p className="mt-1 text-xs text-amber-300/80">
              当前为 MVP 开发版本，部分功能需要连接真实的 Irys 测试网才能使用。
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs text-amber-400">
              <Info className="h-3 w-3" />
              <span>UI 展示和钱包连接功能正常</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApiErrorFallback({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <AlertTriangle className="h-5 w-5 text-red-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-red-200">
            API 连接错误
          </h3>
          <p className="mt-1 text-xs text-red-300/80">
            {error}
          </p>
          <p className="mt-1 text-xs text-red-400/60">
            这通常是因为合约地址未配置或网络连接问题。在开发环境中，这是正常现象。
          </p>
          {retry && (
            <button
              onClick={retry}
              className="mt-2 text-xs text-red-300 hover:text-red-200 underline"
            >
              重试
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
