'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { WEAPON_REGISTRY, WeaponId } from '../../../../shared/src/weapons';

interface RemotePlayerProps {
  id: string;
  name: string;
  team: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  yaw: number;
  pitch: number;
  health: number;
  maxHealth: number;
  weaponId: string;
  isDead: boolean;
}

export const RemotePlayer: React.FC<RemotePlayerProps> = ({
  name,
  team,
  targetX,
  targetY,
  targetZ,
  yaw,
  pitch,
  health,
  maxHealth,
  weaponId,
  isDead,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Smooth position interpolation
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 20);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 20);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 20);

    // Smooth yaw rotation
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, yaw, delta * 20);

    // Head pitch
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, pitch, delta * 20);
    }
  });

  if (isDead) return null;

  const isAlpha = team === 'alpha';
  const isBravo = team === 'bravo';
  const accentColor = isAlpha ? '#00f0ff' : isBravo ? '#f43f5e' : '#f59e0b';
  const healthPct = Math.max(0, Math.min(1, health / maxHealth));

  return (
    <group ref={groupRef} position={[targetX, targetY, targetZ]}>
      {/* Overhead Name & Health HUD in 3D */}
      <group position={[0, 2.3, 0]}>
        <Text
          fontSize={0.22}
          color={accentColor}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#000000"
        >
          {name}
        </Text>
        {/* Health bar background */}
        <mesh position={[0, -0.16, 0]}>
          <planeGeometry args={[0.8, 0.08]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
        {/* Health bar foreground */}
        <mesh position={[(healthPct - 1) * 0.4, -0.16, 0.01]}>
          <planeGeometry args={[0.8 * healthPct, 0.07]} />
          <meshBasicMaterial color={healthPct > 0.3 ? '#10b981' : '#f43f5e'} />
        </mesh>
      </group>

      {/* Operator Torso */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[0.55, 0.75, 0.3]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Cyber Armor Core Chestpiece */}
      <mesh position={[0, 0.95, 0.16]}>
        <boxGeometry args={[0.35, 0.4, 0.06]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.6} />
      </mesh>

      {/* Head with Visor */}
      <group ref={headRef} position={[0, 1.55, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.32, 0.3]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Glowing Visor */}
        <mesh position={[0, 0.02, 0.16]}>
          <boxGeometry args={[0.26, 0.09, 0.04]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>
      </group>

      {/* Arms & Weapon */}
      <mesh position={[0.35, 0.95, -0.1]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.12, 0.55, 0.12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[-0.35, 0.95, -0.1]} rotation={[Math.PI / 4, 0, 0]}>
        <boxGeometry args={[0.12, 0.55, 0.12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Held Weapon Placeholder */}
      <mesh position={[0.22, 0.85, 0.4]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.08, 0.1, 0.55]} />
        <meshStandardMaterial color="#020617" metalness={0.9} />
      </mesh>

      {/* Legs */}
      <mesh position={[-0.16, 0.35, 0]} castShadow>
        <boxGeometry args={[0.18, 0.7, 0.2]} />
        <meshStandardMaterial color="#090d16" />
      </mesh>
      <mesh position={[0.16, 0.35, 0]} castShadow>
        <boxGeometry args={[0.18, 0.7, 0.2]} />
        <meshStandardMaterial color="#090d16" />
      </mesh>
    </group>
  );
};
