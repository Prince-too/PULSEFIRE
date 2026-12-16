export declare enum MapId {
    DEADLOCK = "deadlock",
    MONSOON = "monsoon",
    DUSTLINE = "dustline",
    UNDERCURRENT = "undercurrent"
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
export interface BombSiteDef {
    id: 'A' | 'B';
    name: string;
    x: number;
    y: number;
    z: number;
    radius: number;
}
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
    groundSize: [number, number];
    gravity: number;
    spawnPoints: SpawnPoint[];
    bombSites?: BombSiteDef[];
    obstacles: MapObstacle[];
    jumpPads?: Array<{
        x: number;
        y: number;
        z: number;
        radius: number;
        boostY?: number;
    }>;
}
export declare const MAP_REGISTRY: Record<MapId, MapDef>;
