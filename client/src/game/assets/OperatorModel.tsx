'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { WEAPON_MODEL, OPERATOR_COLORS, accessoryVisible } from './models';

useGLTF.preload('/models/operator.glb');
Object.values(WEAPON_MODEL).forEach((url) => useGLTF.preload(url));

interface OperatorModelProps {
  characterId: string;
  weaponId: string;
  isCrouching?: boolean;
  isDead?: boolean;
  isReloading?: boolean;
}

export const OperatorModel: React.FC<OperatorModelProps> = ({
  characterId,
  weaponId,
  isCrouching = false,
  isDead = false,
  isReloading = false,
}) => {
  const gltf = useGLTF('/models/operator.glb');
  const gun = useGLTF(WEAPON_MODEL[weaponId] || WEAPON_MODEL.sidearm);
  const root = useMemo(() => SkeletonUtils.clone(gltf.scene) as THREE.Object3D, [gltf.scene]);
  const ref = useRef<THREE.Group>(null);
  const { actions } = useAnimations(gltf.animations, ref);
  const clip = useRef('idle');
  const prev = useRef(new THREE.Vector3());
  const speed = useRef(0);

  useEffect(() => {
    const colors = OPERATOR_COLORS[characterId] || OPERATOR_COLORS.disruptor;
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const slots = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const cloned = slots.map((slot) => {
        const mat = slot.clone() as THREE.MeshStandardMaterial;
        if (mat.name === 'cloth' || mat.name === 'vest' || mesh.name === 'acc_hood') mat.color.set(colors.cloth);
        if (mat.name === 'accent' || mat.name === 'cape' || mesh.name === 'acc_emblem' || mesh.name === 'acc_collar') {
          mat.color.set(colors.accent);
          if (mat.emissive) mat.emissive.set(colors.accent);
        }
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
      if (mesh.name.startsWith('acc_')) mesh.visible = accessoryVisible(characterId, mesh.name);
    });
    const hand = root.getObjectByName('hand.R');
    if (hand) {
      hand.children.filter((child) => child.name === 'world-weapon').forEach((child) => hand.remove(child));
      const weapon = gun.scene.clone(true);
      weapon.name = 'world-weapon';
      weapon.scale.setScalar(0.55);
      weapon.position.set(0, 0.02, 0.08);
      weapon.rotation.set(Math.PI / 2, 0, Math.PI);
      hand.add(weapon);
    }
  }, [root, characterId, gun.scene]);

  const started = useRef(false);
  useEffect(() => {
    const idle = actions.idle;
    if (!idle || started.current) return;
    started.current = true;
    idle.reset().fadeIn(0.2).play();
    idle.setLoop(THREE.LoopRepeat, Infinity);
    clip.current = 'idle';
  }, [actions]);

  useFrame((_, delta) => {
    const parent = ref.current?.parent;
    if (!parent) return;
    const world = parent.getWorldPosition(new THREE.Vector3());
    const dist = world.distanceTo(prev.current);
    prev.current.copy(world);
    speed.current = THREE.MathUtils.lerp(speed.current, dist / Math.max(delta, 0.001), 0.35);
    const airborne = parent.position.y > 0.28;
    const next = isDead ? 'death' : isReloading ? 'reload' : isCrouching ? 'crouch' : airborne ? 'jump' : speed.current > 6 ? 'run' : speed.current > 0.4 ? 'walk' : 'idle';
    if (next === clip.current) return;
    const incoming = actions[next];
    const outgoing = actions[clip.current];
    if (outgoing) outgoing.fadeOut(0.15);
    if (incoming) {
      incoming.reset().fadeIn(0.15).play();
      incoming.clampWhenFinished = next === 'death';
      incoming.setLoop(next === 'death' ? THREE.LoopOnce : THREE.LoopRepeat, next === 'death' ? 1 : Infinity);
    }
    clip.current = next;
  });

  return <primitive ref={ref} object={root} />;
};
