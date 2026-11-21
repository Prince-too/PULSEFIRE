import { GameModeId } from './gameModes';
import { MapId } from './maps';
import { WeaponId } from './weapons';
export type MatchStatus = 'waiting' | 'starting' | 'in_progress' | 'ended';
export interface RoomSettings {
    maxPlayers: number;
    gameMode: GameModeId;
    mapId: MapId;
    matchDuration: number;
    scoreLimit: number;
    friendlyFire: boolean;
    isPrivate: boolean;
}
export interface PlayerSummary {
    id: string;
    name: string;
    team?: 'alpha' | 'bravo';
    kills: number;
    deaths: number;
    score: number;
    ping: number;
    isReady: boolean;
    isHost: boolean;
    weaponId: WeaponId;
    gunGameLevel?: number;
}
export interface MatchResults {
    winnerId?: string;
    winnerName?: string;
    winningTeam?: 'alpha' | 'bravo';
    gameMode: GameModeId;
    mapId: MapId;
    duration: number;
    leaderboard: PlayerSummary[];
}
