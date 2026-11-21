export enum WeaponId {
  PULSE_RIFLE = 'pulse_rifle',
  BOOMSTICK = 'boomstick',
  RAILSHOT = 'railshot',
  BOUNCE_GUN = 'bounce_gun',
  PLASMA_CANNON = 'plasma_cannon',
}

export type WeaponType = 'hitscan' | 'projectile';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  tagline: string;
  type: WeaponType;
  damage: number;
  pelletCount?: number;          // e.g. for Boomstick
  spread?: number;               // in radians
  headshotMultiplier: number;
  fireRate: number;              // shots per second (RPM = fireRate * 60)
  magazineSize: number;
  reloadTime: number;            // seconds
  projectileSpeed?: number;      // m/s if projectile
  maxBounces?: number;           // for Bounce Gun
  blastRadius?: number;          // for Plasma Cannon splash
  splashDamage?: number;
  range: number;                 // max effective range (m)
  recoil: {
    pitch: number;               // upward degrees
    yaw: number;                 // side sway degrees
    kickback: number;            // gun pushback in 3D
  };
  visual: {
    primaryColor: string;
    neonColor: string;
    tracerColor: string;
    barrelLength: number;
  };
}

export const WEAPON_REGISTRY: Record<WeaponId, WeaponDef> = {
  [WeaponId.PULSE_RIFLE]: {
    id: WeaponId.PULSE_RIFLE,
    name: 'Pulse Rifle',
    tagline: 'Standard issue rapid-fire kinetic carbine',
    type: 'hitscan',
    damage: 18,
    headshotMultiplier: 1.75,
    fireRate: 10, // 600 RPM
    magazineSize: 30,
    reloadTime: 1.6,
    range: 120,
    recoil: {
      pitch: 0.022,
      yaw: 0.008,
      kickback: 0.05,
    },
    visual: {
      primaryColor: '#1e293b',
      neonColor: '#00f0ff',
      tracerColor: '#38bdf8',
      barrelLength: 0.7,
    },
  },
  [WeaponId.BOOMSTICK]: {
    id: WeaponId.BOOMSTICK,
    name: 'Boomstick',
    tagline: 'Heavy dual-bore kinetic scattergun',
    type: 'hitscan',
    damage: 11,
    pelletCount: 9, // up to 99 damage point-blank
    spread: 0.075,
    headshotMultiplier: 1.4,
    fireRate: 1.25, // 75 RPM
    magazineSize: 4,
    reloadTime: 2.2,
    range: 45,
    recoil: {
      pitch: 0.09,
      yaw: 0.025,
      kickback: 0.16,
    },
    visual: {
      primaryColor: '#27272a',
      neonColor: '#f97316',
      tracerColor: '#fb923c',
      barrelLength: 0.55,
    },
  },
  [WeaponId.RAILSHOT]: {
    id: WeaponId.RAILSHOT,
    name: 'Railshot',
    tagline: 'High-voltage linear electromagnetic accelerator',
    type: 'hitscan',
    damage: 82,
    headshotMultiplier: 2.2, // 180 dmg headshot (one shot kill)
    fireRate: 0.75, // 45 RPM
    magazineSize: 3,
    reloadTime: 2.6,
    range: 250,
    recoil: {
      pitch: 0.08,
      yaw: 0.005,
      kickback: 0.18,
    },
    visual: {
      primaryColor: '#0f172a',
      neonColor: '#ec4899',
      tracerColor: '#f43f5e',
      barrelLength: 0.95,
    },
  },
  [WeaponId.BOUNCE_GUN]: {
    id: WeaponId.BOUNCE_GUN,
    name: 'Bounce Gun',
    tagline: 'Super-elastic thermal ricochet projector',
    type: 'projectile',
    damage: 38,
    headshotMultiplier: 1.5,
    fireRate: 3.2, // ~190 RPM
    magazineSize: 12,
    reloadTime: 1.9,
    projectileSpeed: 52,
    maxBounces: 3,
    range: 90,
    recoil: {
      pitch: 0.035,
      yaw: 0.012,
      kickback: 0.07,
    },
    visual: {
      primaryColor: '#1e1b4b',
      neonColor: '#a855f7',
      tracerColor: '#c084fc',
      barrelLength: 0.6,
    },
  },
  [WeaponId.PLASMA_CANNON]: {
    id: WeaponId.PLASMA_CANNON,
    name: 'Plasma Cannon',
    tagline: 'Heavy ionization core launcher with splash damage',
    type: 'projectile',
    damage: 75,
    splashDamage: 65,
    blastRadius: 4.5,
    headshotMultiplier: 1.25,
    fireRate: 0.85, // ~50 RPM
    magazineSize: 1,
    reloadTime: 2.4,
    projectileSpeed: 38,
    range: 100,
    recoil: {
      pitch: 0.075,
      yaw: 0.02,
      kickback: 0.22,
    },
    visual: {
      primaryColor: '#064e3b',
      neonColor: '#10b981',
      tracerColor: '#34d399',
      barrelLength: 0.8,
    },
  },
};
