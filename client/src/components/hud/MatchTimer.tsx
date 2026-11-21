'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GameModeId } from '../../../../shared/src/gameModes';

export const MatchTimer: React.FC = () => {
  const matchStatus = useGameStore((s) => s.matchStatus);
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

  return (
    <div className="pointer-events-none fixed top-4 inset-x-0 z-30 flex flex-col items-center gap-2 select-none">
      {/* Starting countdown */}
      {matchStatus === 'starting' && (
        <div className="flex flex-col items-center animate-bounce">
          <span className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold">
            MATCH STARTING IN
          </span>
          <span className="font-mono text-7xl font-black text-amber-400 neon-glow-amber">
            {countdown > 0 ? countdown : 'GO!'}
          </span>
        </div>
      )}

      {/* In-game timer & mode scoreboard banner */}
      {matchStatus === 'in_progress' && (
        <div className="flex items-center gap-5 px-6 py-2.5 rounded-b-xl bg-slate-900/90 backdrop-blur-md border border-t-0 border-slate-750 shadow-2xl">
          {/* TDM Alpha Score */}
          {gameMode === GameModeId.TDM && (
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-glow-cyan" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-400">
                ALPHA
              </span>
              <span className="font-mono text-xl font-black text-cyan-400">
                {alphaScore}
              </span>
            </div>
          )}

          {/* Time & Target */}
          <div className="flex flex-col items-center min-w-[70px]">
            <span className="font-mono text-2xl font-black tracking-wider text-slate-100">
              {formattedTime}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-slate-400">
              LIMIT: {scoreLimit}
            </span>
          </div>

          {/* TDM Bravo Score */}
          {gameMode === GameModeId.TDM && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xl font-black text-rose-400">
                {bravoScore}
              </span>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-400">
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
