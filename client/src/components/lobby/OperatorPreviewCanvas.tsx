'use client';

import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OperatorModel } from '../../game/canvas/OperatorModel';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';

interface TurntableProps {
  characterId: string;
  yawOffset: number;
}

const OperatorTurntable: React.FC<TurntableProps> = ({ characterId, yawOffset }) => {
  const groupRef = useRef<THREE.Group>(null);
  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        yawOffset,
        Math.min(1, delta * 12)
      );
    }
  });

  return (
    <group position={[0, -0.98, 0]}>
      <group ref={groupRef}>
        <OperatorModel characterId={characterId} team="preview" showWeapon={false} />
      </group>
      {/* Tactical Pedestal Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.48, 0.56, 32]} />
        <meshBasicMaterial color={charDef.accentColor} transparent opacity={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.5, 32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.2} />
      </mesh>
    </group>
  );
};

interface OperatorPreviewCanvasProps {
  characterId: string;
}

export const OperatorPreviewCanvas: React.FC<OperatorPreviewCanvasProps> = ({ characterId }) => {
  const [yawOffset, setYawOffset] = useState(0.35);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  return (
    <div
      className="relative w-full h-56 rounded-lg overflow-hidden bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 cursor-grab active:cursor-grabbing select-none"
      onPointerDown={(e) => {
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        setYawOffset((prev) => prev + dx * 0.012);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
    >
      <Canvas camera={{ position: [0, 0.14, 2.8], fov: 36, near: 0.1, far: 30 }}>
        <color attach="background" args={['#090e1a']} />
        <hemisphereLight args={['#e2e8f0', '#1e293b', 1.3]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[2.5, 4, 3]} intensity={1.9} color="#ffffff" />
        <directionalLight position={[-3, 2, -2]} intensity={1.2} color="#38bdf8" />
        <OperatorTurntable characterId={characterId} yawOffset={yawOffset} />
      </Canvas>

      <div className="absolute top-2.5 right-3 text-[10px] font-bold tracking-widest text-slate-400 pointer-events-none">
        DRAG TO ORBIT
      </div>
    </div>
  );
};
