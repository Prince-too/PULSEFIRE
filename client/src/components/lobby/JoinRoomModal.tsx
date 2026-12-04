'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../../game/network/ColyseusManager';
import { Hash, Users, Globe, RefreshCw } from 'lucide-react';

interface JoinRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoined: (roomCode: string) => void;
}

export const JoinRoomModal: React.FC<JoinRoomModalProps> = ({
  isOpen,
  onClose,
  onJoined,
}) => {
  const playerName = useGameStore((s) => s.playerName);
  const serverUrl = useGameStore((s) => s.serverUrl);

  const [inputCode, setInputCode] = useState('');
  const [publicRooms, setPublicRooms] = useState<any[]>([]);
  const [isFetchingRooms, setIsFetchingRooms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch public rooms list
  const fetchRooms = async () => {
    setIsFetchingRooms(true);
    try {
      // Derive HTTP URL from serverUrl
      const httpUrl = serverUrl.replace(/^ws(s?):\/\//, 'http$1://');
      const res = await fetch(`${httpUrl}/api/rooms`);
      if (res.ok) {
        const data = await res.json();
        setPublicRooms(data);
      }
    } catch {
      // Server not reached or empty
    } finally {
      setIsFetchingRooms(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRooms();
    }
  }, [isOpen, serverUrl]);

  const handleJoinByCode = async (codeToJoin: string) => {
    const code = codeToJoin.trim().toUpperCase();
    if (!code) {
      setError('Please provide a valid room code');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await colyseusManager.connectOrJoin(serverUrl, {
        roomCode: code,
        playerName,
      });

      onJoined(code);
      onClose();
    } catch (err: any) {
      setError(err.message || `Failed to join room: ${code}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="JOIN COMBAT ARENA"
      subtitle="Enter a 6-digit access code or browse active public lobbies"
      maxWidth="max-w-xl"
    >
      <div className="flex flex-col gap-6 font-mono text-xs text-slate-200">
        {error && (
          <div className="p-3 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300">
            {error}
          </div>
        )}

        {/* Option 1: Direct Room Code */}
        <div className="flex flex-col gap-2">
          <label className="text-slate-400 font-bold uppercase tracking-wider">
            Direct Access Code
          </label>
          <div className="flex gap-2">
            <Input
              data-testid="join-room-code-input"
              placeholder="e.g. 7X4K9Q"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              maxLength={8}
              icon={<Hash size={16} />}
              className="uppercase tracking-widest text-lg font-bold"
            />
            <Button
              data-testid="join-room-submit"
              variant="cyan"
              size="md"
              disabled={isLoading || !inputCode.trim()}
              onClick={() => handleJoinByCode(inputCode)}
            >
              {isLoading ? 'CONNECTING...' : 'JOIN'}
            </Button>
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px bg-slate-800 flex-1" />
          <span className="text-slate-500 uppercase text-[10px] tracking-widest">
            OR DISCOVER ACTIVE LOBBIES
          </span>
          <div className="h-px bg-slate-800 flex-1" />
        </div>

        {/* Option 2: Public Rooms Listing */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="flex items-center gap-1.5 uppercase font-bold">
              <Globe size={14} className="text-cyan-400" /> Public Sectors
            </span>
            <button
              onClick={fetchRooms}
              className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300"
            >
              <RefreshCw size={12} className={isFetchingRooms ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
            {publicRooms.length === 0 ? (
              <div className="p-5 rounded border border-dashed border-slate-800 text-center text-slate-500">
                No active public sectors found. Create one or enter a private code!
              </div>
            ) : (
              publicRooms.map((r) => (
                <div
                  key={r.roomId}
                  className="p-3 rounded bg-slate-900 border border-slate-800 flex items-center justify-between hover:border-cyan-500/50 transition-colors"
                >
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-100 text-sm tracking-wider">
                      CODE: {r.roomCode}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase">
                      {r.gameMode.toUpperCase()} • {r.mapId.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-slate-400">
                      <Users size={14} />
                      <span>{r.clients} / {r.maxClients}</span>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleJoinByCode(r.roomCode)}
                    >
                      Connect
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
