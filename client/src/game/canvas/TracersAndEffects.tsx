'use client';

import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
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
  const barriersGroupRef = useRef<THREE.Group>(null);
  const smokesGroupRef = useRef<THREE.Group>(null);
  const recoveryFieldsGroupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const room = colyseusManager.room;
    if (!room || !room.state) return;

    // 1. Render Projectiles (Rocket/Plasma balls)
    if (projectilesGroupRef.current) {
      const activeProjectiles = room.state.projectiles || [];
      while (projectilesGroupRef.current.children.length < activeProjectiles.length) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 12),
          new THREE.MeshBasicMaterial({ color: '#10b981' })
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
        }
      });
    }

    // 2. Render Tactical Barriers (Engineer Ability)
    if (barriersGroupRef.current) {
      const barriers = room.state.barriers || [];
      while (barriersGroupRef.current.children.length < barriers.length) {
        const barrierMesh = new THREE.Mesh(
          new THREE.BoxGeometry(4.0, 2.4, 0.4),
          new THREE.MeshStandardMaterial({
            color: '#00f0ff',
            transparent: true,
            opacity: 0.65,
            metalness: 0.8,
            roughness: 0.2,
            emissive: '#0284c7',
            emissiveIntensity: 0.4,
          })
        );
        barriersGroupRef.current.add(barrierMesh);
      }
      while (barriersGroupRef.current.children.length > barriers.length) {
        barriersGroupRef.current.remove(barriersGroupRef.current.children[0]);
      }

      barriers.forEach((b: any, idx: number) => {
        const child = barriersGroupRef.current?.children[idx];
        if (child) {
          child.position.set(b.x, b.y + 1.2, b.z);
          child.rotation.y = b.rotationY || 0;
        }
      });
    }

    // 3. Render Smoke Clouds (Controller Ability)
    if (smokesGroupRef.current) {
      const smokes = room.state.smokes || [];
      while (smokesGroupRef.current.children.length < smokes.length) {
        const smokeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(5.0, 16, 16),
          new THREE.MeshStandardMaterial({
            color: '#64748b',
            transparent: true,
            opacity: 0.82,
            roughness: 0.9,
          })
        );
        smokesGroupRef.current.add(smokeMesh);
      }
      while (smokesGroupRef.current.children.length > smokes.length) {
        smokesGroupRef.current.remove(smokesGroupRef.current.children[0]);
      }

      smokes.forEach((s: any, idx: number) => {
        const child = smokesGroupRef.current?.children[idx];
        if (child) {
          child.position.set(s.x, s.y + 2.5, s.z);
          // Slow breathing animation
          const pulse = 1 + Math.sin(state.clock.elapsedTime * 2 + idx) * 0.05;
          child.scale.set(pulse, pulse, pulse);
        }
      });
    }

    // 4. Render Nanite Recovery Fields (Medic Ability)
    if (recoveryFieldsGroupRef.current) {
      const fields = room.state.recoveryFields || [];
      while (recoveryFieldsGroupRef.current.children.length < fields.length) {
        const group = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.5, 4.5, 24),
          new THREE.MeshBasicMaterial({
            color: '#10b981',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.6,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        group.add(ring);
        recoveryFieldsGroupRef.current.add(group);
      }
      while (recoveryFieldsGroupRef.current.children.length > fields.length) {
        recoveryFieldsGroupRef.current.remove(recoveryFieldsGroupRef.current.children[0]);
      }

      fields.forEach((f: any, idx: number) => {
        const child = recoveryFieldsGroupRef.current?.children[idx];
        if (child) {
          child.position.set(f.x, f.y + 0.08, f.z);
          child.rotation.y = state.clock.elapsedTime * 0.8;
        }
      });
    }
  });

  return (
    <group>
      {/* Projectiles */}
      <group ref={projectilesGroupRef} />

      {/* Deployable Barriers */}
      <group ref={barriersGroupRef} />

      {/* Smoke Devices */}
      <group ref={smokesGroupRef} />

      {/* Nanite Recovery Rings */}
      <group ref={recoveryFieldsGroupRef} />

      {/* High-speed Bullet Tracers */}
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
                linewidth: 3,
                transparent: true,
                opacity: 0.9,
              })
            )}
          />
        );
      })}
    </group>
  );
};
