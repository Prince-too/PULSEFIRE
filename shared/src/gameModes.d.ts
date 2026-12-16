import { WeaponId } from './weapons';
export declare enum GameModeId {
    TACTICAL = "tactical",
    FFA = "ffa",
    TDM = "tdm",
    GUN_GAME = "gun_game"
}
export interface GameModeDef {
    id: GameModeId;
    name: string;
    tagline: string;
    isRoundBased: boolean;
    roundsToWin: number;
    halftimeRound?: number;
    buyPhaseSeconds: number;
    roundDurationSeconds: number;
    defaultScoreLimit: number;
    defaultDurationSeconds: number;
    hasTeams: boolean;
    teams?: Array<{
        id: 'alpha' | 'bravo';
        name: string;
        color: string;
    }>;
    respawnDelaySeconds: number;
    weaponProgression?: WeaponId[];
}
export declare const GUN_GAME_PROGRESSION: WeaponId[];
export declare const GAME_MODE_REGISTRY: Record<GameModeId, GameModeDef>;
