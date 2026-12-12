'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { GltfCharge } from '../assets/GltfWeapon';

export const BombCharge: React.FC = () => {
  const status = useGameStore((s) => s.bombStatus);
  const x = useGameStore((s) => s.bombX);
  const y = useGameStore((s) => s.bombY);
  const z = useGameStore((s) => s.bombZ);
  const fuse = useGameStore((s) => s.bombFuse);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (!lightRef.current) return;
    const pulse = 0.45 + Math.sin(state.clock.elapsedTime * (status === 'planted' ? 10 : 3)) * 0.4;
    lightRef.current.intensity = status === 'planted' ? 1.6 + pulse : 0.35;
  });

  if (status !== 'dropped' && status !== 'planted' && status !== 'defused') return null;

  const armed = status === 'planted';
  const lamp = armed ? (fuse < 10 ? '#ef4444' : '#f97316') : status === 'defused' ? '#22c55e' : '#eab308';

  return (
    <group position={[x, armed || status === 'defused' ? 0.22 : 0.18, z]}>
      <GltfCharge />
      <mesh visible={false} castShadow>
        <boxGeometry args={[0.46, 0.28, 0.34]} />
        <meshStandardMaterial color="#1c1917" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.08, 0.175]}>
        <boxGeometry args={[0.22, 0.08, 0.02]} />
        <meshBasicMaterial color={lamp} />
      </mesh>
      <mesh position={[-0.12, 0.16, 0]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[0.16, 0.03, 0.05]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.7} />
      </mesh>
      <mesh position={[0.1, 0.16, 0.02]}>
        <cylinderGeometry args={[0.045, 0.045, 0.04, 10]} />
        <meshStandardMaterial color="#44403c" metalness={0.6} />
      </mesh>
      <pointLight ref={lightRef} color={lamp} distance={7} intensity={0.6} position={[0, 0.4, 0]} />
    </group>
  );
};
