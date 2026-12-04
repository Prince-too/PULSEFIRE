'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGameStore } from '../../../store/useGameStore';
import { colyseusManager } from '../../../game/network/ColyseusManager';
import { LobbyView } from '../../../components/lobby/LobbyView';
import { GameCanvas } from '../../../game/canvas/GameCanvas';
import { Crosshair } from '../../../components/hud/Crosshair';
import { Hitmarker } from '../../../components/hud/Hitmarker';
import { WeaponHUD } from '../../../components/hud/WeaponHUD';
import { HealthHUD } from '../../../components/hud/HealthHUD';
import { KillFeed } from '../../../components/hud/KillFeed';
import { MatchTimer } from '../../../components/hud/MatchTimer';
import { Scoreboard } from '../../../components/hud/Scoreboard';
import { RespawnScreen } from '../../../components/hud/RespawnScreen';
import { BuyMenu } from '../../../components/hud/BuyMenu';
import { FlashOverlay } from '../../../components/hud/FlashOverlay';
import { PostMatchScreen } from '../../../components/postmatch/PostMatchScreen';
import { DebugOverlay } from '../../../components/debug/DebugOverlay';
import { Button } from '../../../components/ui/Button';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const code = (params.code as string)?.toUpperCase();

  const isConnected = useGameStore((s) => s.isConnected);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const playerName = useGameStore((s) => s.playerName);
  const serverUrl = useGameStore((s) => s.serverUrl);

  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;

    let isMounted = true;

    async function joinRoom() {
      try {
        setIsConnecting(true);
        setError(null);
        await colyseusManager.connectOrJoin(serverUrl, {
          roomCode: code,
          playerName,
        });
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || `Failed to join sector room: ${code}`);
        }
      } finally {
        if (isMounted) {
          setIsConnecting(false);
        }
      }
    }

    joinRoom();

    return () => {
      isMounted = false;
    };
  }, [code, playerName, serverUrl]);

  if (isConnecting) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center gap-4 bg-arcade-darkest text-slate-100 font-mono">
        <Loader2 size={36} className="text-cyan-400 animate-spin" />
        <h2 className="text-lg font-bold tracking-widest uppercase">
          ESTABLISHING UPLINK TO SECTOR: {code}...
        </h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center gap-5 bg-arcade-darkest text-slate-100 font-mono p-6 text-center">
        <div className="p-4 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 max-w-md">
          {error}
        </div>
        <Button
          variant="cyan"
          icon={<ArrowLeft size={16} />}
          onClick={() => router.push('/')}
        >
          Return to Headquarters
        </Button>
      </div>
    );
  }

  // Active in-game match
  if (isConnected && (matchStatus === 'in_progress' || matchStatus === 'starting' || matchStatus === 'ended')) {
    return (
      <div className="relative w-screen h-screen overflow-hidden bg-arcade-darkest">
        <GameCanvas />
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

  // Lobby
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-arcade-darkest">
      <LobbyView
        onLeave={() => {
          colyseusManager.leave();
          router.push('/');
        }}
      />
      <DebugOverlay />
    </div>
  );
}
