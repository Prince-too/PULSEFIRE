'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { GameModeId, GAME_MODE_REGISTRY } from '../../../../shared/src/gameModes';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';
import { Users, Clock, ShieldCheck, Map, Target, Lock } from 'lucide-react';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (roomCode: string) => void;
}

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const playerName = useGameStore((s) => s.playerName);
  const serverUrl = useGameStore((s) => s.serverUrl);

  const [gameMode, setGameMode] = useState<GameModeId>(GameModeId.TACTICAL);
  const [mapId, setMapId] = useState<MapId>(MapId.NEON_DISTRICT);
  const [maxPlayers, setMaxPlayers] = useState<number>(16);
  const [matchDuration, setMatchDuration] = useState<number>(300);
  const [scoreLimit, setScoreLimit] = useState<number>(20);
  const [friendlyFire, setFriendlyFire] = useState<boolean>(false);
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const room = await colyseusManager.connectOrJoin(serverUrl, {
        roomCode: generatedCode,
        playerName,
        mapId,
        gameMode,
        isPrivate,
      });

      // Update room settings
      colyseusManager.updateSettings({
        mapId,
        gameMode,
        maxPlayers,
        matchDuration,
        scoreLimit,
        friendlyFire,
        isPrivate,
      });

      onCreated(generatedCode);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to initialize match room');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="CREATE CUSTOM COMBAT ARENA"
      subtitle="Configure lobby parameters, game mode, and rules"
      maxWidth="max-w-xl"
    >
      <div className="flex flex-col gap-5 font-mono text-xs text-slate-200">
        {error && (
          <div className="p-3 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300">
            {error}
          </div>
        )}

        {/* Game Mode Selection */}
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-bold flex items-center gap-1.5 uppercase">
            <Target size={14} className="text-cyan-400" /> Game Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(GAME_MODE_REGISTRY).map((mode) => (
              <button
                key={mode.id}
                onClick={() => setGameMode(mode.id)}
                className={`p-3 rounded border text-left flex flex-col justify-between transition-all ${
                  gameMode === mode.id
                    ? 'border-cyan-400 bg-cyan-500/15 shadow-glow-cyan text-cyan-300 font-bold'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 text-slate-400'
                }`}
              >
                <span className="uppercase text-xs">{mode.name}</span>
                <span className="text-[10px] text-slate-500 mt-1 line-clamp-1">{mode.tagline}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Map Selection */}
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-bold flex items-center gap-1.5 uppercase">
            <Map size={14} className="text-cyan-400" /> Sector Map
          </label>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(MAP_REGISTRY).map((map) => (
              <button
                key={map.id}
                onClick={() => setMapId(map.id)}
                className={`p-3 rounded border text-left flex flex-col justify-between transition-all ${
                  mapId === map.id
                    ? 'border-cyan-400 bg-cyan-500/15 shadow-glow-cyan text-cyan-300 font-bold'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 text-slate-400'
                }`}
              >
                <span className="uppercase text-xs">{map.name}</span>
                <span className="text-[10px] text-slate-500 mt-1 line-clamp-1">{map.subtitle}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sliders: Max Players & Score Limit */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400 flex items-center gap-1">
                <Users size={14} /> Max Players
              </span>
              <span className="text-cyan-400 font-bold">{maxPlayers}</span>
            </div>
            <input
              type="range"
              min="2"
              max="20"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400 flex items-center gap-1">
                <Target size={14} /> Score Limit
              </span>
              <span className="text-cyan-400 font-bold">{scoreLimit} frags</span>
            </div>
            <input
              type="range"
              min="10"
              max="60"
              step="5"
              value={scoreLimit}
              onChange={(e) => setScoreLimit(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </div>
        </div>

        {/* Toggles: Private & Friendly Fire */}
        <div className="grid grid-cols-2 gap-4 pt-1">
          <label className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="accent-cyan-400 w-4 h-4 rounded"
            />
            <span className="text-xs text-slate-300 flex items-center gap-1">
              <Lock size={13} className="text-cyan-400" /> Private Room
            </span>
          </label>

          <label className="flex items-center gap-2 p-2.5 rounded bg-slate-900 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={friendlyFire}
              onChange={(e) => setFriendlyFire(e.target.checked)}
              className="accent-cyan-400 w-4 h-4 rounded"
            />
            <span className="text-xs text-slate-300 flex items-center gap-1">
              <ShieldCheck size={13} className="text-cyan-400" /> Friendly Fire
            </span>
          </label>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <Button
            data-testid="create-room-submit"
            variant="cyan"
            size="lg"
            className="w-full"
            disabled={isLoading}
            onClick={handleCreate}
          >
            {isLoading ? 'DEPLOYING ARENA...' : 'ESTABLISH ROOM'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
