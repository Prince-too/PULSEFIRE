'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RemotePlayer } from '../../game/canvas/RemotePlayer';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { useGameStore } from '../../store/useGameStore';

const Turntable: React.FC<{ characterId: string }> = ({ characterId }) => {
  const rig = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (rig.current) rig.current.rotation.y += delta * 0.35;
  });
  return (
    <group ref={rig}>
      <RemotePlayer
        id="preview"
        name=" "
        team="alpha"
        targetX={0}
        targetY={0}
        targetZ={0}
        yaw={0.4}
        pitch={0}
        health={100}
        maxHealth={100}
        weaponId="pulse_rifle"
        characterId={characterId}
        isDead={false}
      />
    </group>
  );
};

export const OperatorStage: React.FC = () => {
  const characterId = useGameStore((s) => s.characterId);
  const char = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];

  return (
    <div className="relative h-72 overflow-hidden border border-slate-800 bg-[#0b0d12]">
      <Canvas camera={{ position: [1.5, 1.25, -2.6], fov: 32 }}>
        <color attach="background" args={['#0b0d12']} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 2]} intensity={1.6} />
        <directionalLight position={[-3, 2, -2]} intensity={0.4} color={char.accentColor} />
        <Turntable characterId={characterId} />
        <OrbitControls target={[0, 0.95, 0]} enablePan={false} minDistance={1.8} maxDistance={4.2} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <circleGeometry args={[1.3, 40]} />
          <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.6} />
        </mesh>
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3">
        <div className="text-[10px] tracking-[0.22em] text-slate-400">{char.role}</div>
        <div className="font-display text-2xl font-bold text-white">{char.name}</div>
        <div className="text-[11px] text-slate-300">{char.ability.name} · {char.ability.keybind}</div>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 text-[10px] tracking-[0.16em] text-slate-500">DRAG TO ORBIT</div>
    </div>
  );
};
