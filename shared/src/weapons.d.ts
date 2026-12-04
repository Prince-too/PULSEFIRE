export declare enum WeaponId {
    SIDEARM = "sidearm",
    PULSE_RIFLE = "pulse_rifle",
    BURST_RIFLE = "burst_rifle",
    HEAVY_SHOTGUN = "heavy_shotgun",
    PRECISION_RIFLE = "precision_rifle",
    HEAVY_LAUNCHER = "heavy_launcher"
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
    pelletCount?: number;
    burstCount?: number;
    spread: number;
    headshotMultiplier: number;
    fireRate: number;
    magazineSize: number;
    defaultReserveAmmo: number;
    maxReserveAmmo: number;
    reloadTime: number;
    projectileSpeed?: number;
    blastRadius?: number;
    splashDamage?: number;
    range: number;
    recoil: {
        pitch: number;
        yaw: number;
        kickback: number;
    };
    visual: {
        primaryColor: string;
        neonColor: string;
        tracerColor: string;
        barrelLength: number;
    };
}
export declare const WEAPON_REGISTRY: Record<WeaponId, WeaponDef>;
