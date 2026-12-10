'use client';

import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { colyseusManager } from '../game/network/ColyseusManager';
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
import { BombHUD } from '../components/hud/BombHUD';
import { Play, PlusCircle, Users, HelpCircle, Settings, User, Wifi } from 'lucide-react';
import { soundEngine } from '../game/audio/soundEngine';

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
        <BombHUD />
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

  const tap = (fn: () => void) => {
    soundEngine.playBeep(false);
    fn();
  };

  // Otherwise, render Main Menu Screen
  return (
    <div className="relative h-screen w-screen overflow-y-auto bg-[#07080c] text-[#f5f5f4] select-none">
      <div className="pointer-events-none absolute inset-3 border border-white/10" />
      <div className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l border-t border-orange-500" />
      <div className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r border-t border-orange-500" />
      <div className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l border-sky-400/80" />
      <div className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b border-r border-sky-400/80" />

      <div className="relative z-10 flex h-full flex-col px-5 py-4 md:px-8 md:py-5">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <div className="text-[10px] tracking-[0.42em] text-orange-400">SECTOR DOSSIER // 07</div>
            <div className="font-display text-2xl font-bold tracking-[0.28em] md:text-3xl">PULSEFIRE</div>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 border border-white/15 bg-black/40 px-3 py-1.5">
              <User size={14} className="text-orange-400" />
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.substring(0, 16))}
                placeholder="CALLSIGN"
                aria-label="Callsign"
                className="w-28 bg-transparent text-xs font-bold uppercase tracking-[0.14em] text-stone-100 outline-none"
              />
            </label>
            <div className="hidden items-center gap-1.5 border border-white/15 px-3 py-1.5 text-[11px] tracking-[0.16em] text-emerald-300 sm:flex">
              <Wifi size={13} />
              {ping > 0 ? `${ping} MS` : 'LINK READY'}
            </div>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 py-4 lg:grid-cols-[320px_minmax(0,1fr)_280px]">
          <section className="ops-frame flex flex-col justify-between p-4">
            <div>
              <p className="text-[10px] tracking-[0.32em] text-stone-500">DEPLOYMENT</p>
              <h1 className="mt-2 font-display text-4xl font-bold leading-none tracking-wide text-stone-50">
                HOLD<br />THE SITES
              </h1>
              <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-stone-400">
                Alpha plants the charge. Bravo defuses it. Deadlock, Monsoon, Dustline, and Undercurrent are live sectors.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button className="ops-menu-btn" disabled={isQuickPlaying} onClick={() => tap(handleQuickPlay)}>
                  <span className="ops-index">01</span>
                  <Play size={15} />
                  {isQuickPlaying ? 'Connecting' : 'Quick Deploy'}
                </button>
                <button data-testid="create-room-btn" className="ops-menu-btn" onClick={() => tap(() => setShowCreateModal(true))}>
                  <span className="ops-index">02</span>
                  <PlusCircle size={15} />
                  Open Channel
                </button>
                <button data-testid="join-room-btn" className="ops-menu-btn" onClick={() => tap(() => setShowJoinModal(true))}>
                  <span className="ops-index">03</span>
                  <Users size={15} />
                  Join Squad
                </button>
                <button className="ops-menu-btn" onClick={() => tap(() => setShowHowToPlayModal(true))}>
                  <span className="ops-index">04</span>
                  <HelpCircle size={15} />
                  Field Manual
                </button>
                <button className="ops-menu-btn" onClick={() => tap(() => setShowSettingsModal(true))}>
                  <span className="ops-index">05</span>
                  <Settings size={15} />
                  Systems
                </button>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-[10px] tracking-[0.14em] text-stone-500">
              <div className="border border-white/10 px-2 py-2"><div className="text-stone-200">6</div>OPERATORS</div>
              <div className="border border-white/10 px-2 py-2"><div className="text-stone-200">2</div>SITES</div>
              <div className="border border-white/10 px-2 py-2"><div className="text-stone-200">40s</div>FUSE</div>
            </div>
          </section>

          <section className="ops-frame flex min-h-[280px] flex-col overflow-hidden">
            <img src="/briefing/cipher.jpg" alt="Cipher operator turnaround" className="min-h-0 w-full flex-1 object-cover object-[center_30%]" />
            <div className="border-t border-white/10 bg-[#0c0e12] px-4 py-3">
              <div className="text-[10px] tracking-[0.34em] text-violet-300">OPERATOR // CIPHER</div>
              <div className="font-display text-2xl font-bold tracking-wide">DISRUPTOR</div>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-stone-400">
                Matte kit, violet collar, and a wideband jammer. Pick an operator in the squad lobby before the buy phase.
              </p>
            </div>
          </section>

          <aside className="flex min-h-0 flex-col gap-3">
            <div className="ops-frame overflow-hidden bg-black">
              <img src="/briefing/carbine.jpg" alt="Pulse Carbine orthographic" className="h-32 w-full object-contain" />
              <div className="border-t border-white/10 px-3 py-2 text-[10px] tracking-[0.2em] text-stone-400">PULSE CARBINE · 5.56</div>
            </div>
            <div className="ops-frame overflow-hidden bg-black">
              <img src="/briefing/sidearm.jpg" alt="Apex-9 sidearm orthographic" className="h-32 w-full object-contain" />
              <div className="border-t border-white/10 px-3 py-2 text-[10px] tracking-[0.2em] text-stone-400">APEX-9 · 9MM SIDEARM</div>
            </div>
            <div className="ops-frame overflow-hidden bg-black">
              <img src="/briefing/deadlock.jpg" alt="Deadlock site layout" className="h-36 w-full object-contain" />
              <div className="border-t border-white/10 px-3 py-2 text-[10px] tracking-[0.2em] text-stone-400">DEADLOCK · MONSOON · DUSTLINE</div>
            </div>
          </aside>
        </div>

        <footer className="flex items-center justify-between border-t border-white/10 pt-3 text-[10px] tracking-[0.18em] text-stone-500">
          <span>PULSEFIRE TACTICAL</span>
          <span className="hidden sm:inline">A / B SITES · PLANT · DEFUSE</span>
        </footer>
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
