'use client';

import React from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RemotePlayer } from '../../game/canvas/RemotePlayer';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { useGameStore } from '../../store/useGameStore';

const Turntable: React.FC<{ characterId: string }> = ({ characterId }) => {
  return (
    <group>
      <RemotePlayer
        id="preview"
        name=" "
        team="alpha"
        targetX={0}
        targetY={0}
        targetZ={0}
        yaw={0}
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
      <Canvas camera={{ position: [0.55, 1.35, -2.35], fov: 28 }}>
        <color attach="background" args={['#0b0d12']} />
        <ambientLight intensity={1.1} />
        <directionalLight position={[0, 3, -4]} intensity={2.4} />
        <directionalLight position={[2, 4, 2]} intensity={0.8} color={char.accentColor} />
        <Turntable characterId={characterId} />
        <OrbitControls target={[0, 1.15, 0]} enablePan={false} minDistance={1.5} maxDistance={4.2} />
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
