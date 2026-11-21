'use client';

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-mono uppercase tracking-widest text-slate-400">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3.5 text-slate-500 pointer-events-none">
            {icon}
          </div>
        )}
        <input
          className={`w-full bg-slate-900/90 border border-slate-750 rounded-sm text-slate-100 placeholder-slate-500 font-mono text-sm tracking-wider px-3.5 py-2.5 transition-all outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 ${icon ? 'pl-10' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <span className="text-xs text-rose-400 font-mono">{error}</span>}
    </div>
  );
};
