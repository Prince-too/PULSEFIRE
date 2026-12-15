import { MapDef, MapObstacle } from './maps';

/** Matches the Blender block.glb footprint after glTF Y-up conversion. */
export const PERIMETER_WIDTH = 6.4;
export const PERIMETER_DEPTH = 5.2;
export const PERIMETER_HEIGHT = 6.6;

const DOOR_GAP = 1.6;
const DOOR_HEIGHT = 2.5;
const WALL_T = 0.55;

export interface PerimeterModule {
  x: number;
  z: number;
  rotationY: number;
  sizeX: number;
  sizeZ: number;
}

/** Same placement the client uses for the edge buildings. */
export function perimeterModules(groundSize: [number, number]): PerimeterModule[] {
  const [groundW, groundD] = groundSize;
  const modules: PerimeterModule[] = [];
  for (const side of [-1, 1]) {
    for (let x = -groundW / 2 + 16; x < groundW / 2 - 14; x += 14) {
      modules.push({
        x,
        z: side * (groundD / 2 - 3.2),
        rotationY: side > 0 ? Math.PI : 0,
        sizeX: PERIMETER_WIDTH,
        sizeZ: PERIMETER_DEPTH,
      });
    }
    for (let z = -groundD / 2 + 16; z < groundD / 2 - 14; z += 14) {
      modules.push({
        x: side * (groundW / 2 - 3.2),
        z,
        rotationY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
        sizeX: PERIMETER_DEPTH,
        sizeZ: PERIMETER_WIDTH,
      });
    }
  }
  return modules;
}

function doorOffset(along: number): number | null {
  if (along <= 8) return null;
  const cols = Math.max(1, Math.floor(along / 4));
  const col = Math.floor(cols / 2);
  return -((cols - 1) * 4) / 2 + col * 4;
}

export function faceHasDoor(obs: MapObstacle, along: number): boolean {
  return isRoom(obs) && along > 8;
}

function isRoom(obs: MapObstacle): boolean {
  const name = (obs.name || '').toLowerCase();
  if (obs.sizeY < 4.5 || Math.min(obs.sizeX, obs.sizeZ) < 6) return false;
  if (/core|radome|bridge|spillway|pillar|catwalk|array|node|watchtower|train|console|rock|barricade/.test(name)) {
    return false;
  }
  return /building|hall|depot|storage|hangar|block|wall/.test(name);
}

function wallBox(
  name: string,
  x: number,
  y: number,
  z: number,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  source: MapObstacle
): MapObstacle {
  return {
    name,
    x,
    y,
    z,
    sizeX,
    sizeY,
    sizeZ,
    color: source.color,
    accentColor: source.accentColor,
    isCover: true,
  };
}

function faceWalls(obs: MapObstacle, axis: 'x' | 'z'): MapObstacle[] {
  const along = axis === 'z' ? obs.sizeX : obs.sizeZ;
  const span = axis === 'z' ? obs.sizeZ : obs.sizeX;
  const door = doorOffset(along);
  const bottom = obs.y - obs.sizeY / 2;
  const boxes: MapObstacle[] = [];

  const segments: Array<{ center: number; length: number; y: number; height: number }> = [];
  const pushFull = (center: number, length: number) => {
    if (length > 0.25) segments.push({ center, length, y: obs.y, height: obs.sizeY });
  };

  if (door === null) {
    pushFull(0, along);
  } else {
    const gap0 = door - DOOR_GAP / 2;
    const gap1 = door + DOOR_GAP / 2;
    const start = -along / 2;
    const end = along / 2;
    pushFull((start + gap0) / 2, gap0 - start);
    pushFull((gap1 + end) / 2, end - gap1);
    const lintelH = obs.sizeY - DOOR_HEIGHT;
    if (lintelH > 0.3) {
      segments.push({
        center: door,
        length: DOOR_GAP,
        y: bottom + DOOR_HEIGHT + lintelH / 2,
        height: lintelH,
      });
    }
  }

  for (const side of [1, -1]) {
    for (const seg of segments) {
      if (axis === 'z') {
        boxes.push(
          wallBox(
            `${obs.name || 'wall'} face`,
            obs.x + seg.center,
            seg.y,
            obs.z + side * (span / 2),
            seg.length,
            seg.height,
            WALL_T,
            obs
          )
        );
      } else {
        boxes.push(
          wallBox(
            `${obs.name || 'wall'} face`,
            obs.x + side * (span / 2),
            seg.y,
            obs.z + seg.center,
            WALL_T,
            seg.height,
            seg.length,
            obs
          )
        );
      }
    }
  }
  return boxes;
}

/** Static colliders: authored cover, hollow rooms with door gaps, and the perimeter shells. */
export function solidObstacles(map: MapDef): MapObstacle[] {
  const solids: MapObstacle[] = [];
  for (const obs of map.obstacles) {
    if (isRoom(obs)) {
      solids.push(...faceWalls(obs, 'z'), ...faceWalls(obs, 'x'));
    } else {
      solids.push(obs);
    }
  }
  for (const mod of perimeterModules(map.groundSize)) {
    solids.push({
      name: 'Perimeter Block',
      x: mod.x,
      y: PERIMETER_HEIGHT / 2,
      z: mod.z,
      sizeX: mod.sizeX,
      sizeY: PERIMETER_HEIGHT,
      sizeZ: mod.sizeZ,
      color: '#475569',
      isCover: true,
    });
  }
  return solids;
}
