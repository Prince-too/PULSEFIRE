"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHARACTER_REGISTRY = exports.CharacterId = void 0;
var CharacterId;
(function (CharacterId) {
    CharacterId["SCOUT"] = "scout";
    CharacterId["ENGINEER"] = "engineer";
    CharacterId["DISRUPTOR"] = "disruptor";
    CharacterId["MEDIC"] = "medic";
    CharacterId["MOBILITY"] = "mobility";
    CharacterId["CONTROLLER"] = "controller";
})(CharacterId || (exports.CharacterId = CharacterId = {}));
exports.CHARACTER_REGISTRY = {
    [CharacterId.SCOUT]: {
        id: CharacterId.SCOUT,
        name: 'Vector',
        role: 'Tactical Recon',
        callsign: 'Vanguard Vector',
        tagline: 'High-speed field scout with acoustic radar sweep',
        accentColor: '#38bdf8',
        armorColor: '#0f172a',
        visorColor: '#00f0ff',
        ability: {
            id: 'radar_pulse',
            name: 'Radar Pulse',
            tagline: 'Emits an acoustic sweep pinging enemy positions through geometry',
            cooldown: 22,
            duration: 4.5,
            radius: 35,
            keybind: 'E',
        },
    },
    [CharacterId.ENGINEER]: {
        id: CharacterId.ENGINEER,
        name: 'Mason',
        role: 'Combat Engineer',
        callsign: 'Aegis Mason',
        tagline: 'Heavy defense architect with deployable kinetic barrier',
        accentColor: '#f59e0b',
        armorColor: '#1c1917',
        visorColor: '#fbbf24',
        ability: {
            id: 'deployable_barrier',
            name: 'Kinetic Barrier',
            tagline: 'Projects a solid 4m hexagonal energy wall blocking all incoming fire',
            cooldown: 26,
            duration: 12,
            radius: 4,
            keybind: 'E',
        },
    },
    [CharacterId.DISRUPTOR]: {
        id: CharacterId.DISRUPTOR,
        name: 'Cipher',
        role: 'Electronic Warfare',
        callsign: 'Cipher Null',
        tagline: 'Cyber infiltrator with wideband electromagnetic signal jammer',
        accentColor: '#a855f7',
        armorColor: '#1e1b4b',
        visorColor: '#c084fc',
        ability: {
            id: 'signal_jam',
            name: 'Signal Jam',
            tagline: 'Disrupts enemy tactical HUD, crosshair, and audio in targeted sector',
            cooldown: 24,
            duration: 5.0,
            radius: 25,
            keybind: 'E',
        },
    },
    [CharacterId.MEDIC]: {
        id: CharacterId.MEDIC,
        name: 'Vitalis',
        role: 'Combat Medic',
        callsign: 'Vitalis Cure',
        tagline: 'Field surgeon with deployable restorative nanite beacon',
        accentColor: '#10b981',
        armorColor: '#064e3b',
        visorColor: '#34d399',
        ability: {
            id: 'recovery_field',
            name: 'Recovery Field',
            tagline: 'Deploys an AOE nanite zone restoring 20 HP per second to friendly operators',
            cooldown: 28,
            duration: 6.0,
            radius: 8,
            healAmount: 120,
            keybind: 'E',
        },
    },
    [CharacterId.MOBILITY]: {
        id: CharacterId.MOBILITY,
        name: 'Strider',
        role: 'Mobility Specialist',
        callsign: 'Strider Apex',
        tagline: 'Agile kinetic rusher with directional booster dash',
        accentColor: '#00f0ff',
        armorColor: '#0c4a6e',
        visorColor: '#38bdf8',
        ability: {
            id: 'kinetic_dash',
            name: 'Kinetic Dash',
            tagline: 'Activates thrusters for an instant directional dash overcoming momentum',
            cooldown: 12,
            duration: 0.25,
            radius: 12,
            keybind: 'E',
        },
    },
    [CharacterId.CONTROLLER]: {
        id: CharacterId.CONTROLLER,
        name: 'Shade',
        role: 'Area Controller',
        callsign: 'Onyx Shade',
        tagline: 'Tactical coordinator with pressurized nanite smoke canister',
        accentColor: '#64748b',
        armorColor: '#1e293b',
        visorColor: '#94a3b8',
        ability: {
            id: 'smoke_device',
            name: 'Nanite Smoke Device',
            tagline: 'Deploys an opaque spherical smoke cloud blocking lines of sight',
            cooldown: 22,
            duration: 14.0,
            radius: 6.5,
            keybind: 'E',
        },
    },
};
