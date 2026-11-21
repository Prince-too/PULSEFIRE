export declare enum MapId {
    NEON_FACTORY = "neon_factory",
    ROOFTOP_RUSH = "rooftop_rush",
    SPACE_JUNKYARD = "space_junkyard"
}
export interface SpawnPoint {
    x: number;
    y: number;
    z: number;
    yaw: number;
    team?: 'alpha' | 'bravo';
}
export interface JumpPadDef {
    x: number;
    y: number;
    z: number;
    radius: number;
    boostVelocity: {
        x: number;
        y: number;
        z: number;
    };
}
export interface MapObstacle {
    x: number;
    y: number;
    z: number;
    sizeX: number;
    sizeY: number;
    sizeZ: number;
    color?: string;
    isCover?: boolean;
}
export interface MapDef {
    id: MapId;
    name: string;
    subtitle: string;
    theme: string;
    skyColor: string;
    fogColor: string;
    fogNear: number;
    fogFar: number;
    groundSize: [number, number];
    gravity: number;
    spawnPoints: SpawnPoint[];
    jumpPads: JumpPadDef[];
    obstacles: MapObstacle[];
}
export declare const MAP_REGISTRY: Record<MapId, MapDef>;
