'use client';

import React from 'react';
import { soundEngine } from '../../game/audio/soundEngine';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cyan' | 'pink' | 'amber' | 'emerald' | 'ghost' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'cyan',
  size = 'md',
  icon,
  className = '',
  onClick,
  ...props
}) => {
  const variantStyles = {
    cyan: 'bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 font-black hover:from-cyan-400 hover:to-sky-400 shadow-glow-cyan border-cyan-300/40',
    pink: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white font-black hover:from-rose-400 hover:to-pink-500 shadow-glow-pink border-rose-300/40',
    amber: 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black hover:from-amber-400 hover:to-orange-400 shadow-glow-amber border-amber-300/40',
    emerald: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black hover:from-emerald-400 hover:to-teal-400 shadow-glow-emerald border-emerald-300/40',
    ghost: 'bg-slate-800/60 hover:bg-slate-700/80 text-slate-200 border-slate-600/50 hover:border-slate-400',
    dark: 'bg-slate-900/90 hover:bg-slate-850 text-slate-300 border-slate-800 hover:border-cyan-500/50',
  }[variant];

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs tracking-wider',
    md: 'px-5 py-2.5 text-sm tracking-wider',
    lg: 'px-7 py-3 text-base tracking-widest uppercase font-extrabold',
    xl: 'px-9 py-4 text-lg tracking-widest uppercase font-black',
  }[size];

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    soundEngine.playBeep(false);
    if (onClick) onClick(e);
  };

  return (
    <button
      onClick={handleClick}
      className={`relative inline-flex items-center justify-center gap-2.5 rounded-sm border transition-all duration-150 active:scale-95 disabled:opacity-40 disabled:pointer-events-none uppercase select-none ${variantStyles} ${sizeStyles} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="relative z-10">{children}</span>
    </button>
  );
};
