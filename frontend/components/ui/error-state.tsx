'use client';

import { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import classNames from "classnames";

interface ErrorStateProps {
  title?: string;
  message: string;
  action?: ReactNode;
  onRetry?: () => void;
  className?: string;
  variant?: 'default' | 'inline';
}

export function ErrorState({ 
  title = "出现错误",
  message, 
  action, 
  onRetry,
  className,
  variant = 'default'
}: ErrorStateProps) {
  const isInline = variant === 'inline';

  return (
    <div className={classNames(
      "flex flex-col items-center justify-center gap-4 text-center",
      !isInline && "rounded-3xl border border-red-500/20 bg-red-500/5 p-8",
      isInline && "p-4",
      className
    )}>
      <div className="text-red-400">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-medium text-white">{title}</h3>
        <p className="text-sm text-white/70 max-w-md">{message}</p>
      </div>
      <div className="flex items-center gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-white transition hover:border-white/40 hover:bg-white/5"
          >
            <RefreshCw className="h-4 w-4" />
            重试
          </button>
        )}
        {action}
      </div>
    </div>
  );
}
