'use client';

import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { useGameStore } from '../../store/useGameStore';
import { GltfGrenade, GltfWeapon } from '../assets/GltfWeapon';

interface WeaponModelProps {
  weaponId: WeaponId;
  activeGrenade?: 'frag' | 'flash' | 'smoke' | null;
  isFiring: boolean;
  isReloading: boolean;
  isAiming?: boolean;
  isInspecting?: boolean;
  recoilOffset: number | React.MutableRefObject<number>; // 0 to 1 kickback
}

export const WeaponModel: React.FC<WeaponModelProps> = ({
  weaponId,
  activeGrenade = null,
  isFiring,
  isReloading,
  isAiming = false,
  isInspecting = false,
  recoilOffset,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const gunRigRef = useRef<THREE.Group>(null);
  const grenadeRigRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const muzzleMeshRef = useRef<THREE.Group>(null);
  const equipOffsetRef = useRef(0.28);
  const swapRef = useRef(activeGrenade ? 1 : 0);

  const characterId = useGameStore((s) => s.characterId);
  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];
  const wep = WEAPON_REGISTRY[weaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];
  const isSidearm = weaponId === WeaponId.SIDEARM;

  // Trigger subtle equip draw animation on weapon or grenade switch
  useEffect(() => {
    equipOffsetRef.current = 0.28;
  }, [weaponId, activeGrenade]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const recoilVal = typeof recoilOffset === 'number' ? recoilOffset : recoilOffset?.current || 0;
    equipOffsetRef.current = THREE.MathUtils.lerp(equipOffsetRef.current, 0, Math.min(1, delta * 12));
    swapRef.current = THREE.MathUtils.lerp(swapRef.current, activeGrenade ? 1 : 0, Math.min(1, delta * 10));
    const swap = swapRef.current;

    // Base resting position on screen (lower right) + gentle idle sway
    const t = state.clock.getElapsedTime();
    const aim = isAiming && !activeGrenade ? 1 : 0;
    let targetX = THREE.MathUtils.lerp(0.28, 0.02, aim) + Math.cos(t * 1.4) * 0.003;
    let targetY = THREE.MathUtils.lerp(-0.24, -0.14, aim) - equipOffsetRef.current + Math.sin(t * 2.1) * 0.003;
    let targetZ = THREE.MathUtils.lerp(-0.48, -0.32, aim) + recoilVal * 0.12;
    let rotX = recoilVal * 0.28 - equipOffsetRef.current * 1.2;
    let rotY = 0;
    let rotZ = isInspecting ? 0.9 : 0;

    // Grenade is drawn forward into the palm. The firearm drops to the hip on a separate rig.
    if (gunRigRef.current) {
      gunRigRef.current.visible = swap < 0.92;
      gunRigRef.current.position.set(0.34 * swap, -0.62 * swap, 0.42 * swap);
      gunRigRef.current.rotation.set(1.25 * swap, 0.35 * swap, 0.55 * swap);
    }
    if (grenadeRigRef.current) {
      grenadeRigRef.current.visible = swap > 0.08;
      const rise = 1 - swap;
      grenadeRigRef.current.position.set(-0.02 * rise, -0.08 - rise * 0.42, -0.28);
      grenadeRigRef.current.rotation.set(0.85, 0.15, 0.35);
    }
    if (rightArmRef.current) {
      rightArmRef.current.position.set(
        THREE.MathUtils.lerp(0.075, 0.02, swap),
        THREE.MathUtils.lerp(-0.13, -0.16, swap),
        THREE.MathUtils.lerp(0.21, 0.02, swap)
      );
      rightArmRef.current.rotation.set(
        THREE.MathUtils.lerp(-0.38, -0.15, swap),
        THREE.MathUtils.lerp(-0.18, -0.05, swap),
        THREE.MathUtils.lerp(0.14, 0.05, swap)
      );
    }
    if (leftArmRef.current) {
      const longGun = !isSidearm && !activeGrenade;
      leftArmRef.current.position.set(
        longGun ? -0.1 : -0.16,
        longGun ? -0.14 : -0.22,
        longGun ? -0.22 : 0.14
      );
    }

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
      muzzleMeshRef.current.visible = isFiring && !activeGrenade;
      if (isFiring) {
        muzzleMeshRef.current.rotation.z = Math.random() * Math.PI;
        const s = 0.8 + Math.random() * 0.5;
        muzzleMeshRef.current.scale.set(s, s, s);
      }
    }
  });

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
      <group ref={rightArmRef} position={[0.075, -0.13, 0.21]} rotation={[-0.38, -0.18, 0.14]}>
        <mesh position={[0.06, -0.16, 0.18]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.054, 0.064, 0.42, 10]} />
          <meshStandardMaterial color={charDef.armorColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.06, -0.04, 0.12]}>
          <cylinderGeometry args={[0.059, 0.059, 0.055, 10]} />
          <meshStandardMaterial color={charDef.visorColor} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.01, 0.01]}>
          <boxGeometry args={[0.075, 0.05, 0.09]} />
          <meshStandardMaterial color="#1c1917" roughness={0.72} />
        </mesh>
        {[ -0.02, 0, 0.02 ].map((x, i) => (
          <mesh key={i} position={[x, 0.01, -0.055]} rotation={[0.7, 0, 0]}>
            <boxGeometry args={[0.016, 0.012, 0.055]} />
            <meshStandardMaterial color="#292524" roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[-0.038, -0.005, -0.02]} rotation={[0.4, 0, 0.5]}>
          <boxGeometry args={[0.016, 0.014, 0.04]} />
          <meshStandardMaterial color="#292524" roughness={0.65} />
        </mesh>
      </group>

      {/* Support hand stays on the fore-end of long guns and tucks clear when a grenade is palmed */}
      <group
        ref={leftArmRef}
        position={isSidearm || activeGrenade ? [-0.16, -0.22, 0.14] : [-0.1, -0.14, -0.22]}
        rotation={isSidearm || activeGrenade ? [0.35, 0.15, -0.4] : [0.55, 0.35, -0.15]}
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

      {/* Grenade lives on its own rig, forward of the palm, never inside the firearm volume */}
      <group ref={grenadeRigRef} visible={false}>
        {activeGrenade && <GltfGrenade kind={activeGrenade} />}
        <mesh rotation={[0, 0, 0]}>
          <cylinderGeometry args={[activeGrenade === 'frag' ? 0.048 : 0.04, activeGrenade === 'frag' ? 0.048 : 0.04, activeGrenade === 'frag' ? 0.09 : 0.12, 12]} />
          <meshStandardMaterial color={activeGrenade === 'frag' ? '#1c1917' : '#64748b'} metalness={0.45} roughness={0.4} />
        </mesh>
        {activeGrenade === 'frag' && (
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.018, 12]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.55} />
          </mesh>
        )}
        {activeGrenade !== 'frag' && (
          <mesh position={[0, 0.0, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.045, 12]} />
            <meshStandardMaterial color={activeGrenade === 'flash' ? '#f59e0b' : '#6d28d9'} roughness={0.45} />
          </mesh>
        )}
        <mesh position={[0, 0.07, 0]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.028, 0.05, 0.012]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.03, 0.055, 0.01]} rotation={[0, 0, 0.6]}>
          <torusGeometry args={[0.018, 0.004, 6, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} />
        </mesh>
      </group>

      <group ref={gunRigRef}>
      <GltfWeapon weaponId={weaponId} />
      {/* ========================================================= */}
      {/* 1. APEX-9 SIDEARM                                         */}
      {/* ========================================================= */}
      {false && weaponId === WeaponId.SIDEARM && (
        <group>
          <mesh position={[0, 0.046, -0.05]} castShadow>
            <boxGeometry args={[0.032, 0.034, 0.21]} />
            <meshStandardMaterial color="#52525b" metalness={0.82} roughness={0.28} />
          </mesh>
          {[0.03, 0.042, 0.054].map((z) => (
            <mesh key={z} position={[0.017, 0.046, z]}>
              <boxGeometry args={[0.002, 0.02, 0.006]} />
              <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 0.024, -0.01]}>
            <boxGeometry args={[0.03, 0.022, 0.16]} />
            <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.034, -0.155]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.007, 0.008, 0.07, 12]} />
            <meshStandardMaterial color="#09090b" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.034, -0.188]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.009, 0.018, 12]} />
            <meshStandardMaterial color="#3f3f46" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.01, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.016, 0.0035, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.012, 0.028]}>
            <boxGeometry args={[0.004, 0.016, 0.006]} />
            <meshStandardMaterial color="#0a0a0a" />
          </mesh>
          <mesh position={[0, -0.028, 0.048]} rotation={[-0.28, 0, 0]} castShadow>
            <boxGeometry args={[0.03, 0.095, 0.04]} />
            <meshStandardMaterial color="#1c1917" roughness={0.82} />
          </mesh>
          {[-0.04, -0.02, 0, 0.02].map((y) => (
            <mesh key={y} position={[0.016, y - 0.02, 0.055]} rotation={[-0.28, 0, 0]}>
              <boxGeometry args={[0.002, 0.008, 0.028]} />
              <meshStandardMaterial color="#44403c" roughness={0.7} />
            </mesh>
          ))}
          <mesh position={[0, -0.07, 0.055]} rotation={[-0.28, 0, 0]}>
            <boxGeometry args={[0.026, 0.028, 0.032]} />
            <meshStandardMaterial color="#0c0a09" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.066, -0.145]}>
            <boxGeometry args={[0.006, 0.012, 0.01]} />
            <meshStandardMaterial color="#e4e4e7" emissive="#22d3ee" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[-0.01, 0.066, 0.045]}>
            <boxGeometry args={[0.004, 0.012, 0.008]} />
            <meshStandardMaterial color="#e4e4e7" emissive="#22d3ee" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0.01, 0.066, 0.045]}>
            <boxGeometry args={[0.004, 0.012, 0.008]} />
            <meshStandardMaterial color="#e4e4e7" emissive="#22d3ee" emissiveIntensity={0.55} />
          </mesh>
        </group>
      )}

      {/* ========================================================= */}
      {/* 2. PULSE CARBINE (Volt Concept Rifle - White/Amber/Dark)  */}
      {/* ========================================================= */}
      {false && weaponId === WeaponId.PULSE_RIFLE && (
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
      {false && weaponId === WeaponId.BURST_RIFLE && (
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
      {false && weaponId === WeaponId.HEAVY_SHOTGUN && (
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
      {false && weaponId === WeaponId.PRECISION_RIFLE && (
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
      {false && weaponId === WeaponId.HEAVY_LAUNCHER && (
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
    </group>
  );
};
