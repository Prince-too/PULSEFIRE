'use client';

import React from 'react';
import * as THREE from 'three';
import { CharacterId, CHARACTER_REGISTRY } from '../../../../shared/src/characters';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';

export interface OperatorRigRefs {
  headRef?: React.RefObject<THREE.Group>;
  torsoRef?: React.RefObject<THREE.Group>;
  leftLegRef?: React.RefObject<THREE.Group>;
  rightLegRef?: React.RefObject<THREE.Group>;
  leftArmRef?: React.RefObject<THREE.Group>;
  rightArmRef?: React.RefObject<THREE.Group>;
}

interface OperatorModelProps {
  characterId: string;
  team?: string;
  weaponId?: string;
  showWeapon?: boolean;
  rigRefs?: OperatorRigRefs;
}

export const OperatorModel: React.FC<OperatorModelProps> = ({
  characterId,
  team = 'alpha',
  weaponId = WeaponId.SIDEARM,
  showWeapon = true,
  rigRefs,
}) => {
  const charDef = CHARACTER_REGISTRY[characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];
  const wep = WEAPON_REGISTRY[weaponId as WeaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];

  const isAlpha = team === 'alpha';
  const isBravo = team === 'bravo';
  const teamColor = isAlpha ? '#00f0ff' : isBravo ? '#f43f5e' : charDef.accentColor;

  const isVector = charDef.id === CharacterId.SCOUT;
  const isMason = charDef.id === CharacterId.ENGINEER;
  const isCipher = charDef.id === CharacterId.DISRUPTOR;
  const isVitalis = charDef.id === CharacterId.MEDIC;
  const isStrider = charDef.id === CharacterId.MOBILITY;
  const isShade = charDef.id === CharacterId.CONTROLLER;

  const isLongGun = wep.category === 'rifle' || wep.category === 'sniper' || wep.category === 'heavy';
  const isShotgun = wep.category === 'shotgun';

  const torsoW = isMason ? 0.44 : 0.38;
  const torsoD = isMason ? 0.24 : 0.21;
  const jacketColor = isCipher ? '#1e1b29' : isShade ? '#181822' : isStrider ? '#222229' : charDef.armorColor;
  const pantsColor = '#1e2430';

  return (
    <group>
      {/* Articulated Torso & Upper Body */}
      <group ref={rigRefs?.torsoRef} position={[0, 0.94, 0]}>
        {/* Lower Waist / Abdomen */}
        <mesh castShadow receiveShadow position={[0, -0.08, 0]}>
          <cylinderGeometry args={[torsoW * 0.42, torsoW * 0.44, 0.24, 10]} />
          <meshStandardMaterial color={charDef.secondaryColor} roughness={0.7} metalness={0.15} />
        </mesh>

        {/* Upper Chest / Tactical Jacket */}
        <mesh castShadow receiveShadow position={[0, 0.14, 0]}>
          <boxGeometry args={[torsoW, 0.36, torsoD]} />
          <meshStandardMaterial color={jacketColor} roughness={0.62} metalness={0.18} />
        </mesh>

        {/* Sculpted Shoulder Slope */}
        <mesh castShadow position={[0, 0.33, 0]}>
          <boxGeometry args={[torsoW + 0.04, 0.07, torsoD * 0.88]} />
          <meshStandardMaterial color={jacketColor} roughness={0.6} metalness={0.2} />
        </mesh>

        {/* Chest Tactical Rig / Armor Plate */}
        <mesh castShadow position={[0, 0.14, torsoD * 0.5 + 0.015]}>
          <boxGeometry args={[torsoW * 0.78, 0.28, 0.045]} />
          <meshStandardMaterial color={charDef.secondaryColor} roughness={0.5} metalness={0.25} />
        </mesh>

        {/* Chest V-Emblem / Core Accent */}
        <mesh position={[0, 0.2, torsoD * 0.5 + 0.042]}>
          <boxGeometry args={[0.1, 0.055, 0.012]} />
          <meshBasicMaterial color={charDef.visorColor} />
        </mesh>

        {/* High Tactical Collar (Vector, Cipher, Vitalis, Strider) */}
        {!isMason && (
          <group position={[0, 0.36, -0.01]}>
            <mesh>
              <cylinderGeometry args={[0.125, 0.135, 0.09, 10]} />
              <meshStandardMaterial color={jacketColor} roughness={0.65} />
            </mesh>
            {isCipher && (
              <mesh position={[0, 0.042, 0]}>
                <cylinderGeometry args={[0.128, 0.128, 0.018, 10]} />
                <meshBasicMaterial color={charDef.visorColor} />
              </mesh>
            )}
          </group>
        )}

        {/* Proportional Neck */}
        <mesh position={[0, 0.39, 0]}>
          <cylinderGeometry args={[0.068, 0.078, 0.1, 10]} />
          <meshStandardMaterial color="#cfa074" roughness={0.75} />
        </mesh>

        {/* Tactical Utility Belt & Operator Modules */}
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[torsoW * 0.96, 0.075, torsoD * 1.05]} />
          <meshStandardMaterial color="#111827" roughness={0.55} />
        </mesh>
        {(isCipher || isShade || isVitalis || isVector) && (
          <group position={[0.14, -0.19, torsoD * 0.52]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
              <meshBasicMaterial color={charDef.visorColor} />
            </mesh>
            <mesh position={[0.05, 0, -0.01]}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
              <meshBasicMaterial color={charDef.visorColor} />
            </mesh>
          </group>
        )}

        {/* Back Equipment: Medical Pack (Vitalis), Cloak (Onyx Shade), or Tactical Pack */}
        {isVitalis ? (
          <group position={[0, 0.14, -torsoD * 0.5 - 0.06]}>
            <mesh castShadow>
              <boxGeometry args={[0.26, 0.34, 0.11]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.02, -0.06]}>
              <boxGeometry args={[0.14, 0.04, 0.01]} />
              <meshBasicMaterial color="#14b8a6" />
            </mesh>
            <mesh position={[0, 0.02, -0.06]}>
              <boxGeometry args={[0.04, 0.14, 0.01]} />
              <meshBasicMaterial color="#14b8a6" />
            </mesh>
          </group>
        ) : isShade ? (
          <group position={[0, 0.0, -torsoD * 0.5 - 0.025]} rotation={[0.1, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.62, 0.03]} />
              <meshStandardMaterial color="#1a1826" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.26, -0.018]}>
              <boxGeometry args={[0.34, 0.04, 0.01]} />
              <meshBasicMaterial color="#8b5cf6" />
            </mesh>
          </group>
        ) : (
          <group position={[0, 0.14, -torsoD * 0.5 - 0.045]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, 0.28, 0.08]} />
              <meshStandardMaterial color={charDef.secondaryColor} roughness={0.5} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.02, -0.045]}>
              <boxGeometry args={[0.1, 0.14, 0.012]} />
              <meshBasicMaterial color={teamColor} />
            </mesh>
          </group>
        )}

        {/* Sculpted Head, Hair / Hood & Signature Gear */}
        <group ref={rigRefs?.headRef} position={[0, 0.54, 0]}>
          {/* Cranium + Jaw */}
          <mesh castShadow position={[0, 0.02, 0]}>
            <boxGeometry args={[0.21, 0.22, 0.22]} />
            <meshStandardMaterial color="#d4a373" roughness={0.7} />
          </mesh>
          <mesh castShadow position={[0, -0.06, 0.01]}>
            <boxGeometry args={[0.17, 0.08, 0.18]} />
            <meshStandardMaterial color="#c99563" roughness={0.72} />
          </mesh>

          {/* Eyes */}
          <mesh position={[-0.045, 0.03, 0.112]}>
            <boxGeometry args={[0.032, 0.018, 0.01]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.045, 0.03, 0.112]}>
            <boxGeometry args={[0.032, 0.018, 0.01]} />
            <meshBasicMaterial color="#0f172a" />
          </mesh>

          {/* Hair / Hood */}
          {isShade ? (
            <group>
              <mesh position={[0, 0.03, -0.02]}>
                <boxGeometry args={[0.26, 0.27, 0.26]} />
                <meshStandardMaterial color="#181824" roughness={0.8} />
              </mesh>
              <mesh position={[0.06, 0.08, 0.115]}>
                <boxGeometry args={[0.06, 0.1, 0.03]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.6} />
              </mesh>
            </group>
          ) : (
            <group>
              <mesh position={[0, 0.125, -0.01]}>
                <boxGeometry args={[0.23, 0.085, 0.24]} />
                <meshStandardMaterial color="#18181b" roughness={0.85} />
              </mesh>
              <mesh position={[0.02, 0.11, 0.11]} rotation={[0.25, 0, -0.15]}>
                <boxGeometry args={[0.16, 0.055, 0.05]} />
                <meshStandardMaterial color="#18181b" roughness={0.85} />
              </mesh>
            </group>
          )}

          {/* Vector: Cyan AR Visor */}
          {isVector && (
            <mesh position={[0, 0.03, 0.118]}>
              <boxGeometry args={[0.21, 0.058, 0.025]} />
              <meshBasicMaterial color="#00f0ff" transparent opacity={0.85} />
            </mesh>
          )}

          {/* Cipher: Cyber Half-Face Mask with Purple Vents */}
          {isCipher && (
            <group position={[0, -0.045, 0.11]}>
              <mesh>
                <boxGeometry args={[0.195, 0.1, 0.035]} />
                <meshStandardMaterial color="#14141c" metalness={0.4} roughness={0.4} />
              </mesh>
              <mesh position={[-0.055, 0, 0.02]}>
                <boxGeometry args={[0.04, 0.02, 0.008]} />
                <meshBasicMaterial color="#a855f7" />
              </mesh>
              <mesh position={[0.055, 0, 0.02]}>
                <boxGeometry args={[0.04, 0.02, 0.008]} />
                <meshBasicMaterial color="#a855f7" />
              </mesh>
            </group>
          )}

          {/* Vitalis: Medical Forehead Visor */}
          {isVitalis && (
            <mesh position={[0, 0.095, 0.118]}>
              <boxGeometry args={[0.2, 0.05, 0.025]} />
              <meshBasicMaterial color="#2dd4bf" />
            </mesh>
          )}

          {/* Strider: Crimson Headband */}
          {isStrider && (
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[0.23, 0.045, 0.235]} />
              <meshStandardMaterial color="#ef4444" roughness={0.6} />
            </mesh>
          )}

          {/* Mason: Heavy Jaw Beard */}
          {isMason && (
            <mesh position={[0, -0.065, 0.09]}>
              <boxGeometry args={[0.19, 0.085, 0.05]} />
              <meshStandardMaterial color="#292524" roughness={0.9} />
            </mesh>
          )}
        </group>

        {/* Left Arm */}
        <group ref={rigRefs?.leftArmRef} position={[-(torsoW * 0.5 + 0.065), 0.27, 0]}>
          {/* Shoulder Pauldron */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[isMason ? 0.14 : 0.115, 0.12, 0.13]} />
            <meshStandardMaterial color={isMason ? charDef.armorColor : teamColor} roughness={0.5} metalness={0.25} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0, -0.12, 0.02]}>
            <cylinderGeometry args={[0.052, 0.048, 0.22, 8]} />
            <meshStandardMaterial color={jacketColor} roughness={0.65} />
          </mesh>
          {/* Forearm + Wrist Tech */}
          <mesh position={[0, -0.28, 0.06]} rotation={[0.35, 0, 0]}>
            <cylinderGeometry args={[0.046, 0.04, 0.22, 8]} />
            <meshStandardMaterial color={charDef.secondaryColor} roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.32, 0.1]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.065, 0.065, 0.065]} />
            <meshBasicMaterial color={charDef.visorColor} />
          </mesh>
          {/* Gloved Hand */}
          <mesh position={[0, -0.4, 0.11]}>
            <boxGeometry args={[0.07, 0.08, 0.08]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>

        {/* Right Arm & Held Weapon */}
        <group ref={rigRefs?.rightArmRef} position={[torsoW * 0.5 + 0.065, 0.27, 0]}>
          {/* Shoulder Pauldron */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[isMason ? 0.14 : 0.115, 0.12, 0.13]} />
            <meshStandardMaterial color={isMason ? charDef.armorColor : teamColor} roughness={0.5} metalness={0.25} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0, -0.12, 0.02]}>
            <cylinderGeometry args={[0.052, 0.048, 0.22, 8]} />
            <meshStandardMaterial color={jacketColor} roughness={0.65} />
          </mesh>
          {/* Forearm */}
          <mesh position={[0, -0.28, 0.07]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.046, 0.04, 0.22, 8]} />
            <meshStandardMaterial color={charDef.secondaryColor} roughness={0.6} />
          </mesh>
          {/* Gloved Hand */}
          <mesh position={[0, -0.4, 0.13]}>
            <boxGeometry args={[0.07, 0.08, 0.08]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>

          {/* Third-Person Weapon */}
          {showWeapon && (
            <group position={[0, -0.36, 0.28]}>
              <mesh castShadow>
                <boxGeometry
                  args={[
                    isShotgun ? 0.095 : 0.07,
                    isShotgun ? 0.12 : 0.095,
                    isLongGun ? 0.72 : isShotgun ? 0.58 : 0.3,
                  ]}
                />
                <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.02, 0.06]}>
                <boxGeometry args={[0.075, 0.025, isLongGun ? 0.42 : 0.18]} />
                <meshBasicMaterial color={wep.visual.tracerColor} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Pelvis / Hip Joint */}
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[torsoW * 0.88, 0.1, torsoD * 0.92]} />
        <meshStandardMaterial color={pantsColor} roughness={0.75} />
      </mesh>

      {/* Articulated Left Leg + Combat Boot */}
      <group ref={rigRefs?.leftLegRef} position={[-0.105, 0.64, 0]}>
        <mesh castShadow position={[0, -0.17, 0]}>
          <cylinderGeometry args={[0.072, 0.062, 0.34, 8]} />
          <meshStandardMaterial color={pantsColor} roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, -0.44, 0]}>
          <cylinderGeometry args={[0.06, 0.052, 0.28, 8]} />
          <meshStandardMaterial color={isStrider ? '#ef4444' : '#111827'} roughness={0.7} />
        </mesh>
        {/* Combat Boot */}
        <mesh castShadow position={[0, -0.59, 0.03]}>
          <boxGeometry args={[0.115, 0.1, 0.2]} />
          <meshStandardMaterial color="#090d16" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.635, 0.03]}>
          <boxGeometry args={[0.12, 0.025, 0.21]} />
          <meshBasicMaterial color={charDef.visorColor} />
        </mesh>
      </group>

      {/* Articulated Right Leg + Combat Boot */}
      <group ref={rigRefs?.rightLegRef} position={[0.105, 0.64, 0]}>
        <mesh castShadow position={[0, -0.17, 0]}>
          <cylinderGeometry args={[0.072, 0.062, 0.34, 8]} />
          <meshStandardMaterial color={pantsColor} roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, -0.44, 0]}>
          <cylinderGeometry args={[0.06, 0.052, 0.28, 8]} />
          <meshStandardMaterial color={isStrider ? '#ef4444' : '#111827'} roughness={0.7} />
        </mesh>
        {/* Combat Boot */}
        <mesh castShadow position={[0, -0.59, 0.03]}>
          <boxGeometry args={[0.115, 0.1, 0.2]} />
          <meshStandardMaterial color="#090d16" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.635, 0.03]}>
          <boxGeometry args={[0.12, 0.025, 0.21]} />
          <meshBasicMaterial color={charDef.visorColor} />
        </mesh>
      </group>
    </group>
  );
};
