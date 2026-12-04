'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';

interface ArenaMapProps {
  mapId: MapId;
}

export const ArenaMap: React.FC<ArenaMapProps> = ({ mapId }) => {
  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_DISTRICT];
  const jumpPadsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (jumpPadsRef.current) {
      const t = state.clock.getElapsedTime();
      jumpPadsRef.current.children.forEach((child, idx) => {
        child.rotation.y = t * 1.6 + idx;
      });
    }
  });

  const [groundW, groundD] = mapDef.groundSize;

  // Map thematic parameters
  const isNeon = mapId === MapId.NEON_DISTRICT;
  const isDesert = mapId === MapId.DESERT_OUTPOST;
  const isArctic = mapId === MapId.ARCTIC_RESEARCH;
  const isIndustrial = mapId === MapId.INDUSTRIAL_CORE;

  const floorColor = isNeon
    ? '#090e1c'
    : isDesert
    ? '#5c4627'
    : isArctic
    ? '#1e2d3d'
    : '#1c1917';

  const gridMain = isNeon
    ? '#00f0ff'
    : isDesert
    ? '#f59e0b'
    : isArctic
    ? '#38bdf8'
    : '#f97316';

  const gridSub = isNeon
    ? '#1e293b'
    : isDesert
    ? '#78350f'
    : isArctic
    ? '#0f172a'
    : '#292524';

  const boundaryColor = isNeon
    ? '#0284c7'
    : isDesert
    ? '#d97706'
    : isArctic
    ? '#0284c7'
    : '#ea580c';

  return (
    <group>
      {/* 1. Main Floor Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[groundW, groundD, 32, 32]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={isDesert ? 0.9 : 0.4}
          metalness={isNeon || isIndustrial ? 0.6 : 0.1}
        />
      </mesh>

      {/* 2. Tactical Grid Overlay */}
      <gridHelper
        args={[Math.max(groundW, groundD), Math.floor(Math.max(groundW, groundD) / 2), gridMain, gridSub]}
        position={[0, 0.015, 0]}
      />

      {/* 3. Outer Perimeter Containment Barriers */}
      {/* North Wall */}
      <mesh position={[0, 2.5, -groundD / 2]}>
        <boxGeometry args={[groundW, 5, 0.6]} />
        <meshStandardMaterial color={boundaryColor} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 5, -groundD / 2]}>
        <boxGeometry args={[groundW, 0.15, 0.8]} />
        <meshBasicMaterial color={gridMain} />
      </mesh>

      {/* South Wall */}
      <mesh position={[0, 2.5, groundD / 2]}>
        <boxGeometry args={[groundW, 5, 0.6]} />
        <meshStandardMaterial color={boundaryColor} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 5, groundD / 2]}>
        <boxGeometry args={[groundW, 0.15, 0.8]} />
        <meshBasicMaterial color={gridMain} />
      </mesh>

      {/* West Wall */}
      <mesh position={[-groundW / 2, 2.5, 0]}>
        <boxGeometry args={[0.6, 5, groundD]} />
        <meshStandardMaterial color={boundaryColor} transparent opacity={0.35} />
      </mesh>
      <mesh position={[-groundW / 2, 5, 0]}>
        <boxGeometry args={[0.8, 0.15, groundD]} />
        <meshBasicMaterial color={gridMain} />
      </mesh>

      {/* East Wall */}
      <mesh position={[groundW / 2, 2.5, 0]}>
        <boxGeometry args={[0.6, 5, groundD]} />
        <meshStandardMaterial color={boundaryColor} transparent opacity={0.35} />
      </mesh>
      <mesh position={[groundW / 2, 5, 0]}>
        <boxGeometry args={[0.8, 0.15, groundD]} />
        <meshBasicMaterial color={gridMain} />
      </mesh>

      {/* 4. Thematic Backdrop Elements */}
      {isNeon && (
        <group>
          {/* Cyberpunk Skyscrapers in Sky */}
          {[-55, -35, 35, 55].map((x, i) =>
            [-60, 60].map((z, j) => (
              <mesh key={`bldg_${i}_${j}`} position={[x, 25, z]}>
                <boxGeometry args={[14, 50, 14]} />
                <meshStandardMaterial color="#0b132b" metalness={0.9} roughness={0.2} />
              </mesh>
            ))
          )}
        </group>
      )}

      {isDesert && (
        <group>
          {/* Distant Canyon Mesas */}
          {[-60, 60].map((x, i) =>
            [-50, 0, 50].map((z, j) => (
              <mesh key={`canyon_${i}_${j}`} position={[x, 15, z]}>
                <cylinderGeometry args={[12, 18, 30, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.95} />
              </mesh>
            ))
          )}
        </group>
      )}

      {isArctic && (
        <group>
          {/* Ice Glaciers & Research Radomes */}
          {[-50, 50].map((x, i) => (
            <mesh key={`dome_${i}`} position={[x, 8, 0]}>
              <sphereGeometry args={[12, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.4} roughness={0.3} />
            </mesh>
          ))}
        </group>
      )}

      {isIndustrial && (
        <group>
          {/* Smelting Chimneys & Exhaust Pipes */}
          {[-45, 45].map((x, i) => (
            <mesh key={`chim_${i}`} position={[x, 22, -45]}>
              <cylinderGeometry args={[3, 4.5, 44, 12]} />
              <meshStandardMaterial color="#292524" metalness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. Static Obstacles & Tactical Cover */}
      {mapDef.obstacles.map((obs, idx) => (
        <group key={`obs_${idx}`} position={[obs.x, obs.y, obs.z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[obs.sizeX, obs.sizeY, obs.sizeZ]} />
            <meshStandardMaterial
              color={obs.color || (isDesert ? '#78350f' : isArctic ? '#334155' : '#1e293b')}
              metalness={isNeon || isIndustrial ? 0.75 : 0.3}
              roughness={0.35}
            />
          </mesh>
          {/* Neon / Accent Trim Outline on Top of Obstacle */}
          <mesh position={[0, obs.sizeY / 2 + 0.02, 0]}>
            <boxGeometry args={[obs.sizeX + 0.05, 0.06, obs.sizeZ + 0.05]} />
            <meshBasicMaterial color={gridMain} />
          </mesh>
        </group>
      ))}

      {/* 6. Kinetic Jump Pads */}
      <group ref={jumpPadsRef}>
        {(mapDef.jumpPads || []).map((pad, idx) => (
          <group key={`pad_${idx}`} position={[pad.x, pad.y, pad.z]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[pad.radius, pad.radius + 0.25, 0.12, 16]} />
              <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[pad.radius * 0.35, pad.radius * 0.85, 16]} />
              <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} />
            </mesh>
            <pointLight color="#10b981" intensity={2.8} distance={8} position={[0, 0.8, 0]} />
          </group>
        ))}
      </group>
    </group>
  );
};
