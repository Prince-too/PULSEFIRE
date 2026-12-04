'use client';

import React, { useEffect, useState } from 'react';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { useGameStore } from '../../store/useGameStore';

export const DebugOverlay: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [tick, setTick] = useState(0);

  // Toggle with F3
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'F3') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Update telemetry 10 times a second when open
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 100);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Don't render anything if not open or in production without test flag
  if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined' && !(window as any).__ENABLE_DEBUG_OVERLAY__) {
    return null;
  }

  const debug = colyseusManager.getDebugState ? colyseusManager.getDebugState() : null;
  if (!debug) return null;

  const { player, match, weapon, ui } = debug;

  return (
    <>
      {/* Hidden test-accessible semantic data attributes for Playwright */}
      <div
        id="pulsefire-test-telemetry"
        data-testid="test-telemetry"
        style={{ display: 'none' }}
        data-player-id={player.id}
        data-player-team={player.team}
        data-player-health={player.health}
        data-player-armor={player.armor}
        data-player-dead={player.isDead ? 'true' : 'false'}
        data-player-credits={player.credits}
        data-player-weapon={player.currentWeapon}
        data-player-primary={player.primaryWeapon}
        data-player-secondary={player.secondaryWeapon}
        data-player-ammo={player.magazineAmmo}
        data-player-reserve={player.reserveAmmo}
        data-player-grounded={player.isGrounded ? 'true' : 'false'}
        data-player-crouching={player.isCrouching ? 'true' : 'false'}
        data-match-status={match.status}
        data-match-phase={match.roundPhase}
        data-match-round={match.currentRound}
        data-buy-menu-open={ui.isBuyMenuOpen ? 'true' : 'false'}
        data-room-code={match.roomCode || ''}
      />

      {isOpen && (
        <div
          data-testid="debug-overlay"
          className="fixed top-3 left-3 z-[9999] pointer-events-none select-none font-mono text-[11px] bg-black/85 backdrop-blur-md border border-cyan-500/50 rounded-lg p-3.5 shadow-2xl text-slate-200 max-w-sm flex flex-col gap-2 neon-border-cyan"
        >
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-1.5">
            <span className="font-extrabold text-cyan-400 tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              PULSEFIRE DEBUG TELEMETRY (F3)
            </span>
            <span className="text-[10px] text-slate-400">ROOM: {match.roomCode || 'N/A'}</span>
          </div>

          {/* Player Telemetry */}
          <div className="flex flex-col gap-0.5">
            <span className="text-cyan-300 font-bold text-[10px] uppercase tracking-wider">Player State</span>
            <div className="grid grid-cols-2 gap-x-2 text-slate-300">
              <div>ID: <span className="text-white font-semibold">{player.id.substring(0, 8)}</span></div>
              <div>Team: <span className="text-emerald-400 font-bold">{player.team.toUpperCase()}</span></div>
              <div>HP: <span className="text-rose-400 font-bold">{player.health}</span>/{player.maxHealth}</div>
              <div>Armor: <span className="text-cyan-300 font-bold">{player.armor}</span>/{player.maxArmor}</div>
              <div>Credits: <span className="text-emerald-400 font-bold">${player.credits}</span></div>
              <div>Alive: <span className={player.isDead ? 'text-rose-500 font-bold' : 'text-emerald-400 font-bold'}>{player.isDead ? 'DEAD' : 'ALIVE'}</span></div>
              <div>Grounded: <span className={player.isGrounded ? 'text-emerald-400' : 'text-amber-400'}>{player.isGrounded ? 'YES' : 'AIRBORNE'}</span></div>
              <div>Crouch: <span className="text-white">{player.isCrouching ? 'YES' : 'NO'}</span></div>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Pos: ({player.position.x.toFixed(2)}, {player.position.y.toFixed(2)}, {player.position.z.toFixed(2)})
            </div>
            <div className="text-[10px] text-slate-400">
              Rot: Yaw {player.rotation.yaw.toFixed(2)} | Pitch {player.rotation.pitch.toFixed(2)}
            </div>
          </div>

          {/* Weapon Telemetry */}
          <div className="flex flex-col gap-0.5 border-t border-slate-800 pt-1.5">
            <span className="text-cyan-300 font-bold text-[10px] uppercase tracking-wider">Loadout & Gunplay</span>
            <div className="grid grid-cols-2 gap-x-2 text-slate-300">
              <div>Equipped: <span className="text-cyan-400 font-bold">{weapon.id}</span></div>
              <div>Mag: <span className="text-white font-bold">{weapon.ammo}</span>/{weapon.magazineCapacity}</div>
              <div>Reserve: <span className="text-slate-200 font-bold">{weapon.reserveAmmo}</span></div>
              <div>Reloading: <span className="text-amber-400">{weapon.isReloading ? 'YES' : 'NO'}</span></div>
              <div>Primary: <span className="text-slate-300">{player.primaryWeapon || 'NONE'}</span></div>
              <div>Secondary: <span className="text-slate-300">{player.secondaryWeapon || 'sidearm'}</span></div>
            </div>
          </div>

          {/* Match & Tactical Phase Telemetry */}
          <div className="flex flex-col gap-0.5 border-t border-slate-800 pt-1.5">
            <span className="text-cyan-300 font-bold text-[10px] uppercase tracking-wider">Tactical Match Flow</span>
            <div className="grid grid-cols-2 gap-x-2 text-slate-300">
              <div>Status: <span className="text-white">{match.status}</span></div>
              <div>Phase: <span className="text-cyan-400 font-bold">{match.roundPhase}</span></div>
              <div>Round: <span className="text-emerald-400 font-bold">{match.currentRound}</span></div>
              <div>Timer: <span className="text-white font-bold">{match.phaseTimeRemaining}s</span></div>
              <div>Alpha: <span className="text-cyan-400 font-bold">{match.alphaRoundsWon}</span></div>
              <div>Bravo: <span className="text-rose-400 font-bold">{match.bravoRoundsWon}</span></div>
            </div>
          </div>

          {/* UI Telemetry */}
          <div className="flex flex-col gap-0.5 border-t border-slate-800 pt-1.5 text-[10px] text-slate-400">
            <div>Buy Menu Open: <span className={ui.isBuyMenuOpen ? 'text-emerald-400 font-bold' : 'text-slate-400'}>{ui.isBuyMenuOpen ? 'OPEN' : 'CLOSED'}</span></div>
            <div>Scoreboard: {ui.showScoreboard ? 'VISIBLE' : 'HIDDEN'} | Players in room: {ui.playersCount}</div>
          </div>
        </div>
      )}
    </>
  );
};
