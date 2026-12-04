import { GameModeId } from './gameModes';
import { MapId } from './maps';
import { WeaponId } from './weapons';
import { CharacterId } from './characters';
export type MatchStatus = 'waiting' | 'starting' | 'in_progress' | 'ended';
export type RoundPhase = 'waiting' | 'buy_phase' | 'combat_phase' | 'round_end' | 'match_ended';
export interface RoomSettings {
    maxPlayers: number;
    gameMode: GameModeId;
    mapId: MapId;
    matchDuration: number;
    scoreLimit: number;
    friendlyFire: boolean;
    isPrivate: boolean;
    roundsToWin?: number;
}
export interface PlayerSummary {
    id: string;
    name: string;
    team: 'alpha' | 'bravo' | 'none';
    characterId: CharacterId;
    kills: number;
    deaths: number;
    score: number;
    ping: number;
    isReady: boolean;
    isHost: boolean;
    isDead: boolean;
    health: number;
    armor: number;
    credits: number;
    weaponId: WeaponId;
    ammo: number;
    reserveAmmo: number;
    gunGameLevel?: number;
}
export interface MatchResults {
    winnerId?: string;
    winnerName?: string;
    winningTeam?: 'alpha' | 'bravo';
    gameMode: GameModeId;
    mapId: MapId;
    duration: number;
    alphaScore: number;
    bravoScore: number;
    leaderboard: PlayerSummary[];
}
export interface ShopItem {
    id: string;
    name: string;
    category: 'sidearm' | 'rifle' | 'shotgun' | 'sniper' | 'heavy' | 'armor' | 'utility';
    price: number;
    tagline: string;
    weaponId?: WeaponId;
    armorValue?: number;
}
export declare const ARMOR_REGISTRY: {
    light_armor: {
        id: string;
        name: string;
        category: "armor";
        price: number;
        armorValue: number;
        tagline: string;
    };
    heavy_armor: {
        id: string;
        name: string;
        category: "armor";
        price: number;
        armorValue: number;
        tagline: string;
    };
};
export type GrenadeId = 'frag' | 'flash' | 'smoke';
export interface GrenadeDef {
    id: GrenadeId;
    name: string;
    price: number;
    maxCount: number;
    fuseSeconds: number;
    blastRadius: number;
    maxDamage: number;
    duration: number;
    throwSpeed: number;
    keybind: string;
    tagline: string;
}
export declare const GRENADE_REGISTRY: Record<GrenadeId, GrenadeDef>;
