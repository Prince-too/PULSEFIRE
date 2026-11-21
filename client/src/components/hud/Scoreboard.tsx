'use client';

import React from 'react';
import { useGameStore } from '../../store/useGameStore';
import { GameModeId } from '../../../../shared/src/gameModes';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';

export const Scoreboard: React.FC = () => {
  const showScoreboard = useGameStore((s) => s.showScoreboard);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const players = useGameStore((s) => s.players);
  const gameMode = useGameStore((s) => s.gameMode);
  const myName = useGameStore((s) => s.playerName);

  if (!showScoreboard && matchStatus !== 'ended') return null;

  // Sort players by kills then score
  const sortedPlayers = [...players].sort((a, b) => {
    if (b.kills !== a.kills) return b.kills - a.kills;
    return b.score - a.score;
  });

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-3xl bg-arcade-darker/95 border border-cyan-500/30 rounded-lg p-6 shadow-2xl neon-border-cyan">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-mono font-black tracking-wider text-cyan-400 uppercase">
              TACTICAL SCOREBOARD
            </h2>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
              MODE: {gameMode.toUpperCase()} • PLAYERS: {players.length} / 20
            </span>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-850 px-2.5 py-1 rounded border border-slate-750">
            [TAB] TO TOGGLE
          </span>
        </div>

        {/* Player table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Operator</th>
                {gameMode === GameModeId.TDM && <th className="py-2.5 px-3">Team</th>}
                <th className="py-2.5 px-3 text-center">Kills</th>
                <th className="py-2.5 px-3 text-center">Deaths</th>
                <th className="py-2.5 px-3 text-center">K/D</th>
                <th className="py-2.5 px-3 text-right">Score</th>
                <th className="py-2.5 px-3 text-right">Weapon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {sortedPlayers.map((player, idx) => {
                const isMe = player.name === myName;
                const kd = player.deaths > 0 ? (player.kills / player.deaths).toFixed(1) : player.kills.toFixed(1);
                const wep = WEAPON_REGISTRY[player.weaponId as WeaponId];

                return (
                  <tr
                    key={player.id}
                    className={`transition-colors ${
                      isMe
                        ? 'bg-cyan-500/10 text-cyan-300 font-bold'
                        : 'hover:bg-slate-800/40 text-slate-200'
                    }`}
                  >
                    <td className="py-2 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 flex items-center gap-2">
                      <span>{player.name}</span>
                      {player.isHost && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1 rounded border border-amber-500/30">
                          HOST
                        </span>
                      )}
                    </td>
                    {gameMode === GameModeId.TDM && (
                      <td className="py-2 px-3">
                        <span
                          className={`uppercase text-[10px] px-1.5 py-0.5 rounded ${
                            player.team === 'alpha'
                              ? 'bg-cyan-500/20 text-cyan-400'
                              : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {player.team}
                        </span>
                      </td>
                    )}
                    <td className="py-2 px-3 text-center font-bold text-slate-100">
                      {player.kills}
                    </td>
                    <td className="py-2 px-3 text-center text-slate-400">
                      {player.deaths}
                    </td>
                    <td className="py-2 px-3 text-center text-slate-400">{kd}</td>
                    <td className="py-2 px-3 text-right font-black text-amber-400">
                      {player.score}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400">
                      {wep ? wep.name : 'Pulse Rifle'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
