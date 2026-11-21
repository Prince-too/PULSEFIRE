import { create } from 'zustand';
import { WeaponId, WEAPON_REGISTRY } from '../../../shared/src/weapons';
import { MapId } from '../../../shared/src/maps';
import { GameModeId } from '../../../shared/src/gameModes';
import { KillFeedItem, MatchResults, PlayerSummary } from '../../../shared/src';

export interface HitmarkerState {
  active: boolean;
  isHeadshot: boolean;
  isFatal: boolean;
  damage: number;
  timestamp: number;
}

export interface DamageIndicatorState {
  active: boolean;
  angle: number; // angle pointing to attacker
  timestamp: number;
}

interface GameStore {
  // Player Local Profile
  playerName: string;
  setPlayerName: (name: string) => void;

  // Connection & Room
  serverUrl: string;
  setServerUrl: (url: string) => void;
  roomCode: string | null;
  setRoomCode: (code: string | null) => void;
  isConnected: boolean;
  setIsConnected: (connected: boolean) => void;
  isHost: boolean;
  setIsHost: (isHost: boolean) => void;
  isReady: boolean;
  setIsReady: (isReady: boolean) => void;
  ping: number;
  setPing: (ping: number) => void;

  // Match State
  matchStatus: 'waiting' | 'starting' | 'in_progress' | 'ended';
  setMatchStatus: (status: 'waiting' | 'starting' | 'in_progress' | 'ended') => void;
  mapId: MapId;
  setMapId: (map: MapId) => void;
  gameMode: GameModeId;
  setGameMode: (mode: GameModeId) => void;
  timeRemaining: number;
  setTimeRemaining: (sec: number) => void;
  countdown: number;
  setCountdown: (sec: number) => void;
  scoreLimit: number;
  setScoreLimit: (limit: number) => void;
  alphaScore: number;
  bravoScore: number;
  setTeamScores: (alpha: number, bravo: number) => void;

  // Local Combat Status
  health: number;
  maxHealth: number;
  setHealth: (hp: number) => void;
  isDead: boolean;
  setIsDead: (dead: boolean) => void;
  currentWeapon: WeaponId;
  setCurrentWeapon: (wep: WeaponId) => void;
  ammo: number;
  setAmmo: (ammo: number) => void;
  isReloading: boolean;
  setIsReloading: (reloading: boolean) => void;
  gunGameLevel: number;
  setGunGameLevel: (level: number) => void;

  // Feedback & HUD
  hitmarker: HitmarkerState | null;
  triggerHitmarker: (isHeadshot: boolean, isFatal: boolean, damage: number) => void;
  damageIndicator: DamageIndicatorState | null;
  triggerDamageIndicator: (angle: number) => void;
  killFeed: KillFeedItem[];
  addKillFeed: (item: KillFeedItem) => void;
  showScoreboard: boolean;
  setShowScoreboard: (show: boolean) => void;
  isPaused: boolean;
  setIsPaused: (paused: boolean) => void;

  // Players list in room
  players: PlayerSummary[];
  setPlayers: (players: PlayerSummary[]) => void;

  // Post match summary
  matchResults: MatchResults | null;
  setMatchResults: (results: MatchResults | null) => void;

  // Settings
  mouseSensitivity: number;
  setMouseSensitivity: (sens: number) => void;
  volume: number;
  setVolume: (vol: number) => void;
  fov: number;
  setFov: (fov: number) => void;
  crosshairColor: string;
  setCrosshairColor: (color: string) => void;
  crosshairSize: number;
  setCrosshairSize: (size: number) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  playerName: typeof window !== 'undefined' ? localStorage.getItem('pulsefire_name') || 'Agent_' + Math.floor(Math.random() * 900 + 100) : 'Agent_101',
  setPlayerName: (name) => {
    if (typeof window !== 'undefined') localStorage.setItem('pulsefire_name', name);
    set({ playerName: name });
  },

  serverUrl: typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_SERVER_URL || `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.hostname}:2567`) : 'ws://localhost:2567',
  setServerUrl: (url) => set({ serverUrl: url }),

  roomCode: null,
  setRoomCode: (code) => set({ roomCode: code }),
  isConnected: false,
  setIsConnected: (connected) => set({ isConnected: connected }),
  isHost: false,
  setIsHost: (isHost) => set({ isHost }),
  isReady: false,
  setIsReady: (isReady) => set({ isReady }),
  ping: 0,
  setPing: (ping) => set({ ping }),

  matchStatus: 'waiting',
  setMatchStatus: (matchStatus) => set({ matchStatus }),
  mapId: MapId.NEON_FACTORY,
  setMapId: (mapId) => set({ mapId }),
  gameMode: GameModeId.FFA,
  setGameMode: (gameMode) => set({ gameMode }),
  timeRemaining: 300,
  setTimeRemaining: (timeRemaining) => set({ timeRemaining }),
  countdown: 0,
  setCountdown: (countdown) => set({ countdown }),
  scoreLimit: 20,
  setScoreLimit: (scoreLimit) => set({ scoreLimit }),
  alphaScore: 0,
  bravoScore: 0,
  setTeamScores: (alphaScore, bravoScore) => set({ alphaScore, bravoScore }),

  health: 100,
  maxHealth: 100,
  setHealth: (health) => set({ health }),
  isDead: false,
  setIsDead: (isDead) => set({ isDead }),
  currentWeapon: WeaponId.PULSE_RIFLE,
  setCurrentWeapon: (currentWeapon) => {
    const wep = WEAPON_REGISTRY[currentWeapon];
    set({ currentWeapon, ammo: wep ? wep.magazineSize : 30, isReloading: false });
  },
  ammo: 30,
  setAmmo: (ammo) => set({ ammo }),
  isReloading: false,
  setIsReloading: (isReloading) => set({ isReloading }),
  gunGameLevel: 0,
  setGunGameLevel: (gunGameLevel) => set({ gunGameLevel }),

  hitmarker: null,
  triggerHitmarker: (isHeadshot, isFatal, damage) => {
    set({
      hitmarker: {
        active: true,
        isHeadshot,
        isFatal,
        damage,
        timestamp: Date.now(),
      },
    });
  },

  damageIndicator: null,
  triggerDamageIndicator: (angle) => {
    set({
      damageIndicator: {
        active: true,
        angle,
        timestamp: Date.now(),
      },
    });
  },

  killFeed: [],
  addKillFeed: (item) => {
    set((state) => ({
      killFeed: [item, ...state.killFeed].slice(0, 5),
    }));
  },

  showScoreboard: false,
  setShowScoreboard: (showScoreboard) => set({ showScoreboard }),
  isPaused: false,
  setIsPaused: (isPaused) => set({ isPaused }),

  players: [],
  setPlayers: (players) => set({ players }),

  matchResults: null,
  setMatchResults: (matchResults) => set({ matchResults }),

  mouseSensitivity: 0.002,
  setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
  volume: 0.5,
  setVolume: (volume) => set({ volume }),
  fov: 85,
  setFov: (fov) => set({ fov }),
  crosshairColor: '#00f0ff',
  setCrosshairColor: (crosshairColor) => set({ crosshairColor }),
  crosshairSize: 12,
  setCrosshairSize: (crosshairSize) => set({ crosshairSize }),
}));
