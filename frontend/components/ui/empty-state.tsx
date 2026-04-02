'use client';

import { ReactNode } from "react";
import classNames from "classnames";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  variant?: 'default' | 'dashed';
}

export function EmptyState({ 
  icon, 
  title, 
  description, 
  action, 
  className,
  variant = 'default'
}: EmptyStateProps) {
  const borderClass = variant === 'dashed' 
    ? 'border-dashed border-white/20' 
    : 'border-white/10';

  return (
    <div className={classNames(
      "flex flex-col items-center justify-center gap-4 rounded-3xl border bg-black/20 p-12 text-center",
      borderClass,
      className
    )}>
      {icon && (
        <div className="text-primary-400">
          {icon}
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-lg font-medium text-white">{title}</h3>
        {description && (
          <p className="text-sm text-white/60 max-w-md">{description}</p>
        )}
      </div>
      {action && (
        <div className="mt-2">
          {action}
        </div>
      )}
    </div>
  );
}
