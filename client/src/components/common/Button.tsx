import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}) => {
  const variants = {
    primary: 'bg-olive text-white hover:bg-olive/90 shadow-sm',
    secondary: 'bg-beige text-ink hover:bg-wood/30',
    outline: 'border border-wood/40 bg-transparent text-ink hover:bg-beige/40',
    ghost: 'bg-transparent text-brown hover:bg-beige/40',
    danger: 'bg-[#9E4435] text-white hover:bg-[#87382B]',
  };

  const sizes = {
    sm: 'h-9 px-3.5 text-xs rounded-lg',
    md: 'h-10 px-5 text-sm rounded-xl',
    lg: 'h-12 px-7 text-sm font-medium rounded-full',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-olive/30 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
};
