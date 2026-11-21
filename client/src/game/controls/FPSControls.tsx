'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../network/ColyseusManager';
import { WeaponModel } from '../weapons/WeaponModel';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

interface FPSControlsProps {
  onFireTracer?: (start: THREE.Vector3, end: THREE.Vector3, color: string) => void;
}

export const FPSControls: React.FC<FPSControlsProps> = ({ onFireTracer }) => {
  const { camera, gl } = useThree();

  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const currentWeapon = useGameStore((s) => s.currentWeapon);
  const ammo = useGameStore((s) => s.ammo);
  const isReloading = useGameStore((s) => s.isReloading);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const setShowScoreboard = useGameStore((s) => s.setShowScoreboard);

  // Angles & Kinematics
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const isLockedRef = useRef(false);

  // Inputs
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const isFiringRef = useRef(false);
  const lastShotTimeRef = useRef(0);
  const recoilOffsetRef = useRef(0);
  const [recoilVisual, setRecoilVisual] = useState(0);
  const [isFiringVisual, setIsFiringVisual] = useState(false);

  // Bobbing
  const bobTimerRef = useRef(0);

  // Local velocity & position prediction for smooth 60-144fps client feel
  const localPosRef = useRef(new THREE.Vector3(0, 1.2, 0));
  const localVelRef = useRef(new THREE.Vector3(0, 0, 0));
  const isGroundedRef = useRef(true);

  // 1. Pointer Lock & Mouse Look Handlers
  useEffect(() => {
    const canvas = gl.domElement;

    const onPointerLockChange = () => {
      isLockedRef.current = document.pointerLockElement === canvas;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isLockedRef.current || isDead) return;

      yawRef.current -= e.movementX * mouseSensitivity;
      pitchRef.current -= e.movementY * mouseSensitivity;

      // Clamp pitch to avoid gimbal flip
      const maxPitch = Math.PI / 2 - 0.05;
      pitchRef.current = Math.max(-maxPitch, Math.min(maxPitch, pitchRef.current));
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!isLockedRef.current) {
        canvas.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        isFiringRef.current = true;
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        isFiringRef.current = false;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;

      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(true);
      }

      if (e.code === 'KeyR') {
        colyseusManager.sendReload();
      }

      // Weapon switching keys 1-5
      const weaponMap: Record<string, WeaponId> = {
        Digit1: WeaponId.PULSE_RIFLE,
        Digit2: WeaponId.BOOMSTICK,
        Digit3: WeaponId.RAILSHOT,
        Digit4: WeaponId.BOUNCE_GUN,
        Digit5: WeaponId.PLASMA_CANNON,
      };

      if (weaponMap[e.code]) {
        colyseusManager.sendSwitchWeapon(weaponMap[e.code]);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;

      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(false);
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl, isDead, mouseSensitivity, setShowScoreboard]);

  // Synchronize local position with authoritative server state periodically
  useFrame((state, delta) => {
    const room = colyseusManager.room;
    if (!room) return;

    const myPlayer = room.state.players.get(room.sessionId);
    if (!myPlayer) return;

    if (isDead) {
      camera.position.set(0, 15, 25);
      camera.lookAt(0, 0, 0);
      return;
    }

    const keys = keysRef.current;
    let forward = 0;
    let strafe = 0;

    if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
    if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;

    const sprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const jump = Boolean(keys['Space']);

    // Send input packet to authoritative server
    colyseusManager.sendInput({
      forward,
      strafe,
      jump,
      sprint,
      yaw: yawRef.current,
      pitch: pitchRef.current,
    });

    // Smooth client prediction interpolation toward server authoritative coordinates
    const targetPos = new THREE.Vector3(myPlayer.x, myPlayer.y + 1.45, myPlayer.z);
    localPosRef.current.lerp(targetPos, Math.min(1, delta * 25));

    // Head bobbing when walking
    const isMoving = (forward !== 0 || strafe !== 0);
    if (isMoving && myPlayer.isGrounded) {
      bobTimerRef.current += delta * (sprint ? 16 : 11);
    } else {
      bobTimerRef.current = THREE.MathUtils.lerp(bobTimerRef.current, 0, delta * 6);
    }

    const bobY = Math.sin(bobTimerRef.current) * (sprint ? 0.05 : 0.025);
    const bobX = Math.cos(bobTimerRef.current * 0.5) * (sprint ? 0.03 : 0.015);

    // Apply camera rotation
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    euler.x = pitchRef.current + recoilOffsetRef.current * 0.1;
    euler.y = yawRef.current;
    camera.quaternion.setFromEuler(euler);

    // Set camera position with bobbing
    camera.position.set(
      localPosRef.current.x + bobX,
      localPosRef.current.y + bobY,
      localPosRef.current.z
    );

    // Weapon Recoil recovery spring
    recoilOffsetRef.current = THREE.MathUtils.lerp(recoilOffsetRef.current, 0, delta * 14);
    setRecoilVisual(recoilOffsetRef.current);

    // Weapon Firing logic
    const now = Date.now();
    const weaponDef = WEAPON_REGISTRY[currentWeapon] || WEAPON_REGISTRY[WeaponId.PULSE_RIFLE];
    const fireIntervalMs = 1000 / weaponDef.fireRate;

    if (isFiringRef.current && matchStatus === 'in_progress' && !isReloading && ammo > 0) {
      if (now - lastShotTimeRef.current >= fireIntervalMs) {
        lastShotTimeRef.current = now;

        // Apply recoil kick
        recoilOffsetRef.current = Math.min(1, recoilOffsetRef.current + weaponDef.recoil.kickback * 3.5);
        pitchRef.current += weaponDef.recoil.pitch;
        yawRef.current += (Math.random() - 0.5) * weaponDef.recoil.yaw;

        setIsFiringVisual(true);
        setTimeout(() => setIsFiringVisual(false), 50);

        // Calculate fire ray direction
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);

        colyseusManager.sendFire(currentWeapon, {
          x: camera.position.x,
          y: camera.position.y - 0.1,
          z: camera.position.z,
        }, {
          x: dir.x,
          y: dir.y,
          z: dir.z,
        });

        // Trigger local tracer effect
        if (onFireTracer) {
          const tracerStart = camera.position.clone().add(dir.clone().multiplyScalar(0.4));
          const tracerEnd = camera.position.clone().add(dir.clone().multiplyScalar(weaponDef.range));
          onFireTracer(tracerStart, tracerEnd, weaponDef.visual.tracerColor);
        }

        // If non-automatic (Boomstick / Railshot / Plasma Cannon), require release
        if (currentWeapon === WeaponId.BOOMSTICK || currentWeapon === WeaponId.RAILSHOT || currentWeapon === WeaponId.PLASMA_CANNON) {
          isFiringRef.current = false;
        }
      }
    }
  });

  return (
    <group>
      {/* 1st Person Weapon Attached to Camera */}
      <primitive object={camera}>
        <WeaponModel
          weaponId={currentWeapon}
          isFiring={isFiringVisual}
          isReloading={isReloading}
          recoilOffset={recoilVisual}
        />
      </primitive>
    </group>
  );
};
