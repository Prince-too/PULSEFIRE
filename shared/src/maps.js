"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAP_REGISTRY = exports.MapId = void 0;
var MapId;
(function (MapId) {
    MapId["DEADLOCK"] = "deadlock";
    MapId["MONSOON"] = "monsoon";
    MapId["DUSTLINE"] = "dustline";
    MapId["UNDERCURRENT"] = "undercurrent";
})(MapId || (exports.MapId = MapId = {}));
exports.MAP_REGISTRY = {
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
        fogNear: 75,
        fogFar: 230,
        ambientLightColor: '#cbd5e1',
        sunColor: '#ffedd5',
        groundSize: [110, 110],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (Attacker South Courtyard)
            { x: -15, y: 0, z: 42, yaw: 0, team: 'alpha' },
            { x: -5, y: 0, z: 44, yaw: 0, team: 'alpha' },
            { x: 5, y: 0, z: 44, yaw: 0, team: 'alpha' },
            { x: 15, y: 0, z: 42, yaw: 0, team: 'alpha' },
            { x: 0, y: 0, z: 46, yaw: 0, team: 'alpha' },
            // Bravo Team Spawns (Defender North Control)
            { x: -15, y: 0, z: -42, yaw: Math.PI, team: 'bravo' },
            { x: -5, y: 0, z: -44, yaw: Math.PI, team: 'bravo' },
            { x: 5, y: 0, z: -44, yaw: Math.PI, team: 'bravo' },
            { x: 15, y: 0, z: -42, yaw: Math.PI, team: 'bravo' },
            { x: 0, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
        ],
        obstacles: [
            // Central Research Unit-07 Core
            { name: 'Central Reactor Core', x: 0, y: 5.0, z: 0, sizeX: 12, sizeY: 10, sizeZ: 12, color: '#64748b', accentColor: '#f97316', isCover: true },
            // Mid Overhead Bridge
            { name: 'Mid Bridge', x: 0, y: 6.5, z: 0, sizeX: 34, sizeY: 0.7, sizeZ: 4.5, color: '#475569', accentColor: '#38bdf8' },
            // A Site (East Reactor & Generator)
            { name: 'A-Site Reactor Building', x: 30, y: 4.5, z: 10, sizeX: 14, sizeY: 9, sizeZ: 20, color: '#526071', accentColor: '#f97316', isCover: true },
            { name: 'A-Site Generator Block', x: 30, y: 4.5, z: -18, sizeX: 14, sizeY: 9, sizeZ: 18, color: '#475569', accentColor: '#38bdf8', isCover: true },
            { name: 'A-Main Crate', x: 15, y: 1.5, z: 18, sizeX: 3.5, sizeY: 3.0, sizeZ: 5.0, color: '#64748b', accentColor: '#f97316', isCover: true },
            // B Site (West Storage & Cargo)
            { name: 'B-Site Storage Hall', x: -30, y: 4.5, z: 12, sizeX: 14, sizeY: 9, sizeZ: 22, color: '#526071', accentColor: '#f97316', isCover: true },
            { name: 'B-Site Cargo Depot', x: -30, y: 4.5, z: -18, sizeX: 14, sizeY: 9, sizeZ: 18, color: '#475569', accentColor: '#38bdf8', isCover: true },
            { name: 'B-Site Cargo Crate', x: -13, y: 1.5, z: -18, sizeX: 4.0, sizeY: 3.0, sizeZ: 4.0, color: '#64748b', accentColor: '#f97316', isCover: true },
            // Mid Cover Barriers (keeps x=-8 clear for lanes)
            { name: 'Mid Vent Cover West', x: -14, y: 1.6, z: 4, sizeX: 5.5, sizeY: 3.2, sizeZ: 1.6, color: '#94a3b8', accentColor: '#38bdf8', isCover: true },
            { name: 'Mid Control Cover East', x: 14, y: 1.6, z: -4, sizeX: 5.5, sizeY: 3.2, sizeZ: 1.6, color: '#94a3b8', accentColor: '#f97316', isCover: true },
            { name: 'Site A Reactor Crate', x: 20, y: 1.1, z: -4.5, sizeX: 3.0, sizeY: 2.2, sizeZ: 2.4, color: '#64748b', accentColor: '#f97316', isCover: true },
            { name: 'Site B Cargo Crate', x: -20, y: 1.1, z: 4.5, sizeX: 3.0, sizeY: 2.2, sizeZ: 2.4, color: '#64748b', accentColor: '#38bdf8', isCover: true },
        ],
        bombSites: [
            { id: 'A', name: 'Reactor Site A', x: 20, y: 0, z: 0, radius: 6.0 },
            { id: 'B', name: 'Cargo Site B', x: -20, y: 0, z: 0, radius: 6.0 },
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
        fogNear: 60,
        fogFar: 205,
        ambientLightColor: '#99f6e4',
        sunColor: '#e0f2fe',
        groundSize: [110, 110],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (West Breakwater Pier)
            { x: -40, y: 0, z: -12, yaw: Math.PI / 2, team: 'alpha' },
            { x: -40, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
            { x: -40, y: 0, z: 12, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: -6, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: 6, yaw: Math.PI / 2, team: 'alpha' },
            // Bravo Team Spawns (East Turbine Bay)
            { x: 40, y: 0, z: -12, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 40, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 40, y: 0, z: 12, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: -6, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: 6, yaw: -Math.PI / 2, team: 'bravo' },
        ],
        obstacles: [
            // Central Spillway Core
            { name: 'Spillway Reactor', x: 0, y: 4.0, z: 0, sizeX: 10, sizeY: 8, sizeZ: 10, color: '#3b667a', accentColor: '#2dd4bf', isCover: true },
            // North Sea Wall & South Turbine Hall
            { name: 'North Sea Wall', x: 0, y: 4.0, z: -26, sizeX: 26, sizeY: 8, sizeZ: 10, color: '#475569', accentColor: '#eab308', isCover: true },
            { name: 'South Turbine Hall', x: 0, y: 4.0, z: 26, sizeX: 26, sizeY: 8, sizeZ: 10, color: '#475569', accentColor: '#2dd4bf', isCover: true },
            // 4 Coastal Breakwater Pillars
            { name: 'Breakwater Pillar NW', x: -18, y: 4.5, z: -14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#64748b', accentColor: '#2dd4bf', isCover: true },
            { name: 'Breakwater Pillar NE', x: 18, y: 4.5, z: -14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#64748b', accentColor: '#eab308', isCover: true },
            { name: 'Breakwater Pillar SW', x: -18, y: 4.5, z: 14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#64748b', accentColor: '#eab308', isCover: true },
            { name: 'Breakwater Pillar SE', x: 18, y: 4.5, z: 14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#64748b', accentColor: '#2dd4bf', isCover: true },
            // Floodgate Cover Barriers
            { name: 'Floodgate Console West', x: -9, y: 1.2, z: 0, sizeX: 2.0, sizeY: 2.4, sizeZ: 5.5, color: '#0d9488', accentColor: '#2dd4bf', isCover: true },
            { name: 'Floodgate Console East', x: 9, y: 1.2, z: 0, sizeX: 2.0, sizeY: 2.4, sizeZ: 5.5, color: '#0d9488', accentColor: '#eab308', isCover: true },
            { name: 'Site A Storm Bulkhead', x: 5.5, y: 1.2, z: -16, sizeX: 2.2, sizeY: 2.4, sizeZ: 4.0, color: '#3b667a', accentColor: '#2dd4bf', isCover: true },
            { name: 'Site B Turbine Crate', x: -5.5, y: 1.2, z: 16, sizeX: 2.2, sizeY: 2.4, sizeZ: 4.0, color: '#3b667a', accentColor: '#eab308', isCover: true },
        ],
        bombSites: [
            { id: 'A', name: 'North Spillway A', x: 0, y: 0, z: -16, radius: 6.0 },
            { id: 'B', name: 'South Turbine B', x: 0, y: 0, z: 16, radius: 6.0 },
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
        fogNear: 75,
        fogFar: 240,
        ambientLightColor: '#fde68a',
        sunColor: '#fffbeb',
        groundSize: [120, 120],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (Attacker South Gate)
            { x: -18, y: 0, z: 46, yaw: 0, team: 'alpha' },
            { x: -8, y: 0, z: 48, yaw: 0, team: 'alpha' },
            { x: 8, y: 0, z: 48, yaw: 0, team: 'alpha' },
            { x: 18, y: 0, z: 46, yaw: 0, team: 'alpha' },
            { x: 0, y: 0, z: 50, yaw: 0, team: 'alpha' },
            // Bravo Team Spawns (Defender North Hangar)
            { x: -18, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
            { x: -8, y: 0, z: -48, yaw: Math.PI, team: 'bravo' },
            { x: 8, y: 0, z: -48, yaw: Math.PI, team: 'bravo' },
            { x: 18, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
            { x: 0, y: 0, z: -50, yaw: Math.PI, team: 'bravo' },
        ],
        obstacles: [
            // Central Research Array D7 Keep
            { name: 'Research Array D7', x: 0, y: 4.0, z: 0, sizeX: 16, sizeY: 8, sizeZ: 14, color: '#9ca3af', accentColor: '#f97316', isCover: true },
            // North & South Fortress Gates
            { name: 'North Hangar Gate', x: 0, y: 3.5, z: -32, sizeX: 30, sizeY: 7, sizeZ: 5, color: '#b45309', accentColor: '#f59e0b', isCover: true },
            { name: 'South Desert Gate', x: 0, y: 3.5, z: 32, sizeX: 30, sizeY: 7, sizeZ: 5, color: '#b45309', accentColor: '#f59e0b', isCover: true },
            // East Watchtower (A Site Launchpad)
            { name: 'East Watchtower', x: 34, y: 6.0, z: 0, sizeX: 8, sizeY: 12, sizeZ: 8, color: '#78716c', accentColor: '#f97316', isCover: true },
            // West Hangar Depot (B Site)
            { name: 'West Hangar Depot', x: -34, y: 3.0, z: 0, sizeX: 10, sizeY: 6, sizeZ: 28, color: '#92400e', accentColor: '#f97316', isCover: true },
            // Shipping Containers & Sandbags
            { name: 'Launchpad Crate West', x: -14, y: 1.6, z: 16, sizeX: 3.2, sizeY: 3.2, sizeZ: 7.0, color: '#d97706', accentColor: '#f97316', isCover: true },
            { name: 'Launchpad Crate East', x: 14, y: 1.6, z: -16, sizeX: 3.2, sizeY: 3.2, sizeZ: 7.0, color: '#d97706', accentColor: '#f97316', isCover: true },
            { name: 'Sandbag Barricade A', x: 12, y: 0.8, z: 12, sizeX: 6.0, sizeY: 1.6, sizeZ: 1.5, color: '#ca8a04', isCover: true },
            { name: 'Sandbag Barricade B', x: -12, y: 0.8, z: -12, sizeX: 6.0, sizeY: 1.6, sizeZ: 1.5, color: '#ca8a04', isCover: true },
            { name: 'Site A Radar Crate', x: 24, y: 1.1, z: 12, sizeX: 3.4, sizeY: 2.2, sizeZ: 2.6, color: '#b45309', accentColor: '#f97316', isCover: true },
            { name: 'Site B Hangar Crate', x: -24, y: 1.1, z: -12, sizeX: 3.4, sizeY: 2.2, sizeZ: 2.6, color: '#92400e', accentColor: '#f59e0b', isCover: true },
        ],
        bombSites: [
            { id: 'A', name: 'Launchpad Site A', x: 24, y: 0, z: 6, radius: 6.0 },
            { id: 'B', name: 'Hangar Site B', x: -24, y: 0, z: -6, radius: 6.0 },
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
        fogNear: 60,
        fogFar: 195,
        ambientLightColor: '#94a3b8',
        sunColor: '#e0f2fe',
        groundSize: [106, 106],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (West Concourse)
            { x: -38, y: 0, z: -14, yaw: Math.PI / 2, team: 'alpha' },
            { x: -38, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
            { x: -38, y: 0, z: 14, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: -7, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: 7, yaw: Math.PI / 2, team: 'alpha' },
            // Bravo Team Spawns (East Maintenance)
            { x: 38, y: 0, z: -14, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 38, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 38, y: 0, z: 14, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: -7, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: 7, yaw: -Math.PI / 2, team: 'bravo' },
        ],
        obstacles: [
            // Central Transit Node U3 Pillar
            { name: 'Transit Node U3 Pillar', x: 0, y: 4.5, z: 0, sizeX: 10, sizeY: 9, sizeZ: 10, color: '#64748b', accentColor: '#00f0ff', isCover: true },
            // Upper Metro Catwalks
            { name: 'Upper Catwalk X', x: 0, y: 6.0, z: 0, sizeX: 40, sizeY: 0.6, sizeZ: 4.5, color: '#475569', accentColor: '#ec4899' },
            // Parked Metro Train Cars on Mid Platform
            { name: 'Metro Train Car A', x: -13, y: 2.0, z: -12, sizeX: 16, sizeY: 4.0, sizeZ: 3.6, color: '#334155', accentColor: '#00f0ff', isCover: true },
            { name: 'Metro Train Car B', x: 13, y: 2.0, z: 12, sizeX: 16, sizeY: 4.0, sizeZ: 3.6, color: '#334155', accentColor: '#ec4899', isCover: true },
            // A Site (North Control Platform)
            { name: 'A-Site Control Hall', x: 0, y: 4.0, z: -28, sizeX: 26, sizeY: 8, sizeZ: 12, color: '#475569', accentColor: '#00f0ff', isCover: true },
            // B Site (South Depot Maintenance)
            { name: 'B-Site Depot Hall', x: 0, y: 4.0, z: 28, sizeX: 26, sizeY: 8, sizeZ: 12, color: '#475569', accentColor: '#ec4899', isCover: true },
            // Platform Ticket Kiosks & Utility Crates
            { name: 'Platform Crate West', x: -16, y: 1.3, z: 12, sizeX: 4.5, sizeY: 2.6, sizeZ: 3.5, color: '#64748b', accentColor: '#00f0ff', isCover: true },
            { name: 'Platform Crate East', x: 16, y: 1.3, z: -12, sizeX: 4.5, sizeY: 2.6, sizeZ: 3.5, color: '#64748b', accentColor: '#ec4899', isCover: true },
            { name: 'Site A Kiosk Cover', x: 6, y: 1.1, z: -18, sizeX: 2.5, sizeY: 2.2, sizeZ: 3.5, color: '#475569', accentColor: '#00f0ff', isCover: true },
            { name: 'Site B Kiosk Cover', x: -6, y: 1.1, z: 18, sizeX: 2.5, sizeY: 2.2, sizeZ: 3.5, color: '#475569', accentColor: '#ec4899', isCover: true },
        ],
        bombSites: [
            { id: 'A', name: 'North Control A', x: 0, y: 0, z: -18, radius: 6.0 },
            { id: 'B', name: 'South Depot B', x: 0, y: 0, z: 18, radius: 6.0 },
        ],
    },
};
