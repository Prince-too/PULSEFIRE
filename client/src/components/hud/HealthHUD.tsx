'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Heart, Shield } from 'lucide-react';

export const HealthHUD: React.FC = () => {
  const health = useGameStore((s) => s.health);
  const maxHealth = useGameStore((s) => s.maxHealth);
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);

  if (isDead || matchStatus !== 'in_progress') return null;

  const pct = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const isCritical = health <= 30;

  return (
    <div className="pointer-events-none fixed bottom-6 left-8 z-30 flex flex-col gap-2 select-none">
      <div className="flex items-center gap-4 px-5 py-3 rounded-lg bg-slate-900/85 backdrop-blur-md border border-slate-750 shadow-2xl">
        <div
          className={`p-2.5 rounded-md ${
            isCritical ? 'bg-rose-500/20 text-rose-500 animate-pulse' : 'bg-cyan-500/10 text-cyan-400'
          }`}
        >
          <Heart size={26} className={isCritical ? 'animate-bounce' : ''} />
        </div>

        <div className="flex flex-col gap-1 w-44">
          <div className="flex justify-between items-baseline font-mono">
            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Health
            </span>
            <span
              className={`text-2xl font-black tracking-tight ${
                isCritical ? 'text-rose-500' : 'text-slate-100'
              }`}
            >
              {health}
            </span>
          </div>

          {/* Health Bar */}
          <div className="w-full h-3 bg-slate-800 rounded-sm overflow-hidden p-0.5 border border-slate-700">
            <div
              className={`h-full rounded-xs transition-all duration-150 ${
                isCritical
                  ? 'bg-rose-500 shadow-glow-pink'
                  : 'bg-gradient-to-r from-cyan-500 to-emerald-400 shadow-glow-cyan'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
