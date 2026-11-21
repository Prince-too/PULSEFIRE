'use client';

import React, { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { GameModeId, GAME_MODE_REGISTRY } from '../../../../shared/src/gameModes';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';
import { Users, Copy, Check, Play, ShieldAlert, ArrowLeft, Send } from 'lucide-react';

interface LobbyViewProps {
  onLeave: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({ onLeave }) => {
  const roomCode = useGameStore((s) => s.roomCode);
  const players = useGameStore((s) => s.players);
  const isHost = useGameStore((s) => s.isHost);
  const isReady = useGameStore((s) => s.isReady);
  const mapId = useGameStore((s) => s.mapId);
  const gameMode = useGameStore((s) => s.gameMode);
  const scoreLimit = useGameStore((s) => s.scoreLimit);
  const myName = useGameStore((s) => s.playerName);

  const [copied, setCopied] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string }>>([
    { sender: 'SYSTEM', text: 'Sector lobby initialized. Prepare equipment and ready up.' },
  ]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && roomCode) {
      const inviteUrl = `${window.location.origin}/room/${roomCode}`;
      navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    colyseusManager.sendChat(chatInput);
    setChatMessages((prev) => [...prev, { sender: myName, text: chatInput.trim() }]);
    setChatInput('');
  };

  const handleReadyToggle = () => {
    colyseusManager.setReady(!isReady);
  };

  const handleStartMatch = () => {
    colyseusManager.startMatch();
  };

  const currentMap = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
  const currentMode = GAME_MODE_REGISTRY[gameMode] || GAME_MODE_REGISTRY[GameModeId.FFA];

  return (
    <div className="relative w-full h-full flex flex-col p-8 arcade-grid-bg text-slate-100 font-mono">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            icon={<ArrowLeft size={16} />}
            onClick={onLeave}
          >
            Leave
          </Button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-widest text-cyan-400 uppercase">
                SECTOR LOBBY:
              </span>
              <span className="text-2xl font-black tracking-widest text-slate-100 bg-slate-900 px-3 py-0.5 rounded border border-cyan-500/40 neon-border-cyan">
                {roomCode}
              </span>
            </div>
            <span className="text-xs text-slate-400">
              {currentMode.name} • {currentMap.name} • {players.length} / 20 OPERATORS
            </span>
          </div>
        </div>

        {/* Copy Invite Link */}
        <Button
          variant="ghost"
          size="md"
          icon={copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
          onClick={handleCopyLink}
        >
          {copied ? 'LINK COPIED!' : 'INVITE LINK'}
        </Button>
      </div>

      {/* Main Grid Content */}
      <div className="flex-1 grid grid-cols-12 gap-6 pt-6 overflow-hidden">
        {/* Left 7 Columns: Player Roster */}
        <div className="col-span-7 flex flex-col gap-4 bg-arcade-darker/90 border border-slate-800 rounded-lg p-5 overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Users size={16} className="text-cyan-400" /> ACTIVE OPERATORS ({players.length}/20)
            </h2>
            <span className="text-[11px] text-slate-500">
              {players.filter((p) => p.isReady).length} READY
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2">
            {players.map((player) => {
              const isMe = player.name === myName;

              return (
                <div
                  key={player.id}
                  className={`p-3 rounded border flex items-center justify-between transition-colors ${
                    isMe
                      ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300">
                      {player.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm tracking-wider">{player.name}</span>
                        {player.isHost && <Badge variant="amber" size="sm">HOST</Badge>}
                        {isMe && <Badge variant="cyan" size="sm">YOU</Badge>}
                      </div>
                      {gameMode === GameModeId.TDM && (
                        <span className="text-[10px] text-slate-400 uppercase">
                          TEAM: {player.team}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    {player.isReady ? (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold tracking-wider">
                        READY
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 text-xs tracking-wider">
                        PREPARING
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Player Actions / Ready Toggle */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <Button
              variant={isReady ? 'ghost' : 'emerald'}
              size="lg"
              className="flex-1 mr-4"
              onClick={handleReadyToggle}
            >
              {isReady ? 'UNREADY' : 'READY UP'}
            </Button>

            {isHost && (
              <Button
                variant="cyan"
                size="lg"
                className="flex-1"
                icon={<Play size={18} />}
                onClick={handleStartMatch}
              >
                DEPLOY MISSION
              </Button>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Map/Mode Settings & Tactical Chat */}
        <div className="col-span-5 flex flex-col gap-6">
          {/* Match Settings Card */}
          <div className="bg-arcade-darker/90 border border-slate-800 rounded-lg p-5 flex flex-col gap-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              MISSION PARAMETERS
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block uppercase text-[10px]">Game Mode</span>
                <span className="font-bold text-cyan-400 text-sm mt-0.5">{currentMode.name}</span>
              </div>
              <div className="p-3 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block uppercase text-[10px]">Arena Map</span>
                <span className="font-bold text-cyan-400 text-sm mt-0.5">{currentMap.name}</span>
              </div>
              <div className="p-3 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block uppercase text-[10px]">Score Threshold</span>
                <span className="font-bold text-slate-100 text-sm mt-0.5">{scoreLimit} frags</span>
              </div>
              <div className="p-3 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block uppercase text-[10px]">Server Engine</span>
                <span className="font-bold text-slate-100 text-sm mt-0.5">Authoritative 30Hz</span>
              </div>
            </div>
          </div>

          {/* Tactical Chat Box */}
          <div className="flex-1 bg-arcade-darker/90 border border-slate-800 rounded-lg p-5 flex flex-col justify-between overflow-hidden">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">
              TACTICAL COMMS
            </h3>

            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2 text-xs mb-3">
              {chatMessages.map((msg, i) => (
                <div key={i} className="flex flex-col">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">
                    {msg.sender}
                  </span>
                  <span className="text-slate-300">{msg.text}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                placeholder="Broadcast transmission..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-750 px-3 py-2 rounded text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="p-2 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 hover:bg-cyan-500/30"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
