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
        armorColor: '#1d3b6e', // Navy blue tactical jacket
        secondaryColor: '#111827', // Dark charcoal tactical vest & pants
        visorColor: '#00f0ff', // Cyan AR visor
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
        armorColor: '#4b5d36', // Olive drab armor plates
        secondaryColor: '#1c1917', // Dark utility pants & rig
        visorColor: '#fbbf24', // Amber utility gauntlet & trim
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
        armorColor: '#111116', // Matte black cyberpunk jacket
        secondaryColor: '#1f1b2e', // Dark tech cargo
        visorColor: '#c084fc', // Neon purple collar & mask vents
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
        accentColor: '#14b8a6',
        armorColor: '#e2e8f0', // Crisp off-white medic uniform
        secondaryColor: '#1e293b', // Dark harness & kneepads
        visorColor: '#2dd4bf', // Glowing teal medical cross & vials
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
        accentColor: '#ef4444', // Crimson red exosuit & trim
        armorColor: '#18181b', // Black hooded tactical jacket
        secondaryColor: '#27272a', // Charcoal cargo & headband
        visorColor: '#f87171', // Red wrist module & shin exosuit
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
        name: 'Onyx Shade',
        role: 'Area Controller',
        callsign: 'Onyx Shade',
        tagline: 'Tactical coordinator with pressurized nanite smoke canister',
        accentColor: '#8b5cf6', // Deep violet nanite tech
        armorColor: '#0f0f14', // Stealth black cropped jacket & hood
        secondaryColor: '#1e1b2e', // Dark stealth pants & cape
        visorColor: '#a78bfa', // Violet bracer & smoke canisters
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
