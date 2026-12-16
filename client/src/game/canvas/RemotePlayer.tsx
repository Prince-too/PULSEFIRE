'use client';

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { CharacterId } from '../../../../shared/src/characters';
import { OperatorModel } from './OperatorModel';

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
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const nameplateRef = useRef<THREE.Group>(null);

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

    rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, targetX, Math.min(1, delta * 24));
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, Math.min(1, delta * 24));
    rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, targetZ, Math.min(1, delta * 24));

    let dYaw = yaw - rootRef.current.rotation.y;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    rootRef.current.rotation.y += dYaw * Math.min(1, delta * 24);

    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, -pitch * 0.65, Math.min(1, delta * 20));
    }

    if (isDead) {
      deathProgressRef.current = THREE.MathUtils.lerp(deathProgressRef.current, 1, Math.min(1, delta * 8));
    } else {
      deathProgressRef.current = 0;
    }

    const deathT = deathProgressRef.current;

    if (deathT > 0.01) {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, -Math.PI / 2, deathT);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY + 0.16, deathT);
      if (leftArmRef.current) leftArmRef.current.rotation.z = deathT * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.z = -deathT * 0.7;
      return;
    } else {
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, 0, Math.min(1, delta * 15));
      if (leftArmRef.current) leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0, Math.min(1, delta * 15));
      if (rightArmRef.current) rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, 0, Math.min(1, delta * 15));
    }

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
    const crouchOffset = isCrouching ? -0.32 : 0;
    const idleBob = !isMoving ? Math.sin(idlePhaseRef.current) * 0.015 : 0;
    const runBob = isMoving && !isAirborne ? Math.abs(Math.sin(walkPhaseRef.current * 2)) * (isSprinting ? 0.05 : 0.03) : 0;

    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.lerp(
        torsoRef.current.position.y,
        0.94 + crouchOffset + idleBob + runBob,
        Math.min(1, delta * 22)
      );
      const targetLean = isSprinting ? 0.14 : isCrouching ? 0.12 : 0;
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, targetLean, Math.min(1, delta * 14));
    }

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, legAngle, Math.min(1, delta * 20));
      leftLegRef.current.position.y = THREE.MathUtils.lerp(leftLegRef.current.position.y, isCrouching ? 0.44 : 0.64, Math.min(1, delta * 20));
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, isAirborne ? -0.25 : -legAngle, Math.min(1, delta * 20));
      rightLegRef.current.position.y = THREE.MathUtils.lerp(rightLegRef.current.position.y, isCrouching ? 0.44 : 0.64, Math.min(1, delta * 20));
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.25 + armAngle * 0.28, Math.min(1, delta * 20));
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.35 - pitch * 0.7 - armAngle * 0.18, Math.min(1, delta * 20));
    }
  });

  const isAlpha = team === 'alpha';
  const isBravo = team === 'bravo';
  const teamColor = isAlpha ? '#00f0ff' : isBravo ? '#f43f5e' : '#f59e0b';
  const armorBarColor = '#38bdf8';
  const healthPct = Math.max(0, Math.min(1, health / Math.max(1, maxHealth)));
  const armorPct = Math.max(0, Math.min(1, armor / Math.max(1, maxArmor)));

  return (
    <group ref={rootRef} position={[targetX, targetY, targetZ]}>
      {!isDead && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.38, 0.45, 24]} />
          <meshBasicMaterial color={teamColor} transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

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

      <OperatorModel
        characterId={characterId}
        team={team}
        weaponId={weaponId}
        showWeapon={!isDead}
        rigRefs={{
          headRef,
          torsoRef,
          leftLegRef,
          rightLegRef,
          leftArmRef,
          rightArmRef,
        }}
      />
    </group>
  );
};
