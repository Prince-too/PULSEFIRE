'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../network/ColyseusManager';
import { ArenaMap } from '../maps/ArenaMap';
import { FPSControls } from '../controls/FPSControls';
import { RemotePlayer } from './RemotePlayer';
import { TracersAndEffects, TracerItem } from './TracersAndEffects';
import { MAP_REGISTRY, MapId } from '../../../../shared/src/maps';

export const GameCanvas: React.FC = () => {
  const mapId = useGameStore((s) => s.mapId);
  const fov = useGameStore((s) => s.fov);
  const [tracers, setTracers] = useState<TracerItem[]>([]);
  const [remotePlayers, setRemotePlayers] = useState<any[]>([]);

  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_DISTRICT];

  // Tracers management
  const handleAddTracer = useCallback((start: THREE.Vector3, end: THREE.Vector3, color: string) => {
    const newTracer: TracerItem = {
      id: `tr_${Date.now()}_${Math.random()}`,
      start,
      end,
      color,
      createdAt: Date.now(),
    };
    setTracers((prev) => [...prev.slice(-24), newTracer]);
  }, []);

  // Listen to remote tracer events from network
  useEffect(() => {
    const unsubscribe = colyseusManager.onRemoteTracer((event) => {
      handleAddTracer(
        new THREE.Vector3(event.start.x, event.start.y, event.start.z),
        new THREE.Vector3(event.end.x, event.end.y, event.end.z),
        event.color
      );
    });
    return () => unsubscribe();
  }, [handleAddTracer]);

  // Tracers decay cleanup
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setTracers((prev) => {
        const next = prev.filter((t) => now - t.createdAt < 120);
        return next.length === prev.length ? prev : next;
      });
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Sync remote players from room state
  useEffect(() => {
    const interval = setInterval(() => {
      const room = colyseusManager.room;
      if (!room || !room.state) {
        setRemotePlayers((prev) => (prev.length === 0 ? prev : []));
        return;
      }

      const myId = room.sessionId;
      const list: any[] = [];
      room.state.players.forEach((p: any, id: string) => {
        if (id !== myId) {
          list.push({
            id: p.id,
            name: p.name,
            team: p.team,
            x: p.x,
            y: p.y,
            z: p.z,
            yaw: p.yaw,
            pitch: p.pitch,
            health: p.health,
            maxHealth: p.maxHealth,
            armor: p.armor,
            maxArmor: p.maxArmor,
            weaponId: p.currentWeapon,
            isDead: p.isDead,
            isCrouching: p.isCrouching,
          });
        }
      });

      setRemotePlayers((prev) => {
        if (prev.length !== list.length) return list;
        let changed = false;
        for (let i = 0; i < list.length; i++) {
          const a = prev[i];
          const b = list[i];
          if (!a || a.id !== b.id || Math.abs(a.x - b.x) > 0.01 || Math.abs(a.z - b.z) > 0.01 || Math.abs(a.yaw - b.yaw) > 0.02 || a.health !== b.health || a.armor !== b.armor || a.isDead !== b.isDead || a.weaponId !== b.weaponId) {
            changed = true;
            break;
          }
        }
        return changed ? list : prev;
      });
    }, 40); // 25Hz polling

    return () => clearInterval(interval);
  }, []);

  return (
    <div data-testid="game-canvas-container" className="relative w-full h-full cursor-crosshair">
      <Canvas
        data-testid="game-canvas"
        shadows
        camera={{ position: [0, 1.45, 0], fov, near: 0.1, far: 300 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        {/* Sky & Fog matching map definition */}
        <color attach="background" args={[mapDef.skyColor]} />
        <fog attach="fog" args={[mapDef.fogColor, mapDef.fogNear, mapDef.fogFar]} />

        {/* Global Lighting */}
        <ambientLight intensity={0.45} color={mapDef.skyColor} />
        <directionalLight
          position={[30, 48, 25]}
          intensity={1.3}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={160}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={60}
          shadow-camera-bottom={-60}
        />
        {/* Accent Tactical Arena Light */}
        <pointLight position={[0, 14, 0]} intensity={2.2} color="#00f0ff" distance={75} />

        {/* 3D Tactical Map */}
        <ArenaMap mapId={mapId} />

        {/* First Person Controls, Arms & Weapons */}
        <FPSControls onFireTracer={handleAddTracer} />

        {/* Assembled 3D Animated Remote Players */}
        {remotePlayers.map((player) => (
          <RemotePlayer
            key={player.id}
            id={player.id}
            name={player.name}
            team={player.team}
            targetX={player.x}
            targetY={player.y}
            targetZ={player.z}
            yaw={player.yaw}
            pitch={player.pitch}
            health={player.health}
            maxHealth={player.maxHealth}
            armor={player.armor}
            maxArmor={player.maxArmor}
            weaponId={player.weaponId}
            isDead={player.isDead}
            isCrouching={player.isCrouching}
          />
        ))}

        {/* Tracers, Projectiles & Tactical Entities */}
        <TracersAndEffects tracers={tracers} />
      </Canvas>

      {/* Screen Vignette Overlay */}
      <div className="absolute inset-0 vignette-overlay pointer-events-none" />
    </div>
  );
};
