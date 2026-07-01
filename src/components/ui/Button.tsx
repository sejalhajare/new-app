import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/helpers';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:  'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?:     'sm' | 'md' | 'lg' | 'icon';
  loading?:  boolean;
  icon?:     React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, icon, iconRight, children, disabled, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

    const variants = {
      primary:   'bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white shadow-pink hover:shadow-glow hover:-translate-y-0.5 active:translate-y-0 rounded-2xl focus:ring-pink-300',
      secondary: 'bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 text-pink-600 dark:text-pink-300 border border-pink-200/50 dark:border-pink-500/20 shadow-soft hover:-translate-y-0.5 rounded-2xl focus:ring-pink-300',
      ghost:     'hover:bg-pink-50 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 rounded-xl focus:ring-pink-300',
      danger:    'bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 text-white shadow-sm hover:-translate-y-0.5 rounded-2xl focus:ring-red-300',
      outline:   'border-2 border-pink-300 dark:border-pink-600 text-pink-600 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-900/20 rounded-2xl focus:ring-pink-300',
    };

    const sizes = {
      sm:   'px-4 py-2 text-sm',
      md:   'px-6 py-3 text-sm',
      lg:   'px-8 py-4 text-base',
      icon: 'p-2.5',
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.97 }}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...(props as any)}
      >
        {loading ? (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : icon}
        {children}
        {iconRight}
      </motion.button>
    );
  }
);
Button.displayName = 'Button';
