'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GameModeId } from '../../../../shared/src/gameModes';

export const MatchTimer: React.FC = () => {
  const matchStatus = useGameStore((s) => s.matchStatus);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const currentRound = useGameStore((s) => s.currentRound);
  const alphaRoundsWon = useGameStore((s) => s.alphaRoundsWon);
  const bravoRoundsWon = useGameStore((s) => s.bravoRoundsWon);
  const phaseTimeRemaining = useGameStore((s) => s.phaseTimeRemaining);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const gameMode = useGameStore((s) => s.gameMode);
  const scoreLimit = useGameStore((s) => s.scoreLimit);
  const alphaScore = useGameStore((s) => s.alphaScore);
  const bravoScore = useGameStore((s) => s.bravoScore);
  const countdown = useGameStore((s) => s.countdown);

  if (matchStatus === 'waiting') return null;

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
          {/* Phase Badge */}
          {roundPhase === 'buy_phase' && (
            <div className="px-4 py-1 rounded bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 font-extrabold text-xs tracking-widest shadow-glow-cyan animate-pulse">
              BUY PHASE • {phaseTimeRemaining}s REMAINING
            </div>
          )}
          {roundPhase === 'round_end' && (
            <div className="px-4 py-1 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-extrabold text-xs tracking-widest shadow-glow-amber">
              ROUND ENDED • NEXT ROUND COMMENCING...
            </div>
          )}

          {/* Scores & Round Counter Bar */}
          <div className="flex items-center gap-6 px-6 py-2 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-750 shadow-2xl">
            {/* Team Alpha Rounds */}
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-glow-cyan" />
              <div className="flex flex-col items-start">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  ALPHA ATK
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
                {roundPhase === 'buy_phase' || roundPhase === 'combat_phase'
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
                  BRAVO DEF
                </span>
                <span className="text-2xl font-black text-rose-400">{bravoRoundsWon}</span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-glow-pink" />
            </div>
          </div>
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
