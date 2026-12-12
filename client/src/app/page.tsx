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
import { PauseMenu } from '../components/hud/PauseMenu';
import { MainMenu } from '../components/menu/MainMenu';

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
        <PauseMenu />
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


  return (
    <>
      <MainMenu
        playerName={playerName}
        setPlayerName={setPlayerName}
        ping={ping}
        isQuickPlaying={isQuickPlaying}
        onQuickPlay={handleQuickPlay}
        onCreate={() => setShowCreateModal(true)}
        onJoin={() => setShowJoinModal(true)}
        onSettings={() => setShowSettingsModal(true)}
        onManual={() => setShowHowToPlayModal(true)}
      />
      <CreateRoomModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onCreated={() => {}} />
      <JoinRoomModal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} onJoined={() => {}} />
      <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />
      <HowToPlayModal isOpen={showHowToPlayModal} onClose={() => setShowHowToPlayModal(false)} />
    </>
  );
}
