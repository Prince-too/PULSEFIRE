'use client';

import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { MapObstacle } from '../../../../shared/src/maps';

useGLTF.preload('/models/facade.glb');
useGLTF.preload('/models/crate.glb');
useGLTF.preload('/models/container.glb');
useGLTF.preload('/models/barrier.glb');
useGLTF.preload('/models/radome.glb');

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
  <Piece url="/models/facade.glb" position={position} rotation={rotation} scale={[1, 1.35, 1]} />
);

export const Structure: React.FC<{ obs: MapObstacle; trim: string }> = ({ obs }) => {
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

  return (
    <group>
      <mesh position={[0, bottom + 0.08, 0]} receiveShadow>
        <boxGeometry args={[w + 0.2, 0.16, d + 0.2]} />
        <meshStandardMaterial color="#2a313c" roughness={0.9} />
      </mesh>
      <FacadeRun width={w} height={h} depth={d} axis="z" />
      {w > 5 && <FacadeRun width={d} height={h} depth={w} axis="x" />}
    </group>
  );
};

const FacadeRun: React.FC<{ width: number; height: number; depth: number; axis: 'x' | 'z' }> = ({ width, height, depth, axis }) => {
  const count = Math.max(1, Math.round(width / 4));
  const span = width / count;
  const rows = height > 4.8 ? 2 : 1;
  const rowH = height / rows;
  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < count; i++) {
      const along = -width / 2 + span * (i + 0.5);
      const y = -height / 2 + rowH * (row + 0.5);
      const scale: [number, number, number] = [span / 4, rowH / 3, 1];
      for (const side of [1, -1]) {
        const position: [number, number, number] = axis === 'z' ? [along, y, side * depth / 2] : [side * depth / 2, y, along];
        const rotation: [number, number, number] = axis === 'z' ? [0, side > 0 ? 0 : Math.PI, 0] : [0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0];
        tiles.push(
          <Piece key={`${axis}-${side}-${row}-${i}`} url="/models/facade.glb" position={position} rotation={rotation} scale={scale} />
        );
      }
    }
  }
  return <group>{tiles}</group>;
};
