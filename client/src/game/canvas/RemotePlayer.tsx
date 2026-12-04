'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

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
  isDead: boolean;
  isCrouching?: boolean;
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
  isDead,
  isCrouching = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  // Animation & movement tracking refs
  const prevPosRef = useRef(new THREE.Vector3(targetX, targetY, targetZ));
  const velocityRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const deathProgressRef = useRef(isDead ? 1 : 0);

  useFrame((state, delta) => {
    if (!rootRef.current) return;

    // 1. Calculate movement velocity for walk cycle
    const currentPos = new THREE.Vector3(targetX, targetY, targetZ);
    const dist = currentPos.distanceTo(prevPosRef.current);
    prevPosRef.current.copy(currentPos);
    velocityRef.current = THREE.MathUtils.lerp(velocityRef.current, dist / Math.max(0.001, delta), delta * 10);

    // 2. Smooth position and yaw interpolation
    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, delta * 22);
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, delta * 22);
    rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, targetZ, delta * 22);
    rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, yaw, delta * 22);

    // 3. Head pitch tracking
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, pitch, delta * 20);
    }

    // 4. Death animation interpolation (ragdoll collapse)
    if (isDead) {
      deathProgressRef.current = THREE.MathUtils.lerp(deathProgressRef.current, 1, delta * 7);
    } else {
      deathProgressRef.current = 0;
    }

    const deathT = deathProgressRef.current;

    if (deathT > 0.01) {
      // Collapse backward onto ground
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, -Math.PI / 2, deathT);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + 0.15, deathT);
      if (leftArmRef.current) leftArmRef.current.rotation.z = deathT * 0.8;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -deathT * 0.8;
      return;
    } else {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, 0, delta * 15);
    }

    // 5. Locomotion & Crouch Kinematics
    const isMoving = velocityRef.current > 0.4;
    if (isMoving) {
      walkPhaseRef.current += delta * Math.min(18, velocityRef.current * 2.2);
    } else {
      walkPhaseRef.current = THREE.MathUtils.lerp(walkPhaseRef.current, 0, delta * 8);
    }

    const legAngle = Math.sin(walkPhaseRef.current) * (isMoving ? 0.6 : 0);
    const armAngle = -legAngle * 0.75;
    const crouchOffset = isCrouching ? -0.35 : 0;

    // Torso height & crouch
    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.lerp(
        torsoRef.current.position.y,
        0.9 + crouchOffset + (isMoving ? Math.abs(Math.sin(walkPhaseRef.current * 2)) * 0.04 : 0),
        delta * 20
      );
    }

    // Legs swing
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legAngle, delta * 20);
      leftLegRef.current.position.y = THREE.MathUtils.lerp(leftLegRef.current.position.y, isCrouching ? 0.25 : 0.4, delta * 20);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -legAngle, delta * 20);
      rightLegRef.current.position.y = THREE.MathUtils.lerp(rightLegRef.current.position.y, isCrouching ? 0.25 : 0.4, delta * 20);
    }

    // Arms swing / aim
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.45 + armAngle * 0.3, delta * 20);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.45 - armAngle * 0.3, delta * 20);
    }
  });

  const isAlpha = team === 'alpha';
  const isBravo = team === 'bravo';
  const accentColor = isAlpha ? '#00f0ff' : isBravo ? '#f43f5e' : '#f59e0b';
  const armorColor = '#38bdf8';
  const healthPct = Math.max(0, Math.min(1, health / Math.max(1, maxHealth)));
  const armorPct = Math.max(0, Math.min(1, armor / Math.max(1, maxArmor)));

  const wep = WEAPON_REGISTRY[weaponId as WeaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];

  return (
    <group ref={rootRef} position={[targetX, targetY, targetZ]}>
      {/* 3D Overhead Name, Armor & Health Display */}
      {!isDead && (
        <group position={[0, isCrouching ? 1.85 : 2.35, 0]}>
          <Text
            fontSize={0.2}
            color={accentColor}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.03}
            outlineColor="#000000"
          >
            {name.toUpperCase()}
          </Text>

          {/* Armor Bar if armor > 0 */}
          {armor > 0 && (
            <group position={[0, -0.12, 0]}>
              <mesh position={[0, 0, 0]}>
                <planeGeometry args={[0.75, 0.04]} />
                <meshBasicMaterial color="#0b1329" />
              </mesh>
              <mesh position={[(armorPct - 1) * 0.375, 0, 0.01]}>
                <planeGeometry args={[0.75 * armorPct, 0.035]} />
                <meshBasicMaterial color={armorColor} />
              </mesh>
            </group>
          )}

          {/* Health Bar Background */}
          <mesh position={[0, -0.19, 0]}>
            <planeGeometry args={[0.75, 0.06]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          {/* Health Bar Foreground */}
          <mesh position={[(healthPct - 1) * 0.375, -0.19, 0.01]}>
            <planeGeometry args={[0.75 * healthPct, 0.055]} />
            <meshBasicMaterial color={healthPct > 0.35 ? '#10b981' : '#f43f5e'} />
          </mesh>
        </group>
      )}

      {/* Main Skeletal Structure */}
      {/* Pelvis & Upper Body Group */}
      <group ref={torsoRef} position={[0, 0.9, 0]}>
        {/* Armored Tactical Torso */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[0.54, 0.72, 0.32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Tactical Chest Rig Plate */}
        <mesh position={[0, 0.08, 0.17]}>
          <boxGeometry args={[0.38, 0.44, 0.05]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={0.5}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Back Power Cell / Battery Pack */}
        <mesh position={[0, 0.08, -0.18]}>
          <boxGeometry args={[0.28, 0.38, 0.08]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.08, -0.22]}>
          <boxGeometry args={[0.16, 0.22, 0.02]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>

        {/* Head & Helmet */}
        <group ref={headRef} position={[0, 0.54, 0]}>
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.3, 0.32, 0.32]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Cyber Visor */}
          <mesh position={[0, 0.02, 0.17]}>
            <boxGeometry args={[0.26, 0.1, 0.04]} />
            <meshBasicMaterial color={accentColor} />
          </mesh>
          {/* Tactical Helmet Ear Sensors */}
          <mesh position={[-0.16, 0.02, 0]}>
            <boxGeometry args={[0.04, 0.12, 0.12]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0.16, 0.02, 0]}>
            <boxGeometry args={[0.04, 0.12, 0.12]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>

        {/* Left Arm with Pauldron */}
        <group ref={leftArmRef} position={[-0.34, 0.24, 0]}>
          {/* Shoulder Pauldron */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.14, 0.14, 0.16]} />
            <meshStandardMaterial color={accentColor} metalness={0.7} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0, -0.16, 0.06]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.11, 0.32, 0.11]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {/* Forearm & Tactical Glove */}
          <mesh position={[0.08, -0.32, 0.24]} rotation={[0.8, -0.3, 0]}>
            <boxGeometry args={[0.1, 0.28, 0.1]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>

        {/* Right Arm Holding Weapon */}
        <group ref={rightArmRef} position={[0.34, 0.24, 0]}>
          {/* Shoulder Pauldron */}
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.14, 0.14, 0.16]} />
            <meshStandardMaterial color={accentColor} metalness={0.7} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0, -0.16, 0.06]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.11, 0.32, 0.11]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          {/* Forearm & Weapon Mount */}
          <mesh position={[-0.08, -0.32, 0.24]} rotation={[0.8, 0.3, 0]}>
            <boxGeometry args={[0.1, 0.28, 0.1]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>

          {/* Held 3D Weapon Model */}
          <group position={[-0.12, -0.28, 0.42]} rotation={[-0.1, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.07, 0.1, 0.55]} />
              <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Glowing Accent Rail on Weapon */}
            <mesh position={[0, 0.055, 0]}>
              <boxGeometry args={[0.04, 0.02, 0.45]} />
              <meshBasicMaterial color={wep.visual.neonColor} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.16, 0.4, 0]}>
        {/* Thigh */}
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.17, 0.34, 0.18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Knee Pad */}
        <mesh position={[0, -0.28, 0.09]}>
          <boxGeometry args={[0.15, 0.12, 0.05]} />
          <meshStandardMaterial color={accentColor} metalness={0.8} />
        </mesh>
        {/* Shin & Boot */}
        <mesh position={[0, -0.42, 0.02]} castShadow>
          <boxGeometry args={[0.16, 0.32, 0.22]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.16, 0.4, 0]}>
        {/* Thigh */}
        <mesh position={[0, -0.12, 0]} castShadow>
          <boxGeometry args={[0.17, 0.34, 0.18]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Knee Pad */}
        <mesh position={[0, -0.28, 0.09]}>
          <boxGeometry args={[0.15, 0.12, 0.05]} />
          <meshStandardMaterial color={accentColor} metalness={0.8} />
        </mesh>
        {/* Shin & Boot */}
        <mesh position={[0, -0.42, 0.02]} castShadow>
          <boxGeometry args={[0.16, 0.32, 0.22]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>
    </group>
  );
};
