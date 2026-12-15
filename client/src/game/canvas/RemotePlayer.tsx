'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';
import { OperatorModel } from '../assets/OperatorModel';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';

interface RemotePlayerProps {
  id: string;
  name: string;
  team: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  yaw: number;
  pitch: number;
  health: number;
  maxHealth: number;
  armor?: number;
  maxArmor?: number;
  weaponId: string;
  characterId?: string;
  isDead: boolean;
  isCrouching?: boolean;
  isReloading?: boolean;
  hasBomb?: boolean;
}

export const RemotePlayer: React.FC<RemotePlayerProps> = ({
  name,
  team,
  targetX,
  targetY,
  targetZ,
  yaw,
  pitch,
  health,
  maxHealth,
  armor = 0,
  maxArmor = 100,
  weaponId,
  characterId = CharacterId.SCOUT,
  isDead,
  isCrouching = false,
  isReloading = false,
  hasBomb = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const nameplateRef = useRef<THREE.Group>(null);

  // Animation & movement tracking refs
  const prevPosRef = useRef(new THREE.Vector3(targetX, targetY, targetZ));
  const velocityRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const idlePhaseRef = useRef(0);
  const deathProgressRef = useRef(isDead ? 1 : 0);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    if (nameplateRef.current) {
      nameplateRef.current.lookAt(state.camera.position);
    }

    // 1. Calculate horizontal movement velocity for walk/sprint cycle
    const currentPos = new THREE.Vector3(targetX, targetY, targetZ);
    const horizDist = Math.hypot(
      currentPos.x - prevPosRef.current.x,
      currentPos.z - prevPosRef.current.z
    );
    prevPosRef.current.copy(currentPos);
    velocityRef.current = THREE.MathUtils.lerp(
      velocityRef.current,
      horizDist / Math.max(0.001, delta),
      Math.min(1, delta * 12)
    );

    // 2. Smooth position and yaw interpolation
    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, Math.min(1, delta * 24));
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, Math.min(1, delta * 24));
    rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, targetZ, Math.min(1, delta * 24));

    // Shortest-angle yaw lerp
    let dYaw = yaw - rootRef.current.rotation.y;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    rootRef.current.rotation.y += dYaw * Math.min(1, delta * 24);

    // 3. Head pitch tracking
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, -pitch * 0.65, Math.min(1, delta * 20));
    }

    // 4. Death animation interpolation (smooth collapse)
    if (isDead) {
      deathProgressRef.current = THREE.MathUtils.lerp(deathProgressRef.current, 1, Math.min(1, delta * 8));
    } else {
      deathProgressRef.current = 0;
    }

    const deathT = deathProgressRef.current;

    if (deathT > 0.01) {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, 0, Math.min(1, delta * 8));
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, Math.min(1, delta * 8));
      if (leftArmRef.current) leftArmRef.current.rotation.z = deathT * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -deathT * 0.7;
      return;
    } else {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, 0, Math.min(1, delta * 15));
      if (leftArmRef.current) leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0, Math.min(1, delta * 15));
      if (rightArmRef.current) rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0, Math.min(1, delta * 15));
    }

    // 5. Locomotion, Sprint, Jump & Idle Kinematics
    const isMoving = velocityRef.current > 0.35;
    const isSprinting = velocityRef.current > 7.2;
    const isAirborne = targetY > 0.15;

    idlePhaseRef.current += delta * 2.2;
    if (isMoving && !isAirborne) {
      walkPhaseRef.current += delta * Math.min(20, velocityRef.current * 2.3);
    } else {
      walkPhaseRef.current = THREE.MathUtils.lerp(walkPhaseRef.current, 0, Math.min(1, delta * 10));
    }

    const strideAmp = isSprinting ? 0.78 : 0.55;
    const legAngle = isAirborne ? 0.35 : Math.sin(walkPhaseRef.current) * (isMoving ? strideAmp : 0);
    const armAngle = isAirborne ? -0.25 : -legAngle * 0.65;
    const crouchOffset = isCrouching ? -0.34 : 0;
    const idleBob = !isMoving ? Math.sin(idlePhaseRef.current) * 0.015 : 0;
    const runBob = isMoving && !isAirborne ? Math.abs(Math.sin(walkPhaseRef.current * 2)) * (isSprinting ? 0.06 : 0.035) : 0;

    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.lerp(
        torsoRef.current.position.y,
        0.92 + crouchOffset + idleBob + runBob,
        Math.min(1, delta * 22)
      );
      const targetLean = isSprinting ? 0.14 : isCrouching ? 0.12 : 0;
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targetLean, Math.min(1, delta * 14));
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legAngle, Math.min(1, delta * 20));
      leftLegRef.current.position.y = THREE.MathUtils.lerp(leftLegRef.current.position.y, isCrouching ? 0.24 : 0.42, Math.min(1, delta * 20));
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, isAirborne ? -0.25 : -legAngle, Math.min(1, delta * 20));
      rightLegRef.current.position.y = THREE.MathUtils.lerp(rightLegRef.current.position.y, isCrouching ? 0.24 : 0.42, Math.min(1, delta * 20));
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.42 + armAngle * 0.28, Math.min(1, delta * 20));
    }
    if (rightArmRef.current) {
      const reloadDip = isReloading ? 0.85 : 0;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        0.55 - pitch * 0.55 - armAngle * 0.12 + reloadDip,
        Math.min(1, delta * 20)
      );
    }
  });

  const isAlpha = team === 'alpha';
  const isBravo = team === 'bravo';
  const teamColor = isAlpha ? '#00f0ff' : isBravo ? '#f43f5e' : '#f59e0b';
  const armorBarColor = '#38bdf8';
  const healthPct = Math.max(0, Math.min(1, health / Math.max(1, maxHealth)));
  const armorPct = Math.max(0, Math.min(1, armor / Math.max(1, maxArmor)));

  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];
  const wep = WEAPON_REGISTRY[weaponId as WeaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];

  const isVector = charDef.id === CharacterId.SCOUT;
  const isMason = charDef.id === CharacterId.ENGINEER;
  const isCipher = charDef.id === CharacterId.DISRUPTOR;
  const isVitalis = charDef.id === CharacterId.MEDIC;
  const isStrider = charDef.id === CharacterId.MOBILITY;
  const isShade = charDef.id === CharacterId.CONTROLLER;

  const isLongGun = wep.category === 'rifle' || wep.category === 'sniper' || wep.category === 'heavy';
  const isShotgun = wep.category === 'shotgun';

  return (
    <group ref={rootRef} position={[targetX, targetY, targetZ]}>
      {/* Subtle Ground Team Beacon Ring for Instant Friend/Foe Clarity */}
      {!isDead && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.38, 0.45, 24]} />
          <meshBasicMaterial color={teamColor} transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 3D Overhead Name, Armor & Health Display */}
      {!isDead && (
        <group ref={nameplateRef} position={[0, isCrouching ? 1.85 : 2.38, 0]}>
          <Text
            fontSize={0.19}
            color={teamColor}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.03}
            outlineColor="#000000"
          >
            {name.toUpperCase()}
          </Text>

          {armor > 0 && (
            <group position={[0, -0.12, 0]}>
              <mesh position={[0, 0, 0]}>
                <planeGeometry args={[0.75, 0.04]} />
                <meshBasicMaterial color="#0b1329" />
              </mesh>
              <mesh position={[(armorPct - 1) * 0.375, 0, 0.01]}>
                <planeGeometry args={[0.75 * armorPct, 0.035]} />
                <meshBasicMaterial color={armorBarColor} />
              </mesh>
            </group>
          )}

          <mesh position={[0, -0.19, 0]}>
            <planeGeometry args={[0.75, 0.06]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <mesh position={[(healthPct - 1) * 0.375, -0.19, 0.01]}>
            <planeGeometry args={[0.75 * healthPct, 0.055]} />
            <meshBasicMaterial color={healthPct > 0.35 ? '#10b981' : '#f43f5e'} />
          </mesh>
        </group>
      )}

      {/* Main Skeletal Structure */}
      <OperatorModel characterId={characterId} weaponId={weaponId} isCrouching={isCrouching} isDead={isDead} isReloading={isReloading} />
      <group ref={torsoRef} visible={false} position={[0, 0.92, 0]}>
        {/* Primary Jacket / Armor Torso */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[isMason ? 0.58 : 0.5, 0.68, isMason ? 0.34 : 0.3]} />
          <meshStandardMaterial color={charDef.armorColor} metalness={0.15} roughness={0.65} />
        </mesh>

        {/* Tactical Harness / Chest Vest */}
        <mesh position={[0, 0.05, 0.16]}>
          <boxGeometry args={[0.38, 0.42, 0.05]} />
          <meshStandardMaterial color={charDef.secondaryColor} metalness={0.2} roughness={0.55} />
        </mesh>

        {/* Pulsefire V-Emblem / Operator Accent Strip on Chest */}
        <mesh position={[0, 0.14, 0.19]}>
          <boxGeometry args={[0.14, 0.08, 0.015]} />
          <meshBasicMaterial color={charDef.visorColor} />
        </mesh>

        {/* High Tactical Collar (Vector, Cipher, Vitalis, Strider) */}
        {!isMason && (
          <mesh position={[0, 0.36, -0.02]}>
            <boxGeometry args={[0.34, 0.12, 0.3]} />
            <meshStandardMaterial color={charDef.armorColor} roughness={0.7} />
          </mesh>
        )}
        {isCipher && (
          <mesh position={[0, 0.42, -0.02]}>
            <boxGeometry args={[0.36, 0.03, 0.31]} />
            <meshBasicMaterial color={charDef.visorColor} />
          </mesh>
        )}

        {/* Belt & Operator Utility Pouches / Canisters */}
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.52, 0.09, 0.33]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        {(isCipher || isShade || isVitalis) && (
          <>
            <mesh position={[0.16, -0.26, 0.18]}>
              <cylinderGeometry args={[0.025, 0.025, 0.12, 8]} />
              <meshBasicMaterial color={charDef.visorColor} />
            </mesh>
            <mesh position={[0.22, -0.26, 0.16]}>
              <cylinderGeometry args={[0.025, 0.025, 0.12, 8]} />
              <meshBasicMaterial color={charDef.visorColor} />
            </mesh>
          </>
        )}

        {/* Back Equipment: Medical Pack (Vitalis), Stealth Cape (Onyx Shade), or Tactical Pack */}
        {isVitalis ? (
          <group position={[0, 0.08, -0.2]}>
            <mesh castShadow>
              <boxGeometry args={[0.32, 0.4, 0.14]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.02, -0.075]}>
              <boxGeometry args={[0.16, 0.05, 0.01]} />
              <meshBasicMaterial color="#14b8a6" />
            </mesh>
            <mesh position={[0, 0.02, -0.075]}>
              <boxGeometry args={[0.05, 0.16, 0.01]} />
              <meshBasicMaterial color="#14b8a6" />
            </mesh>
          </group>
        ) : isShade ? (
          <group position={[0, -0.05, -0.19]} rotation={[0.12, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.38, 0.65, 0.04]} />
              <meshStandardMaterial color="#111118" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.28, -0.025]}>
              <boxGeometry args={[0.36, 0.06, 0.01]} />
              <meshBasicMaterial color="#8b5cf6" />
            </mesh>
          </group>
        ) : (
          <group position={[0, 0.08, -0.18]}>
            <mesh>
              <boxGeometry args={[0.28, 0.36, 0.08]} />
              <meshStandardMaterial color={charDef.secondaryColor} metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.02, -0.045]}>
              <boxGeometry args={[0.14, 0.18, 0.015]} />
              <meshBasicMaterial color={teamColor} />
            </mesh>
          </group>
        )}

        {/* Head, Hair / Hood & Signature Gear */}
        {hasBomb && (
          <group position={[0, 0.02, -0.28]}>
            <mesh castShadow>
              <boxGeometry args={[0.28, 0.18, 0.16]} />
              <meshStandardMaterial color="#292524" metalness={0.4} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.02, -0.082]}>
              <boxGeometry args={[0.12, 0.04, 0.012]} />
              <meshBasicMaterial color="#f97316" />
            </mesh>
          </group>
        )}

        <group ref={headRef} position={[0, 0.56, 0]}>
          <mesh castShadow position={[0, 0, 0]}>
            <sphereGeometry args={[0.145, 16, 14]} />
            <meshStandardMaterial color={isCipher || isShade ? '#1c1917' : '#c4a484'} roughness={0.62} />
          </mesh>
          <mesh position={[-0.045, 0.02, 0.12]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#0c0a09" roughness={0.3} />
          </mesh>
          <mesh position={[0.045, 0.02, 0.12]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#0c0a09" roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.02, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.016, 0.04, 6]} />
            <meshStandardMaterial color={isCipher || isShade ? '#44403c' : '#a16207'} roughness={0.6} />
          </mesh>

          {isShade ? (
            <group>
              <mesh position={[0, 0.04, -0.02]}>
                <boxGeometry args={[0.31, 0.31, 0.31]} />
                <meshStandardMaterial color="#111116" roughness={0.8} />
              </mesh>
              <mesh position={[0.08, 0.1, 0.14]}>
                <boxGeometry args={[0.07, 0.12, 0.04]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.6} />
              </mesh>
            </group>
          ) : (
            <mesh position={[0, 0.13, -0.01]}>
              <boxGeometry args={[0.28, 0.11, 0.28]} />
              <meshStandardMaterial color="#18181b" roughness={0.85} />
            </mesh>
          )}

          {isVector && (
            <mesh position={[0, 0.03, 0.14]}>
              <boxGeometry args={[0.25, 0.075, 0.035]} />
              <meshBasicMaterial color="#00f0ff" transparent opacity={0.85} />
            </mesh>
          )}
          {isCipher && (
            <group position={[0, -0.06, 0.13]}>
              <mesh>
                <boxGeometry args={[0.25, 0.13, 0.05]} />
                <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh position={[-0.07, 0, 0.028]}>
                <boxGeometry args={[0.05, 0.025, 0.01]} />
                <meshBasicMaterial color="#a855f7" />
              </mesh>
              <mesh position={[0.07, 0, 0.028]}>
                <boxGeometry args={[0.05, 0.025, 0.01]} />
                <meshBasicMaterial color="#a855f7" />
              </mesh>
            </group>
          )}
          {isVitalis && (
            <mesh position={[0, 0.12, 0.14]}>
              <boxGeometry args={[0.24, 0.065, 0.04]} />
              <meshBasicMaterial color="#2dd4bf" />
            </mesh>
          )}
          {isStrider && (
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[0.28, 0.055, 0.28]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          )}
          {isMason && (
            <mesh position={[0, -0.08, 0.11]}>
              <boxGeometry args={[0.24, 0.11, 0.06]} />
              <meshStandardMaterial color="#292524" roughness={0.9} />
            </mesh>
          )}
        </group>

        {/* Left Arm with Team Beacon Armband & Operator Wrist Tech */}
        <group ref={leftArmRef} position={[-0.33, 0.24, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[isMason ? 0.16 : 0.13, 0.14, 0.15]} />
            <meshStandardMaterial color={isMason ? charDef.armorColor : teamColor} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.15, 0.05]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.11, 0.3, 0.11]} />
            <meshStandardMaterial color={charDef.armorColor} roughness={0.65} />
          </mesh>
          <mesh position={[0.08, -0.31, 0.22]} rotation={[0.8, -0.3, 0]}>
            <boxGeometry args={[isMason ? 0.13 : 0.1, 0.26, isMason ? 0.13 : 0.1]} />
            <meshStandardMaterial color={charDef.secondaryColor} />
          </mesh>
          <mesh position={[0.06, -0.28, 0.22]} rotation={[0.8, -0.3, 0]}>
            <boxGeometry args={[0.115, 0.07, 0.115]} />
            <meshBasicMaterial color={charDef.visorColor} />
          </mesh>
        </group>

        {/* Right Arm Holding Pulsefire Weapon */}
        <group ref={rightArmRef} position={[0.33, 0.24, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[isMason ? 0.16 : 0.13, 0.14, 0.15]} />
            <meshStandardMaterial color={isMason ? charDef.armorColor : teamColor} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.15, 0.05]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.11, 0.3, 0.11]} />
            <meshStandardMaterial color={charDef.armorColor} roughness={0.65} />
          </mesh>
          <mesh position={[-0.08, -0.31, 0.22]} rotation={[0.8, 0.3, 0]}>
            <boxGeometry args={[0.1, 0.26, 0.1]} />
            <meshStandardMaterial color={charDef.secondaryColor} />
          </mesh>

          <group position={[-0.02, -0.34, isLongGun ? 0.62 : 0.5]} rotation={[-0.95, 0.15, 0]}>
            <mesh castShadow position={[0, 0, 0]}>
              <boxGeometry args={[0.07, 0.08, isLongGun ? 0.78 : isShotgun ? 0.6 : 0.34]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh castShadow position={[0, 0.045, -0.02]}>
              <boxGeometry args={[0.062, 0.04, isLongGun ? 0.7 : isShotgun ? 0.54 : 0.3]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.07, 0.02]}>
              <boxGeometry args={[0.03, 0.016, isLongGun ? 0.42 : 0.18]} />
              <meshBasicMaterial color={wep.visual.neonColor} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} visible={false} position={[-0.15, 0.42, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.16, 0.32, 0.17]} />
          <meshStandardMaterial color={isVitalis ? charDef.armorColor : charDef.secondaryColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.27, 0.085]}>
          <boxGeometry args={[0.14, 0.11, 0.045]} />
          <meshStandardMaterial color={isStrider ? '#ef4444' : '#334155'} metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.41, 0.02]} castShadow>
          <boxGeometry args={[0.15, 0.3, 0.21]} />
          <meshStandardMaterial color={isStrider ? '#dc2626' : '#0f172a'} roughness={0.6} />
        </mesh>
        {isStrider && (
          <mesh position={[0, -0.38, 0.12]}>
            <boxGeometry args={[0.06, 0.18, 0.02]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        )}
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} visible={false} position={[0.15, 0.42, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.16, 0.32, 0.17]} />
          <meshStandardMaterial color={isVitalis ? charDef.armorColor : charDef.secondaryColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.27, 0.085]}>
          <boxGeometry args={[0.14, 0.11, 0.045]} />
          <meshStandardMaterial color={isStrider ? '#ef4444' : '#334155'} metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.41, 0.02]} castShadow>
          <boxGeometry args={[0.15, 0.3, 0.21]} />
          <meshStandardMaterial color={isStrider ? '#dc2626' : '#0f172a'} roughness={0.6} />
        </mesh>
        {isStrider && (
          <mesh position={[0, -0.38, 0.12]}>
            <boxGeometry args={[0.06, 0.18, 0.02]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        )}
      </group>
    </group>
  );
};
