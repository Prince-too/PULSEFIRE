'use client';

import React, { useState, useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';
import { colyseusManager } from '../game/network/ColyseusManager';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { CreateRoomModal } from '../components/lobby/CreateRoomModal';
import { JoinRoomModal } from '../components/lobby/JoinRoomModal';
import { SettingsModal } from '../components/lobby/SettingsModal';
import { HowToPlayModal } from '../components/lobby/HowToPlayModal';
import { LobbyView } from '../components/lobby/LobbyView';
import { GameCanvas } from '../game/canvas/GameCanvas';
import { Crosshair } from '../components/hud/Crosshair';
import { Hitmarker } from '../components/hud/Hitmarker';
import { WeaponHUD } from '../components/hud/WeaponHUD';
import { HealthHUD } from '../components/hud/HealthHUD';
import { KillFeed } from '../components/hud/KillFeed';
import { MatchTimer } from '../components/hud/MatchTimer';
import { Scoreboard } from '../components/hud/Scoreboard';
import { RespawnScreen } from '../components/hud/RespawnScreen';
import { BuyMenu } from '../components/hud/BuyMenu';
import { FlashOverlay } from '../components/hud/FlashOverlay';
import { DebugOverlay } from '../components/debug/DebugOverlay';
import { PostMatchScreen } from '../components/postmatch/PostMatchScreen';
import { Play, PlusCircle, Users, HelpCircle, Settings, User, Wifi, Zap } from 'lucide-react';

export default function HomePage() {
  const isConnected = useGameStore((s) => s.isConnected);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const playerName = useGameStore((s) => s.playerName);
  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const serverUrl = useGameStore((s) => s.serverUrl);
  const ping = useGameStore((s) => s.ping);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showHowToPlayModal, setShowHowToPlayModal] = useState(false);
  const [isQuickPlaying, setIsQuickPlaying] = useState(false);

  // Quick Play handler: joins first available public room or creates one
  const handleQuickPlay = async () => {
    setIsQuickPlaying(true);
    try {
      // Query rooms
      const httpUrl = serverUrl.replace(/^ws(s?):\/\//, 'http$1://');
      let targetCode: string | undefined;

      try {
        const res = await fetch(`${httpUrl}/api/rooms`);
        if (res.ok) {
          const rooms = await res.json();
          if (rooms.length > 0) {
            targetCode = rooms[0].roomCode;
          }
        }
      } catch {
        // Fallback
      }

      await colyseusManager.connectOrJoin(serverUrl, {
        roomCode: targetCode || Math.random().toString(36).substring(2, 8).toUpperCase(),
        playerName,
      });
    } catch (err) {
      console.error('Quick Play error:', err);
    } finally {
      setIsQuickPlaying(false);
    }
  };

  // If connected and match is running or ended, render 3D game canvas and HUD
  if (isConnected && (matchStatus === 'in_progress' || matchStatus === 'starting' || matchStatus === 'ended')) {
    return (
      <div className="relative w-screen h-screen overflow-hidden bg-arcade-darkest">
        {/* Fullscreen 3D Canvas */}
        <GameCanvas />

        {/* HUD Elements */}
        <Crosshair />
        <Hitmarker />
        <WeaponHUD />
        <HealthHUD />
        <KillFeed />
        <MatchTimer />
        <Scoreboard />
        <RespawnScreen />
        <BuyMenu />
        <FlashOverlay />
        <PostMatchScreen />
        <DebugOverlay />
      </div>
    );
  }

  // If connected and in lobby, render Lobby view
  if (isConnected && matchStatus === 'waiting') {
    return (
      <div className="relative w-screen h-screen overflow-hidden bg-arcade-darkest">
        <LobbyView onLeave={() => colyseusManager.leave()} />
        <DebugOverlay />
      </div>
    );
  }

  // Otherwise, render Main Menu Screen
  return (
    <div className="relative w-screen h-screen flex flex-col justify-between p-8 arcade-grid-bg text-slate-100 font-mono select-none overflow-hidden">
      {/* Top Bar: Profile & Server Ping */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Zap size={22} className="animate-pulse" />
          </div>
          <div>
            <h1 className="font-mono text-lg font-black tracking-widest text-slate-100 uppercase">
              PULSEFIRE <span className="text-cyan-400">ARENA</span>
            </h1>
            <span className="text-[10px] text-slate-500 tracking-wider">
              AUTHORITATIVE MULTIPLAYER ENGINE • V1.0.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Player Call-sign Tag */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-750 rounded px-3 py-1.5">
            <User size={15} className="text-cyan-400" />
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value.substring(0, 16))}
              placeholder="Enter Call-sign"
              className="bg-transparent text-xs font-mono font-bold text-slate-200 outline-none w-28 uppercase"
            />
          </div>

          {/* Server Ping */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs">
            <Wifi size={14} className="text-emerald-400" />
            <span className="text-emerald-400 font-bold">{ping > 0 ? `${ping}ms` : 'READY'}</span>
          </div>
        </div>
      </div>

      {/* Center Hero Branding & Menu Actions */}
      <div className="flex flex-col items-center justify-center text-center gap-8 z-10 max-w-2xl mx-auto my-auto">
        {/* Animated Title */}
        <div className="flex flex-col items-center gap-2">
          <Badge variant="cyan" size="md">
            FAST-PACED BROWSER ARCADE FPS
          </Badge>
          <h1 className="font-mono text-6xl md:text-7xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-pink-500 drop-shadow-2xl">
            PULSEFIRE
          </h1>
          <p className="text-xs font-mono text-slate-400 max-w-md tracking-wider">
            Up to 20 operators clash in authoritative real-time combat. Original arsenal, kinetic low-poly arenas, instant browser action.
          </p>
        </div>

        {/* Action Menu Stack */}
        <div className="w-full max-w-md flex flex-col gap-3">
          <Button
            variant="cyan"
            size="xl"
            icon={<Play size={20} />}
            disabled={isQuickPlaying}
            onClick={handleQuickPlay}
            className="w-full"
          >
            {isQuickPlaying ? 'CONNECTING...' : 'QUICK PLAY'}
          </Button>

          <div className="grid grid-cols-2 gap-3">
            <Button
              data-testid="create-room-btn"
              variant="pink"
              size="lg"
              icon={<PlusCircle size={18} />}
              onClick={() => setShowCreateModal(true)}
            >
              CREATE ROOM
            </Button>

            <Button
              data-testid="join-room-btn"
              variant="ghost"
              size="lg"
              icon={<Users size={18} />}
              onClick={() => setShowJoinModal(true)}
            >
              JOIN ROOM
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              variant="dark"
              size="md"
              icon={<HelpCircle size={16} />}
              onClick={() => setShowHowToPlayModal(true)}
            >
              HOW TO PLAY
            </Button>

            <Button
              variant="dark"
              size="md"
              icon={<Settings size={16} />}
              onClick={() => setShowSettingsModal(true)}
            >
              SETTINGS
            </Button>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 z-10 border-t border-slate-800/80 pt-4">
        <span>© 2026 PULSEFIRE ARENA • OPEN-SOURCE BROWSER MULTIPLAYER FPS</span>
        <div className="flex items-center gap-4">
          <span>NEXT.JS</span>
          <span>THREE.JS</span>
          <span>RAPIER</span>
          <span>COLYSEUS AUTHORITATIVE</span>
        </div>
      </div>

      {/* Modals */}
      <CreateRoomModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={() => {}}
      />
      <JoinRoomModal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        onJoined={() => {}}
      />
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />
      <HowToPlayModal
        isOpen={showHowToPlayModal}
        onClose={() => setShowHowToPlayModal(false)}
      />
    </div>
  );
}
