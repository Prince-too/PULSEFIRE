import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'cyan' | 'pink' | 'amber' | 'emerald' | 'slate';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'cyan',
  size = 'md',
}) => {
  const variantStyles = {
    cyan: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300',
    pink: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
    amber: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
    emerald: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
    slate: 'bg-slate-800/60 border-slate-700 text-slate-300',
  }[variant];

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 tracking-wider font-mono uppercase',
    md: 'text-xs px-2.5 py-1 tracking-widest font-mono uppercase font-bold',
  }[size];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-sm border ${variantStyles} ${sizeStyles}`}>
      {children}
    </span>
  );
};
