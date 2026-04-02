'use client';

import { ReactNode } from "react";
import classNames from "classnames";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={classNames(
        "w-full px-4 py-2 rounded-lg",
        "bg-white/5 border border-white/10",
        "text-white placeholder-white/50",
        "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
        "transition-all duration-200",
        className
      )}
      {...props}
    />
  );
}

