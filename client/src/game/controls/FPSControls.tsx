'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { colyseusManager } from '../network/ColyseusManager';
import { soundEngine } from '../audio/soundEngine';
import { WeaponModel } from '../weapons/WeaponModel';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

interface FPSControlsProps {
  onFireTracer?: (start: THREE.Vector3, end: THREE.Vector3, color: string) => void;
}

export const FPSControls: React.FC<FPSControlsProps> = ({ onFireTracer }) => {
  const { camera, gl } = useThree();

  const isDead = useGameStore((s) => s.isDead);
  const matchStatus = useGameStore((s) => s.matchStatus);
  const roundPhase = useGameStore((s) => s.roundPhase);
  const currentWeapon = useGameStore((s) => s.currentWeapon);
  const ammo = useGameStore((s) => s.ammo);
  const isReloading = useGameStore((s) => s.isReloading);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const setShowScoreboard = useGameStore((s) => s.setShowScoreboard);
  const isBuyMenuOpen = useGameStore((s) => s.isBuyMenuOpen);
  const setIsBuyMenuOpen = useGameStore((s) => s.setIsBuyMenuOpen);
  const abilityCooldown = useGameStore((s) => s.abilityCooldownSeconds);
  const activeGrenade = useGameStore((s) => s.activeGrenade);

  // Look Angles & Pointer Lock
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const isLockedRef = useRef(false);

  // Inputs
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const isFiringRef = useRef(false);
  const lastShotTimeRef = useRef(0);
  const recoilOffsetRef = useRef(0);
  const recoilPitchKickRef = useRef(0);
  const recoilYawKickRef = useRef(0);
  const [isFiringVisual, setIsFiringVisual] = useState(false);
  const [isAimingVisual, setIsAimingVisual] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const isAimingRef = useRef(false);

  // Locomotion & bobbing
  const bobTimerRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const localPosRef = useRef(new THREE.Vector3(0, 1.5, 0));
  const isCrouchingRef = useRef(false);

  // Spectator index
  const spectatorIndexRef = useRef(0);

  // 1. Pointer Lock & Mouse Look Handlers
  useEffect(() => {
    const canvas = gl.domElement;

    const onPointerLockChange = () => {
      isLockedRef.current = document.pointerLockElement === canvas;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isLockedRef.current || isBuyMenuOpen) return;

      yawRef.current -= e.movementX * mouseSensitivity;
      pitchRef.current -= e.movementY * mouseSensitivity;

      // Clamp pitch to avoid gimbal flip
      const maxPitch = Math.PI / 2 - 0.05;
      pitchRef.current = Math.max(-maxPitch, Math.min(maxPitch, pitchRef.current));
    };

    const onMouseDown = (e: MouseEvent) => {
      if (isBuyMenuOpen) return;

      if (!isLockedRef.current) {
        canvas.requestPointerLock();
        return;
      }
      if (e.button === 2) {
        isAimingRef.current = true;
        setIsAimingVisual(true);
        return;
      }
      if (e.button === 0) {
        if (isDead) {
          // Click cycles through spectator targets
          spectatorIndexRef.current += 1;
        } else {
          const store = useGameStore.getState();
          if (store.activeGrenade && store.matchStatus === 'in_progress' && store.roundPhase !== 'buy_phase') {
            const dir = new THREE.Vector3();
            camera.getWorldDirection(dir);
            colyseusManager.sendThrowGrenade(
              store.activeGrenade,
              { x: camera.position.x, y: camera.position.y - 0.1, z: camera.position.z },
              { x: dir.x, y: dir.y, z: dir.z }
            );
            store.setActiveGrenade(null);
            return;
          }
          isFiringRef.current = true;
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        isFiringRef.current = false;
      }
      if (e.button === 2) {
        isAimingRef.current = false;
        setIsAimingVisual(false);
      }
    };
    const onContext = (e: Event) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      if (isBuyMenuOpen || isDead) return;
      const store = useGameStore.getState();
      const primary = store.primaryWeapon;
      const secondary = store.secondaryWeapon || WeaponId.SIDEARM;

      store.setActiveGrenade(null);
      if (e.deltaY > 0) {
        if (secondary && store.currentWeapon !== secondary) {
          colyseusManager.sendSwitchWeapon(secondary as WeaponId);
        }
      } else if (e.deltaY < 0) {
        if (primary && store.currentWeapon !== primary) {
          colyseusManager.sendSwitchWeapon(primary as WeaponId);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      const binds = useGameStore.getState().keybinds;

      if (e.code === 'Escape') {
        const store = useGameStore.getState();
        if (store.isBuyMenuOpen) return;
        e.preventDefault();
        const next = !store.isPaused;
        store.setIsPaused(next);
        if (next && document.pointerLockElement) document.exitPointerLock();
        return;
      }

      if (useGameStore.getState().isPaused) return;

      if (e.code === 'KeyV') {
        setIsInspecting(true);
        window.setTimeout(() => setIsInspecting(false), 1400);
      }

      // Scoreboard
      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(true);
      }

      // Reload
      if (e.code === binds.reload) {
        colyseusManager.sendReload();
      }

      // Buy Menu Toggle (Key B)
      if (e.code === 'KeyB') {
        const store = useGameStore.getState();
        if (store.roundPhase === 'buy_phase' || store.matchStatus === 'waiting') {
          setIsBuyMenuOpen(!store.isBuyMenuOpen);
          if (document.pointerLockElement) {
            document.exitPointerLock();
          }
        }
      }

      // Tactical Ability Activation (Key E)
      if (e.code === binds.ability) {
        const store = useGameStore.getState();
        if (!store.isDead && store.abilityCooldownSeconds <= 0 && store.roundPhase !== 'buy_phase') {
          const dir = new THREE.Vector3();
          camera.getWorldDirection(dir);
          colyseusManager.sendUseAbility(
            { x: camera.position.x, y: camera.position.y - 0.2, z: camera.position.z },
            { x: dir.x, y: dir.y, z: dir.z }
          );
        }
      }

      // Crouch Key
      if (e.code === binds.crouch || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        isCrouchingRef.current = true;
      }

      // Weapon switching: 1 (Primary), 2 (Secondary), Q (Quick Toggle)
      if (e.code === binds.primary) {
        const store = useGameStore.getState();
        store.setActiveGrenade(null);
        if (store.primaryWeapon && store.currentWeapon !== store.primaryWeapon) {
          colyseusManager.sendSwitchWeapon(store.primaryWeapon as WeaponId);
        }
      } else if (e.code === binds.secondary) {
        const store = useGameStore.getState();
        store.setActiveGrenade(null);
        const secondary = store.secondaryWeapon || WeaponId.SIDEARM;
        if (store.currentWeapon !== secondary) {
          colyseusManager.sendSwitchWeapon(secondary as WeaponId);
        }
      } else if (e.code === 'KeyQ') {
        const store = useGameStore.getState();
        store.setActiveGrenade(null);
        const primary = store.primaryWeapon;
        const secondary = store.secondaryWeapon || WeaponId.SIDEARM;
        if (primary) {
          const nextWeapon = store.currentWeapon === primary ? secondary : primary;
          colyseusManager.sendSwitchWeapon(nextWeapon as WeaponId);
        }
      } else if (e.code === binds.frag) {
        const store = useGameStore.getState();
        if (store.fragGrenades > 0) store.setActiveGrenade('frag');
      } else if (e.code === binds.flash) {
        const store = useGameStore.getState();
        if (store.flashGrenades > 0) store.setActiveGrenade('flash');
      } else if (e.code === binds.smoke) {
        const store = useGameStore.getState();
        if (store.smokeGrenades > 0) store.setActiveGrenade('smoke');
      } else if (e.code === binds.bomb) {
        colyseusManager.sendBombInteract(true);
      } else if (e.code === 'KeyG') {
        const store = useGameStore.getState();
        if (!store.isDead && store.matchStatus === 'in_progress' && store.roundPhase !== 'buy_phase') {
          const gId = store.activeGrenade
            || (store.fragGrenades > 0 ? 'frag' : store.flashGrenades > 0 ? 'flash' : store.smokeGrenades > 0 ? 'smoke' : null);
          if (gId) {
            const dir = new THREE.Vector3();
            camera.getWorldDirection(dir);
            colyseusManager.sendThrowGrenade(
              gId,
              { x: camera.position.x, y: camera.position.y - 0.1, z: camera.position.z },
              { x: dir.x, y: dir.y, z: dir.z }
            );
            store.setActiveGrenade(null);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;

      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(false);
      }

      const binds = useGameStore.getState().keybinds;
      if (e.code === binds.crouch || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        isCrouchingRef.current = false;
      }
      if (e.code === binds.bomb) {
        colyseusManager.sendBombInteract(false);
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('contextmenu', onContext);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContext);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl, isDead, isBuyMenuOpen, mouseSensitivity, setShowScoreboard, setIsBuyMenuOpen, camera]);

  // Frame update
  useFrame((state, delta) => {
    const room = colyseusManager.room;
    if (!room) return;

    const myPlayer = room.state.players.get(room.sessionId);
    if (!myPlayer) return;

    // SPECTATOR MODE: When dead, follow surviving teammates smoothly
    if (isDead) {
      const allPlayers: any[] = [];
      const teammatePlayers: any[] = [];
      room.state.players.forEach((p: any) => {
        if (!p.isDead && p.id !== room.sessionId) {
          allPlayers.push(p);
          if (p.team === myPlayer.team) {
            teammatePlayers.push(p);
          }
        }
      });

      const targets = teammatePlayers.length > 0 ? teammatePlayers : allPlayers;
      if (targets.length > 0) {
        const target = targets[spectatorIndexRef.current % targets.length];
        const camTarget = new THREE.Vector3(target.x, target.y + 1.6, target.z);
        // Position camera behind target based on their yaw direction
        const cos = Math.cos(target.yaw);
        const sin = Math.sin(target.yaw);
        const behindOffset = new THREE.Vector3(sin * 3.2, 1.2, cos * 3.2);
        const desiredPos = camTarget.clone().add(behindOffset);
        camera.position.lerp(desiredPos, delta * 6);
        camera.lookAt(target.x, target.y + 1.2, target.z);
      } else {
        // Overhead tactical view
        camera.position.lerp(new THREE.Vector3(0, 22, 18), delta * 4);
        camera.lookAt(0, 0, 0);
      }
      return;
    }

    const keys = keysRef.current;
    const binds = useGameStore.getState().keybinds;
    const paused = useGameStore.getState().isPaused;
    let forward = 0;
    let strafe = 0;

    if (!paused) {
      if (keys[binds.forward] || keys['ArrowUp']) forward += 1;
      if (keys[binds.back] || keys['ArrowDown']) forward -= 1;
      if (keys[binds.left] || keys['ArrowLeft']) strafe -= 1;
      if (keys[binds.right] || keys['ArrowRight']) strafe += 1;
    }

    const sprint = !paused && Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const jump = !paused && Boolean(keys[binds.jump]);
    const crouch = isCrouchingRef.current;

    // Send input packet to authoritative server
    colyseusManager.sendInput({
      forward,
      strafe,
      jump,
      sprint,
      crouch,
      yaw: yawRef.current,
      pitch: pitchRef.current,
    });

    // Camera height: Standing (1.50m) vs Crouching (1.00m) above ground
    const eyeHeight = crouch ? 1.00 : 1.50;
    const targetPos = new THREE.Vector3(myPlayer.x, myPlayer.y + eyeHeight, myPlayer.z);
    localPosRef.current.lerp(targetPos, Math.min(1, delta * 26));

    // Head bobbing & Footstep Audio
    const isMoving = forward !== 0 || strafe !== 0;
    if (isMoving && myPlayer.isGrounded && !crouch) {
      bobTimerRef.current += delta * (sprint ? 16 : 11);
      const stepNow = Date.now();
      const stepInterval = sprint ? 290 : 420;
      if (stepNow - lastStepTimeRef.current >= stepInterval) {
        lastStepTimeRef.current = stepNow;
        soundEngine.playFootstep(sprint);
      }
    } else {
      bobTimerRef.current = THREE.MathUtils.lerp(bobTimerRef.current, 0, delta * 7);
    }

    const bobY = Math.sin(bobTimerRef.current) * (sprint ? 0.045 : 0.02);
    const bobX = Math.cos(bobTimerRef.current * 0.5) * (sprint ? 0.025 : 0.012);

    // Dynamic recoil spring decay towards rest position
    recoilPitchKickRef.current = THREE.MathUtils.lerp(recoilPitchKickRef.current, 0, delta * 14);
    recoilYawKickRef.current = THREE.MathUtils.lerp(recoilYawKickRef.current, 0, delta * 14);
    recoilOffsetRef.current = THREE.MathUtils.lerp(recoilOffsetRef.current, 0, delta * 15);

    // Apply camera rotation with spring recoil kick
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    euler.x = pitchRef.current + recoilPitchKickRef.current;
    euler.y = yawRef.current + recoilYawKickRef.current;
    camera.quaternion.setFromEuler(euler);
    const baseFov = useGameStore.getState().fov;
    const aimFov = isAimingRef.current ? baseFov * 0.72 : baseFov;
    const persp = camera as THREE.PerspectiveCamera;
    persp.fov = THREE.MathUtils.lerp(persp.fov, aimFov, Math.min(1, delta * 12));
    persp.updateProjectionMatrix();

    // Apply camera position
    camera.position.set(
      localPosRef.current.x + bobX,
      localPosRef.current.y + bobY,
      localPosRef.current.z
    );

    // Weapon Firing logic (strictly server authoritative)
    const now = Date.now();
    const weaponDef = WEAPON_REGISTRY[currentWeapon] || WEAPON_REGISTRY[WeaponId.SIDEARM];
    const fireIntervalMs = 1000 / weaponDef.fireRate;

    // Can only shoot during active combat phase, not buy phase or while reloading or empty
    const canFire =
      isFiringRef.current &&
      matchStatus === 'in_progress' &&
      roundPhase !== 'buy_phase' &&
      !isReloading &&
      ammo > 0 &&
      !isBuyMenuOpen &&
      !useGameStore.getState().isPaused;

    if (canFire) {
      if (now - lastShotTimeRef.current >= fireIntervalMs) {
        lastShotTimeRef.current = now;

        // Apply recoil kick (spring displaced, automatically recovers to crosshair aim)
        recoilOffsetRef.current = Math.min(1, recoilOffsetRef.current + weaponDef.recoil.kickback * 3.2);
        recoilPitchKickRef.current += weaponDef.recoil.pitch;
        recoilYawKickRef.current += (Math.random() - 0.5) * weaponDef.recoil.yaw;

        setIsFiringVisual(true);
        setTimeout(() => setIsFiringVisual(false), 45);

        // Calculate fire ray direction
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);

        colyseusManager.sendFire(
          currentWeapon,
          {
            x: camera.position.x,
            y: camera.position.y - 0.1,
            z: camera.position.z,
          },
          {
            x: dir.x,
            y: dir.y,
            z: dir.z,
          }
        );

        // Spawn local tracer effect from weapon muzzle offset
        if (onFireTracer) {
          const muzzleOffset = new THREE.Vector3(0.24, -0.18, -0.65).applyQuaternion(camera.quaternion);
          const tracerStart = camera.position.clone().add(muzzleOffset);
          const tracerEnd = camera.position.clone().add(dir.clone().multiplyScalar(Math.min(weaponDef.range, 60)));
          onFireTracer(tracerStart, tracerEnd, weaponDef.visual.tracerColor);
        }

        // Semi-auto & single-action weapons require mouse release
        if (weaponDef.category === 'sidearm' || weaponDef.category === 'shotgun' || weaponDef.category === 'sniper' || weaponDef.category === 'heavy') {
          isFiringRef.current = false;
        }
      }
    }
  });

  if (isDead) return null;

  return (
    <group>
      {/* 1st Person Weapon Attached to Camera */}
      <primitive object={camera}>
        <WeaponModel
          weaponId={currentWeapon}
          activeGrenade={activeGrenade}
          isFiring={isFiringVisual}
          isReloading={isReloading}
          isAiming={isAimingVisual}
          isInspecting={isInspecting}
          recoilOffset={recoilOffsetRef}
        />
      </primitive>
    </group>
  );
};
