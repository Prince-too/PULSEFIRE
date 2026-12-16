'use client';

import React, { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { GameModeId, GAME_MODE_REGISTRY } from '../../../../shared/src/gameModes';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { Users, Copy, Check, Play, ShieldAlert, ArrowLeft, Send, Zap, Shield } from 'lucide-react';
import { OperatorPreviewCanvas } from './OperatorPreviewCanvas';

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
  const selectedCharacterId = useGameStore((s) => s.characterId);
  const setCharacterId = useGameStore((s) => s.setCharacterId);

  const [copied, setCopied] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string }>>([
    { sender: 'SYSTEM', text: 'Sector lobby initialized. Requisition equipment and ready up.' },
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

  const handleSelectCharacter = (charId: CharacterId) => {
    setCharacterId(charId);
    colyseusManager.sendSelectCharacter(charId);
  };

  const currentMap = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.DEADLOCK];
  const currentMode = GAME_MODE_REGISTRY[gameMode] || GAME_MODE_REGISTRY[GameModeId.TACTICAL];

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
              <span
                data-testid="lobby-room-code"
                className="text-2xl font-black tracking-widest text-slate-100 bg-slate-900 px-3 py-0.5 rounded border border-cyan-500/40 neon-border-cyan"
              >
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
        {/* Left 6 Columns: Player Roster & Operators */}
        <div className="col-span-6 flex flex-col gap-4 bg-arcade-darker/90 border border-slate-800 rounded-lg p-5 overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Users size={16} className="text-cyan-400" /> ACTIVE ROSTER ({players.length}/20)
            </h2>
            <span className="text-[11px] text-slate-500">
              {players.filter((p) => p.isReady).length} READY
            </span>
          </div>

          {/* Player list */}
          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2">
            {players.map((player) => {
              const isMe = player.name === myName;
              const charDef = (CHARACTER_REGISTRY as Record<string, any>)[player.characterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];

              return (
                <div
                  key={player.id}
                  className={`p-3 rounded-lg border flex items-center justify-between transition-colors ${
                    isMe
                      ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-lg border flex items-center justify-center font-bold text-slate-200"
                      style={{
                        backgroundColor: `${charDef.accentColor}22`,
                        borderColor: `${charDef.accentColor}88`,
                      }}
                    >
                      {player.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm tracking-wider">{player.name}</span>
                        {player.isHost && <Badge variant="amber" size="sm">HOST</Badge>}
                        {isMe && <Badge variant="cyan" size="sm">YOU</Badge>}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {charDef.name} ({charDef.role}) • {player.team ? `TEAM ${player.team.toUpperCase()}` : 'FREE AGENT'}
                      </span>
                    </div>
                  </div>

                  <div>
                    {player.isReady ? (
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold tracking-wider">
                        READY
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 text-xs tracking-wider">
                        ARMING
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ready & Deploy Action Bar */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <Button
              data-testid="ready-button"
              variant={isReady ? 'ghost' : 'emerald'}
              size="lg"
              className="flex-1 mr-4"
              onClick={handleReadyToggle}
            >
              {isReady ? 'UNREADY' : 'CONFIRM LOADOUT (READY)'}
            </Button>

            {isHost && (
              <Button
                data-testid="start-match-button"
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

        {/* Right 6 Columns: Operator Selection & Chat */}
        <div className="col-span-6 flex flex-col gap-4 overflow-hidden">
          {/* Operator Character Selection + 3D Preview */}
          <div className="bg-arcade-darker/90 border border-slate-800 rounded-lg p-4 flex flex-col gap-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
              <Zap size={14} /> SELECT YOUR TACTICAL OPERATOR
            </h3>

            <div className="relative">
              <OperatorPreviewCanvas characterId={selectedCharacterId} />
              <div className="absolute bottom-2.5 left-3 pointer-events-none">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block">
                  {(CHARACTER_REGISTRY[selectedCharacterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT]).role}
                </span>
                <span className="text-lg font-black text-white leading-tight block">
                  {(CHARACTER_REGISTRY[selectedCharacterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT]).name}
                </span>
                <span className="text-[10px] text-amber-300 font-bold">
                  {(CHARACTER_REGISTRY[selectedCharacterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT]).ability.name} · E
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {Object.values(CHARACTER_REGISTRY).map((c) => {
                const isSelected = selectedCharacterId === c.id;

                return (
                  <button
                    key={c.id}
                    data-testid={`select-char-${c.id}`}
                    onClick={() => handleSelectCharacter(c.id)}
                    className={`p-2 rounded-lg border text-left flex flex-col justify-between transition-all overflow-hidden ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/20 shadow-glow-cyan text-cyan-200'
                        : 'border-slate-800 bg-slate-900/90 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="w-full h-12 rounded mb-1.5 overflow-hidden bg-slate-950 border border-slate-800/80">
                      <img
                        src={`/concepts/${c.id}.png`}
                        alt={c.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs">{c.name}</span>
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: c.accentColor }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 block">{c.role}</span>
                    </div>

                    <div className="mt-1.5 pt-1 border-t border-slate-800/80">
                      <span className="text-[10px] font-bold text-amber-300 flex items-center gap-1">
                        <Zap size={10} /> [E] {c.ability.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tactical Chat */}
          <div className="flex-1 bg-arcade-darker/90 border border-slate-800 rounded-lg p-4 flex flex-col justify-between overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              SECTOR COMMS LOG
            </h3>

            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-1.5 text-xs mb-3">
              {chatMessages.map((msg, i) => (
                <div key={i} className="flex flex-col">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">
                    {msg.sender}
                  </span>
                  <span className="text-slate-200">{msg.text}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                placeholder="Transmit transmission..."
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
