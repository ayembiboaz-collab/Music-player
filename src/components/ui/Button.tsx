import React from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'subtle' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'glass', size = 'md', type = 'button', ...props }, ref) => {
    const variantClasses = {
      primary:
        'bg-accent text-white shadow-md shadow-accent/25 hover:brightness-110 active:scale-[0.98] border border-white/25',
      glass:
        'liquid-glass-pill text-slate-800 dark:text-slate-100 hover:bg-white/90 dark:hover:bg-slate-800/85 active:scale-[0.98]',
      subtle:
        'bg-slate-900/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/15 active:scale-[0.98] border border-transparent',
      danger:
        'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25 hover:bg-rose-500 hover:text-white active:scale-[0.98]',
      ghost:
        'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/10 active:scale-[0.98]',
    }[variant];

    const sizeClasses = {
      sm: 'h-8 px-3.5 text-xs rounded-full gap-1.5',
      md: 'h-10 px-4 text-sm rounded-full gap-2',
      lg: 'h-11 px-5 text-sm rounded-full gap-2.5',
      icon: 'h-9 w-9 rounded-full justify-center p-0',
    }[size];

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-45 disabled:pointer-events-none select-none',
          variantClasses,
          sizeClasses,
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';
