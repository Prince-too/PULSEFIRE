"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GAME_MODE_REGISTRY = exports.GUN_GAME_PROGRESSION = exports.GameModeId = void 0;
const weapons_1 = require("./weapons");
var GameModeId;
(function (GameModeId) {
    GameModeId["FFA"] = "ffa";
    GameModeId["TDM"] = "tdm";
    GameModeId["GUN_GAME"] = "gun_game";
})(GameModeId || (exports.GameModeId = GameModeId = {}));
exports.GUN_GAME_PROGRESSION = [
    weapons_1.WeaponId.PULSE_RIFLE,
    weapons_1.WeaponId.BOOMSTICK,
    weapons_1.WeaponId.BOUNCE_GUN,
    weapons_1.WeaponId.PLASMA_CANNON,
    weapons_1.WeaponId.RAILSHOT, // final weapon to win!
];
exports.GAME_MODE_REGISTRY = {
    [GameModeId.FFA]: {
        id: GameModeId.FFA,
        name: 'Free For All',
        tagline: 'Solo deathmatch. Highest frag count wins the arena.',
        defaultScoreLimit: 20,
        defaultDurationSeconds: 300,
        hasTeams: false,
        respawnDelaySeconds: 2.0,
    },
    [GameModeId.TDM]: {
        id: GameModeId.TDM,
        name: 'Team Deathmatch',
        tagline: 'Neon Alpha vs Cyber Bravo. Coordinate and dominate.',
        defaultScoreLimit: 40,
        defaultDurationSeconds: 420,
        hasTeams: true,
        teams: [
            { id: 'alpha', name: 'Neon Alpha', color: '#00f0ff' },
            { id: 'bravo', name: 'Cyber Bravo', color: '#f43f5e' },
        ],
        respawnDelaySeconds: 2.5,
    },
    [GameModeId.GUN_GAME]: {
        id: GameModeId.GUN_GAME,
        name: 'Gun Game',
        tagline: 'Cycle through the entire arsenal with each kill to win.',
        defaultScoreLimit: exports.GUN_GAME_PROGRESSION.length,
        defaultDurationSeconds: 360,
        hasTeams: false,
        respawnDelaySeconds: 1.5,
        weaponProgression: exports.GUN_GAME_PROGRESSION,
    },
};
