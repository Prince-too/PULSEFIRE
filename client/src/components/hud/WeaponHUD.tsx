'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';
import { GameModeId } from '../../../../shared/src/gameModes';

export const WeaponHUD: React.FC = () => {
  const currentWeapon = useGameStore((s) => s.currentWeapon);
  const ammo = useGameStore((s) => s.ammo);
  const isReloading = useGameStore((s) => s.isReloading);
  const gameMode = useGameStore((s) => s.gameMode);
  const gunGameLevel = useGameStore((s) => s.gunGameLevel);
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);

  if (isDead || matchStatus !== 'in_progress') return null;

  const weaponDef = WEAPON_REGISTRY[currentWeapon] || WEAPON_REGISTRY[WeaponId.PULSE_RIFLE];
  const maxAmmo = weaponDef.magazineSize;
  const isLowAmmo = ammo <= Math.ceil(maxAmmo * 0.25);

  return (
    <div className="pointer-events-none fixed bottom-6 right-8 z-30 flex flex-col items-end gap-1.5 select-none">
      {/* Gun Game Progression Tier */}
      {gameMode === GameModeId.GUN_GAME && (
        <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold tracking-widest shadow-glow-amber">
          <span>TIER {gunGameLevel + 1} / 5</span>
        </div>
      )}

      {/* Main Ammo Display */}
      <div className="flex items-baseline gap-3 px-5 py-3 rounded-lg bg-slate-900/85 backdrop-blur-md border border-slate-750 shadow-2xl">
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: weaponDef.visual.neonColor,
                boxShadow: `0 0 8px ${weaponDef.visual.neonColor}`,
              }}
            />
            <span className="font-mono text-xs uppercase font-extrabold tracking-widest text-slate-300">
              {weaponDef.name}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400 uppercase tracking-wider">
            {weaponDef.type}
          </span>
        </div>

        {/* Numbers */}
        <div className="flex items-baseline gap-1 font-mono font-black">
          {isReloading ? (
            <span className="text-amber-400 text-3xl tracking-widest animate-pulse font-extrabold">
              RELOADING...
            </span>
          ) : (
            <>
              <span
                className={`text-5xl tracking-tighter ${
                  isLowAmmo ? 'text-rose-500 animate-pulse' : 'text-cyan-400'
                }`}
              >
                {ammo}
              </span>
              <span className="text-xl text-slate-500 font-medium">/{maxAmmo}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
