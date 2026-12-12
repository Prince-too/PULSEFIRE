'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { colyseusManager } from '../network/ColyseusManager';

export interface TracerItem {
  id: string;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: string;
  isHit?: boolean;
  createdAt: number;
}

export interface ImpactMarkItem {
  id: string;
  position: THREE.Vector3;
  color: string;
  isHit: boolean;
  createdAt: number;
}

interface TracersAndEffectsProps {
  tracers: TracerItem[];
  impactMarks?: ImpactMarkItem[];
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

const TracerBeam: React.FC<{ tracer: TracerItem }> = ({ tracer }) => {
  const { midpoint, length, quaternion } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(tracer.end, tracer.start);
    const len = Math.max(0.1, dir.length());
    const mid = new THREE.Vector3().addVectors(tracer.start, tracer.end).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir.clone().normalize());
    return { midpoint: mid, length: len, quaternion: q };
  }, [tracer.start, tracer.end]);

  return (
    <group>
      {/* Outer Glowing Tracer Beam */}
      <mesh position={midpoint} quaternion={quaternion}>
        <cylinderGeometry args={[0.022, 0.022, length, 6]} />
        <meshBasicMaterial color={tracer.color} transparent opacity={0.85} />
      </mesh>
      {/* Bright White Tracer Core */}
      <mesh position={midpoint} quaternion={quaternion}>
        <cylinderGeometry args={[0.009, 0.009, length, 5]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} />
      </mesh>
      {/* Impact Flash Burst at Endpoint */}
      <mesh position={tracer.end}>
        <sphereGeometry args={[tracer.isHit ? 0.22 : 0.14, 8, 8]} />
        <meshBasicMaterial color={tracer.isHit ? '#f43f5e' : '#fbbf24'} transparent opacity={0.9} />
      </mesh>
    </group>
  );
};

export const TracersAndEffects: React.FC<TracersAndEffectsProps> = ({ tracers, impactMarks = [] }) => {
  const projectilesGroupRef = useRef<THREE.Group>(null);
  const grenadesGroupRef = useRef<THREE.Group>(null);
  const barriersGroupRef = useRef<THREE.Group>(null);
  const smokesGroupRef = useRef<THREE.Group>(null);
  const recoveryFieldsGroupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const room = colyseusManager.room;
    if (!room || !room.state) return;

    // 1. Render Projectiles (Rocket/Plasma balls)
    if (projectilesGroupRef.current) {
      const activeProjectiles = room.state.projectiles || [];
      while (projectilesGroupRef.current.children.length < activeProjectiles.length) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 12, 12),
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

    // 2. Render Thrown Grenades (Flash, Frag, Smoke) in 3D Flight
    if (grenadesGroupRef.current) {
      const activeGrenades = room.state.grenades || [];
      while (grenadesGroupRef.current.children.length < activeGrenades.length) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#3f3f46', roughness: 0.55, metalness: 0.35 })
        );
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.06, 10),
          new THREE.MeshBasicMaterial({ color: '#f97316' })
        );
        grp.add(body);
        grp.add(band);
        grenadesGroupRef.current.add(grp);
      }
      while (grenadesGroupRef.current.children.length > activeGrenades.length) {
        grenadesGroupRef.current.remove(grenadesGroupRef.current.children[0]);
      }

      activeGrenades.forEach((g: any, idx: number) => {
        const child = grenadesGroupRef.current?.children[idx] as THREE.Group | undefined;
        if (child) {
          child.position.set(g.x, g.y, g.z);
          child.rotation.x += 0.18;
          child.rotation.z += 0.14;
          const bandMesh = child.children[1] as THREE.Mesh | undefined;
          if (bandMesh && bandMesh.material instanceof THREE.MeshBasicMaterial) {
            bandMesh.material.color.set(
              g.grenadeId === 'flash' ? '#00f0ff' : g.grenadeId === 'smoke' ? '#a855f7' : '#ef4444'
            );
          }
        }
      });
    }

    // 3. Render Tactical Barriers (Engineer Ability)
    if (barriersGroupRef.current) {
      const barriers = room.state.barriers || [];
      while (barriersGroupRef.current.children.length < barriers.length) {
        const barrierMesh = new THREE.Mesh(
          new THREE.BoxGeometry(4.0, 2.4, 0.4),
          new THREE.MeshStandardMaterial({
            color: '#38bdf8',
            transparent: true,
            opacity: 0.68,
            metalness: 0.25,
            roughness: 0.25,
            emissive: '#0284c7',
            emissiveIntensity: 0.45,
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
          child.rotation.y = b.yaw || b.rotationY || 0;
        }
      });
    }

    // 4. Render Dense Multi-Layer 3D Smoke Clouds (Smoke Grenade & Onyx Shade)
    if (smokesGroupRef.current) {
      const smokes = room.state.smokes || [];
      while (smokesGroupRef.current.children.length < smokes.length) {
        const smokeGroup = new THREE.Group();
        const puffs: [number, number, number, number][] = [
          [0, 1.8, 0, 4.6],
          [-2.0, 1.4, 1.2, 3.4],
          [2.0, 1.4, -1.2, 3.4],
          [1.2, 1.6, 2.0, 3.2],
          [-1.2, 2.2, -1.8, 3.2],
          [0, 3.4, 0, 3.1],
        ];
        puffs.forEach(([px, py, pz, pr]) => {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(pr, 14, 12),
            new THREE.MeshStandardMaterial({
              color: '#cbd5e1',
              roughness: 1,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            })
          );
          puff.position.set(px, py, pz);
          smokeGroup.add(puff);
        });
        smokesGroupRef.current.add(smokeGroup);
      }
      while (smokesGroupRef.current.children.length > smokes.length) {
        smokesGroupRef.current.remove(smokesGroupRef.current.children[0]);
      }

      smokes.forEach((s: any, idx: number) => {
        const child = smokesGroupRef.current?.children[idx];
        if (child) {
          child.position.set(s.x, Math.max(0, s.y - 1.2), s.z);
          const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.8 + idx) * 0.04;
          child.scale.set(pulse, pulse, pulse);
        }
      });
    }

    // 5. Render Nanite Recovery Fields (Medic Ability)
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
            opacity: 0.65,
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
      <group ref={projectilesGroupRef} />
      <group ref={grenadesGroupRef} />
      <group ref={barriersGroupRef} />
      <group ref={smokesGroupRef} />
      <group ref={recoveryFieldsGroupRef} />

      {/* 3D Glowing Bullet Tracer Beams & Impact Flashes */}
      {tracers.map((tracer) => (
        <TracerBeam key={tracer.id} tracer={tracer} />
      ))}

      {/* Persistent Wall / Surface Bullet Impact Marks */}
      {impactMarks.map((mark) => (
        <mesh key={mark.id} position={mark.position}>
          <sphereGeometry args={[mark.isHit ? 0.08 : 0.09, 6, 6]} />
          <meshBasicMaterial color={mark.isHit ? '#f43f5e' : '#0f172a'} />
        </mesh>
      ))}
    </group>
  );
};
