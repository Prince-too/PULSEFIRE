export declare enum WeaponId {
    PULSE_RIFLE = "pulse_rifle",
    BOOMSTICK = "boomstick",
    RAILSHOT = "railshot",
    BOUNCE_GUN = "bounce_gun",
    PLASMA_CANNON = "plasma_cannon"
}
export type WeaponType = 'hitscan' | 'projectile';
export interface WeaponDef {
    id: WeaponId;
    name: string;
    tagline: string;
    type: WeaponType;
    damage: number;
    pelletCount?: number;
    spread?: number;
    headshotMultiplier: number;
    fireRate: number;
    magazineSize: number;
    reloadTime: number;
    projectileSpeed?: number;
    maxBounces?: number;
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
