'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GameModeId } from '../../../../shared/src/gameModes';

export const BombHUD: React.FC = () => {
  const gameMode = useGameStore((s) => s.gameMode);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const hasBomb = useGameStore((s) => s.hasBomb);
  const bombStatus = useGameStore((s) => s.bombStatus);
  const bombSite = useGameStore((s) => s.bombSite);
  const bombFuse = useGameStore((s) => s.bombFuse);
  const plantProgress = useGameStore((s) => s.plantProgress);
  const defuseProgress = useGameStore((s) => s.defuseProgress);

  if (gameMode !== GameModeId.TACTICAL) return null;
  if (roundPhase !== 'buy_phase' && roundPhase !== 'combat_phase' && roundPhase !== 'round_end') return null;

  const planting = plantProgress > 0.01 && plantProgress < 1;
  const defusing = defuseProgress > 0.01 && bombStatus === 'planted';
  const fuseLabel = `${Math.ceil(bombFuse)}s`;

  return (
    <div className="pointer-events-none fixed bottom-28 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center gap-2 select-none">
      {hasBomb && roundPhase !== 'round_end' && (
        <div className="px-4 py-1.5 bg-[#120c08]/90 border border-orange-500/70 text-orange-200 text-[11px] tracking-[0.22em] uppercase">
          Charge Carrier · Hold F inside Site A or B
        </div>
      )}
      {bombStatus === 'dropped' && (
        <div className="px-4 py-1.5 bg-black/75 border border-amber-700/60 text-amber-200 text-[11px] tracking-[0.18em] uppercase">
          Charge Dropped
        </div>
      )}
      {bombStatus === 'planted' && (
        <div className="px-4 py-1.5 bg-black/80 border border-red-500/70 text-red-200 text-[11px] tracking-[0.22em] uppercase">
          Site {bombSite || '—'} Armed · {fuseLabel}
          {roundPhase === 'combat_phase' ? ' · Hold F to defuse' : ''}
        </div>
      )}
      {(planting || defusing) && (
        <div className="w-64">
          <div className="mb-1 flex justify-between text-[10px] tracking-[0.2em] uppercase text-slate-300">
            <span>{planting ? 'Planting' : 'Defusing'}</span>
            <span>{Math.round((planting ? plantProgress : defuseProgress) * 100)}%</span>
          </div>
          <div className="h-1.5 bg-black/70 border border-white/20">
            <div
              className={`h-full ${planting ? 'bg-orange-500' : 'bg-sky-400'}`}
              style={{ width: `${Math.round((planting ? plantProgress : defuseProgress) * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
