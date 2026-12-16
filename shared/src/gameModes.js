"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GAME_MODE_REGISTRY = exports.GUN_GAME_PROGRESSION = exports.GameModeId = void 0;
const weapons_1 = require("./weapons");
var GameModeId;
(function (GameModeId) {
    GameModeId["TACTICAL"] = "tactical";
    GameModeId["FFA"] = "ffa";
    GameModeId["TDM"] = "tdm";
    GameModeId["GUN_GAME"] = "gun_game";
})(GameModeId || (exports.GameModeId = GameModeId = {}));
exports.GUN_GAME_PROGRESSION = [
    weapons_1.WeaponId.SIDEARM,
    weapons_1.WeaponId.HEAVY_SHOTGUN,
    weapons_1.WeaponId.BURST_RIFLE,
    weapons_1.WeaponId.PULSE_RIFLE,
    weapons_1.WeaponId.HEAVY_LAUNCHER,
    weapons_1.WeaponId.PRECISION_RIFLE,
];
exports.GAME_MODE_REGISTRY = {
    [GameModeId.TACTICAL]: {
        id: GameModeId.TACTICAL,
        name: 'Bomb Defusal',
        tagline: '5v5 Attack & Defend bomb defusal with economy, buy phase, and halftime side swap.',
        isRoundBased: true,
        roundsToWin: 7, // First to 7 rounds wins
        halftimeRound: 6, // Switch Attack/Defend after 6 rounds played
        buyPhaseSeconds: 30,
        roundDurationSeconds: 100, // 100s combat round
        defaultScoreLimit: 7,
        defaultDurationSeconds: 1200,
        hasTeams: true,
        teams: [
            { id: 'alpha', name: 'Alpha Squad', color: '#00f0ff' },
            { id: 'bravo', name: 'Bravo Vanguard', color: '#f43f5e' },
        ],
        respawnDelaySeconds: 0, // No respawn during active round!
    },
    [GameModeId.FFA]: {
        id: GameModeId.FFA,
        name: 'Free For All',
        tagline: 'Solo arcade deathmatch. Highest frag count wins.',
        isRoundBased: false,
        roundsToWin: 1,
        buyPhaseSeconds: 0,
        roundDurationSeconds: 300,
        defaultScoreLimit: 25,
        defaultDurationSeconds: 300,
        hasTeams: false,
        respawnDelaySeconds: 2.0,
    },
    [GameModeId.TDM]: {
        id: GameModeId.TDM,
        name: 'Team Deathmatch',
        tagline: 'Team vs team respawn clash. First team to frag limit wins.',
        isRoundBased: false,
        roundsToWin: 1,
        buyPhaseSeconds: 0,
        roundDurationSeconds: 420,
        defaultScoreLimit: 40,
        defaultDurationSeconds: 420,
        hasTeams: true,
        teams: [
            { id: 'alpha', name: 'Alpha Squad', color: '#00f0ff' },
            { id: 'bravo', name: 'Bravo Vanguard', color: '#f43f5e' },
        ],
        respawnDelaySeconds: 2.5,
    },
    [GameModeId.GUN_GAME]: {
        id: GameModeId.GUN_GAME,
        name: 'Gun Game',
        tagline: 'Progress through the arsenal with every kill to win.',
        isRoundBased: false,
        roundsToWin: 1,
        buyPhaseSeconds: 0,
        roundDurationSeconds: 360,
        defaultScoreLimit: exports.GUN_GAME_PROGRESSION.length,
        defaultDurationSeconds: 360,
        hasTeams: false,
        respawnDelaySeconds: 1.5,
        weaponProgression: exports.GUN_GAME_PROGRESSION,
    },
};
