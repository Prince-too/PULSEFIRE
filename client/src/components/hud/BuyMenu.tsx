'use client';

import React, { useEffect } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';
import { ARMOR_REGISTRY, GRENADE_REGISTRY, GrenadeId } from '../../../../shared/src/types';
import { DollarSign, Shield, Zap, X, Flame } from 'lucide-react';

export const BuyMenu: React.FC = () => {
  const isBuyMenuOpen = useGameStore((s) => s.isBuyMenuOpen);
  const setIsBuyMenuOpen = useGameStore((s) => s.setIsBuyMenuOpen);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const credits = useGameStore((s) => s.credits);
  const currentWeapon = useGameStore((s) => s.currentWeapon);
  const primaryWeapon = useGameStore((s) => s.primaryWeapon);
  const secondaryWeapon = useGameStore((s) => s.secondaryWeapon);
  const armor = useGameStore((s) => s.armor);
  const fragGrenades = useGameStore((s) => s.fragGrenades);
  const flashGrenades = useGameStore((s) => s.flashGrenades);
  const smokeGrenades = useGameStore((s) => s.smokeGrenades);
  const phaseTimeRemaining = useGameStore((s) => s.phaseTimeRemaining);

  const isBuyAllowed = roundPhase === 'buy_phase' || matchStatus === 'waiting';

  // Automatically release pointer lock when buy menu opens
  useEffect(() => {
    if (isBuyMenuOpen && isBuyAllowed) {
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock();
      }
    }
  }, [isBuyMenuOpen, isBuyAllowed]);

  // Auto-close buy menu when buy phase ends
  useEffect(() => {
    if (!isBuyAllowed && isBuyMenuOpen) {
      setIsBuyMenuOpen(false);
    }
  }, [isBuyAllowed, isBuyMenuOpen, setIsBuyMenuOpen]);

  // Keyboard listener for ESC to close (KeyB toggle is handled by FPSControls)
  useEffect(() => {
    if (!isBuyMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        setIsBuyMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBuyMenuOpen, setIsBuyMenuOpen]);

  if (!isBuyMenuOpen || !isBuyAllowed) return null;

  const handleBuyWeapon = (wepId: WeaponId) => {
    const isOwned = wepId === primaryWeapon || wepId === secondaryWeapon;
    if (isOwned) {
      colyseusManager.sendSwitchWeapon(wepId);
    } else {
      colyseusManager.sendBuyItem('weapon', wepId);
    }
  };

  const handleBuyArmor = (armorId: string) => {
    colyseusManager.sendBuyItem('armor', armorId);
  };

  const handleBuyGrenade = (grenadeId: GrenadeId) => {
    colyseusManager.sendBuyItem('utility', grenadeId);
  };

  const weapons = Object.values(WEAPON_REGISTRY);

  return (
    <div
      data-testid="buy-menu"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md select-none font-mono"
    >
      <div className="relative w-full max-w-4xl bg-arcade-darker border border-cyan-500/40 rounded-xl p-6 shadow-2xl flex flex-col gap-5 text-slate-100 neon-border-cyan">
        {/* Top Header: Credits & Phase Timer */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xl font-black uppercase tracking-widest text-cyan-400">
              TACTICAL REQUISITION
            </span>
            <span
              data-testid="buy-menu-timer"
              className="px-2.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30"
            >
              BUY PHASE: {phaseTimeRemaining}s
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div
              data-testid="buy-menu-credits"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-lg"
            >
              <DollarSign size={18} />
              <span>{credits} CREDITS</span>
            </div>

            <button
              data-testid="buy-menu-close"
              onClick={() => setIsBuyMenuOpen(false)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Weapons Catalog Grid */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Zap size={14} className="text-cyan-400" /> WEAPONS ARSENAL
          </span>

          <div className="grid grid-cols-3 gap-3">
            {weapons.map((wep) => {
              const isEquipped = currentWeapon === wep.id;
              const isOwned = wep.id === primaryWeapon || wep.id === secondaryWeapon;
              const canAfford = credits >= wep.price;
              const slotLabel = wep.category === 'sidearm' ? 'Slot 2 (Secondary)' : 'Slot 1 (Primary)';

              return (
                <div
                  key={wep.id}
                  data-testid={`weapon-card-${wep.id}`}
                  className={`p-3.5 rounded-lg border flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'bg-cyan-500/10 border-cyan-400 shadow-glow-cyan'
                      : isOwned
                      ? 'bg-slate-800/80 border-slate-700'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-100">{wep.name}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                          {wep.type}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                          {slotLabel}
                        </span>
                      </div>
                    </div>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: wep.visual.neonColor }}
                    />
                  </div>

                  <div className="my-2 grid grid-cols-2 gap-1 text-[10px] text-slate-400">
                    <div>DMG: <span className="text-slate-200 font-bold">{wep.damage}</span></div>
                    <div>MAG: <span className="text-slate-200 font-bold">{wep.magazineSize}</span></div>
                    <div>RPM: <span className="text-slate-200 font-bold">{Math.round(wep.fireRate * 60)}</span></div>
                    <div>RANGE: <span className="text-slate-200 font-bold">{wep.range}m</span></div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="font-black text-emerald-400 text-sm">
                      {isOwned ? 'OWNED' : `$${wep.price}`}
                    </span>

                    <button
                      data-testid={`buy-weapon-${wep.id}`}
                      onClick={() => handleBuyWeapon(wep.id)}
                      disabled={isEquipped || (!isOwned && !canAfford)}
                      className={`px-3 py-1 rounded text-xs font-bold transition-all ${
                        isEquipped
                          ? 'bg-slate-800 text-slate-500 cursor-default'
                          : isOwned
                          ? 'bg-slate-700 hover:bg-slate-600 text-cyan-300'
                          : canAfford
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-cyan'
                          : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isEquipped ? 'EQUIPPED' : isOwned ? 'EQUIP' : canAfford ? 'PURCHASE' : 'NO FUNDS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Armor & Protection Catalog */}
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Shield size={14} className="text-cyan-400" /> TACTICAL BODY ARMOR
          </span>

          <div className="grid grid-cols-2 gap-3">
            {Object.values(ARMOR_REGISTRY).map((arm) => {
              const hasThisArmor = armor >= arm.armorValue;
              const canAfford = credits >= arm.price;

              return (
                <div
                  key={arm.id}
                  data-testid={`armor-card-${arm.id}`}
                  className={`p-3.5 rounded-lg border flex items-center justify-between transition-all ${
                    hasThisArmor
                      ? 'bg-cyan-500/10 border-cyan-400'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded bg-slate-800 text-cyan-400 border border-slate-700">
                      <Shield size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-100">{arm.name}</h4>
                      <span className="text-[10px] text-slate-400 block">
                        +{arm.armorValue} Armor • {arm.tagline}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-black text-emerald-400 text-sm">
                      ${arm.price}
                    </span>

                    <button
                      data-testid={`buy-armor-${arm.id}`}
                      onClick={() => handleBuyArmor(arm.id)}
                      disabled={hasThisArmor || !canAfford}
                      className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                        hasThisArmor
                          ? 'bg-slate-800 text-slate-500 cursor-default'
                          : canAfford
                          ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-glow-cyan'
                          : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {hasThisArmor ? 'EQUIPPED' : canAfford ? 'PURCHASE' : 'NO FUNDS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tactical Grenades Catalog */}
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Flame size={14} className="text-amber-400" /> TACTICAL GRENADES
          </span>

          <div className="grid grid-cols-3 gap-3">
            {Object.values(GRENADE_REGISTRY).map((grn) => {
              const ownedCount =
                grn.id === 'frag' ? fragGrenades : grn.id === 'flash' ? flashGrenades : smokeGrenades;
              const isFull = ownedCount >= grn.maxCount;
              const canAfford = credits >= grn.price;

              return (
                <div
                  key={grn.id}
                  data-testid={`grenade-card-${grn.id}`}
                  className={`p-3 rounded-lg border flex items-center justify-between transition-all ${
                    ownedCount > 0
                      ? 'bg-amber-500/10 border-amber-400/60'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <h4 className="font-bold text-xs text-slate-100">
                      [{grn.keybind}] {grn.name}
                    </h4>
                    <span className="text-[10px] text-slate-400 block">
                      Owned: {ownedCount}/{grn.maxCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-black text-emerald-400 text-xs">${grn.price}</span>
                    <button
                      data-testid={`buy-grenade-${grn.id}`}
                      onClick={() => handleBuyGrenade(grn.id)}
                      disabled={isFull || !canAfford}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                        isFull
                          ? 'bg-slate-800 text-slate-500 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isFull ? 'MAX' : canAfford ? 'BUY' : 'NO FUNDS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hotkey hint footer */}
        <div className="text-center text-[11px] text-slate-500 border-t border-slate-800/80 pt-2">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-bold">B</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-cyan-300 font-bold">ESC</kbd> to return to arena
        </div>
      </div>
    </div>
  );
};
