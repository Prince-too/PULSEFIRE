'use client';

import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../network/ColyseusManager';
import { ArenaMap } from '../maps/ArenaMap';
import { FPSControls } from '../controls/FPSControls';
import { RemotePlayer } from './RemotePlayer';
import { TracersAndEffects, TracerItem, ImpactMarkItem } from './TracersAndEffects';
import { BombCharge } from './BombCharge';
import { MAP_REGISTRY, MapId } from '../../../../shared/src/maps';

export const GameCanvas: React.FC = () => {
  const mapId = useGameStore((s) => s.mapId);
  const fov = useGameStore((s) => s.fov);
  const [tracers, setTracers] = useState<TracerItem[]>([]);
  const [impactMarks, setImpactMarks] = useState<ImpactMarkItem[]>([]);
  const [remotePlayers, setRemotePlayers] = useState<any[]>([]);

  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.DEADLOCK];

  // Tracers & Impact Marks management
  const handleAddTracer = useCallback((start: THREE.Vector3, end: THREE.Vector3, color: string, isHit = false) => {
    const now = Date.now();
    const newTracer: TracerItem = {
      id: `tr_${now}_${Math.random()}`,
      start,
      end,
      color,
      isHit,
      createdAt: now,
    };
    setTracers((prev) => [...prev.slice(-24), newTracer]);

    // Add wall/surface or hit impact mark
    if (start.distanceTo(end) < 180) {
      const mark: ImpactMarkItem = {
        id: `mk_${now}_${Math.random()}`,
        position: end.clone(),
        color,
        isHit,
        createdAt: now,
      };
      setImpactMarks((prev) => [...prev.slice(-36), mark]);
    }
  }, []);

  // Listen to remote tracer events from network
  useEffect(() => {
    const unsubscribe = colyseusManager.onRemoteTracer((event) => {
      handleAddTracer(
        new THREE.Vector3(event.start.x, event.start.y, event.start.z),
        new THREE.Vector3(event.end.x, event.end.y, event.end.z),
        event.color,
        Boolean(event.isHit)
      );
    });
    return () => unsubscribe();
  }, [handleAddTracer]);

  // Tracers & impact marks decay cleanup
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setTracers((prev) => {
        const next = prev.filter((t) => now - t.createdAt < 260);
        return next.length === prev.length ? prev : next;
      });
      setImpactMarks((prev) => {
        const next = prev.filter((m) => now - m.createdAt < 8000);
        return next.length === prev.length ? prev : next;
      });
    }, 60);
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
            characterId: p.characterId,
            isDead: p.isDead,
            isCrouching: p.isCrouching,
            isReloading: p.isReloading,
            hasBomb: p.hasBomb,
          });
        }
      });

      setRemotePlayers((prev) => {
        if (prev.length !== list.length) return list;
        let changed = false;
        for (let i = 0; i < list.length; i++) {
          const a = prev[i];
          const b = list[i];
          if (!a || a.id !== b.id || Math.abs(a.x - b.x) > 0.01 || Math.abs(a.z - b.z) > 0.01 || Math.abs(a.yaw - b.yaw) > 0.02 || a.health !== b.health || a.armor !== b.armor || a.isDead !== b.isDead || a.weaponId !== b.weaponId || a.characterId !== b.characterId || a.isReloading !== b.isReloading || a.hasBomb !== b.hasBomb) {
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
        camera={{ position: [0, 1.45, 0], fov, near: 0.08, far: 480 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
        }}
      >
        {/* Sky & Fog matching map definition */}
        <color attach="background" args={[mapDef.skyColor]} />
        <fog attach="fog" args={[mapDef.fogColor, 70, 320]} />

        {/* Global 3-Point & Hemisphere Lighting (Visible Architectural & Character Readability) */}
        <hemisphereLight args={[mapDef.ambientLightColor, mapDef.groundColor, 1.4]} />
        <ambientLight intensity={0.85} color="#f8fafc" />
        <directionalLight
          position={[35, 55, 30]}
          intensity={2.2}
          color={mapDef.sunColor}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={240}
          shadow-camera-left={-90}
          shadow-camera-right={90}
          shadow-camera-top={90}
          shadow-camera-bottom={-90}
        />
        <directionalLight position={[-35, 30, -30]} intensity={0.9} color="#cbd5e1" />
        <directionalLight position={[10, 18, 90]} intensity={1.35} color="#f8fafc" />

        <Suspense fallback={null}>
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
            characterId={player.characterId}
            isDead={player.isDead}
            isCrouching={player.isCrouching}
            isReloading={player.isReloading}
            hasBomb={player.hasBomb}
          />
        ))}

        {/* Tracers, Projectiles & Tactical Entities */}
        <TracersAndEffects tracers={tracers} impactMarks={impactMarks} />
        <BombCharge />
        </Suspense>
      </Canvas>

      {/* Screen Vignette Overlay */}
      <div className="absolute inset-0 vignette-overlay pointer-events-none" />
    </div>
  );
};
