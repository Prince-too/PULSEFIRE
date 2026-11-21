'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';

interface ArenaMapProps {
  mapId: MapId;
}

export const ArenaMap: React.FC<ArenaMapProps> = ({ mapId }) => {
  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
  const jumpPadsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (jumpPadsRef.current) {
      const t = state.clock.getElapsedTime();
      jumpPadsRef.current.children.forEach((child, idx) => {
        child.rotation.y = t * 1.5 + idx;
      });
    }
  });

  const [groundW, groundD] = mapDef.groundSize;

  return (
    <group>
      {/* Main Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[groundW, groundD, 32, 32]} />
        <meshStandardMaterial
          color="#090e1c"
          roughness={0.7}
          metalness={0.3}
        />
      </mesh>

      {/* Grid Overlay on Floor */}
      <gridHelper
        args={[Math.max(groundW, groundD), Math.floor(Math.max(groundW, groundD) / 2), '#00f0ff', '#1e293b']}
        position={[0, 0.01, 0]}
      />

      {/* Arena Boundary Glow Rails */}
      {/* North */}
      <mesh position={[0, 1.5, -groundD / 2]}>
        <boxGeometry args={[groundW, 3, 0.5]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 3, -groundD / 2]}>
        <boxGeometry args={[groundW, 0.1, 0.6]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* South */}
      <mesh position={[0, 1.5, groundD / 2]}>
        <boxGeometry args={[groundW, 3, 0.5]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 3, groundD / 2]}>
        <boxGeometry args={[groundW, 0.1, 0.6]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* West */}
      <mesh position={[-groundW / 2, 1.5, 0]}>
        <boxGeometry args={[0.5, 3, groundD]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.35} />
      </mesh>
      <mesh position={[-groundW / 2, 3, 0]}>
        <boxGeometry args={[0.6, 0.1, groundD]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* East */}
      <mesh position={[groundW / 2, 1.5, 0]}>
        <boxGeometry args={[0.5, 3, groundD]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.35} />
      </mesh>
      <mesh position={[groundW / 2, 3, 0]}>
        <boxGeometry args={[0.6, 0.1, groundD]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* Static Map Obstacles & Tactical Cover */}
      {mapDef.obstacles.map((obs, idx) => (
        <group key={`obs_${idx}`} position={[obs.x, obs.y, obs.z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[obs.sizeX, obs.sizeY, obs.sizeZ]} />
            <meshStandardMaterial
              color={obs.color || '#1e293b'}
              metalness={0.65}
              roughness={0.4}
            />
          </mesh>
          {/* Neon Edge Highlight */}
          <mesh position={[0, obs.sizeY / 2, 0]}>
            <boxGeometry args={[obs.sizeX + 0.05, 0.08, obs.sizeZ + 0.05]} />
            <meshBasicMaterial color={obs.color ? '#00f0ff' : '#38bdf8'} />
          </mesh>
        </group>
      ))}

      {/* Jump Pads */}
      <group ref={jumpPadsRef}>
        {mapDef.jumpPads.map((pad, idx) => (
          <group key={`pad_${idx}`} position={[pad.x, pad.y, pad.z]}>
            {/* Pad Base */}
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[pad.radius, pad.radius + 0.2, 0.1, 16]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Pulsing Energy Ring */}
            <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[pad.radius * 0.4, pad.radius * 0.85, 16]} />
              <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} />
            </mesh>
            {/* Upward Energy Beacon Light */}
            <pointLight color="#10b981" intensity={2.5} distance={7} position={[0, 0.8, 0]} />
          </group>
        ))}
      </group>
    </group>
  );
};
