'use client';

import React, { useState, useEffect } from 'react';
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

  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_FACTORY];

  // Tracers cleanup
  const handleAddTracer = (start: THREE.Vector3, end: THREE.Vector3, color: string) => {
    const newTracer: TracerItem = {
      id: `tr_${Date.now()}_${Math.random()}`,
      start,
      end,
      color,
      createdAt: Date.now(),
    };
    setTracers((prev) => [...prev.slice(-12), newTracer]);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setTracers((prev) => prev.filter((t) => now - t.createdAt < 120));
    }, 40);
    return () => clearInterval(interval);
  }, []);

  // Poll remote players from room state
  useEffect(() => {
    const interval = setInterval(() => {
      const room = colyseusManager.room;
      if (!room) {
        setRemotePlayers([]);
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
            weaponId: p.currentWeapon,
            isDead: p.isDead,
          });
        }
      });
      setRemotePlayers(list);
    }, 33); // ~30Hz polling

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full h-full cursor-crosshair">
      <Canvas
        shadows
        camera={{ position: [0, 1.45, 0], fov, near: 0.1, far: 300 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        {/* Sky & Fog matching map definition */}
        <color attach="background" args={[mapDef.skyColor]} />
        <fog attach="fog" args={[mapDef.fogColor, mapDef.fogNear, mapDef.fogFar]} />

        {/* Global Lighting */}
        <ambientLight intensity={0.4} color="#88a0cc" />
        <directionalLight
          position={[25, 45, 20]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={120}
          shadow-camera-left={-50}
          shadow-camera-right={50}
          shadow-camera-top={50}
          shadow-camera-bottom={-50}
        />
        {/* Accent Cyber Fill Light */}
        <pointLight position={[0, 12, 0]} intensity={2.0} color="#00f0ff" distance={60} />

        {/* 3D Map */}
        <ArenaMap mapId={mapId} />

        {/* First Person Controls & Weapon */}
        <FPSControls onFireTracer={handleAddTracer} />

        {/* Remote Players (Up to 19 other players in real-time) */}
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
            weaponId={player.weaponId}
            isDead={player.isDead}
          />
        ))}

        {/* Tracers & Projectile Effects */}
        <TracersAndEffects tracers={tracers} />
      </Canvas>

      {/* Screen Vignette Overlay */}
      <div className="absolute inset-0 vignette-overlay pointer-events-none" />
    </div>
  );
};
