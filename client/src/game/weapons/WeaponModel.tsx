'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

interface WeaponModelProps {
  weaponId: WeaponId;
  isFiring: boolean;
  isReloading: boolean;
  recoilOffset: number | React.MutableRefObject<number>; // 0 to 1 kickback
}

export const WeaponModel: React.FC<WeaponModelProps> = ({
  weaponId,
  isFiring,
  isReloading,
  recoilOffset,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const leftHandRef = useRef<THREE.Group>(null);
  const rightHandRef = useRef<THREE.Group>(null);

  const wep = WEAPON_REGISTRY[weaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const recoilVal = typeof recoilOffset === 'number' ? recoilOffset : recoilOffset?.current || 0;

    // Base resting position on screen (lower right)
    let targetX = 0.3;
    let targetY = -0.26;
    let targetZ = -0.52 + recoilVal * 0.12;
    let rotX = recoilVal * 0.3;
    let rotY = 0;
    let rotZ = 0;

    // Reload animation dip and rotation
    if (isReloading) {
      targetY -= 0.16;
      targetZ += 0.05;
      rotX += 0.55;
      rotZ -= 0.28;
    }

    // Smooth lerp to target
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 20);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 20);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 25);

    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, rotX, delta * 20);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, rotY, delta * 20);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, rotZ, delta * 20);

    // Muzzle flash decay
    if (flashRef.current) {
      flashRef.current.intensity = isFiring ? 4.5 : THREE.MathUtils.lerp(flashRef.current.intensity, 0, delta * 32);
    }
  });

  return (
    <group ref={groupRef} position={[0.3, -0.26, -0.52]}>
      {/* Dynamic Muzzle Flash PointLight */}
      <pointLight
        ref={flashRef}
        color={wep.visual.neonColor}
        intensity={0}
        distance={7}
        position={[0, 0.06, -wep.visual.barrelLength]}
      />

      {/* 1st Person Right Arm & Glove (Main firing hand) */}
      <group position={[0.08, -0.14, 0.22]} rotation={[-0.4, -0.2, 0.15]}>
        {/* Forearm */}
        <mesh position={[0.06, -0.16, 0.18]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.065, 0.42, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Arm Sleeve Cuff */}
        <mesh position={[0.06, -0.04, 0.12]}>
          <cylinderGeometry args={[0.06, 0.06, 0.06, 10]} />
          <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Tactical Glove Hand wrapping pistol grip */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.07, 0.1, 0.12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* 1st Person Left Arm & Glove (Supporting Hand on foregrip) */}
      <group position={[-0.14, -0.12, -0.08]} rotation={[0.2, 0.45, -0.2]}>
        {/* Left Forearm */}
        <mesh position={[-0.12, -0.22, 0.18]} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.065, 0.42, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* Left Hand Glove */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.07, 0.09, 0.11]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* ========================================================= */}
      {/* 1. APEX-9 SIDEARM (Compact tactical semi-auto pistol) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.SIDEARM && (
        <group>
          {/* Slide */}
          <mesh position={[0, 0.04, -0.06]}>
            <boxGeometry args={[0.055, 0.065, 0.26]} />
            <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Frame */}
          <mesh position={[0, 0, -0.04]}>
            <boxGeometry args={[0.05, 0.05, 0.22]} />
            <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Glowing Sight Nodes */}
          <mesh position={[0, 0.078, -0.18]}>
            <boxGeometry args={[0.008, 0.012, 0.015]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[-0.018, 0.078, 0.06]}>
            <boxGeometry args={[0.006, 0.012, 0.015]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0.018, 0.078, 0.06]}>
            <boxGeometry args={[0.006, 0.012, 0.015]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          {/* Barrel Tip */}
          <mesh position={[0, 0.04, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.04, 8]} />
            <meshStandardMaterial color="#09090b" metalness={0.9} />
          </mesh>
          {/* Grip */}
          <mesh position={[0, -0.08, 0.02]} rotation={[-0.32, 0, 0]}>
            <boxGeometry args={[0.045, 0.14, 0.065]} />
            <meshStandardMaterial color="#09090b" roughness={0.8} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 2. PULSE CARBINE (Assault Rifle) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.PULSE_RIFLE && (
        <group>
          {/* Main Receiver */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.07, 0.12, 0.44]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Upper Rail */}
          <mesh position={[0, 0.09, -0.04]}>
            <boxGeometry args={[0.04, 0.02, 0.36]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Holographic Optic Sight */}
          <mesh position={[0, 0.12, 0.02]}>
            <boxGeometry args={[0.042, 0.04, 0.09]} />
            <meshStandardMaterial color="#0284c7" emissive="#00f0ff" emissiveIntensity={0.6} transparent opacity={0.85} />
          </mesh>
          {/* Long Energy Barrel */}
          <mesh position={[0, 0.03, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.024, 0.36, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Cyan Glow Strips */}
          <mesh position={[0.038, 0.02, 0]}>
            <boxGeometry args={[0.005, 0.03, 0.32]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[-0.038, 0.02, 0]}>
            <boxGeometry args={[0.005, 0.03, 0.32]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          {/* Curved Curved Magazine */}
          <mesh position={[0, -0.11, 0.04]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.05, 0.15, 0.08]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Stock */}
          <mesh position={[0, 0.01, 0.28]}>
            <boxGeometry args={[0.055, 0.1, 0.2]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 3. VALKYRIE-3 (3-Round Tactical Burst Rifle) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.BURST_RIFLE && (
        <group>
          {/* Sleek Bullpup Receiver */}
          <mesh position={[0, 0.02, 0.06]}>
            <boxGeometry args={[0.075, 0.13, 0.48]} />
            <meshStandardMaterial color="#292524" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Elevated Reflex Sight */}
          <mesh position={[0, 0.12, -0.02]}>
            <boxGeometry args={[0.04, 0.05, 0.12]} />
            <meshStandardMaterial color="#0f766e" emissive="#14b8a6" emissiveIntensity={0.65} transparent opacity={0.85} />
          </mesh>
          {/* Shrouded Fluted Barrel */}
          <mesh position={[0, 0.03, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.34, 10]} />
            <meshStandardMaterial color="#44403c" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Emerald Heat Radiators */}
          {[-0.22, -0.28, -0.34].map((z, i) => (
            <mesh key={i} position={[0, 0.03, z]}>
              <ringGeometry args={[0.032, 0.036, 12]} />
              <meshBasicMaterial color="#14b8a6" side={THREE.DoubleSide} />
            </mesh>
          ))}
          {/* Rear Bullpup Magazine */}
          <mesh position={[0, -0.09, 0.24]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.05, 0.16, 0.075]} />
            <meshStandardMaterial color="#1c1917" />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 4. BREACH-12 SCATTERGUN (Heavy tactical shotgun) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.HEAVY_SHOTGUN && (
        <group>
          {/* Heavy Receiver */}
          <mesh position={[0, 0.01, 0.02]}>
            <boxGeometry args={[0.1, 0.14, 0.38]} />
            <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.35} />
          </mesh>
          {/* Dual Heavy Bore Barrels */}
          <mesh position={[-0.032, 0.04, -0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.36, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0.032, 0.04, -0.26]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.36, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.15} />
          </mesh>
          {/* Vented Orange Heat Shield */}
          <mesh position={[0, 0.06, -0.16]}>
            <boxGeometry args={[0.11, 0.035, 0.22]} />
            <meshBasicMaterial color="#f97316" />
          </mesh>
          {/* Pump Fore-end Slide */}
          <mesh position={[0, -0.02, -0.18]}>
            <boxGeometry args={[0.09, 0.06, 0.16]} />
            <meshStandardMaterial color="#3f3f46" metalness={0.5} roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 5. SPECTRE RAILGUN (Precision sniper rifle) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.PRECISION_RIFLE && (
        <group>
          {/* Extended Accelerator Chassis */}
          <mesh position={[0, 0.02, -0.06]}>
            <boxGeometry args={[0.08, 0.11, 0.6]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* High Voltage Capacitors (Glowing Magenta Coils) */}
          {[-0.32, -0.22, -0.12, -0.02, 0.08].map((z, idx) => (
            <mesh key={idx} position={[0, 0.02, z]}>
              <torusGeometry args={[0.048, 0.009, 8, 16]} />
              <meshBasicMaterial color="#ec4899" />
            </mesh>
          ))}
          {/* Long Precision Barrel & Dual Accelerator Prongs */}
          <mesh position={[-0.04, 0.02, -0.48]}>
            <boxGeometry args={[0.015, 0.06, 0.24]} />
            <meshStandardMaterial color="#334155" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[0.04, 0.02, -0.48]}>
            <boxGeometry args={[0.015, 0.06, 0.24]} />
            <meshStandardMaterial color="#334155" metalness={0.95} roughness={0.1} />
          </mesh>
          {/* High Magnification Sniper Scope */}
          <mesh position={[0, 0.12, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.28, 12]} />
            <meshStandardMaterial color="#020617" metalness={0.95} roughness={0.1} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 6. TITAN PLASMA LAUNCHER (Heavy ordnance) */}
      {/* ========================================================= */}
      {weaponId === WeaponId.HEAVY_LAUNCHER && (
        <group>
          {/* Heavy Armored Housing */}
          <mesh position={[0, 0.02, -0.02]}>
            <boxGeometry args={[0.13, 0.16, 0.46]} />
            <meshStandardMaterial color="#064e3b" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Central Plasma Vortex Chamber */}
          <mesh position={[0, 0.03, 0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.18, 16]} />
            <meshBasicMaterial color="#10b981" />
          </mesh>
          {/* Heavy Muzzle Bell Nozzle */}
          <mesh position={[0, 0.03, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.042, 0.2, 16]} />
            <meshStandardMaterial color="#022c22" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
};
