'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Heart, Shield, Zap, DollarSign } from 'lucide-react';
import { CHARACTER_REGISTRY, CharacterId } from '../../../../shared/src/characters';

export const HealthHUD: React.FC = () => {
  const health = useGameStore((s) => s.health);
  const maxHealth = useGameStore((s) => s.maxHealth);
  const armor = useGameStore((s) => s.armor);
  const maxArmor = useGameStore((s) => s.maxArmor);
  const credits = useGameStore((s) => s.credits);
  const characterId = useGameStore((s) => s.characterId);
  const abilityCooldown = useGameStore((s) => s.abilityCooldownSeconds);
  const isAbilityActive = useGameStore((s) => s.isAbilityActive);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);

  if (isDead || matchStatus !== 'in_progress') return null;

  const healthPct = Math.max(0, Math.min(100, (health / Math.max(1, maxHealth)) * 100));
  const armorPct = Math.max(0, Math.min(100, (armor / Math.max(1, maxArmor)) * 100));
  const isCritical = health <= 30;

  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];

  return (
    <div className="pointer-events-none fixed bottom-6 left-8 z-30 flex items-end gap-3 select-none font-mono">
      {/* 1. Health & Armor Gauges */}
      <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
        {/* Armor Row (if equipped) */}
        {armor > 0 && (
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-md bg-cyan-500/15 text-cyan-400">
              <Shield size={18} />
            </div>
            <div className="flex flex-col w-40">
              <div className="flex justify-between items-baseline text-[10px]">
                <span className="font-bold text-slate-400 uppercase">ARMOR</span>
                <span className="font-black text-cyan-300 text-sm">{armor}</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden p-0.5 border border-slate-700">
                <div
                  className="h-full rounded-xs bg-gradient-to-r from-cyan-500 to-sky-400 shadow-glow-cyan transition-all duration-150"
                  style={{ width: `${armorPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Health Row */}
        <div className="flex items-center gap-3">
          <div
            className={`p-1.5 rounded-md ${
              isCritical ? 'bg-rose-500/20 text-rose-500 animate-pulse' : 'bg-emerald-500/15 text-emerald-400'
            }`}
          >
            <Heart size={18} className={isCritical ? 'animate-bounce' : ''} />
          </div>
          <div className="flex flex-col w-40">
            <div className="flex justify-between items-baseline text-[10px]">
              <span className="font-bold text-slate-400 uppercase">HEALTH</span>
              <span className={`font-black text-lg ${isCritical ? 'text-rose-500' : 'text-slate-100'}`}>
                {health}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-sm overflow-hidden p-0.5 border border-slate-700">
              <div
                className={`h-full rounded-xs transition-all duration-150 ${
                  isCritical
                    ? 'bg-rose-500 shadow-glow-pink'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-glow-cyan'
                }`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Credits Pill & Crouch Indicator */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px]">
          <div className="flex items-center gap-1 text-emerald-400 font-black">
            <DollarSign size={13} />
            <span>${credits}</span>
          </div>
          {isCrouching && (
            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold uppercase text-[9px]">
              CROUCHING
            </span>
          )}
        </div>
      </div>

      {/* 2. Tactical Ability Button Widget */}
      <div className="flex flex-col items-center gap-1 p-3 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
        <div
          className={`relative w-12 h-12 rounded-lg flex flex-col items-center justify-center border transition-all ${
            isAbilityActive
              ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-glow-cyan animate-pulse'
              : abilityCooldown > 0
              ? 'bg-slate-800/80 text-slate-500 border-slate-750'
              : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40 shadow-glow-cyan'
          }`}
        >
          <Zap size={20} />
          {abilityCooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/80 rounded-lg text-sm font-black text-amber-400">
              {abilityCooldown}s
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 text-[10px] font-bold">
            E
          </kbd>
          <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">
            {charDef.ability.name}
          </span>
        </div>
      </div>
    </div>
  );
};
