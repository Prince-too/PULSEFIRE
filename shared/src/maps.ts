export enum MapId {
  DEADLOCK = 'deadlock',
  MONSOON = 'monsoon',
  DUSTLINE = 'dustline',
  UNDERCURRENT = 'undercurrent',
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
  team: 'alpha' | 'bravo';
}

export interface MapObstacle {
  id?: string;
  name?: string;
  x: number;
  y: number;
  z: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  color: string;
  accentColor?: string;
  isCover?: boolean;
}

export interface BombSite {
  id: 'A' | 'B';
  x: number;
  z: number;
  radius: number;
}

export const BOMB_PLANT_SECONDS = 3.6;
export const BOMB_DEFUSE_SECONDS = 5;
export const BOMB_FUSE_SECONDS = 40;
export const BOMB_PICKUP_RADIUS = 1.75;

export interface MapDef {
  id: MapId;
  name: string;
  environment: string;
  subtitle: string;
  theme: string;
  skyColor: string;
  groundColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientLightColor: string;
  sunColor: string;
  groundSize: [number, number]; // [width, depth]
  gravity: number;
  spawnPoints: SpawnPoint[];
  obstacles: MapObstacle[];
  bombSites: BombSite[];
  jumpPads?: Array<{ x: number; y: number; z: number; radius: number; boostY?: number }>;
}

export const MAP_REGISTRY: Record<MapId, MapDef> = {
  // 1. DEADLOCK: Research Complex (Cool Dusk Sky, Blue-Grey Concrete, Warm Orange Sites)
  [MapId.DEADLOCK]: {
    id: MapId.DEADLOCK,
    name: 'Deadlock',
    environment: 'Research Complex // Unit-07',
    subtitle: 'Industrial concrete research hub with Reactor A, Cargo B, and Mid Bridge',
    theme: 'concrete_orange',
    skyColor: '#4a607a',
    groundColor: '#64748b',
    fogColor: '#5b708a',
    fogNear: 95,
    fogFar: 360,
    ambientLightColor: '#cbd5e1',
    sunColor: '#ffedd5',
    groundSize: [168, 176],
    gravity: 24,
    spawnPoints: [
      // Alpha attackers — south insertion yard
      { x: -2.2, y: 0, z: 73, yaw: 0, team: 'alpha' },
      { x: -0.8, y: 0, z: 75, yaw: 0, team: 'alpha' },
      { x: 0.8, y: 0, z: 75, yaw: 0, team: 'alpha' },
      { x: 2.2, y: 0, z: 73, yaw: 0, team: 'alpha' },
      { x: 0, y: 0, z: 76, yaw: 0, team: 'alpha' },
      { x: -2.2, y: 0, z: -73, yaw: Math.PI, team: 'bravo' },
      { x: -0.8, y: 0, z: -75, yaw: Math.PI, team: 'bravo' },
      { x: 0.8, y: 0, z: -75, yaw: Math.PI, team: 'bravo' },
      { x: 2.2, y: 0, z: -73, yaw: Math.PI, team: 'bravo' },
      { x: 0, y: 0, z: -76, yaw: Math.PI, team: 'bravo' },
    ],
    bombSites: [
      { id: 'A', x: 38, z: -2, radius: 6.2 },
      { id: 'B', x: -38, z: 2, radius: 6.2 },
    ],
    obstacles: [
      // Central core stays on the origin so mid collision footprint remains x/z ±6
      { name: 'Central Reactor Core', x: 0, y: 5.0, z: 0, sizeX: 12, sizeY: 10, sizeZ: 12, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'Mid Bridge', x: 0, y: 7.2, z: 0, sizeX: 52, sizeY: 0.7, sizeZ: 5.2, color: '#475569', accentColor: '#38bdf8' },
      // A site halls sit east of the plant circle at x=38
      { name: 'A-Site Reactor Building', x: 58, y: 5.2, z: 16, sizeX: 16, sizeY: 10.4, sizeZ: 26, color: '#526071', accentColor: '#f97316', isCover: true },
      { name: 'A-Site Generator Block', x: 58, y: 5.2, z: -28, sizeX: 16, sizeY: 10.4, sizeZ: 22, color: '#475569', accentColor: '#38bdf8', isCover: true },
      { name: 'A Elbow Wall', x: 22, y: 3.4, z: 22, sizeX: 2.2, sizeY: 6.8, sizeZ: 24, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'A Default Crate', x: 30, y: 1.15, z: 8, sizeX: 3.4, sizeY: 2.3, sizeZ: 4.2, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'A Site Boxes', x: 46, y: 1.05, z: -8, sizeX: 4.6, sizeY: 2.1, sizeZ: 2.4, color: '#475569', accentColor: '#f97316', isCover: true },
      // B site halls sit west of the plant circle at x=-38
      { name: 'B-Site Storage Hall', x: -58, y: 5.2, z: 20, sizeX: 16, sizeY: 10.4, sizeZ: 26, color: '#526071', accentColor: '#f97316', isCover: true },
      { name: 'B-Site Cargo Depot', x: -58, y: 5.2, z: -26, sizeX: 16, sizeY: 10.4, sizeZ: 22, color: '#475569', accentColor: '#38bdf8', isCover: true },
      { name: 'B Elbow Wall', x: -22, y: 3.4, z: -22, sizeX: 2.2, sizeY: 6.8, sizeZ: 24, color: '#64748b', accentColor: '#38bdf8', isCover: true },
      { name: 'B Cargo Crate', x: -30, y: 1.2, z: -8, sizeX: 4.2, sizeY: 2.4, sizeZ: 3.6, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'B Site Boxes', x: -46, y: 1.0, z: 10, sizeX: 3.2, sizeY: 2.0, sizeZ: 5.0, color: '#475569', accentColor: '#38bdf8', isCover: true },
      // Lane splitters leave a mid gap around the reactor
      { name: 'East Lane Wall South', x: 16, y: 3.1, z: 42, sizeX: 1.8, sizeY: 6.2, sizeZ: 26, color: '#526071', isCover: true },
      { name: 'East Lane Wall North', x: 16, y: 3.1, z: -42, sizeX: 1.8, sizeY: 6.2, sizeZ: 26, color: '#526071', isCover: true },
      { name: 'West Lane Wall South', x: -16, y: 3.1, z: 42, sizeX: 1.8, sizeY: 6.2, sizeZ: 26, color: '#526071', isCover: true },
      { name: 'West Lane Wall North', x: -16, y: 3.1, z: -42, sizeX: 1.8, sizeY: 6.2, sizeZ: 26, color: '#526071', isCover: true },
      { name: 'Mid Vent Cover West', x: -22, y: 1.5, z: 6, sizeX: 6.2, sizeY: 3.0, sizeZ: 1.8, color: '#94a3b8', accentColor: '#38bdf8', isCover: true },
      { name: 'Mid Control Cover East', x: 22, y: 1.5, z: -6, sizeX: 6.2, sizeY: 3.0, sizeZ: 1.8, color: '#94a3b8', accentColor: '#f97316', isCover: true },
      // Spawn gates with a center opening
      { name: 'South Gate Left', x: -32, y: 3.2, z: 62, sizeX: 28, sizeY: 6.4, sizeZ: 2.4, color: '#475569', accentColor: '#f97316', isCover: true },
      { name: 'South Gate Right', x: 32, y: 3.2, z: 62, sizeX: 28, sizeY: 6.4, sizeZ: 2.4, color: '#475569', accentColor: '#f97316', isCover: true },
      { name: 'North Gate Left', x: -32, y: 3.2, z: -62, sizeX: 28, sizeY: 6.4, sizeZ: 2.4, color: '#475569', accentColor: '#38bdf8', isCover: true },
      { name: 'North Gate Right', x: 32, y: 3.2, z: -62, sizeX: 28, sizeY: 6.4, sizeZ: 2.4, color: '#475569', accentColor: '#38bdf8', isCover: true },
      { name: 'Attacker Spawn Cover', x: 0, y: 0.7, z: 64, sizeX: 3.2, sizeY: 1.4, sizeZ: 1.1, color: '#64748b', isCover: true },
      { name: 'Defender Spawn Cover', x: 0, y: 0.7, z: -64, sizeX: 3.2, sizeY: 1.4, sizeZ: 1.1, color: '#64748b', isCover: true },
      { name: 'South Gate Pillar West', x: -4.6, y: 2.6, z: 68, sizeX: 1.15, sizeY: 5.2, sizeZ: 1.15, color: '#94a3b8', accentColor: '#f97316', isCover: true },
      { name: 'South Gate Pillar East', x: 4.6, y: 2.6, z: 68, sizeX: 1.15, sizeY: 5.2, sizeZ: 1.15, color: '#94a3b8', accentColor: '#f97316', isCover: true },
      { name: 'North Gate Pillar West', x: -4.6, y: 2.6, z: -68, sizeX: 1.15, sizeY: 5.2, sizeZ: 1.15, color: '#94a3b8', accentColor: '#38bdf8', isCover: true },
      { name: 'North Gate Pillar East', x: 4.6, y: 2.6, z: -68, sizeX: 1.15, sizeY: 5.2, sizeZ: 1.15, color: '#94a3b8', accentColor: '#38bdf8', isCover: true },
      { name: 'South Approach Hall East', x: 10, y: 2.8, z: 58, sizeX: 7.2, sizeY: 5.6, sizeZ: 8, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'South Approach Hall West', x: -10, y: 2.8, z: 58, sizeX: 7.2, sizeY: 5.6, sizeZ: 8, color: '#64748b', accentColor: '#f97316', isCover: true },
      { name: 'North Approach Hall East', x: 10, y: 2.8, z: -58, sizeX: 7.2, sizeY: 5.6, sizeZ: 8, color: '#64748b', accentColor: '#38bdf8', isCover: true },
      { name: 'North Approach Hall West', x: -10, y: 2.8, z: -58, sizeX: 7.2, sizeY: 5.6, sizeZ: 8, color: '#64748b', accentColor: '#38bdf8', isCover: true },
      { name: 'South Lane Truck', x: 24, y: 1.15, z: 48, sizeX: 2.3, sizeY: 2.3, sizeZ: 5.6, color: '#57534e', accentColor: '#f97316', isCover: true },
      { name: 'North Lane Truck', x: -24, y: 1.15, z: -48, sizeX: 2.3, sizeY: 2.3, sizeZ: 5.6, color: '#44403c', accentColor: '#38bdf8', isCover: true },
    ],
  },

  // 2. MONSOON: Stormy Coastal Research Facility (Slate-Teal Sky, Wet Concrete, Hazard Yellow)
  [MapId.MONSOON]: {
    id: MapId.MONSOON,
    name: 'Monsoon',
    environment: 'Stormy Coastal Facility',
    subtitle: 'Rain-slicked coastal breakwaters, turbine bays, and flooded conduits',
    theme: 'storm_teal',
    skyColor: '#2c4c5e',
    groundColor: '#4b6575',
    fogColor: '#3b5b6e',
    fogNear: 80,
    fogFar: 340,
    ambientLightColor: '#99f6e4',
    sunColor: '#e0f2fe',
    groundSize: [176, 168],
    gravity: 24,
    spawnPoints: [
      { x: -74, y: 0, z: -14, yaw: Math.PI / 2, team: 'alpha' },
      { x: -74, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
      { x: -74, y: 0, z: 14, yaw: Math.PI / 2, team: 'alpha' },
      { x: -78, y: 0, z: -7, yaw: Math.PI / 2, team: 'alpha' },
      { x: -78, y: 0, z: 7, yaw: Math.PI / 2, team: 'alpha' },
      { x: 74, y: 0, z: -14, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 74, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 74, y: 0, z: 14, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 78, y: 0, z: -7, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 78, y: 0, z: 7, yaw: -Math.PI / 2, team: 'bravo' },
    ],
    bombSites: [
      { id: 'A', x: 0, z: -28, radius: 6.4 },
      { id: 'B', x: 0, z: 28, radius: 6.4 },
    ],
    obstacles: [
      { name: 'Spillway Reactor', x: 0, y: 4.0, z: 0, sizeX: 10, sizeY: 8, sizeZ: 10, color: '#3b667a', accentColor: '#2dd4bf', isCover: true },
      { name: 'North Sea Wall', x: 0, y: 4.4, z: -52, sizeX: 40, sizeY: 8.8, sizeZ: 12, color: '#475569', accentColor: '#eab308', isCover: true },
      { name: 'South Turbine Hall', x: 0, y: 4.4, z: 52, sizeX: 40, sizeY: 8.8, sizeZ: 12, color: '#475569', accentColor: '#2dd4bf', isCover: true },
      { name: 'Breakwater Pillar NW', x: -28, y: 4.8, z: -18, sizeX: 7, sizeY: 9.6, sizeZ: 7, color: '#64748b', accentColor: '#2dd4bf', isCover: true },
      { name: 'Breakwater Pillar NE', x: 28, y: 4.8, z: -18, sizeX: 7, sizeY: 9.6, sizeZ: 7, color: '#64748b', accentColor: '#eab308', isCover: true },
      { name: 'Breakwater Pillar SW', x: -28, y: 4.8, z: 18, sizeX: 7, sizeY: 9.6, sizeZ: 7, color: '#64748b', accentColor: '#eab308', isCover: true },
      { name: 'Breakwater Pillar SE', x: 28, y: 4.8, z: 18, sizeX: 7, sizeY: 9.6, sizeZ: 7, color: '#64748b', accentColor: '#2dd4bf', isCover: true },
      { name: 'West Catwalk Wall', x: -46, y: 3.2, z: 0, sizeX: 3, sizeY: 6.4, sizeZ: 36, color: '#3b667a', isCover: true },
      { name: 'East Catwalk Wall', x: 46, y: 3.2, z: 0, sizeX: 3, sizeY: 6.4, sizeZ: 36, color: '#3b667a', isCover: true },
      { name: 'A Site Crate', x: -10, y: 1.15, z: -34, sizeX: 4.2, sizeY: 2.3, sizeZ: 3.2, color: '#0d9488', accentColor: '#eab308', isCover: true },
      { name: 'B Site Crate', x: 10, y: 1.15, z: 34, sizeX: 4.2, sizeY: 2.3, sizeZ: 3.2, color: '#0d9488', accentColor: '#2dd4bf', isCover: true },
      { name: 'Floodgate Console West', x: -12, y: 1.2, z: 0, sizeX: 2.2, sizeY: 2.4, sizeZ: 6.5, color: '#0d9488', accentColor: '#2dd4bf', isCover: true },
      { name: 'Floodgate Console East', x: 12, y: 1.2, z: 0, sizeX: 2.2, sizeY: 2.4, sizeZ: 6.5, color: '#0d9488', accentColor: '#eab308', isCover: true },
      { name: 'West Pier Cover', x: -62, y: 1.1, z: 0, sizeX: 2.4, sizeY: 2.2, sizeZ: 10, color: '#475569', isCover: true },
      { name: 'East Pier Cover', x: 62, y: 1.1, z: 0, sizeX: 2.4, sizeY: 2.2, sizeZ: 10, color: '#475569', isCover: true },
    ],
  },

  // 3. DUSTLINE: Desert Research Base (Golden-Hour Sky, Sandstone, Rust, Orange)
  [MapId.DUSTLINE]: {
    id: MapId.DUSTLINE,
    name: 'Dustline',
    environment: 'Desert Research Base // Array D7',
    subtitle: 'Sun-drenched desert courtyard, radar dish array, and canyon sightlines',
    theme: 'desert_rust',
    skyColor: '#c98a55',
    groundColor: '#c2925e',
    fogColor: '#c79362',
    fogNear: 100,
    fogFar: 380,
    ambientLightColor: '#fde68a',
    sunColor: '#fffbeb',
    groundSize: [184, 184],
    gravity: 24,
    spawnPoints: [
      { x: -18, y: 0, z: 78, yaw: 0, team: 'alpha' },
      { x: -8, y: 0, z: 80, yaw: 0, team: 'alpha' },
      { x: 8, y: 0, z: 80, yaw: 0, team: 'alpha' },
      { x: 18, y: 0, z: 78, yaw: 0, team: 'alpha' },
      { x: 0, y: 0, z: 82, yaw: 0, team: 'alpha' },
      { x: -18, y: 0, z: -78, yaw: Math.PI, team: 'bravo' },
      { x: -8, y: 0, z: -80, yaw: Math.PI, team: 'bravo' },
      { x: 8, y: 0, z: -80, yaw: Math.PI, team: 'bravo' },
      { x: 18, y: 0, z: -78, yaw: Math.PI, team: 'bravo' },
      { x: 0, y: 0, z: -82, yaw: Math.PI, team: 'bravo' },
    ],
    bombSites: [
      { id: 'A', x: 42, z: 8, radius: 6.5 },
      { id: 'B', x: -42, z: -8, radius: 6.5 },
    ],
    obstacles: [
      { name: 'Research Array D7', x: 0, y: 4.2, z: 0, sizeX: 16, sizeY: 8.4, sizeZ: 14, color: '#9ca3af', accentColor: '#f97316', isCover: true },
      { name: 'North Hangar Left', x: -28, y: 3.6, z: -54, sizeX: 26, sizeY: 7.2, sizeZ: 6, color: '#b45309', accentColor: '#f59e0b', isCover: true },
      { name: 'North Hangar Right', x: 28, y: 3.6, z: -54, sizeX: 26, sizeY: 7.2, sizeZ: 6, color: '#b45309', accentColor: '#f59e0b', isCover: true },
      { name: 'South Gate Left', x: -28, y: 3.6, z: 54, sizeX: 26, sizeY: 7.2, sizeZ: 6, color: '#b45309', accentColor: '#f59e0b', isCover: true },
      { name: 'South Gate Right', x: 28, y: 3.6, z: 54, sizeX: 26, sizeY: 7.2, sizeZ: 6, color: '#b45309', accentColor: '#f59e0b', isCover: true },
      { name: 'East Watchtower', x: 62, y: 6.4, z: 0, sizeX: 9, sizeY: 12.8, sizeZ: 9, color: '#78716c', accentColor: '#f97316', isCover: true },
      { name: 'West Hangar Depot', x: -62, y: 3.4, z: 0, sizeX: 12, sizeY: 6.8, sizeZ: 36, color: '#92400e', accentColor: '#f97316', isCover: true },
      { name: 'A Site Pallet', x: 34, y: 1.15, z: 16, sizeX: 4.4, sizeY: 2.3, sizeZ: 3.2, color: '#d97706', accentColor: '#f97316', isCover: true },
      { name: 'B Site Pallet', x: -34, y: 1.15, z: -16, sizeX: 4.4, sizeY: 2.3, sizeZ: 3.2, color: '#d97706', accentColor: '#f97316', isCover: true },
      { name: 'Launchpad Crate West', x: -18, y: 1.6, z: 24, sizeX: 3.4, sizeY: 3.2, sizeZ: 8, color: '#d97706', accentColor: '#f97316', isCover: true },
      { name: 'Launchpad Crate East', x: 18, y: 1.6, z: -24, sizeX: 3.4, sizeY: 3.2, sizeZ: 8, color: '#d97706', accentColor: '#f97316', isCover: true },
      { name: 'Sandbag Barricade A', x: 24, y: 0.85, z: -2, sizeX: 7.5, sizeY: 1.7, sizeZ: 1.6, color: '#ca8a04', isCover: true },
      { name: 'Sandbag Barricade B', x: -24, y: 0.85, z: 2, sizeX: 7.5, sizeY: 1.7, sizeZ: 1.6, color: '#ca8a04', isCover: true },
      { name: 'Mid Canyon Rock', x: 0, y: 1.7, z: 28, sizeX: 6, sizeY: 3.4, sizeZ: 5, color: '#a16207', isCover: true },
      { name: 'Mid Canyon Rock North', x: 0, y: 1.7, z: -28, sizeX: 6, sizeY: 3.4, sizeZ: 5, color: '#a16207', isCover: true },
    ],
  },

  // 4. UNDERCURRENT: Underground Transit Hub (Metro Concrete, Teal & Magenta Lights)
  [MapId.UNDERCURRENT]: {
    id: MapId.UNDERCURRENT,
    name: 'Undercurrent',
    environment: 'Underground Transit Hub // Node U3',
    subtitle: 'Subterranean metro station with parked train cars, catwalks, and service tunnels',
    theme: 'metro_magenta',
    skyColor: '#1e293b',
    groundColor: '#475569',
    fogColor: '#1e293b',
    fogNear: 70,
    fogFar: 300,
    ambientLightColor: '#94a3b8',
    sunColor: '#e0f2fe',
    groundSize: [164, 172],
    gravity: 24,
    spawnPoints: [
      { x: -68, y: 0, z: -14, yaw: Math.PI / 2, team: 'alpha' },
      { x: -68, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
      { x: -68, y: 0, z: 14, yaw: Math.PI / 2, team: 'alpha' },
      { x: -74, y: 0, z: -7, yaw: Math.PI / 2, team: 'alpha' },
      { x: -74, y: 0, z: 7, yaw: Math.PI / 2, team: 'alpha' },
      { x: 68, y: 0, z: -14, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 68, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 68, y: 0, z: 14, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 74, y: 0, z: -7, yaw: -Math.PI / 2, team: 'bravo' },
      { x: 74, y: 0, z: 7, yaw: -Math.PI / 2, team: 'bravo' },
    ],
    bombSites: [
      { id: 'A', x: 0, z: -30, radius: 6.2 },
      { id: 'B', x: 0, z: 30, radius: 6.2 },
    ],
    obstacles: [
      { name: 'Transit Node U3 Pillar', x: 0, y: 4.5, z: 0, sizeX: 10, sizeY: 9, sizeZ: 10, color: '#64748b', accentColor: '#00f0ff', isCover: true },
      { name: 'Upper Catwalk X', x: 0, y: 7.4, z: 0, sizeX: 56, sizeY: 0.6, sizeZ: 5, color: '#475569', accentColor: '#ec4899' },
      { name: 'Metro Train Car A', x: -20, y: 2.0, z: -14, sizeX: 22, sizeY: 4.0, sizeZ: 3.8, color: '#334155', accentColor: '#00f0ff', isCover: true },
      { name: 'Metro Train Car B', x: 20, y: 2.0, z: 14, sizeX: 22, sizeY: 4.0, sizeZ: 3.8, color: '#334155', accentColor: '#ec4899', isCover: true },
      { name: 'A-Site Control Hall', x: 0, y: 4.2, z: -52, sizeX: 34, sizeY: 8.4, sizeZ: 14, color: '#475569', accentColor: '#00f0ff', isCover: true },
      { name: 'B-Site Depot Hall', x: 0, y: 4.2, z: 52, sizeX: 34, sizeY: 8.4, sizeZ: 14, color: '#475569', accentColor: '#ec4899', isCover: true },
      { name: 'North Platform Wall', x: 28, y: 3.2, z: -30, sizeX: 2.2, sizeY: 6.4, sizeZ: 18, color: '#334155', isCover: true },
      { name: 'South Platform Wall', x: -28, y: 3.2, z: 30, sizeX: 2.2, sizeY: 6.4, sizeZ: 18, color: '#334155', isCover: true },
      { name: 'Platform Crate West', x: -22, y: 1.3, z: 22, sizeX: 4.8, sizeY: 2.6, sizeZ: 3.6, color: '#64748b', accentColor: '#00f0ff', isCover: true },
      { name: 'Platform Crate East', x: 22, y: 1.3, z: -22, sizeX: 4.8, sizeY: 2.6, sizeZ: 3.6, color: '#64748b', accentColor: '#ec4899', isCover: true },
      { name: 'A Site Bench', x: 12, y: 0.9, z: -36, sizeX: 5.5, sizeY: 1.8, sizeZ: 1.6, color: '#475569', accentColor: '#00f0ff', isCover: true },
      { name: 'B Site Bench', x: -12, y: 0.9, z: 36, sizeX: 5.5, sizeY: 1.8, sizeZ: 1.6, color: '#475569', accentColor: '#ec4899', isCover: true },
      { name: 'West Concourse Pillar', x: -48, y: 4.2, z: 0, sizeX: 4, sizeY: 8.4, sizeZ: 4, color: '#64748b', isCover: true },
      { name: 'East Concourse Pillar', x: 48, y: 4.2, z: 0, sizeX: 4, sizeY: 8.4, sizeZ: 4, color: '#64748b', isCover: true },
    ],
  },
};
