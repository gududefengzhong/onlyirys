'use client';

import { ReactNode } from "react";
import classNames from "classnames";

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'glass' | 'solid';
  padding?: 'sm' | 'md' | 'lg';
}

export function Card({ 
  children, 
  className, 
  variant = 'default',
  padding = 'md'
}: CardProps) {
  const variantClasses = {
    default: "border border-white/10 bg-white/5",
    glass: "border border-white/10 bg-white/5 backdrop-blur-sm",
    solid: "border border-white/10 bg-black/40"
  };

  const paddingClasses = {
    sm: "p-4",
    md: "p-6",
    lg: "p-8"
  };

  return (
    <div className={classNames(
      "rounded-3xl",
      variantClasses[variant],
      paddingClasses[padding],
      className
    )}>
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export function CardHeader({
  title,
  description,
  icon,
  action,
  className,
  children
}: CardHeaderProps) {
  // 如果提供了 children,直接渲染 children
  if (children) {
    return (
      <div className={classNames("mb-4", className)}>
        {children}
      </div>
    );
  }

  // 否则使用 title/description 模式
  return (
    <div className={classNames(
      "flex items-start justify-between gap-4",
      className
    )}>
      <div className="flex-1">
        {title && <h2 className="text-xl font-semibold text-white">{title}</h2>}
        {description && (
          <p className="mt-2 text-sm text-white/70">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        {action}
        {icon && (
          <div className="text-primary-300">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

// 添加缺失的 Card 子组件
interface CardTitleProps {
  children: ReactNode;
  className?: string;
}

export function CardTitle({ children, className }: CardTitleProps) {
  return (
    <h3 className={classNames(
      "text-lg font-semibold text-white",
      className
    )}>
      {children}
    </h3>
  );
}

interface CardDescriptionProps {
  children: ReactNode;
  className?: string;
}

export function CardDescription({ children, className }: CardDescriptionProps) {
  return (
    <p className={classNames(
      "text-sm text-white/70",
      className
    )}>
      {children}
    </p>
  );
}

interface CardContentProps {
  children: ReactNode;
  className?: string;
}

export function CardContent({ children, className }: CardContentProps) {
  return (
    <div className={classNames(
      "pt-4",
      className
    )}>
      {children}
    </div>
  );
}
