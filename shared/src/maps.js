"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAP_REGISTRY = exports.MapId = void 0;
var MapId;
(function (MapId) {
    MapId["NEON_DISTRICT"] = "neon_district";
    MapId["DESERT_OUTPOST"] = "desert_outpost";
    MapId["ARCTIC_RESEARCH"] = "arctic_research";
    MapId["INDUSTRIAL_CORE"] = "industrial_core";
})(MapId || (exports.MapId = MapId = {}));
exports.MAP_REGISTRY = {
    // 1. NEON DISTRICT: Nighttime Cyberpunk Street & Rooftops
    [MapId.NEON_DISTRICT]: {
        id: MapId.NEON_DISTRICT,
        name: 'Neon District',
        environment: 'Night Urban Cityscape',
        subtitle: 'Rain-slicked streets, ramen bars, and high-elevation catwalks',
        theme: 'cyan_magenta',
        skyColor: '#030712',
        groundColor: '#090d16',
        fogColor: '#060a17',
        fogNear: 35,
        fogFar: 160,
        ambientLightColor: '#38bdf8',
        sunColor: '#00f0ff',
        groundSize: [110, 110],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (South Base)
            { x: -15, y: 0, z: 42, yaw: 0, team: 'alpha' },
            { x: -5, y: 0, z: 44, yaw: 0, team: 'alpha' },
            { x: 5, y: 0, z: 44, yaw: 0, team: 'alpha' },
            { x: 15, y: 0, z: 42, yaw: 0, team: 'alpha' },
            { x: 0, y: 0, z: 46, yaw: 0, team: 'alpha' },
            // Bravo Team Spawns (North Base)
            { x: -15, y: 0, z: -42, yaw: Math.PI, team: 'bravo' },
            { x: -5, y: 0, z: -44, yaw: Math.PI, team: 'bravo' },
            { x: 5, y: 0, z: -44, yaw: Math.PI, team: 'bravo' },
            { x: 15, y: 0, z: -42, yaw: Math.PI, team: 'bravo' },
            { x: 0, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
        ],
        obstacles: [
            // Central Cyber Plaza Hub
            { name: 'Central Monolith', x: 0, y: 5.0, z: 0, sizeX: 12, sizeY: 10, sizeZ: 12, color: '#0f172a', accentColor: '#00f0ff', isCover: true },
            // East Street (A-Lane) Buildings
            { name: 'Noodle Bar', x: 28, y: 4.5, z: 12, sizeX: 14, sizeY: 9, sizeZ: 22, color: '#1e1b4b', accentColor: '#ec4899', isCover: true },
            { name: 'Tech Clinic', x: 28, y: 4.5, z: -18, sizeX: 14, sizeY: 9, sizeZ: 20, color: '#1e1b4b', accentColor: '#00f0ff', isCover: true },
            // West Street (B-Lane) Alleys
            { name: 'Arcade Warehouse', x: -28, y: 4.5, z: 15, sizeX: 16, sizeY: 9, sizeZ: 24, color: '#0f172a', accentColor: '#a855f7', isCover: true },
            { name: 'Server Depot', x: -28, y: 4.5, z: -16, sizeX: 16, sizeY: 9, sizeZ: 22, color: '#0f172a', accentColor: '#38bdf8', isCover: true },
            // Mid Balcony & Bridge
            { name: 'Skyway Bridge', x: 0, y: 6.5, z: 0, sizeX: 36, sizeY: 0.6, sizeZ: 5, color: '#334155', accentColor: '#00f0ff' },
            // Tactical Street Barriers & Vehicles
            { name: 'Police Cruiser A', x: 10, y: 0, z: 20, sizeX: 3.2, sizeY: 2.2, sizeZ: 6.0, color: '#0284c7', accentColor: '#38bdf8', isCover: true },
            { name: 'Cargo Crate B', x: -12, y: 1.5, z: -20, sizeX: 4.0, sizeY: 3.0, sizeZ: 4.0, color: '#334155', accentColor: '#ec4899', isCover: true },
            { name: 'Bus Stop Cover', x: -14, y: 1.8, z: 4, sizeX: 6.0, sizeY: 3.2, sizeZ: 1.5, color: '#1e293b', accentColor: '#00f0ff', isCover: true },
            { name: 'Kiosk Shelter', x: 14, y: 1.8, z: -4, sizeX: 5.0, sizeY: 3.2, sizeZ: 2.5, color: '#1e293b', accentColor: '#ec4899', isCover: true },
        ],
    },
    // 2. DESERT OUTPOST: Sun-Baked Sandstone Fortress & Military Crates
    [MapId.DESERT_OUTPOST]: {
        id: MapId.DESERT_OUTPOST,
        name: 'Desert Outpost',
        environment: 'Arid Sandstone Fortress',
        subtitle: 'Sun-drenched military courtyard with long sniper sightlines',
        theme: 'amber_sand',
        skyColor: '#1c1917',
        groundColor: '#78350f',
        fogColor: '#292524',
        fogNear: 45,
        fogFar: 180,
        ambientLightColor: '#f59e0b',
        sunColor: '#fbbf24',
        groundSize: [120, 120],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (South Dune Gate)
            { x: -18, y: 0, z: 46, yaw: 0, team: 'alpha' },
            { x: -8, y: 0, z: 48, yaw: 0, team: 'alpha' },
            { x: 8, y: 0, z: 48, yaw: 0, team: 'alpha' },
            { x: 18, y: 0, z: 46, yaw: 0, team: 'alpha' },
            { x: 0, y: 0, z: 50, yaw: 0, team: 'alpha' },
            // Bravo Team Spawns (North Hangar Gate)
            { x: -18, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
            { x: -8, y: 0, z: -48, yaw: Math.PI, team: 'bravo' },
            { x: 8, y: 0, z: -48, yaw: Math.PI, team: 'bravo' },
            { x: 18, y: 0, z: -46, yaw: Math.PI, team: 'bravo' },
            { x: 0, y: 0, z: -50, yaw: Math.PI, team: 'bravo' },
        ],
        obstacles: [
            // Central Watchtower Bunker
            { name: 'Central Sandstone Keep', x: 0, y: 4.0, z: 0, sizeX: 16, sizeY: 8, sizeZ: 16, color: '#92400e', accentColor: '#fbbf24', isCover: true },
            // North & South Perimeter Walls
            { name: 'North Fortress Gate', x: 0, y: 3.5, z: -32, sizeX: 30, sizeY: 7, sizeZ: 5, color: '#78350f', accentColor: '#d97706', isCover: true },
            { name: 'South Fortress Gate', x: 0, y: 3.5, z: 32, sizeX: 30, sizeY: 7, sizeZ: 5, color: '#78350f', accentColor: '#d97706', isCover: true },
            // East Sniper Tower
            { name: 'East Watchtower', x: 34, y: 6.0, z: 0, sizeX: 8, sizeY: 12, sizeZ: 8, color: '#451a03', accentColor: '#f59e0b', isCover: true },
            // West Trench Corridor
            { name: 'West Armory Depot', x: -34, y: 3.0, z: 0, sizeX: 10, sizeY: 6, sizeZ: 28, color: '#451a03', accentColor: '#f59e0b', isCover: true },
            // Sandbag & Military Shipping Containers
            { name: 'Shipping Container 1', x: -14, y: 1.6, z: 16, sizeX: 3.0, sizeY: 3.2, sizeZ: 7.0, color: '#b45309', isCover: true },
            { name: 'Shipping Container 2', x: 14, y: 1.6, z: -16, sizeX: 3.0, sizeY: 3.2, sizeZ: 7.0, color: '#b45309', isCover: true },
            { name: 'Sandbag Barricade A', x: 12, y: 0.8, z: 12, sizeX: 6.0, sizeY: 1.6, sizeZ: 1.5, color: '#d97706', isCover: true },
            { name: 'Sandbag Barricade B', x: -12, y: 0.8, z: -12, sizeX: 6.0, sizeY: 1.6, sizeZ: 1.5, color: '#d97706', isCover: true },
        ],
    },
    // 3. ARCTIC RESEARCH STATION: Glacial Ice Caverns & Cryo Laboratories
    [MapId.ARCTIC_RESEARCH]: {
        id: MapId.ARCTIC_RESEARCH,
        name: 'Arctic Station',
        environment: 'Glacial Research Facility',
        subtitle: 'Chilling sub-zero interior corridors and snow-covered reactor court',
        theme: 'cyan_ice',
        skyColor: '#082f49',
        groundColor: '#0c4a6e',
        fogColor: '#075985',
        fogNear: 30,
        fogFar: 150,
        ambientLightColor: '#bae6fd',
        sunColor: '#e0f2fe',
        groundSize: [100, 100],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (West Cryo Wing)
            { x: -40, y: 0, z: -12, yaw: Math.PI / 2, team: 'alpha' },
            { x: -40, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
            { x: -40, y: 0, z: 12, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: -6, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: 6, yaw: Math.PI / 2, team: 'alpha' },
            // Bravo Team Spawns (East Generator Wing)
            { x: 40, y: 0, z: -12, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 40, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 40, y: 0, z: 12, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: -6, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: 6, yaw: -Math.PI / 2, team: 'bravo' },
        ],
        obstacles: [
            // Central Sub-Zero Core
            { name: 'Cryo Core Containment', x: 0, y: 3.5, z: 0, sizeX: 10, sizeY: 7, sizeZ: 10, color: '#0369a1', accentColor: '#38bdf8', isCover: true },
            // North Laboratory Block
            { name: 'Genetics Lab', x: 0, y: 4.0, z: -26, sizeX: 24, sizeY: 8, sizeZ: 12, color: '#075985', accentColor: '#e0f2fe', isCover: true },
            // South Maintenance Bay
            { name: 'Coolant Tanks', x: 0, y: 4.0, z: 26, sizeX: 24, sizeY: 8, sizeZ: 12, color: '#075985', accentColor: '#e0f2fe', isCover: true },
            // Glacial Ice Pillars & Terminal Stations
            { name: 'Glacial Pillar NW', x: -18, y: 4.5, z: -14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#38bdf8', isCover: true },
            { name: 'Glacial Pillar NE', x: 18, y: 4.5, z: -14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#38bdf8', isCover: true },
            { name: 'Glacial Pillar SW', x: -18, y: 4.5, z: 14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#38bdf8', isCover: true },
            { name: 'Glacial Pillar SE', x: 18, y: 4.5, z: 14, sizeX: 6, sizeY: 9, sizeZ: 6, color: '#38bdf8', isCover: true },
            // Ice Berm Barricades
            { name: 'Cryo Console Left', x: -8, y: 0, z: 0, sizeX: 2.0, sizeY: 2.4, sizeZ: 5.0, color: '#0284c7', isCover: true },
            { name: 'Cryo Console Right', x: 8, y: 0, z: 0, sizeX: 2.0, sizeY: 2.4, sizeZ: 5.0, color: '#0284c7', isCover: true },
        ],
    },
    // 4. INDUSTRIAL CORE: Heavy Smelting Foundry & Catwalk Network
    [MapId.INDUSTRIAL_CORE]: {
        id: MapId.INDUSTRIAL_CORE,
        name: 'Industrial Core',
        environment: 'Heavy Steel Smelting Plant',
        subtitle: 'Multi-tiered smelting vats, gantry cranes, and vertical catwalks',
        theme: 'emerald_hazard',
        skyColor: '#052e16',
        groundColor: '#14532d',
        fogColor: '#064e3b',
        fogNear: 35,
        fogFar: 160,
        ambientLightColor: '#34d399',
        sunColor: '#10b981',
        groundSize: [110, 110],
        gravity: 24,
        spawnPoints: [
            // Alpha Team Spawns (West Smelting Bay)
            { x: -38, y: 0, z: -15, yaw: Math.PI / 2, team: 'alpha' },
            { x: -38, y: 0, z: 0, yaw: Math.PI / 2, team: 'alpha' },
            { x: -38, y: 0, z: 15, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: -7, yaw: Math.PI / 2, team: 'alpha' },
            { x: -44, y: 0, z: 7, yaw: Math.PI / 2, team: 'alpha' },
            // Bravo Team Spawns (East Rolling Mill)
            { x: 38, y: 0, z: -15, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 38, y: 0, z: 0, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 38, y: 0, z: 15, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: -7, yaw: -Math.PI / 2, team: 'bravo' },
            { x: 44, y: 0, z: 7, yaw: -Math.PI / 2, team: 'bravo' },
        ],
        obstacles: [
            // Central Molten Foundry Furnace
            { name: 'Smelting Reactor', x: 0, y: 4.5, z: 0, sizeX: 14, sizeY: 9, sizeZ: 14, color: '#14532d', accentColor: '#10b981', isCover: true },
            // Upper Gantry Catwalks (Cross-platform)
            { name: 'Catwalk High X', x: 0, y: 6.0, z: 0, sizeX: 42, sizeY: 0.5, sizeZ: 4.5, color: '#334155', accentColor: '#10b981' },
            { name: 'Catwalk High Z', x: 0, y: 6.0, z: 0, sizeX: 4.5, sizeY: 0.5, sizeZ: 42, color: '#334155', accentColor: '#10b981' },
            // North Machine Hall
            { name: 'Hydraulic Press Hall', x: 0, y: 4.0, z: -28, sizeX: 26, sizeY: 8, sizeZ: 12, color: '#064e3b', accentColor: '#34d399', isCover: true },
            // South Boiler Room
            { name: 'Steam Boiler Room', x: 0, y: 4.0, z: 28, sizeX: 26, sizeY: 8, sizeZ: 12, color: '#064e3b', accentColor: '#34d399', isCover: true },
            // Heavy Steel Cargo Crates
            { name: 'Steel Pallet A', x: -16, y: 1.5, z: 12, sizeX: 5.0, sizeY: 3.0, sizeZ: 5.0, color: '#1e293b', accentColor: '#10b981', isCover: true },
            { name: 'Steel Pallet B', x: 16, y: 1.5, z: -12, sizeX: 5.0, sizeY: 3.0, sizeZ: 5.0, color: '#1e293b', accentColor: '#10b981', isCover: true },
            { name: 'Hazard Barrier West', x: -18, y: 1.0, z: -16, sizeX: 7.0, sizeY: 2.0, sizeZ: 1.5, color: '#047857', isCover: true },
            { name: 'Hazard Barrier East', x: 18, y: 1.0, z: 16, sizeX: 7.0, sizeY: 2.0, sizeZ: 1.5, color: '#047857', isCover: true },
        ],
    },
};
