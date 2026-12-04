export enum WeaponId {
  SIDEARM = 'sidearm',
  PULSE_RIFLE = 'pulse_rifle',
  BURST_RIFLE = 'burst_rifle',
  HEAVY_SHOTGUN = 'heavy_shotgun',
  PRECISION_RIFLE = 'precision_rifle',
  HEAVY_LAUNCHER = 'heavy_launcher',
}

export type WeaponType = 'hitscan' | 'projectile';
export type WeaponCategory = 'sidearm' | 'rifle' | 'shotgun' | 'sniper' | 'heavy';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  category: WeaponCategory;
  tagline: string;
  price: number;
  type: WeaponType;
  damage: number;
  pelletCount?: number;          // For shotgun
  burstCount?: number;           // For burst rifle
  spread: number;                // In radians
  headshotMultiplier: number;
  fireRate: number;              // Rounds per second
  magazineSize: number;
  defaultReserveAmmo: number;    // Starting reserve ammunition
  maxReserveAmmo: number;        // Maximum reserve ammunition carried
  reloadTime: number;            // Seconds
  projectileSpeed?: number;      // m/s if projectile
  blastRadius?: number;          // Splash damage radius
  splashDamage?: number;
  range: number;                 // Max effective range (m)
  recoil: {
    pitch: number;               // Upward camera kick
    yaw: number;                 // Side camera sway
    kickback: number;            // 3D gun pushback
  };
  visual: {
    primaryColor: string;
    neonColor: string;
    tracerColor: string;
    barrelLength: number;
  };
}

export const WEAPON_REGISTRY: Record<WeaponId, WeaponDef> = {
  [WeaponId.SIDEARM]: {
    id: WeaponId.SIDEARM,
    name: 'Apex-9 Pistol',
    category: 'sidearm',
    tagline: 'Precision semi-automatic kinetic sidearm',
    price: 0, // Free starting sidearm
    type: 'hitscan',
    damage: 26,
    spread: 0.008,
    headshotMultiplier: 2.0, // 52 headshot
    fireRate: 5.5, // 330 RPM
    magazineSize: 12,
    defaultReserveAmmo: 36,
    maxReserveAmmo: 72,
    reloadTime: 1.4,
    range: 65,
    recoil: {
      pitch: 0.02,
      yaw: 0.006,
      kickback: 0.06,
    },
    visual: {
      primaryColor: '#1e293b',
      neonColor: '#00f0ff',
      tracerColor: '#38bdf8',
      barrelLength: 0.35,
    },
  },
  [WeaponId.PULSE_RIFLE]: {
    id: WeaponId.PULSE_RIFLE,
    name: 'Pulse Carbine',
    category: 'rifle',
    tagline: 'Dependable high-precision kinetic assault rifle',
    price: 2100,
    type: 'hitscan',
    damage: 25,
    spread: 0.011,
    headshotMultiplier: 1.75, // 44 headshot
    fireRate: 9.75, // 585 RPM
    magazineSize: 30,
    defaultReserveAmmo: 90,
    maxReserveAmmo: 120,
    reloadTime: 1.8,
    range: 120,
    recoil: {
      pitch: 0.022,
      yaw: 0.009,
      kickback: 0.065,
    },
    visual: {
      primaryColor: '#e2e8f0',
      neonColor: '#f59e0b',
      tracerColor: '#fbbf24',
      barrelLength: 0.72,
    },
  },
  [WeaponId.BURST_RIFLE]: {
    id: WeaponId.BURST_RIFLE,
    name: 'Valkyrie-3 Burst',
    category: 'rifle',
    tagline: 'High-lethality 3-round tactical burst rifle',
    price: 2400,
    type: 'hitscan',
    damage: 28,
    burstCount: 3,
    spread: 0.006,
    headshotMultiplier: 1.9, // 53 headshot (3x HS = 159 fatal)
    fireRate: 3.5, // bursts per sec
    magazineSize: 24, // 8 bursts
    defaultReserveAmmo: 72,
    maxReserveAmmo: 96,
    reloadTime: 2.0,
    range: 140,
    recoil: {
      pitch: 0.035,
      yaw: 0.008,
      kickback: 0.08,
    },
    visual: {
      primaryColor: '#1e1b4b',
      neonColor: '#a855f7',
      tracerColor: '#c084fc',
      barrelLength: 0.75,
    },
  },
  [WeaponId.HEAVY_SHOTGUN]: {
    id: WeaponId.HEAVY_SHOTGUN,
    name: 'Breach-12 Scattergun',
    category: 'shotgun',
    tagline: 'Devastating close-range kinetic scattergun',
    price: 1600,
    type: 'hitscan',
    damage: 12,
    pelletCount: 9, // up to 108 damage point-blank
    spread: 0.065,
    headshotMultiplier: 1.5,
    fireRate: 1.3, // ~78 RPM
    magazineSize: 6,
    defaultReserveAmmo: 24,
    maxReserveAmmo: 36,
    reloadTime: 2.3,
    range: 40,
    recoil: {
      pitch: 0.095,
      yaw: 0.025,
      kickback: 0.18,
    },
    visual: {
      primaryColor: '#27272a',
      neonColor: '#f97316',
      tracerColor: '#fb923c',
      barrelLength: 0.58,
    },
  },
  [WeaponId.PRECISION_RIFLE]: {
    id: WeaponId.PRECISION_RIFLE,
    name: 'Spectre Railgun',
    category: 'sniper',
    tagline: 'High-voltage electromagnetic sniper rifle with optic scope',
    price: 4500,
    type: 'hitscan',
    damage: 95,
    spread: 0.001,
    headshotMultiplier: 2.5, // 237 fatal one-shot
    fireRate: 0.75, // 45 RPM
    magazineSize: 5,
    defaultReserveAmmo: 15,
    maxReserveAmmo: 20,
    reloadTime: 2.8,
    range: 300,
    recoil: {
      pitch: 0.12,
      yaw: 0.005,
      kickback: 0.22,
    },
    visual: {
      primaryColor: '#020617',
      neonColor: '#ec4899',
      tracerColor: '#f43f5e',
      barrelLength: 1.05,
    },
  },
  [WeaponId.HEAVY_LAUNCHER]: {
    id: WeaponId.HEAVY_LAUNCHER,
    name: 'Titan Plasma Launcher',
    category: 'heavy',
    tagline: 'Heavy ionization warhead launcher with splash damage',
    price: 3800,
    type: 'projectile',
    damage: 85,
    splashDamage: 75,
    blastRadius: 4.8,
    spread: 0.005,
    headshotMultiplier: 1.3,
    fireRate: 0.8, // 48 RPM
    magazineSize: 2,
    defaultReserveAmmo: 6,
    maxReserveAmmo: 8,
    reloadTime: 2.6,
    projectileSpeed: 42,
    range: 120,
    recoil: {
      pitch: 0.085,
      yaw: 0.02,
      kickback: 0.25,
    },
    visual: {
      primaryColor: '#064e3b',
      neonColor: '#10b981',
      tracerColor: '#34d399',
      barrelLength: 0.85,
    },
  },
};
