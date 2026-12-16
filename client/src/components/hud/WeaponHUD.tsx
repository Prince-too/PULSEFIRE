'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';
import { GameModeId } from '../../../../shared/src/gameModes';
import { colyseusManager } from '../../game/network/ColyseusManager';

export const WeaponHUD: React.FC = () => {
  const currentWeapon = useGameStore((s) => s.currentWeapon);
  const primaryWeapon = useGameStore((s) => s.primaryWeapon);
  const secondaryWeapon = useGameStore((s) => s.secondaryWeapon);
  const ammo = useGameStore((s) => s.ammo);
  const reserveAmmo = useGameStore((s) => s.reserveAmmo);
  const isReloading = useGameStore((s) => s.isReloading);
  const gameMode = useGameStore((s) => s.gameMode);
  const gunGameLevel = useGameStore((s) => s.gunGameLevel);
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const fragGrenades = useGameStore((s) => s.fragGrenades);
  const flashGrenades = useGameStore((s) => s.flashGrenades);
  const smokeGrenades = useGameStore((s) => s.smokeGrenades);
  const activeGrenade = useGameStore((s) => s.activeGrenade);
  const bombState = useGameStore((s) => s.bombState);
  const bombCarrierId = useGameStore((s) => s.bombCarrierId);

  if (isDead || matchStatus !== 'in_progress') return null;

  const isBombCarrier = bombState === 'carried' && bombCarrierId === (colyseusManager.room?.sessionId || '');

  const weaponDef = WEAPON_REGISTRY[currentWeapon] || WEAPON_REGISTRY[WeaponId.SIDEARM];
  const primaryDef = primaryWeapon ? WEAPON_REGISTRY[primaryWeapon as WeaponId] : null;
  const secondaryDef = secondaryWeapon ? WEAPON_REGISTRY[secondaryWeapon as WeaponId] : WEAPON_REGISTRY[WeaponId.SIDEARM];
  const maxAmmo = weaponDef.magazineSize;
  const isLowAmmo = ammo <= Math.ceil(maxAmmo * 0.25);
  const isOutOfReserve = reserveAmmo <= 0;

  return (
    <div className="pointer-events-none fixed bottom-6 right-8 z-30 flex flex-col items-end gap-1.5 select-none font-mono">
      {/* Bomb Carrier Badge */}
      {isBombCarrier && (
        <div
          data-testid="bomb-carrier-badge"
          className="px-3 py-1 rounded bg-amber-500/25 border border-amber-400 text-amber-200 text-[11px] font-black tracking-widest mb-0.5"
        >
          [F] CARRYING SPIKE
        </div>
      )}

      {/* Grenade Inventory Slots */}
      {gameMode !== GameModeId.GUN_GAME && (
        <div className="flex items-center gap-1.5 mb-0.5">
          {[
            { id: 'frag', key: '3', label: 'FRAG', count: fragGrenades, color: 'text-rose-400 border-rose-400 bg-rose-500/20' },
            { id: 'flash', key: '4', label: 'FLASH', count: flashGrenades, color: 'text-cyan-300 border-cyan-400 bg-cyan-500/20' },
            { id: 'smoke', key: '5', label: 'SMOKE', count: smokeGrenades, color: 'text-purple-300 border-purple-400 bg-purple-500/20' },
          ].map((g) => (
            <div
              key={g.id}
              data-testid={`hud-grenade-${g.id}`}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all ${
                activeGrenade === g.id
                  ? g.color
                  : g.count > 0
                  ? 'bg-slate-900/85 border-slate-700 text-slate-200'
                  : 'bg-slate-950/60 border-slate-800/60 text-slate-600'
              }`}
            >
              [{g.key}] {g.label} ×{g.count}
            </div>
          ))}
        </div>
      )}

      {/* Weapon Slots Indicator */}
      {gameMode !== GameModeId.GUN_GAME && (
        <div className="flex items-center gap-2 mb-1">
          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold border transition-all ${
              currentWeapon === primaryWeapon
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-glow-cyan'
                : 'bg-slate-900/80 border-slate-800 text-slate-400'
            }`}
          >
            <span className="text-cyan-400">[1]</span>
            <span>{primaryDef ? primaryDef.name : 'EMPTY'}</span>
          </div>

          <div
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold border transition-all ${
              currentWeapon === secondaryWeapon
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-glow-cyan'
                : 'bg-slate-900/80 border-slate-800 text-slate-400'
            }`}
          >
            <span className="text-cyan-400">[2]</span>
            <span>{secondaryDef ? secondaryDef.name : 'SIDEARM'}</span>
          </div>
        </div>
      )}

      {/* Gun Game Progression Tier */}
      {gameMode === GameModeId.GUN_GAME && (
        <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold tracking-widest shadow-glow-amber text-xs">
          <span>TIER {gunGameLevel + 1} / 6</span>
        </div>
      )}

      {/* Buy Phase Prompt Hint */}
      {roundPhase === 'buy_phase' && (
        <div className="flex items-center gap-2 px-3 py-1 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-bold shadow-glow-cyan animate-pulse">
          <span>PRESS [B] TO REQUISITION WEAPONS</span>
        </div>
      )}

      {/* Main Ammo & Weapon Card */}
      <div className="flex items-baseline gap-4 px-5 py-3 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: weaponDef.visual.neonColor,
                boxShadow: `0 0 10px ${weaponDef.visual.neonColor}`,
              }}
            />
            <span className="font-mono text-xs uppercase font-extrabold tracking-widest text-slate-200">
              {weaponDef.name}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider">
            {weaponDef.category} • {weaponDef.type}
          </span>
        </div>

        {/* Ammo Counter */}
        <div className="flex items-baseline gap-1.5 font-black">
          {isReloading ? (
            <span className="text-amber-400 text-2xl tracking-widest animate-pulse font-extrabold">
              RELOADING...
            </span>
          ) : (
            <>
              <span
                className={`text-5xl tracking-tighter ${
                  ammo === 0
                    ? 'text-rose-500 animate-pulse'
                    : isLowAmmo
                    ? 'text-amber-400'
                    : 'text-cyan-400'
                }`}
              >
                {ammo}
              </span>
              <span className="text-xl text-slate-500 font-semibold">/{maxAmmo}</span>
              <div className="flex flex-col ml-2 text-left">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">RESERVE</span>
                <span
                  className={`text-sm font-extrabold ${
                    isOutOfReserve ? 'text-rose-500' : 'text-slate-300'
                  }`}
                >
                  {reserveAmmo}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
