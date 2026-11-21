'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';

export const KillFeed: React.FC = () => {
  const killFeed = useGameStore((s) => s.killFeed);
  const myName = useGameStore((s) => s.playerName);

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-30 flex flex-col items-end gap-1.5 max-w-sm">
      {killFeed.map((item) => {
        const weaponDef = WEAPON_REGISTRY[item.weaponId as WeaponId];
        const weaponName = weaponDef ? weaponDef.name : item.weaponId;
        const isMeKiller = item.killerName === myName;
        const isMeVictim = item.victimName === myName;

        return (
          <div
            key={item.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded bg-slate-900/85 backdrop-blur-md border text-xs font-mono tracking-wider transition-all animate-in slide-in-from-right duration-200 ${
              isMeKiller
                ? 'border-cyan-500/60 shadow-glow-cyan'
                : isMeVictim
                ? 'border-rose-500/60 shadow-glow-pink'
                : 'border-slate-800'
            }`}
          >
            {/* Killer */}
            <span
              className={`font-bold ${
                isMeKiller
                  ? 'text-cyan-400'
                  : item.killerTeam === 'alpha'
                  ? 'text-cyan-400'
                  : item.killerTeam === 'bravo'
                  ? 'text-rose-400'
                  : 'text-slate-200'
              }`}
            >
              {item.killerName}
            </span>

            {/* Weapon & Headshot badge */}
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">
              <span>{weaponName}</span>
              {item.isHeadshot && <span className="text-amber-400 font-bold">⚡HS</span>}
            </div>

            {/* Victim */}
            <span
              className={`font-medium ${
                isMeVictim
                  ? 'text-rose-400'
                  : item.victimTeam === 'alpha'
                  ? 'text-cyan-400'
                  : item.victimTeam === 'bravo'
                  ? 'text-rose-400'
                  : 'text-slate-400'
              }`}
            >
              {item.victimName}
            </span>
          </div>
        );
      })}
    </div>
  );
};
