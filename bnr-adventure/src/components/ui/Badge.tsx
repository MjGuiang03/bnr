import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'forest' | 'sand' | 'moss' | 'clay';
}

export function Badge({ className = '', variant = 'default', ...props }: BadgeProps) {
  const variants: Record<string, string> = {
    default: 'bg-[#f4f0e6] text-[#183a2b] border border-[#183a2b]/15',
    success: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-100 text-amber-800 border border-amber-200',
    danger: 'bg-rose-100 text-rose-800 border border-rose-200',
    forest: 'bg-[#183a2b] text-white',
    sand: 'bg-[#f4f0e6] text-[#183a2b]',
    moss: 'bg-[#d7dfc8] text-[#183a2b]',
    clay: 'bg-[#c56a43] text-white',
  };

  return (
    <div
      className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-manrope font-bold uppercase tracking-wider ${variants[variant] || variants.default} ${className}`}
      {...props}
    />
  );
}
