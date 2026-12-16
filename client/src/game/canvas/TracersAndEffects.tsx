'use client';

import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { colyseusManager, AbilityVisualEvent } from '../network/ColyseusManager';
import { useGameStore } from '../../store/useGameStore';
import { GrenadeDetonatedPayload } from '../../../../shared/src/protocol';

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
        <cylinderGeometry args={[0.032, 0.032, length, 6]} />
        <meshBasicMaterial color={tracer.color} transparent opacity={0.9} />
      </mesh>
      {/* Bright White Tracer Core */}
      <mesh position={midpoint} quaternion={quaternion}>
        <cylinderGeometry args={[0.014, 0.014, length, 5]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.98} />
      </mesh>
      {/* Impact Flash Burst at Endpoint */}
      <mesh position={tracer.end}>
        <sphereGeometry args={[tracer.isHit ? 0.28 : 0.18, 8, 8]} />
        <meshBasicMaterial color={tracer.isHit ? '#f43f5e' : '#fbbf24'} transparent opacity={0.95} />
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
  const smokeBirthMapRef = useRef<Map<string, number>>(new Map());

  const radarPings = useGameStore((s) => s.radarPings);
  const bombState = useGameStore((s) => s.bombState);
  const bombX = useGameStore((s) => s.bombX);
  const bombY = useGameStore((s) => s.bombY);
  const bombZ = useGameStore((s) => s.bombZ);
  const [abilityPulses, setAbilityPulses] = useState<AbilityVisualEvent[]>([]);
  const [detonations, setDetonations] = useState<Array<GrenadeDetonatedPayload & { id: string; createdAt: number }>>([]);

  useEffect(() => {
    const unsubAbility = colyseusManager.onAbilityEffect((evt) => {
      setAbilityPulses((prev) => [...prev.slice(-10), evt]);
    });
    const unsubGrenade = colyseusManager.onGrenadeDetonated((data) => {
      setDetonations((prev) => [...prev.slice(-10), { ...data, id: `det_${Date.now()}_${Math.random()}`, createdAt: Date.now() }]);
    });
    const cleanup = setInterval(() => {
      const now = Date.now();
      setAbilityPulses((prev) => prev.filter((e) => now - e.createdAt < 1400));
      setDetonations((prev) => prev.filter((d) => now - d.createdAt < 900));
    }, 100);
    return () => {
      unsubAbility();
      unsubGrenade();
      clearInterval(cleanup);
    };
  }, []);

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
          new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4 })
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

    // 4. Render Dense Multi-Layer 3D Smoke Clouds with Gradual Expansion
    if (smokesGroupRef.current) {
      const smokes = room.state.smokes || [];
      while (smokesGroupRef.current.children.length < smokes.length) {
        const smokeGroup = new THREE.Group();
        const puffs: [number, number, number, number][] = [
          [0, 1.8, 0, 4.8],
          [-2.1, 1.4, 1.3, 3.5],
          [2.1, 1.4, -1.3, 3.5],
          [1.3, 1.7, 2.1, 3.3],
          [-1.3, 2.2, -1.9, 3.3],
          [0, 3.5, 0, 3.2],
          [-0.8, 0.9, -0.8, 2.8],
          [0.9, 0.9, 0.8, 2.8],
        ];
        puffs.forEach(([px, py, pz, pr]) => {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(pr, 14, 12),
            new THREE.MeshStandardMaterial({
              color: '#cbd5e1',
              roughness: 0.95,
              transparent: true,
              opacity: 0.92,
              depthWrite: true,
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

      const nowMs = Date.now();
      smokes.forEach((s: any, idx: number) => {
        const key = s.id || `smk_${idx}`;
        if (!smokeBirthMapRef.current.has(key)) {
          smokeBirthMapRef.current.set(key, nowMs);
        }
        const ageSec = (nowMs - (smokeBirthMapRef.current.get(key) || nowMs)) / 1000;
        const expandT = Math.min(1, Math.max(0.18, ageSec / 0.85));
        const child = smokesGroupRef.current?.children[idx];
        if (child) {
          child.position.set(s.x, Math.max(0, s.y - 1.2), s.z);
          const pulse = expandT * (1 + Math.sin(state.clock.elapsedTime * 1.8 + idx) * 0.04);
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
          <sphereGeometry args={[mark.isHit ? 0.12 : 0.14, 6, 6]} />
          <meshBasicMaterial color={mark.isHit ? '#f43f5e' : '#fbbf24'} />
        </mesh>
      ))}

      {/* Vector Radar Pulse Enemy Reveal Beacons (Visible Through Walls) */}
      {radarPings
        .filter((p) => Date.now() < p.expiresAt)
        .map((ping) => (
          <group key={ping.id} position={[ping.x, ping.y + 1.0, ping.z]}>
            <mesh renderOrder={999}>
              <cylinderGeometry args={[0.25, 0.25, 2.2, 10]} />
              <meshBasicMaterial color="#00f0ff" transparent opacity={0.45} depthTest={false} />
            </mesh>
            <mesh position={[0, 1.4, 0]} renderOrder={999}>
              <octahedronGeometry args={[0.28, 0]} />
              <meshBasicMaterial color="#f43f5e" transparent opacity={0.9} depthTest={false} />
            </mesh>
            {/* Dropped or Planted Bomb / Spike 3D Device */}
      {(bombState === 'dropped' || bombState === 'planted') && (
        <group position={[bombX, bombY + 0.16, bombZ]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.36, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'} />
          </mesh>
          <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.32, 0.44, 24]} />
            <meshBasicMaterial
              color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          {bombState === 'planted' && (
            <mesh position={[0, 2.5, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 5.0, 8]} />
              <meshBasicMaterial color="#f43f5e" transparent opacity={0.45} />
            </mesh>
          )}
        </group>
      )}
    </group>
        ))}

      {/* Ability Activation Rings (Radar Pulse, Signal Jam, Kinetic Dash) */}
      {abilityPulses.map((evt) => {
        const age = Math.min(1, (Date.now() - evt.createdAt) / 1100);
        const radius = Math.max(0.5, evt.radius * age);
        const ringColor =
          evt.abilityId === 'signal_jam' ? '#a855f7' : evt.abilityId === 'kinetic_dash' ? '#ef4444' : '#00f0ff';
        return (
          <mesh
            key={evt.id}
            position={[evt.origin.x, 0.15, evt.origin.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[Math.max(0.1, radius - 0.35), radius, 32]} />
            <meshBasicMaterial color={ringColor} transparent opacity={Math.max(0, 0.85 * (1 - age))} side={THREE.DoubleSide} />
          </mesh>
        );
      })}

      {/* Frag Explosion Fireballs & Flash Detonation Bursts */}
      {detonations.map((det) => {
        const age = Math.min(1, (Date.now() - det.createdAt) / 800);
        const isFrag = det.grenadeId === 'frag';
        const isFlash = det.grenadeId === 'flash';
        if (!isFrag && !isFlash) return null;
        const scale = isFrag ? 0.5 + age * 4.2 : 0.4 + age * 2.2;
        return (
          <group key={det.id} position={[det.position.x, det.position.y + 0.3, det.position.z]}>
            <mesh scale={[scale, scale, scale]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshBasicMaterial
                color={isFrag ? '#f97316' : '#e0f2fe'}
                transparent
                opacity={Math.max(0, 0.85 * (1 - age))}
              />
            </mesh>
            {isFrag && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[scale * 1.35, scale * 1.35, 1]}>
                <ringGeometry args={[0.7, 1.0, 24]} />
                <meshBasicMaterial color="#ef4444" transparent opacity={Math.max(0, 0.75 * (1 - age))} side={THREE.DoubleSide} />
              </mesh>
            )}
            {/* Dropped or Planted Bomb / Spike 3D Device */}
      {(bombState === 'dropped' || bombState === 'planted') && (
        <group position={[bombX, bombY + 0.16, bombZ]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.36, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'} />
          </mesh>
          <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.32, 0.44, 24]} />
            <meshBasicMaterial
              color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          {bombState === 'planted' && (
            <mesh position={[0, 2.5, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 5.0, 8]} />
              <meshBasicMaterial color="#f43f5e" transparent opacity={0.45} />
            </mesh>
          )}
        </group>
      )}
    </group>
        );
      })}
      {/* Dropped or Planted Bomb / Spike 3D Device */}
      {(bombState === 'dropped' || bombState === 'planted') && (
        <group position={[bombX, bombY + 0.16, bombZ]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.36, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'} />
          </mesh>
          <mesh position={[0, -0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.32, 0.44, 24]} />
            <meshBasicMaterial
              color={bombState === 'planted' ? '#f43f5e' : '#fbbf24'}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
          {bombState === 'planted' && (
            <mesh position={[0, 2.5, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 5.0, 8]} />
              <meshBasicMaterial color="#f43f5e" transparent opacity={0.45} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
};
