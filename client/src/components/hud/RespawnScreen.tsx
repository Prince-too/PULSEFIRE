'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Skull } from 'lucide-react';

export const RespawnScreen: React.FC = () => {
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);

  if (!isDead || matchStatus !== 'in_progress') return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-rose-950/40 backdrop-blur-sm pointer-events-none animate-in fade-in duration-200">
      <div className="flex flex-col items-center gap-3">
        <div className="p-4 rounded-full bg-rose-500/20 text-rose-500 border border-rose-500/50 shadow-glow-pink animate-pulse">
          <Skull size={48} />
        </div>
        <h2 className="font-mono text-4xl font-black tracking-widest text-rose-500 uppercase neon-glow-pink">
          ELIMINATED
        </h2>
        <span className="font-mono text-sm uppercase tracking-widest text-slate-300">
          RESPAWNING IN SECTOR...
        </span>
      </div>
    </div>
  );
};
