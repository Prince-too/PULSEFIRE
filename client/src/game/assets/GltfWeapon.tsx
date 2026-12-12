'use client';

import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { WEAPON_MODEL, GRENADE_MODEL } from './models';
import { WeaponId } from '../../../../shared/src/weapons';

export const GltfWeapon: React.FC<{ weaponId: string }> = ({ weaponId }) => {
  const url = WEAPON_MODEL[weaponId] || WEAPON_MODEL[WeaponId.SIDEARM];
  const gltf = useGLTF(url);
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={model} scale={1.65} position={[0, -0.02, 0.02]} />;
};

export const GltfGrenade: React.FC<{ kind: 'frag' | 'flash' | 'smoke' }> = ({ kind }) => {
  const gltf = useGLTF(GRENADE_MODEL[kind]);
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={model} scale={2.4} position={[0, 0, 0.02]} />;
};

export const GltfCharge: React.FC = () => {
  const gltf = useGLTF('/models/charge.glb');
  const model = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={model} />;
};

useGLTF.preload('/models/charge.glb');
Object.values(GRENADE_MODEL).forEach((url) => useGLTF.preload(url));
