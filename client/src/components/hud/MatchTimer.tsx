'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GameModeId } from '../../../../shared/src/gameModes';
import { MAP_REGISTRY, MapId } from '../../../../shared/src/maps';
import { colyseusManager } from '../../game/network/ColyseusManager';

export const MatchTimer: React.FC = () => {
  const matchStatus = useGameStore((s) => s.matchStatus);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const currentRound = useGameStore((s) => s.currentRound);
  const alphaRoundsWon = useGameStore((s) => s.alphaRoundsWon);
  const bravoRoundsWon = useGameStore((s) => s.bravoRoundsWon);
  const phaseTimeRemaining = useGameStore((s) => s.phaseTimeRemaining);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const gameMode = useGameStore((s) => s.gameMode);
  const mapId = useGameStore((s) => s.mapId);
  const scoreLimit = useGameStore((s) => s.scoreLimit);
  const alphaScore = useGameStore((s) => s.alphaScore);
  const bravoScore = useGameStore((s) => s.bravoScore);
  const countdown = useGameStore((s) => s.countdown);
  const attackerTeam = useGameStore((s) => s.attackerTeam);
  const defenderTeam = useGameStore((s) => s.defenderTeam);
  const bombState = useGameStore((s) => s.bombState);
  const bombCarrierId = useGameStore((s) => s.bombCarrierId);
  const bombSite = useGameStore((s) => s.bombSite);
  const bombTimeRemaining = useGameStore((s) => s.bombTimeRemaining);
  const plantProgress = useGameStore((s) => s.plantProgress);
  const defuseProgress = useGameStore((s) => s.defuseProgress);
  const isHalftime = useGameStore((s) => s.isHalftime);
  const bombBanner = useGameStore((s) => s.bombBanner);
  const isDead = useGameStore((s) => s.isDead);
  const bombX = useGameStore((s) => s.bombX);
  const bombZ = useGameStore((s) => s.bombZ);

  if (matchStatus === 'waiting') return null;

  const myId = colyseusManager.room?.sessionId || '';
  const myPlayer = colyseusManager.room?.state?.players?.get(myId);
  const pos = myPlayer ? { x: myPlayer.x, z: myPlayer.z } : { x: 0, z: 0 };
  const team = myPlayer?.team || 'alpha';
  const isCarrier = bombState === 'carried' && bombCarrierId === myId;
  const mapDef = MAP_REGISTRY[mapId as MapId] || MAP_REGISTRY[MapId.DEADLOCK];
  const inSite = (mapDef.bombSites || []).find((s) => Math.hypot(pos.x - s.x, pos.z - s.z) <= s.radius);
  const canPlant = !isDead && roundPhase === 'combat_phase' && isCarrier && Boolean(inSite);
  const canDefuse =
    !isDead &&
    bombState === 'planted' &&
    team === defenderTeam &&
    Math.hypot(pos.x - bombX, pos.z - bombZ) <= 3.2;
  const showBombBanner = bombBanner && Date.now() - bombBanner.timestamp < 3500;

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const isTactical = gameMode === GameModeId.TACTICAL;

  return (
    <div className="pointer-events-none fixed top-4 inset-x-0 z-30 flex flex-col items-center gap-2 select-none font-mono">
      {/* Starting countdown */}
      {matchStatus === 'starting' && (
        <div className="flex flex-col items-center animate-bounce">
          <span className="text-xs uppercase tracking-widest text-amber-400 font-bold">
            MISSION LAUNCH IN
          </span>
          <span className="text-7xl font-black text-amber-400 neon-glow-amber">
            {countdown > 0 ? countdown : 'ENGAGE!'}
          </span>
        </div>
      )}

      {/* Tactical Round-Based Banner */}
      {matchStatus === 'in_progress' && isTactical && (
        <div className="flex flex-col items-center gap-1.5">
          {/* Phase & Bomb Status Badges */}
          {isHalftime || roundPhase === 'halftime' ? (
            <div data-testid="halftime-banner" className="px-5 py-1.5 rounded bg-sky-500/25 border border-sky-400 text-sky-200 font-black text-xs tracking-widest animate-pulse">
              HALFTIME • SWITCHING ATTACKERS &amp; DEFENDERS
            </div>
          ) : bombState === 'planted' ? (
            <div data-testid="bomb-planted-banner" className="px-5 py-1 rounded bg-rose-500/25 border border-rose-500 text-rose-200 font-black text-xs tracking-widest animate-pulse">
              SPIKE PLANTED AT SITE {bombSite || 'A'} • {bombTimeRemaining}s TO DETONATION
            </div>
          ) : roundPhase === 'buy_phase' ? (
            <div className="px-4 py-1 rounded bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 font-extrabold text-xs tracking-widest shadow-glow-cyan animate-pulse">
              BUY PHASE • {phaseTimeRemaining}s REMAINING
            </div>
          ) : roundPhase === 'round_end' ? (
            <div className="px-4 py-1 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-extrabold text-xs tracking-widest shadow-glow-amber">
              ROUND ENDED • NEXT ROUND COMMENCING...
            </div>
          ) : null}

          {showBombBanner && (
            <div
              className="px-4 py-1 rounded bg-slate-950/90 border text-xs font-black tracking-widest"
              style={{ borderColor: bombBanner!.color, color: bombBanner!.color }}
            >
              {bombBanner!.text}
            </div>
          )}

          {/* Scores & Round Counter Bar */}
          <div className="flex items-center gap-6 px-6 py-2 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
            {/* Team Alpha Rounds */}
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-glow-cyan" />
              <div className="flex flex-col items-start">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  ALPHA ({attackerTeam === 'alpha' ? 'ATK' : 'DEF'})
                </span>
                <span className="text-2xl font-black text-cyan-300">{alphaRoundsWon}</span>
              </div>
            </div>

            {/* Center: Round & Time */}
            <div className="flex flex-col items-center min-w-[100px] border-x border-slate-800 px-4">
              <span className="text-xs font-extrabold text-slate-300 tracking-wider">
                ROUND {currentRound}
              </span>
              <span className="text-xl font-black text-slate-100 tracking-wider">
                {bombState === 'planted'
                  ? `${bombTimeRemaining}s`
                  : roundPhase === 'buy_phase' || roundPhase === 'combat_phase'
                  ? `${phaseTimeRemaining}s`
                  : formattedTime}
              </span>
              <span className="text-[9px] uppercase tracking-widest text-slate-500">
                FIRST TO {scoreLimit}
              </span>
            </div>

            {/* Team Bravo Rounds */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                  BRAVO ({attackerTeam === 'bravo' ? 'ATK' : 'DEF'})
                </span>
                <span className="text-2xl font-black text-rose-400">{bravoRoundsWon}</span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-glow-pink" />
            </div>
          </div>

          {/* Plant / Defuse Interaction Prompt & Progress Bar */}
          {(canPlant || canDefuse || plantProgress > 0 || defuseProgress > 0) && (
            <div className="mt-4 px-4 py-2 rounded-lg bg-slate-950/90 border border-amber-400/70 flex flex-col items-center gap-1.5 min-w-[230px]">
              <span className="text-xs font-black tracking-wider text-amber-300">
                {plantProgress > 0
                  ? `PLANTING AT SITE ${inSite?.id || ''}... ${Math.round(plantProgress * 100)}%`
                  : defuseProgress > 0
                  ? `DEFUSING SPIKE... ${Math.round(defuseProgress * 100)}%`
                  : canPlant
                  ? `[HOLD F] PLANT SPIKE AT SITE ${inSite?.id}`
                  : '[HOLD F] DEFUSE SPIKE'}
              </span>
              {(plantProgress > 0 || defuseProgress > 0) && (
                <div className="w-full h-2 rounded bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${plantProgress > 0 ? 'bg-amber-400' : 'bg-cyan-400'}`}
                    style={{ width: `${Math.round((plantProgress || defuseProgress) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Classic FFA / TDM Match Timer Banner */}
      {matchStatus === 'in_progress' && !isTactical && (
        <div className="flex items-center gap-5 px-6 py-2.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
          {gameMode === GameModeId.TDM && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-glow-cyan" />
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                ALPHA
              </span>
              <span className="text-xl font-black text-cyan-400">{alphaScore}</span>
            </div>
          )}

          <div className="flex flex-col items-center min-w-[70px]">
            <span className="text-2xl font-black tracking-wider text-slate-100">
              {formattedTime}
            </span>
            <span className="text-[9px] uppercase tracking-widest text-slate-400">
              LIMIT: {scoreLimit}
            </span>
          </div>

          {gameMode === GameModeId.TDM && (
            <div className="flex items-center gap-2">
              <span className="text-xl font-black text-rose-400">{bravoScore}</span>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                BRAVO
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-glow-pink" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
