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

  const facadeScale: [number, number, number] = [Math.max(0.6, w / 4), 1, Math.max(0.8, h / 3)];
  return (
    <group>
      <mesh position={[0, bottom + 0.08, 0]} receiveShadow>
        <boxGeometry args={[w + 0.4, 0.16, d + 0.4]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} />
      </mesh>
      <Piece url="/models/facade.glb" position={[0, 0, d / 2]} scale={facadeScale} />
      <Piece url="/models/facade.glb" position={[0, 0, -d / 2]} rotation={[0, Math.PI, 0]} scale={facadeScale} />
      {w > 4 && (
        <>
          <Piece url="/models/facade.glb" position={[w / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[Math.max(0.6, d / 4), 1, Math.max(0.8, h / 3)]} />
          <Piece url="/models/facade.glb" position={[-w / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[Math.max(0.6, d / 4), 1, Math.max(0.8, h / 3)]} />
        </>
      )}
    </group>
  );
};
