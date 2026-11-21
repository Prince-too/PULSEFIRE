"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAP_REGISTRY = exports.MapId = void 0;
var MapId;
(function (MapId) {
    MapId["NEON_FACTORY"] = "neon_factory";
    MapId["ROOFTOP_RUSH"] = "rooftop_rush";
    MapId["SPACE_JUNKYARD"] = "space_junkyard";
})(MapId || (exports.MapId = MapId = {}));
exports.MAP_REGISTRY = {
    [MapId.NEON_FACTORY]: {
        id: MapId.NEON_FACTORY,
        name: 'Neon Factory',
        subtitle: 'Industrial cyber refinery with dual catwalks',
        theme: 'cyan_magenta',
        skyColor: '#070b19',
        fogColor: '#0a0f24',
        fogNear: 25,
        fogFar: 140,
        groundSize: [90, 90],
        gravity: 24,
        spawnPoints: [
            { x: -30, y: 1.2, z: -30, yaw: 0.78, team: 'alpha' },
            { x: -30, y: 1.2, z: 30, yaw: -0.78, team: 'alpha' },
            { x: -20, y: 1.2, z: 0, yaw: 0, team: 'alpha' },
            { x: 30, y: 1.2, z: -30, yaw: 2.35, team: 'bravo' },
            { x: 30, y: 1.2, z: 30, yaw: -2.35, team: 'bravo' },
            { x: 20, y: 1.2, z: 0, yaw: 3.14, team: 'bravo' },
            { x: 0, y: 6.2, z: -25, yaw: 1.57 },
            { x: 0, y: 6.2, z: 25, yaw: -1.57 },
            { x: -15, y: 1.2, z: -20, yaw: 0.5 },
            { x: 15, y: 1.2, z: 20, yaw: -2.5 },
            { x: -5, y: 1.2, z: 28, yaw: -1.57 },
            { x: 5, y: 1.2, z: -28, yaw: 1.57 },
        ],
        jumpPads: [
            { x: -18, y: 0.2, z: 0, radius: 2.2, boostVelocity: { x: 8, y: 18, z: 0 } },
            { x: 18, y: 0.2, z: 0, radius: 2.2, boostVelocity: { x: -8, y: 18, z: 0 } },
            { x: 0, y: 0.2, z: -22, radius: 2.2, boostVelocity: { x: 0, y: 20, z: 12 } },
            { x: 0, y: 0.2, z: 22, radius: 2.2, boostVelocity: { x: 0, y: 20, z: -12 } },
        ],
        obstacles: [
            // Central high reactor
            { x: 0, y: 3.5, z: 0, sizeX: 8, sizeY: 7, sizeZ: 8, color: '#00f0ff', isCover: true },
            // Upper catwalk crossbridge
            { x: 0, y: 5.5, z: 0, sizeX: 4, sizeY: 0.5, sizeZ: 50, color: '#334155' },
            { x: 0, y: 5.5, z: 0, sizeX: 50, sizeY: 0.5, sizeZ: 4, color: '#334155' },
            // Side warehouses / cover blocks
            { x: -20, y: 2.5, z: -15, sizeX: 6, sizeY: 5, sizeZ: 10, color: '#1e293b', isCover: true },
            { x: 20, y: 2.5, z: 15, sizeX: 6, sizeY: 5, sizeZ: 10, color: '#1e293b', isCover: true },
            { x: -20, y: 2.5, z: 15, sizeX: 6, sizeY: 5, sizeZ: 10, color: '#1e293b', isCover: true },
            { x: 20, y: 2.5, z: -15, sizeX: 6, sizeY: 5, sizeZ: 10, color: '#1e293b', isCover: true },
            // Small tactical crates
            { x: -8, y: 1, z: -8, sizeX: 3, sizeY: 2, sizeZ: 3, color: '#0284c7', isCover: true },
            { x: 8, y: 1, z: 8, sizeX: 3, sizeY: 2, sizeZ: 3, color: '#0284c7', isCover: true },
            { x: -8, y: 1, z: 8, sizeX: 3, sizeY: 2, sizeZ: 3, color: '#e11d48', isCover: true },
            { x: 8, y: 1, z: -8, sizeX: 3, sizeY: 2, sizeZ: 3, color: '#e11d48', isCover: true },
        ],
    },
    [MapId.ROOFTOP_RUSH]: {
        id: MapId.ROOFTOP_RUSH,
        name: 'Rooftop Rush',
        subtitle: 'High-altitude corporate helipads and crane links',
        theme: 'amber_emerald',
        skyColor: '#0a0d14',
        fogColor: '#0f172a',
        fogNear: 35,
        fogFar: 160,
        groundSize: [110, 110],
        gravity: 24,
        spawnPoints: [
            { x: -35, y: 1.2, z: -35, yaw: 0.78, team: 'alpha' },
            { x: -35, y: 1.2, z: 35, yaw: -0.78, team: 'alpha' },
            { x: 35, y: 1.2, z: -35, yaw: 2.35, team: 'bravo' },
            { x: 35, y: 1.2, z: 35, yaw: -2.35, team: 'bravo' },
            { x: 0, y: 8.5, z: 0, yaw: 0 },
            { x: -15, y: 4.5, z: 0, yaw: 1.57 },
            { x: 15, y: 4.5, z: 0, yaw: -1.57 },
            { x: 0, y: 1.2, z: -30, yaw: 1.57 },
            { x: 0, y: 1.2, z: 30, yaw: -1.57 },
        ],
        jumpPads: [
            { x: -25, y: 0.2, z: -15, radius: 2.5, boostVelocity: { x: 12, y: 22, z: 8 } },
            { x: 25, y: 0.2, z: 15, radius: 2.5, boostVelocity: { x: -12, y: 22, z: -8 } },
            { x: 0, y: 0.2, z: 0, radius: 3.0, boostVelocity: { x: 0, y: 24, z: 0 } },
        ],
        obstacles: [
            // Central helipad tower
            { x: 0, y: 4, z: 0, sizeX: 16, sizeY: 8, sizeZ: 16, color: '#eab308', isCover: true },
            // East/West ventilation buildings
            { x: -28, y: 2, z: 0, sizeX: 12, sizeY: 4, sizeZ: 20, color: '#1e293b', isCover: true },
            { x: 28, y: 2, z: 0, sizeX: 12, sizeY: 4, sizeZ: 20, color: '#1e293b', isCover: true },
            // North/South crane girders
            { x: 0, y: 3, z: -28, sizeX: 24, sizeY: 6, sizeZ: 8, color: '#334155', isCover: true },
            { x: 0, y: 3, z: 28, sizeX: 24, sizeY: 6, sizeZ: 8, color: '#334155', isCover: true },
        ],
    },
    [MapId.SPACE_JUNKYARD]: {
        id: MapId.SPACE_JUNKYARD,
        name: 'Space Junkyard',
        subtitle: 'Zero-g orbital salvage debris field',
        theme: 'violet_indigo',
        skyColor: '#030308',
        fogColor: '#09081a',
        fogNear: 30,
        fogFar: 150,
        groundSize: [100, 100],
        gravity: 16, // lower gravity for floatier jumps
        spawnPoints: [
            { x: -32, y: 1.2, z: 0, yaw: 1.57, team: 'alpha' },
            { x: 32, y: 1.2, z: 0, yaw: -1.57, team: 'bravo' },
            { x: 0, y: 1.2, z: -32, yaw: 0 },
            { x: 0, y: 1.2, z: 32, yaw: 3.14 },
            { x: -16, y: 6.2, z: -16, yaw: 0.78 },
            { x: 16, y: 6.2, z: 16, yaw: -2.35 },
        ],
        jumpPads: [
            { x: -12, y: 0.2, z: -12, radius: 2.2, boostVelocity: { x: 6, y: 16, z: 6 } },
            { x: 12, y: 0.2, z: 12, radius: 2.2, boostVelocity: { x: -6, y: 16, z: -6 } },
        ],
        obstacles: [
            // Floating cargo containers
            { x: 0, y: 2, z: 0, sizeX: 10, sizeY: 4, sizeZ: 10, color: '#6366f1', isCover: true },
            { x: -18, y: 3, z: -18, sizeX: 8, sizeY: 6, sizeZ: 8, color: '#8b5cf6', isCover: true },
            { x: 18, y: 3, z: 18, sizeX: 8, sizeY: 6, sizeZ: 8, color: '#8b5cf6', isCover: true },
            { x: -18, y: 3, z: 18, sizeX: 8, sizeY: 6, sizeZ: 8, color: '#4338ca', isCover: true },
            { x: 18, y: 3, z: -18, sizeX: 8, sizeY: 6, sizeZ: 8, color: '#4338ca', isCover: true },
            // Shield barriers
            { x: 0, y: 1.5, z: -16, sizeX: 14, sizeY: 3, sizeZ: 1.5, color: '#06b6d4', isCover: true },
            { x: 0, y: 1.5, z: 16, sizeX: 14, sizeY: 3, sizeZ: 1.5, color: '#06b6d4', isCover: true },
        ],
    },
};
