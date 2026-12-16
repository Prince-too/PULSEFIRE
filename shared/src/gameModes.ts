import { WeaponId } from './weapons';

export enum GameModeId {
  TACTICAL = 'tactical',
  FFA = 'ffa',
  TDM = 'tdm',
  GUN_GAME = 'gun_game',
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
  teams?: Array<{ id: 'alpha' | 'bravo'; name: string; color: string }>;
  respawnDelaySeconds: number;
  weaponProgression?: WeaponId[];
}

export const GUN_GAME_PROGRESSION: WeaponId[] = [
  WeaponId.SIDEARM,
  WeaponId.HEAVY_SHOTGUN,
  WeaponId.BURST_RIFLE,
  WeaponId.PULSE_RIFLE,
  WeaponId.HEAVY_LAUNCHER,
  WeaponId.PRECISION_RIFLE,
];

export const GAME_MODE_REGISTRY: Record<GameModeId, GameModeDef> = {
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
    defaultScoreLimit: GUN_GAME_PROGRESSION.length,
    defaultDurationSeconds: 360,
    hasTeams: false,
    respawnDelaySeconds: 1.5,
    weaponProgression: GUN_GAME_PROGRESSION,
  },
};
