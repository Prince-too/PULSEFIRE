'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

interface WeaponModelProps {
  weaponId: WeaponId;
  isFiring: boolean;
  isReloading: boolean;
  recoilOffset: number; // 0 to 1 kickback
}

export const WeaponModel: React.FC<WeaponModelProps> = ({
  weaponId,
  isFiring,
  isReloading,
  recoilOffset,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const wep = WEAPON_REGISTRY[weaponId] || WEAPON_REGISTRY[WeaponId.PULSE_RIFLE];

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Base resting position on screen (lower right)
    let targetX = 0.32;
    let targetY = -0.28;
    let targetZ = -0.55 + recoilOffset * 0.12;
    let rotX = recoilOffset * 0.25;
    let rotY = 0;
    let rotZ = 0;

    // Reload animation dip
    if (isReloading) {
      targetY -= 0.15;
      rotX += 0.45;
      rotZ -= 0.2;
    }

    // Smooth lerp to target
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 18);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 18);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 24);

    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, rotX, delta * 18);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, rotY, delta * 18);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, rotZ, delta * 18);

    // Muzzle flash decay
    if (flashRef.current) {
      flashRef.current.intensity = isFiring ? 4.0 : THREE.MathUtils.lerp(flashRef.current.intensity, 0, delta * 30);
    }
  });

  return (
    <group ref={groupRef} position={[0.32, -0.28, -0.55]}>
      {/* Dynamic Muzzle Flash */}
      <pointLight
        ref={flashRef}
        color={wep.visual.neonColor}
        intensity={0}
        distance={6}
        position={[0, 0.05, -wep.visual.barrelLength]}
      />

      {/* Weapon Procedural Meshes based on weaponId */}
      {weaponId === WeaponId.PULSE_RIFLE && (
        <group>
          {/* Main Receiver */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.07, 0.12, 0.42]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Top Rail */}
          <mesh position={[0, 0.07, -0.05]}>
            <boxGeometry args={[0.04, 0.02, 0.35]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Holographic Optic Sight */}
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.045, 0.04, 0.08]} />
            <meshStandardMaterial color="#0284c7" emissive="#00f0ff" emissiveIntensity={0.6} transparent opacity={0.85} />
          </mesh>
          {/* Long Energy Barrel */}
          <mesh position={[0, 0.02, -0.32]}>
            <cylinderGeometry args={[0.022, 0.024, 0.35, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Glowing Neon Strip */}
          <mesh position={[0.038, 0, 0]}>
            <boxGeometry args={[0.005, 0.03, 0.3]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[-0.038, 0, 0]}>
            <boxGeometry args={[0.005, 0.03, 0.3]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          {/* Magazine */}
          <mesh position={[0, -0.11, 0.05]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.05, 0.14, 0.08]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )}

      {weaponId === WeaponId.BOOMSTICK && (
        <group>
          {/* Heavy Receiver */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.1, 0.13, 0.3]} />
            <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.4} />
          </mesh>
          {/* Dual Barrels */}
          <mesh position={[-0.032, 0.03, -0.25]}>
            <cylinderGeometry args={[0.025, 0.025, 0.32, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.032, 0.03, -0.25]}>
            <cylinderGeometry args={[0.025, 0.025, 0.32, 8]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Amber Heat Heat Shield */}
          <mesh position={[0, 0.04, -0.15]}>
            <boxGeometry args={[0.11, 0.03, 0.18]} />
            <meshBasicMaterial color="#f97316" />
          </mesh>
          {/* Wooden / Carbon Grip */}
          <mesh position={[0, -0.09, 0.08]} rotation={[-0.35, 0, 0]}>
            <boxGeometry args={[0.06, 0.12, 0.07]} />
            <meshStandardMaterial color="#78350f" metalness={0.2} roughness={0.7} />
          </mesh>
        </group>
      )}

      {weaponId === WeaponId.RAILSHOT && (
        <group>
          {/* Elongated Accelerator Chassis */}
          <mesh position={[0, 0, -0.1]}>
            <boxGeometry args={[0.08, 0.1, 0.55]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Front Prongs */}
          <mesh position={[-0.04, 0.01, -0.45]}>
            <boxGeometry args={[0.015, 0.06, 0.2]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.1} />
          </mesh>
          <mesh position={[0.04, 0.01, -0.45]}>
            <boxGeometry args={[0.015, 0.06, 0.2]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.1} />
          </mesh>
          {/* High Voltage Capacitors (Pink glowing rings) */}
          {[-0.2, -0.1, 0, 0.1].map((z, idx) => (
            <mesh key={idx} position={[0, 0.01, z]}>
              <torusGeometry args={[0.045, 0.008, 8, 16]} />
              <meshBasicMaterial color="#ec4899" />
            </mesh>
          ))}
          {/* Sniper Scope */}
          <mesh position={[0, 0.09, -0.05]}>
            <cylinderGeometry args={[0.026, 0.026, 0.22, 12]} rotation={[Math.PI / 2, 0, 0]} />
            <meshStandardMaterial color="#020617" metalness={0.95} roughness={0.1} />
          </mesh>
        </group>
      )}

      {weaponId === WeaponId.BOUNCE_GUN && (
        <group>
          {/* Bulbous High Tech Frame */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial color="#1e1b4b" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Funnel Nozzle */}
          <mesh position={[0, 0.01, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.025, 0.22, 12]} />
            <meshStandardMaterial color="#312e81" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Glowing Purple Core */}
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color="#a855f7" />
          </mesh>
        </group>
      )}

      {weaponId === WeaponId.PLASMA_CANNON && (
        <group>
          {/* Heavy Ion Frame */}
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[0.12, 0.15, 0.45]} />
            <meshStandardMaterial color="#064e3b" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Quad Emitters */}
          {[-0.04, 0.04].map((x, i) =>
            [-0.04, 0.04].map((y, j) => (
              <mesh key={`${i}-${j}`} position={[x, y, -0.32]}>
                <cylinderGeometry args={[0.018, 0.02, 0.16, 8]} rotation={[Math.PI / 2, 0, 0]} />
                <meshStandardMaterial color="#022c22" metalness={0.9} roughness={0.2} />
              </mesh>
            ))
          )}
          {/* Emerald Plasma Core Container */}
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.18, 12]} rotation={[0, 0, Math.PI / 2]} />
            <meshBasicMaterial color="#10b981" />
          </mesh>
        </group>
      )}
    </group>
  );
};
