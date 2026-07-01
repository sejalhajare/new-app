import React from 'react';
import { cn } from '@/utils/helpers';

interface BadgeProps {
  children: React.ReactNode;
  color?:   string;
  variant?: 'default' | 'outline' | 'soft';
  size?:    'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children, color, variant = 'soft', size = 'sm', className,
}) => {
  const base = 'inline-flex items-center gap-1 font-semibold rounded-full';
  const sizes = { sm: 'px-2.5 py-0.5 text-xs', md: 'px-3 py-1 text-sm' };

  const style: React.CSSProperties = color ? {
    backgroundColor: variant === 'soft' ? `${color}20` : color,
    color:           variant === 'soft' ? color : 'white',
    borderColor:     variant === 'outline' ? color : undefined,
    borderWidth:     variant === 'outline' ? 1 : undefined,
  } : {};

  return (
    <span className={cn(base, sizes[size], !color && 'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-300', className)} style={style}>
      {children}
    </span>
  );
};

interface PriorityBadgeProps { priority: string; }

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority }) => {
  const colors: Record<string, string> = {
    low:    '#34d399',
    medium: '#fbbf24',
    high:   '#F48FB1',
    urgent: '#f87171',
  };
  return (
    <Badge color={colors[priority] || '#E0E0E0'} variant="soft">
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </Badge>
  );
};

interface AvatarProps {
  src?:     string;
  name?:    string;
  size?:    'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ src, name = '', size = 'md', className }) => {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base', xl: 'w-16 h-16 text-xl' };
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className={cn(
      sizes[size], 'rounded-full overflow-hidden flex items-center justify-center font-bold',
      !src && 'bg-gradient-to-br from-pink-300 to-lavender-400 text-white',
      className
    )}>
      {src ? <img src={src} alt={name} className="w-full h-full object-cover" /> : initials || '?'}
    </div>
  );
};

interface ProgressBarProps {
  value:    number; // 0-100
  color?:   string;
  height?:  'thin' | 'normal' | 'thick';
  showLabel?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value, color = '#F48FB1', height = 'normal', showLabel, className,
}) => {
  const heights = { thin: 'h-1', normal: 'h-2', thick: 'h-3' };

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          <span>Progress</span>
          <span>{Math.round(value)}%</span>
        </div>
      )}
      <div className={cn('w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden', heights[height])}>
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: `linear-gradient(90deg, ${color}bb, ${color})` }}
        />
      </div>
    </div>
  );
};

// Skeleton Loader
interface SkeletonProps {
  className?: string;
  lines?:     number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, lines = 1 }) => {
  if (lines > 1) {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className={cn('skeleton h-4 rounded-lg', i === lines - 1 && 'w-3/4', className)} />
        ))}
      </div>
    );
  }
  return <div className={cn('skeleton h-4 rounded-lg', className)} />;
};

// Empty State
interface EmptyStateProps {
  icon?:     React.ReactNode;
  title:     string;
  message?:  string;
  action?:   React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message, action }) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    {icon && (
      <div className="w-20 h-20 bg-gradient-to-br from-pink-100 to-lavender-100 dark:from-pink-900/30 dark:to-lavender-900/30 rounded-3xl flex items-center justify-center text-3xl mb-4 shadow-soft">
        {icon}
      </div>
    )}
    <h3 className="font-display font-bold text-gray-700 dark:text-gray-200 text-lg mb-2">{title}</h3>
    {message && <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-5">{message}</p>}
    {action}
  </div>
);

// Spinner
export const Spinner: React.FC<{ size?: 'sm' | 'md' | 'lg'; className?: string }> = ({
  size = 'md', className,
}) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className={cn('relative', sizes[size], className)}>
      <div className={cn('absolute inset-0 rounded-full border-4 border-pink-100 dark:border-pink-900/30')} />
      <div className={cn('absolute inset-0 rounded-full border-4 border-transparent border-t-pink-400 animate-spin')} />
    </div>
  );
};

// Loading Screen
export const LoadingScreen: React.FC = () => (
  <div className="min-h-screen gradient-bg flex items-center justify-center">
    <div className="text-center">
      <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-pink-300 to-lavender-400 rounded-3xl flex items-center justify-center shadow-pink animate-float">
        <span className="text-4xl">📚</span>
      </div>
      <h1 className="font-display font-bold text-2xl gradient-text mb-2">StudyFlow AI</h1>
      <Spinner className="mx-auto mt-4" />
    </div>
  </div>
);
