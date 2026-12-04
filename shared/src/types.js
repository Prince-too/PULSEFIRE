"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GRENADE_REGISTRY = exports.ARMOR_REGISTRY = void 0;
exports.ARMOR_REGISTRY = {
    light_armor: {
        id: 'light_armor',
        name: 'Light Kinetic Vest',
        category: 'armor',
        price: 400,
        armorValue: 25,
        tagline: 'Absorbs 50% incoming damage up to 25 armor points',
    },
    heavy_armor: {
        id: 'heavy_armor',
        name: 'Heavy Assault Armor',
        category: 'armor',
        price: 1000,
        armorValue: 50,
        tagline: 'Absorbs 66% incoming damage up to 50 armor points',
    },
};
exports.GRENADE_REGISTRY = {
    frag: {
        id: 'frag',
        name: 'Frag Grenade',
        price: 300,
        maxCount: 1,
        fuseSeconds: 1.5,
        blastRadius: 9.0,
        maxDamage: 95,
        duration: 0,
        throwSpeed: 15,
        keybind: '3',
        tagline: 'High-explosive fragmentation charge with distance & cover falloff',
    },
    flash: {
        id: 'flash',
        name: 'Flash Grenade',
        price: 200,
        maxCount: 2,
        fuseSeconds: 1.2,
        blastRadius: 24.0,
        maxDamage: 0,
        duration: 2.6,
        throwSpeed: 16,
        keybind: '4',
        tagline: 'Blinds & deafens operators facing the detonation',
    },
    smoke: {
        id: 'smoke',
        name: 'Smoke Grenade',
        price: 300,
        maxCount: 1,
        fuseSeconds: 1.4,
        blastRadius: 6.5,
        maxDamage: 0,
        duration: 14.0,
        throwSpeed: 14,
        keybind: '5',
        tagline: 'Deploys dense 3D smoke screen blocking sightlines for 14s',
    },
};
