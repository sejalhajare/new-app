import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/helpers';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  gradient?: boolean;
  noPadding?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children, className, hover, onClick, gradient, noPadding,
}) => {
  const base = cn(
    'glass-card rounded-3xl transition-all duration-200',
    noPadding ? '' : 'p-6',
    hover && 'cursor-pointer hover:shadow-pink hover:-translate-y-1',
    gradient && 'bg-gradient-to-br from-white/90 to-pink-50/60 dark:from-gray-900/60 dark:to-purple-900/20',
    className
  );

  if (onClick || hover) {
    return (
      <motion.div
        className={base}
        onClick={onClick}
        whileHover={hover ? { y: -4, boxShadow: '0 12px 40px rgba(244,114,182,0.2)' } : {}}
        whileTap={onClick ? { scale: 0.99 } : {}}
      >
        {children}
      </motion.div>
    );
  }

  return <div className={base}>{children}</div>;
};

// Stat Card variant
interface StatCardProps {
  title:    string;
  value:    string | number;
  subtitle?: string;
  icon:     React.ReactNode;
  color?:   string;
  trend?:   { value: number; positive: boolean };
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title, value, subtitle, icon, color = '#F48FB1', trend, className,
}) => (
  <motion.div
    className={cn('glass-card rounded-3xl p-5 hover:shadow-pink transition-all duration-200', className)}
    whileHover={{ y: -3 }}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
  >
    <div className="flex items-start justify-between mb-3">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-soft"
        style={{ background: `linear-gradient(135deg, ${color}dd, ${color}99)` }}
      >
        {icon}
      </div>
      {trend && (
        <span className={cn(
          'text-xs font-semibold px-2 py-1 rounded-full',
          trend.positive ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : 'text-red-500 bg-red-50 dark:bg-red-900/20'
        )}>
          {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}%
        </span>
      )}
    </div>
    <div className="text-2xl font-bold font-display text-gray-800 dark:text-gray-100 mb-0.5">
      {value}
    </div>
    <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</div>
    {subtitle && <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</div>}
  </motion.div>
);
