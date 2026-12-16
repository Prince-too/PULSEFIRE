'use client';

import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { useGameStore } from '../../store/useGameStore';

interface WeaponModelProps {
  weaponId: WeaponId;
  activeGrenade?: 'frag' | 'flash' | 'smoke' | null;
  isFiring: boolean;
  isReloading: boolean;
  isThrowing?: boolean;
  recoilOffset: number | React.MutableRefObject<number>; // 0 to 1 kickback
}

export const WeaponModel: React.FC<WeaponModelProps> = ({
  weaponId,
  activeGrenade = null,
  isFiring,
  isReloading,
  isThrowing = false,
  recoilOffset,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const muzzleMeshRef = useRef<THREE.Group>(null);
  const equipOffsetRef = useRef(0.28);
  const throwOffsetRef = useRef(0);

  const characterId = useGameStore((s) => s.characterId);
  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];
  const wep = WEAPON_REGISTRY[weaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];

  // Trigger subtle equip draw animation on weapon or grenade switch
  useEffect(() => {
    equipOffsetRef.current = 0.28;
  }, [weaponId, activeGrenade]);

  useEffect(() => {
    if (isThrowing) {
      throwOffsetRef.current = 1;
    }
  }, [isThrowing]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const recoilVal = typeof recoilOffset === 'number' ? recoilOffset : recoilOffset?.current || 0;
    equipOffsetRef.current = THREE.MathUtils.lerp(equipOffsetRef.current, 0, Math.min(1, delta * 14));
    throwOffsetRef.current = THREE.MathUtils.lerp(throwOffsetRef.current, 0, Math.min(1, delta * 11));

    // Base resting position on screen (lower right) + gentle idle sway
    const t = state.clock.getElapsedTime();
    let targetX = 0.29 + Math.cos(t * 1.4) * 0.003;
    let targetY = -0.25 - equipOffsetRef.current + Math.sin(t * 2.1) * 0.003 + throwOffsetRef.current * 0.09;
    let targetZ = -0.5 + recoilVal * 0.12 - throwOffsetRef.current * 0.22;
    let rotX = recoilVal * 0.28 - equipOffsetRef.current * 1.2 - throwOffsetRef.current * 0.65;
    let rotY = 0;
    let rotZ = 0;

    // Reload animation dip, tilt, and snap back
    if (isReloading) {
      targetY -= 0.16;
      targetZ += 0.06;
      rotX += 0.58;
      rotZ -= 0.32;
    }

    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, Math.min(1, delta * 22));
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, Math.min(1, delta * 22));
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, Math.min(1, delta * 26));

    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, rotX, Math.min(1, delta * 22));
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, rotY, Math.min(1, delta * 22));
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, rotZ, Math.min(1, delta * 22));

    // Muzzle flash light & 3D star burst
    if (flashRef.current) {
      flashRef.current.intensity = isFiring ? 5.5 : THREE.MathUtils.lerp(flashRef.current.intensity, 0, Math.min(1, delta * 34));
    }
    if (muzzleMeshRef.current) {
      muzzleMeshRef.current.visible = isFiring;
      if (isFiring) {
        muzzleMeshRef.current.rotation.z = Math.random() * Math.PI;
        const s = 0.8 + Math.random() * 0.5;
        muzzleMeshRef.current.scale.set(s, s, s);
      }
    }
  });

  const isSidearm = weaponId === WeaponId.SIDEARM;

  return (
    <group ref={groupRef} position={[0.29, -0.25, -0.5]}>
      {/* Dynamic Muzzle Flash PointLight & 3D Star */}
      <pointLight
        ref={flashRef}
        color={wep.visual.neonColor}
        intensity={0}
        distance={8}
        position={[0, 0.05, -wep.visual.barrelLength]}
      />
      <group ref={muzzleMeshRef} position={[0, 0.04, -wep.visual.barrelLength * 0.85]} visible={false}>
        <mesh>
          <planeGeometry args={[0.16, 0.04]} />
          <meshBasicMaterial color={wep.visual.neonColor} transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <planeGeometry args={[0.16, 0.04]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 1st Person Right Arm & Tactical Glove (Matched to Selected Operator) */}
      <group position={[0.075, -0.13, 0.21]} rotation={[-0.38, -0.18, 0.14]}>
        <mesh position={[0.06, -0.16, 0.18]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.054, 0.064, 0.42, 10]} />
          <meshStandardMaterial color={charDef.armorColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.06, -0.04, 0.12]}>
          <cylinderGeometry args={[0.059, 0.059, 0.055, 10]} />
          <meshStandardMaterial color={charDef.visorColor} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.07, 0.095, 0.115]} />
          <meshStandardMaterial color="#334155" metalness={0.25} roughness={0.55} />
        </mesh>
      </group>

      {/* 1st Person Left Arm & Wrist Device (Matched to Selected Operator) */}
      <group
        position={isSidearm || activeGrenade ? [-0.05, -0.15, 0.16] : [-0.13, -0.12, -0.08]}
        rotation={isSidearm || activeGrenade ? [0.15, 0.35, -0.15] : [0.2, 0.45, -0.2]}
      >
        <mesh position={[-0.12, -0.22, 0.18]} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.054, 0.064, 0.42, 10]} />
          <meshStandardMaterial color={charDef.armorColor} roughness={0.65} />
        </mesh>
        {/* Operator Wrist Tech Band */}
        <mesh position={[-0.04, -0.08, 0.08]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.08, 0.045, 0.085]} />
          <meshBasicMaterial color={charDef.visorColor} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.068, 0.088, 0.105]} />
          <meshStandardMaterial color="#334155" metalness={0.25} roughness={0.55} />
        </mesh>
      </group>

      {/* ========================================================= */}
      {/* 0. HELD GRENADES (Detailed Frag, Smoke & Flash Models)    */}
      {/* ========================================================= */}
      {activeGrenade === 'frag' && (
        <group position={[0, 0.02, -0.06]} rotation={[0.2, 0, 0.15]}>
          {/* Segmented Fragmentation Body */}
          <mesh>
            <sphereGeometry args={[0.052, 12, 10]} />
            <meshStandardMaterial color="#3f4a3c" roughness={0.65} metalness={0.25} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.055, 0.055, 0.022, 12]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {/* Fuse Collar */}
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.022, 0.026, 0.032, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Safety Lever (Spoon) */}
          <mesh position={[0.035, 0.035, 0]} rotation={[0, 0, -0.25]}>
            <boxGeometry args={[0.012, 0.08, 0.024]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
          </mesh>
          {/* Pull-Pin Ring */}
          <mesh position={[-0.032, 0.068, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.018, 0.0035, 8, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      )}
      {activeGrenade === 'smoke' && (
        <group position={[0, 0.02, -0.06]} rotation={[0.2, 0, 0.15]}>
          {/* Tall Pressurized Smoke Canister */}
          <mesh>
            <cylinderGeometry args={[0.044, 0.044, 0.14, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.35} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.047, 0.047, 0.035, 12]} />
            <meshBasicMaterial color="#a855f7" />
          </mesh>
          <mesh position={[0, 0.078, 0]}>
            <cylinderGeometry args={[0.024, 0.038, 0.022, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} />
          </mesh>
          <mesh position={[-0.028, 0.082, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.016, 0.003, 8, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
          </mesh>
        </group>
      )}
      {activeGrenade === 'flash' && (
        <group position={[0, 0.02, -0.06]} rotation={[0.2, 0, 0.15]}>
          {/* Perforated Stun Flashbang Body */}
          <mesh>
            <cylinderGeometry args={[0.042, 0.042, 0.125, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.03, 12]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[0, -0.03, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.016, 12]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[0, 0.074, 0]}>
            <boxGeometry args={[0.036, 0.026, 0.036]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.6} />
          </mesh>
          <mesh position={[-0.028, 0.076, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.016, 0.003, 8, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 1. APEX-9 SIDEARM (Vex / Kite Concept Silhouette)         */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.SIDEARM && (
        <group>
          {/* Crisp White/Silver Upper Slide */}
          <mesh position={[0, 0.045, -0.06]}>
            <boxGeometry args={[0.054, 0.055, 0.27]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.45} roughness={0.3} />
          </mesh>
          {/* Gunmetal Lower Frame */}
          <mesh position={[0, 0, -0.04]}>
            <boxGeometry args={[0.048, 0.048, 0.23]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Glowing Cyan Side Energy Strips */}
          <mesh position={[-0.028, 0.045, -0.08]}>
            <boxGeometry args={[0.004, 0.012, 0.16]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh position={[0.028, 0.045, -0.08]}>
            <boxGeometry args={[0.004, 0.012, 0.16]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          {/* Glowing Front & Rear Tritium Sights */}
          <mesh position={[0, 0.078, -0.18]}>
            <boxGeometry args={[0.008, 0.012, 0.015]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[-0.016, 0.078, 0.06]}>
            <boxGeometry args={[0.006, 0.012, 0.015]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          <mesh position={[0.016, 0.078, 0.06]}>
            <boxGeometry args={[0.006, 0.012, 0.015]} />
            <meshBasicMaterial color="#00f0ff" />
          </mesh>
          {/* Barrel Tip */}
          <mesh position={[0, 0.04, -0.21]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.013, 0.013, 0.045, 10]} />
            <meshStandardMaterial color="#09090b" metalness={0.9} />
          </mesh>
          {/* Textured Grip */}
          <mesh position={[0, -0.075, 0.02]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.044, 0.135, 0.065]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 2. PULSE CARBINE (Volt Concept Rifle - White/Amber/Dark)  */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.PULSE_RIFLE && (
        <group>
          {/* Dark Gunmetal Lower Receiver */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.068, 0.085, 0.45]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Crisp White/Silver Upper Shroud */}
          <mesh position={[0, 0.058, -0.02]}>
            <boxGeometry args={[0.072, 0.055, 0.42]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.4} roughness={0.3} />
          </mesh>
          {/* Top Picatinny Rail */}
          <mesh position={[0, 0.094, -0.03]}>
            <boxGeometry args={[0.038, 0.018, 0.34]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Holographic Reflex Optic */}
          <mesh position={[0, 0.122, 0.03]}>
            <boxGeometry args={[0.044, 0.042, 0.095]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.124, 0.03]}>
            <boxGeometry args={[0.034, 0.028, 0.01]} />
            <meshBasicMaterial color={wep.visual.neonColor} transparent opacity={0.75} />
          </mesh>
          {/* Shrouded Barrel & Muzzle Brake */}
          <mesh position={[0, 0.035, -0.35]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.023, 0.36, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.035, -0.52]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.022, 0.06, 8]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} />
          </mesh>
          {/* Glowing Energy Rail Strips */}
          <mesh position={[0.039, 0.045, -0.06]}>
            <boxGeometry args={[0.005, 0.022, 0.3]} />
            <meshBasicMaterial color={wep.visual.neonColor} />
          </mesh>
          <mesh position={[-0.039, 0.045, -0.06]}>
            <boxGeometry args={[0.005, 0.022, 0.3]} />
            <meshBasicMaterial color={wep.visual.neonColor} />
          </mesh>
          {/* Angled Tactical Magazine */}
          <mesh position={[0, -0.11, -0.03]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[0.048, 0.16, 0.075]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Cheek-Rest Stock */}
          <mesh position={[0, 0.01, 0.3]}>
            <boxGeometry args={[0.056, 0.11, 0.22]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 3. VALKYRIE-3 (Specter Concept 3-Round Burst Rifle)       */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.BURST_RIFLE && (
        <group>
          <mesh position={[0, 0.01, 0.04]}>
            <boxGeometry args={[0.07, 0.11, 0.46]} />
            <meshStandardMaterial color="#1e1b4b" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.065, 0.02]}>
            <boxGeometry args={[0.066, 0.045, 0.42]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.115, -0.02]}>
            <boxGeometry args={[0.042, 0.048, 0.13]} />
            <meshStandardMaterial color="#3b0764" emissive="#a855f7" emissiveIntensity={0.65} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.03, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.026, 0.36, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
          </mesh>
          {[-0.22, -0.29, -0.36].map((z, i) => (
            <mesh key={i} position={[0, 0.03, z]}>
              <ringGeometry args={[0.028, 0.034, 12]} />
              <meshBasicMaterial color="#c084fc" side={THREE.DoubleSide} />
            </mesh>
          ))}
          <mesh position={[0, -0.09, 0.2]}>
            <boxGeometry args={[0.048, 0.15, 0.075]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 4. BREACH-12 SCATTERGUN (Hammer Concept Heavy Shotgun)    */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.HEAVY_SHOTGUN && (
        <group>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.095, 0.12, 0.38]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.06, -0.02]}>
            <boxGeometry args={[0.09, 0.045, 0.44]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[-0.028, 0.035, -0.27]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.36, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0.028, 0.035, -0.27]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.36, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.055, -0.18]}>
            <boxGeometry args={[0.1, 0.028, 0.24]} />
            <meshBasicMaterial color="#f97316" />
          </mesh>
          <mesh position={[0, -0.025, -0.18]}>
            <boxGeometry args={[0.088, 0.058, 0.17]} />
            <meshStandardMaterial color="#3f3f46" metalness={0.5} roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 5. SPECTRE RAILGUN (Longshot/Raven Precision Sniper)      */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.PRECISION_RIFLE && (
        <group>
          <mesh position={[0, 0.015, -0.06]}>
            <boxGeometry args={[0.075, 0.095, 0.6]} />
            <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.065, -0.06]}>
            <boxGeometry args={[0.07, 0.035, 0.56]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.25} />
          </mesh>
          {[-0.32, -0.22, -0.12, -0.02, 0.08].map((z, idx) => (
            <mesh key={idx} position={[0, 0.02, z]}>
              <torusGeometry args={[0.046, 0.008, 8, 16]} />
              <meshBasicMaterial color="#ec4899" />
            </mesh>
          ))}
          <mesh position={[-0.038, 0.02, -0.5]}>
            <boxGeometry args={[0.015, 0.055, 0.28]} />
            <meshStandardMaterial color="#334155" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[0.038, 0.02, -0.5]}>
            <boxGeometry args={[0.015, 0.055, 0.28]} />
            <meshStandardMaterial color="#334155" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.12, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.28, 12]} />
            <meshStandardMaterial color="#020617" metalness={0.95} roughness={0.1} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 6. TITAN PLASMA LAUNCHER (Nova Concept Heavy Ordnance)    */}
      {/* ========================================================= */}
      {!activeGrenade && weaponId === WeaponId.HEAVY_LAUNCHER && (
        <group>
          <mesh position={[0, 0.01, -0.02]}>
            <boxGeometry args={[0.13, 0.14, 0.46]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.07, -0.02]}>
            <boxGeometry args={[0.12, 0.05, 0.44]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.03, 0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.18, 16]} />
            <meshBasicMaterial color="#10b981" />
          </mesh>
          <mesh position={[0, 0.03, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.042, 0.2, 16]} />
            <meshStandardMaterial color="#022c22" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
};
