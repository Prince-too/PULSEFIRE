'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../network/ColyseusManager';

export interface TracerItem {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: string;
  createdAt: number;
}

interface TracersAndEffectsProps {
  tracers: TracerItem[];
}

export const TracersAndEffects: React.FC<TracersAndEffectsProps> = ({ tracers }) => {
  const projectilesGroupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    // Projectiles rendered directly from room state
    const room = colyseusManager.room;
    if (!room || !projectilesGroupRef.current) return;

    // Fast sync of projectile positions
    const activeProjectiles = room.state.projectiles;
    while (projectilesGroupRef.current.children.length < activeProjectiles.length) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshBasicMaterial({ color: '#a855f7' })
      );
      projectilesGroupRef.current.add(mesh);
    }
    while (projectilesGroupRef.current.children.length > activeProjectiles.length) {
      projectilesGroupRef.current.remove(projectilesGroupRef.current.children[0]);
    }

    activeProjectiles.forEach((proj: any, idx: number) => {
      const child = projectilesGroupRef.current?.children[idx];
      if (child) {
        child.position.set(proj.x, proj.y, proj.z);
        const isPlasma = proj.weaponId === 'plasma_cannon';
        (child as THREE.Mesh).scale.setScalar(isPlasma ? 1.8 : 1.0);
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(isPlasma ? '#10b981' : '#a855f7');
      }
    });
  });

  return (
    <group>
      {/* Projectiles */}
      <group ref={projectilesGroupRef} />

      {/* Bullet Tracers */}
      {tracers.map((tracer) => {
        const points = [tracer.start, tracer.end];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);

        return (
          <primitive
            key={tracer.id}
            object={new THREE.Line(
              lineGeo,
              new THREE.LineBasicMaterial({
                color: tracer.color,
                linewidth: 2,
                transparent: true,
                opacity: 0.85,
              })
            )}
          />
        );
      })}
    </group>
  );
};
