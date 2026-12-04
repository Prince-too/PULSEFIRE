'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { MapId, MAP_REGISTRY } from '../../../../shared/src/maps';

interface ArenaMapProps {
  mapId: MapId;
}

function createProceduralSurfaceTexture(
  baseHex: string,
  lineHex: string,
  speckleHex: string,
  repeatCount: number
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle surface grain / concrete aggregate
  ctx.fillStyle = speckleHex;
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillRect(x, y, 2, 2);
  }

  // Architectural slab / tile grid lines
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatCount, repeatCount);
  return tex;
}

const BillboardSiteLabel: React.FC<{ pos: [number, number, number]; label: string; color: string }> = ({
  pos,
  label,
  color,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) ref.current.lookAt(state.camera.position);
  });
  return (
    <group position={pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.2, 3.8, 28]} />
        <meshBasicMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[3.2, 28]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      <group ref={ref} position={[0, 3.8, 0]}>
        <Text
          fontSize={1.8}
          color={color}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="#000000"
        >
          {`SITE ${label}`}
        </Text>
      </group>
    </group>
  );
};

export const ArenaMap: React.FC<ArenaMapProps> = ({ mapId }) => {
  const mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.DEADLOCK];
  const jumpPadsRef = useRef<THREE.Group>(null);
  const turbineRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (jumpPadsRef.current) {
      jumpPadsRef.current.children.forEach((child, idx) => {
        child.rotation.y = t * 1.6 + idx;
      });
    }
    if (turbineRef.current) {
      turbineRef.current.children.forEach((child, idx) => {
        child.rotation.y = t * (0.6 + idx * 0.15);
      });
    }
  });

  const [groundW, groundD] = mapDef.groundSize;

  const isDeadlock = mapId === MapId.DEADLOCK;
  const isMonsoon = mapId === MapId.MONSOON;
  const isDustline = mapId === MapId.DUSTLINE;
  const isUndercurrent = mapId === MapId.UNDERCURRENT;

  const floorTexture = useMemo(() => {
    if (isDeadlock) return createProceduralSurfaceTexture('#556375', '#3e4a59', '#64748b', 22);
    if (isMonsoon) return createProceduralSurfaceTexture('#445c6b', '#2f4552', '#5b788a', 22);
    if (isDustline) return createProceduralSurfaceTexture('#c2925e', '#a17342', '#d4a774', 24);
    return createProceduralSurfaceTexture('#3f4c5e', '#283342', '#526175', 22);
  }, [isDeadlock, isMonsoon, isDustline]);

  const wallTexture = useMemo(() => {
    // Neutral light base so obstacle/wall color tints cleanly without double-darkening
    return createProceduralSurfaceTexture('#e2e8f0', '#94a3b8', '#cbd5e1', 8);
  }, []);

  const accentPrimary = isDeadlock
    ? '#f97316'
    : isMonsoon
    ? '#2dd4bf'
    : isDustline
    ? '#f59e0b'
    : '#00f0ff';

  const wallBaseColor = isDeadlock
    ? '#64748b'
    : isMonsoon
    ? '#4b6170'
    : isDustline
    ? '#b58453'
    : '#475569';

  // Site A & Site B coordinates per map
  const siteA: [number, number, number] = isDeadlock
    ? [20, 0.04, 0]
    : isDustline
    ? [24, 0.04, 6]
    : isUndercurrent
    ? [0, 0.04, -18]
    : [0, 0.04, -16];

  const siteB: [number, number, number] = isDeadlock
    ? [-20, 0.04, 0]
    : isDustline
    ? [-24, 0.04, -6]
    : isUndercurrent
    ? [0, 0.04, 18]
    : [0, 0.04, 16];

  return (
    <group>
      {/* 1. Textured Main Arena Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[groundW, groundD, 24, 24]} />
        <meshStandardMaterial
          map={floorTexture || undefined}
          color={floorTexture ? '#ffffff' : mapDef.groundColor}
          roughness={isDustline ? 0.9 : isMonsoon ? 0.42 : 0.65}
          metalness={isMonsoon || isUndercurrent ? 0.15 : 0.05}
        />
      </mesh>

      {/* 2. Clearly Identifiable A and B Tactical Bomb/Objective Sites */}
      {[
        { label: 'A', pos: siteA, color: '#f97316' },
        { label: 'B', pos: siteB, color: isUndercurrent ? '#ec4899' : '#38bdf8' },
      ].map((site) => (
        <BillboardSiteLabel key={`site_${site.label}`} pos={site.pos} label={site.label} color={site.color} />
      ))}

      {/* 3. Full-Height Architectural Perimeter Facility Walls */}
      {[
        { pos: [0, 4.5, -groundD / 2] as [number, number, number], size: [groundW, 9, 1.2] as [number, number, number], trimPos: [0, 9.05, -groundD / 2] as [number, number, number], trimSize: [groundW, 0.25, 1.3] as [number, number, number] },
        { pos: [0, 4.5, groundD / 2] as [number, number, number], size: [groundW, 9, 1.2] as [number, number, number], trimPos: [0, 9.05, groundD / 2] as [number, number, number], trimSize: [groundW, 0.25, 1.3] as [number, number, number] },
        { pos: [-groundW / 2, 4.5, 0] as [number, number, number], size: [1.2, 9, groundD] as [number, number, number], trimPos: [-groundW / 2, 9.05, 0] as [number, number, number], trimSize: [1.3, 0.25, groundD] as [number, number, number] },
        { pos: [groundW / 2, 4.5, 0] as [number, number, number], size: [1.2, 9, groundD] as [number, number, number], trimPos: [groundW / 2, 9.05, 0] as [number, number, number], trimSize: [1.3, 0.25, groundD] as [number, number, number] },
      ].map((wall, idx) => (
        <group key={`perim_${idx}`}>
          <mesh position={wall.pos} receiveShadow castShadow>
            <boxGeometry args={wall.size} />
            <meshStandardMaterial
              map={wallTexture || undefined}
              color={wallTexture ? '#ffffff' : wallBaseColor}
              roughness={0.75}
              metalness={0.1}
            />
          </mesh>
          <mesh position={wall.trimPos}>
            <boxGeometry args={wall.trimSize} />
            <meshBasicMaterial color={accentPrimary} />
          </mesh>
        </group>
      ))}

      {/* ============================================================= */}
      {/* 4. MAP-SPECIFIC LANDMARKS & ARCHITECTURE                      */}
      {/* ============================================================= */}

      {/* DEADLOCK: Geodesic Radome, Unit-07 Orange Banners, Alpine Horizon */}
      {isDeadlock && (
        <group>
          <mesh position={[0, 11.4, 0]} castShadow>
            <icosahedronGeometry args={[4.6, 1]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.25} roughness={0.5} />
          </mesh>
          <mesh position={[0, 11.4, 0]}>
            <icosahedronGeometry args={[4.68, 1]} />
            <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.4} />
          </mesh>
          {/* Orange Pulsefire Vertical Banners on Mid */}
          {[-6.2, 6.2].map((bx, i) => (
            <mesh key={`dl_banner_${i}`} position={[bx, 6.5, 5.8]}>
              <boxGeometry args={[1.6, 3.8, 0.15]} />
              <meshStandardMaterial color="#f97316" roughness={0.6} />
            </mesh>
          ))}
          {/* Distant Alpine Mountain Peaks */}
          {[-65, -25, 25, 65].map((x, i) => (
            <mesh key={`peak_${i}`} position={[x, 18, -82]}>
              <coneGeometry args={[24, 42, 4]} />
              <meshStandardMaterial color="#334155" roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}

      {/* DUSTLINE: Desert Array D7 Radome + Tilted Satellite Dish, Shade Tarps, Canyon Mesas */}
      {isDustline && (
        <group>
          <mesh position={[-3.5, 9.6, 0]} castShadow>
            <sphereGeometry args={[3.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
          </mesh>
          <group position={[4.5, 10.6, 0]} rotation={[0.45, -0.5, 0]}>
            <mesh castShadow>
              <coneGeometry args={[4.4, 2.3, 16, 1, true]} />
              <meshStandardMaterial color="#e7e5e4" metalness={0.25} roughness={0.5} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -1.2, 0]}>
              <cylinderGeometry args={[0.35, 0.55, 2.8, 8]} />
              <meshStandardMaterial color="#57534e" metalness={0.4} />
            </mesh>
          </group>
          {/* Orange Overhead Shade Tarps */}
          <mesh position={[-22, 7.2, 0]} rotation={[0.06, 0, -0.08]}>
            <boxGeometry args={[13, 0.14, 20]} />
            <meshStandardMaterial color="#ea580c" roughness={0.85} />
          </mesh>
          <mesh position={[22, 7.2, 8]} rotation={[-0.05, 0, 0.08]}>
            <boxGeometry args={[11, 0.14, 16]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.85} />
          </mesh>
          {/* Canyon Mesas */}
          {[-75, 75].map((x, i) =>
            [-55, 0, 55].map((z, j) => (
              <mesh key={`mesa_${i}_${j}`} position={[x, 16, z]}>
                <cylinderGeometry args={[13, 20, 34, 7]} />
                <meshStandardMaterial color="#9a5b2c" roughness={0.95} />
              </mesh>
            ))
          )}
        </group>
      )}

      {/* UNDERCURRENT: Enclosed Metro Station Roof, Cyan Light Strips, Train Windows & Signage */}
      {isUndercurrent && (
        <group>
          {/* Station Ceiling Deck */}
          <mesh position={[0, 12.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[groundW, groundD]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
          {/* Metro Ceiling Girders & Glowing Cyan Fluorescent Strips */}
          {[-34, -17, 0, 17, 34].map((z, i) => (
            <group key={`beam_${i}`} position={[0, 11.2, z]}>
              <mesh>
                <boxGeometry args={[groundW, 1.1, 2.0]} />
                <meshStandardMaterial color="#334155" roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.6, 0]}>
                <boxGeometry args={[groundW * 0.88, 0.12, 0.5]} />
                <meshBasicMaterial color="#00f0ff" />
              </mesh>
            </group>
          ))}
          {/* Metro Train Car Windows & Yellow Safety Strips */}
          {[-13, 13].map((tx, idx) => (
            <group key={`train_fx_${idx}`} position={[tx, 2.2, idx === 0 ? -12 : 12]}>
              <mesh position={[0, 0, 1.84]}>
                <boxGeometry args={[13.5, 1.0, 0.06]} />
                <meshBasicMaterial color={idx === 0 ? '#38bdf8' : '#ec4899'} />
              </mesh>
              <mesh position={[0, 0, -1.84]}>
                <boxGeometry args={[13.5, 1.0, 0.06]} />
                <meshBasicMaterial color={idx === 0 ? '#38bdf8' : '#ec4899'} />
              </mesh>
              <mesh position={[0, -2.16, 2.25]}>
                <boxGeometry args={[16.5, 0.04, 0.4]} />
                <meshBasicMaterial color="#eab308" />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* MONSOON: Rotating Coastal Radar Turbines & Covered Walkway Roofs */}
      {isMonsoon && (
        <group>
          <group ref={turbineRef}>
            {[-42, 42].map((x, i) => (
              <group key={`turb_${i}`} position={[x, 12.5, i === 0 ? -36 : 36]}>
                <mesh position={[0, -6.2, 0]}>
                  <cylinderGeometry args={[0.8, 1.3, 12.5, 10]} />
                  <meshStandardMaterial color="#64748b" metalness={0.35} />
                </mesh>
                <mesh>
                  <boxGeometry args={[9.5, 0.4, 0.85]} />
                  <meshStandardMaterial color="#f1f5f9" />
                </mesh>
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <boxGeometry args={[9.5, 0.4, 0.85]} />
                  <meshStandardMaterial color="#f1f5f9" />
                </mesh>
              </group>
            ))}
          </group>
          {/* Covered Walkway Canopies */}
          {[-26, 26].map((z, idx) => (
            <mesh key={`canopy_${idx}`} position={[0, 8.2, z]}>
              <boxGeometry args={[28, 0.35, 11.5]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. Static Obstacles & Tactical Cover (Textured + Grounded) */}
      {mapDef.obstacles.map((obs, idx) => {
        const trim = obs.accentColor || accentPrimary;
        return (
          <group key={`obs_${idx}`} position={[obs.x, obs.y, obs.z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[obs.sizeX, obs.sizeY, obs.sizeZ]} />
              <meshStandardMaterial
                map={wallTexture || undefined}
                color={obs.color}
                metalness={isUndercurrent ? 0.25 : 0.1}
                roughness={isDustline ? 0.85 : 0.6}
              />
            </mesh>
            <mesh position={[0, obs.sizeY / 2 + 0.03, 0]}>
              <boxGeometry args={[obs.sizeX + 0.06, 0.07, obs.sizeZ + 0.06]} />
              <meshBasicMaterial color={trim} />
            </mesh>
            <mesh position={[0, -obs.sizeY / 2 + 0.14, 0]}>
              <boxGeometry args={[obs.sizeX + 0.14, 0.28, obs.sizeZ + 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* 6. Kinetic Jump Pads */}
      <group ref={jumpPadsRef}>
        {(mapDef.jumpPads || []).map((pad, idx) => (
          <group key={`pad_${idx}`} position={[pad.x, pad.y, pad.z]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[pad.radius, pad.radius + 0.25, 0.12, 16]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[pad.radius * 0.35, pad.radius * 0.85, 16]} />
              <meshBasicMaterial color="#10b981" side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
