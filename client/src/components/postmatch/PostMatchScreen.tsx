'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../ui/Button';
import { Trophy, RotateCcw, ArrowLeft, Award } from 'lucide-react';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { soundEngine } from '../../game/audio/soundEngine';

export const PostMatchScreen: React.FC = () => {
  const matchStatus = useGameStore((s) => s.matchStatus);
  const matchResults = useGameStore((s) => s.matchResults);
  const players = useGameStore((s) => s.players);
  const isHost = useGameStore((s) => s.isHost);
  const myName = useGameStore((s) => s.playerName);

  useEffect(() => {
    if (matchStatus === 'ended') {
      soundEngine.playBeep(true);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#00f0ff', '#f43f5e', '#f59e0b', '#10b981'],
      });
    }
  }, [matchStatus]);

  if (matchStatus !== 'ended') return null;

  const sorted = [...players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/85 backdrop-blur-lg animate-in fade-in duration-300">
      <div className="w-full max-w-4xl bg-arcade-darker border border-cyan-500/40 rounded-xl p-8 shadow-2xl neon-border-cyan flex flex-col gap-6">
        {/* Banner */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="p-3 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-glow-amber">
            <Trophy size={40} />
          </div>
          <h1 className="font-mono text-4xl font-black uppercase tracking-wider text-slate-100">
            MATCH CONCLUDED
          </h1>
          <p className="font-mono text-base text-cyan-400 font-bold tracking-widest neon-glow-cyan">
            VICTOR: {winner ? winner.name : matchResults?.winnerName || 'No Contest'}
          </p>
        </div>

        {/* Podium / Stats Table */}
        <div className="overflow-x-auto rounded border border-slate-800 bg-slate-900/60 p-2">
          <table className="w-full font-mono text-xs text-left">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-widest">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-4">Operator</th>
                <th className="py-2.5 px-4 text-center">Kills</th>
                <th className="py-2.5 px-4 text-center">Deaths</th>
                <th className="py-2.5 px-4 text-center">K/D</th>
                <th className="py-2.5 px-4 text-right">Final Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {sorted.map((p, idx) => {
                const isMe = p.name === myName;
                const kd = p.deaths > 0 ? (p.kills / p.deaths).toFixed(1) : p.kills.toFixed(1);

                return (
                  <tr
                    key={p.id}
                    className={`${
                      idx === 0
                        ? 'bg-amber-500/10 text-amber-300 font-bold'
                        : isMe
                        ? 'bg-cyan-500/10 text-cyan-300 font-semibold'
                        : 'text-slate-300'
                    }`}
                  >
                    <td className="py-2.5 px-4 flex items-center gap-1.5">
                      {idx === 0 ? <Award size={16} className="text-amber-400" /> : `#${idx + 1}`}
                    </td>
                    <td className="py-2.5 px-4">{p.name} {isMe && '(You)'}</td>
                    <td className="py-2.5 px-4 text-center">{p.kills}</td>
                    <td className="py-2.5 px-4 text-center">{p.deaths}</td>
                    <td className="py-2.5 px-4 text-center">{kd}</td>
                    <td className="py-2.5 px-4 text-right font-black text-amber-400">{p.score}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            icon={<ArrowLeft size={18} />}
            onClick={() => colyseusManager.leave()}
          >
            Leave Room
          </Button>

          {isHost && (
            <Button
              variant="cyan"
              icon={<RotateCcw size={18} />}
              onClick={() => colyseusManager.startMatch()}
            >
              Start Next Round
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
