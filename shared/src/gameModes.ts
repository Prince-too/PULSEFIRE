import { WeaponId } from './weapons';

export enum GameModeId {
  FFA = 'ffa',
  TDM = 'tdm',
  GUN_GAME = 'gun_game',
}

export interface GameModeDef {
  id: GameModeId;
  name: string;
  tagline: string;
  defaultScoreLimit: number;
  defaultDurationSeconds: number; // match length in seconds (e.g. 300 = 5 min)
  hasTeams: boolean;
  teams?: Array<{ id: 'alpha' | 'bravo'; name: string; color: string }>;
  respawnDelaySeconds: number;
  // Gun Game weapon progression order
  weaponProgression?: WeaponId[];
}

export const GUN_GAME_PROGRESSION: WeaponId[] = [
  WeaponId.PULSE_RIFLE,
  WeaponId.BOOMSTICK,
  WeaponId.BOUNCE_GUN,
  WeaponId.PLASMA_CANNON,
  WeaponId.RAILSHOT, // final weapon to win!
];

export const GAME_MODE_REGISTRY: Record<GameModeId, GameModeDef> = {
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
    defaultScoreLimit: GUN_GAME_PROGRESSION.length,
    defaultDurationSeconds: 360,
    hasTeams: false,
    respawnDelaySeconds: 1.5,
    weaponProgression: GUN_GAME_PROGRESSION,
  },
};
