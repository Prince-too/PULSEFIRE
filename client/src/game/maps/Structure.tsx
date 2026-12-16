'use client';

import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { MapObstacle } from '../../../../shared/src/maps';
import { faceHasDoor } from '../../../../shared/src/solids';

useGLTF.preload('/models/bay.glb');
useGLTF.preload('/models/door.glb');
useGLTF.preload('/models/block.glb');
useGLTF.preload('/models/crate.glb');
useGLTF.preload('/models/container.glb');
useGLTF.preload('/models/barrier.glb');
useGLTF.preload('/models/radome.glb');

const BAY_W = 4;
const BAY_H = 3.05;

const Piece: React.FC<{ url: string; position?: [number, number, number]; rotation?: [number, number, number]; scale?: [number, number, number] }> = ({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
}) => {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={obj} position={position} rotation={rotation} scale={scale} />;
};

export const StreetModule: React.FC<{ position: [number, number, number]; rotation?: [number, number, number] }> = ({ position, rotation = [0, 0, 0] }) => (
  <Piece url="/models/block.glb" position={position} rotation={rotation} />
);

const BayFace: React.FC<{ along: number; height: number; depth: number; axis: 'x' | 'z'; doors: boolean }> = ({ along, height, depth, axis, doors }) => {
  const cols = Math.max(1, Math.floor(along / BAY_W));
  const rows = Math.max(1, Math.floor(height / BAY_H));
  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const offset = -((cols - 1) * BAY_W) / 2 + col * BAY_W;
      const y = -height / 2 + BAY_H / 2 + row * BAY_H;
      const door = doors && row === 0 && col === Math.floor(cols / 2);
      for (const side of [1, -1]) {
        const position: [number, number, number] = axis === 'z' ? [offset, y, side * depth / 2] : [side * depth / 2, y, offset];
        const rotation: [number, number, number] = axis === 'z'
          ? [0, side > 0 ? 0 : Math.PI, 0]
          : [0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0];
        tiles.push(
          <Piece key={`${axis}-${side}-${row}-${col}`} url={door ? '/models/door.glb' : '/models/bay.glb'} position={position} rotation={rotation} />
        );
      }
    }
  }
  return <group>{tiles}</group>;
};

export const Structure: React.FC<{ obs: MapObstacle; trim: string }> = ({ obs, trim }) => {
  const w = obs.sizeX;
  const h = obs.sizeY;
  const d = obs.sizeZ;
  const name = (obs.name || '').toLowerCase();
  const bottom = -h / 2;

  if (name.includes('truck') || name.includes('container') || name.includes('cargo')) {
    return <Piece url="/models/container.glb" position={[0, bottom, 0]} scale={[w / 2.4, d / 6, h / 2.5]} />;
  }
  if (name.includes('core') || name.includes('reactor') || name.includes('radome')) {
    return (
      <group position={[0, bottom, 0]}>
        <Piece url="/models/radome.glb" scale={[w / 8, d / 8, h / 8]} />
      </group>
    );
  }
  if (h < 2.2) {
    return <Piece url={name.includes('crate') || name.includes('box') ? '/models/crate.glb' : '/models/barrier.glb'} position={[0, bottom, 0]} scale={[w / 2.2, d / 0.9, h / 0.9]} />;
  }

  const room = Math.min(w, d) > 5;
  return (
    <group>
      <mesh position={[0, bottom + 0.06, 0]} receiveShadow>
        <boxGeometry args={[w * 0.92, 0.1, d * 0.92]} />
        <meshStandardMaterial color="#2c333d" roughness={0.9} />
      </mesh>
      {room && (
        <group>
          <mesh position={[0, bottom + 1.6, 0]}>
            <boxGeometry args={[0.18, 3.1, 0.18]} />
            <meshStandardMaterial color="#3a424e" roughness={0.7} />
          </mesh>
          <mesh position={[0, h / 2 - 0.35, 0]}>
            <boxGeometry args={[Math.min(w * 0.7, 8), 0.06, 0.12]} />
            <meshStandardMaterial color={trim} emissive={trim} emissiveIntensity={0.35} />
          </mesh>
        </group>
      )}
      <BayFace along={w} height={h} depth={d} axis="z" doors={faceHasDoor(obs, w)} />
      {d > 3 && <BayFace along={d} height={h} depth={w} axis="x" doors={faceHasDoor(obs, d)} />}
    </group>
  );
};
