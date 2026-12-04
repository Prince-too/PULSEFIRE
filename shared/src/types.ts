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

export const ARMOR_REGISTRY = {
  light_armor: {
    id: 'light_armor',
    name: 'Light Kinetic Vest',
    category: 'armor' as const,
    price: 400,
    armorValue: 25,
    tagline: 'Absorbs 50% incoming damage up to 25 armor points',
  },
  heavy_armor: {
    id: 'heavy_armor',
    name: 'Heavy Assault Armor',
    category: 'armor' as const,
    price: 1000,
    armorValue: 50,
    tagline: 'Absorbs 66% incoming damage up to 50 armor points',
  },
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

export const GRENADE_REGISTRY: Record<GrenadeId, GrenadeDef> = {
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
