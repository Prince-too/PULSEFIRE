import { create } from 'zustand';
import { WeaponId, WEAPON_REGISTRY } from '../../../shared/src/weapons';
import { MapId } from '../../../shared/src/maps';
import { GameModeId } from '../../../shared/src/gameModes';
import { KillFeedItem, MatchResults, PlayerSummary, GrenadeId } from '../../../shared/src';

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
  roundPhase: 'waiting' | 'buy_phase' | 'combat_phase' | 'bomb_planted' | 'bomb_defused' | 'bomb_exploded' | 'round_end' | 'halftime' | 'match_end';
  setRoundPhase: (phase: 'waiting' | 'buy_phase' | 'combat_phase' | 'bomb_planted' | 'bomb_defused' | 'bomb_exploded' | 'round_end' | 'halftime' | 'match_end') => void;
  currentRound: number;
  setCurrentRound: (r: number) => void;
  alphaRoundsWon: number;
  bravoRoundsWon: number;
  setRoundsWon: (alpha: number, bravo: number) => void;
  phaseTimeRemaining: number;
  setPhaseTimeRemaining: (sec: number) => void;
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

  // Local Combat & Tactical Status
  health: number;
  maxHealth: number;
  setHealth: (hp: number) => void;
  armor: number;
  maxArmor: number;
  setArmor: (armor: number, maxArmor?: number) => void;
  credits: number;
  setCredits: (credits: number) => void;
  characterId: string;
  setCharacterId: (id: string) => void;
  abilityCooldownSeconds: number;
  setAbilityCooldownSeconds: (sec: number) => void;
  isAbilityActive: boolean;
  setIsAbilityActive: (active: boolean) => void;
  isCrouching: boolean;
  setIsCrouching: (crouch: boolean) => void;
  isDead: boolean;
  setIsDead: (dead: boolean) => void;
  currentWeapon: WeaponId;
  setCurrentWeapon: (wep: WeaponId) => void;
  primaryWeapon: string;
  setPrimaryWeapon: (wep: string) => void;
  secondaryWeapon: string;
  setSecondaryWeapon: (wep: string) => void;
  ammo: number;
  setAmmo: (ammo: number) => void;
  reserveAmmo: number;
  setReserveAmmo: (ammo: number) => void;
  isReloading: boolean;
  setIsReloading: (reloading: boolean) => void;
  gunGameLevel: number;
  setGunGameLevel: (level: number) => void;
  isBuyMenuOpen: boolean;
  setIsBuyMenuOpen: (open: boolean) => void;
  spectatorTargetId: string | null;
  setSpectatorTargetId: (id: string | null) => void;
  fragGrenades: number;
  flashGrenades: number;
  smokeGrenades: number;
  setGrenades: (frag: number, flash: number, smoke: number) => void;
  activeGrenade: GrenadeId | null;
  setActiveGrenade: (g: GrenadeId | null) => void;
  flashEffect: { intensity: number; duration: number; timestamp: number } | null;
  triggerFlash: (intensity: number, duration: number) => void;
  radarPings: Array<{ id: string; name: string; team: string; x: number; y: number; z: number; expiresAt: number }>;
  setRadarPings: (pings: Array<{ id: string; name: string; team: string; x: number; y: number; z: number; expiresAt: number }>) => void;
  jamEndTime: number;
  triggerSignalJam: (durationSec: number) => void;

  // Competitive Bomb Defusal & Side Switching
  attackerTeam: string;
  defenderTeam: string;
  bombState: string;
  bombCarrierId: string;
  bombSite: string;
  bombX: number;
  bombY: number;
  bombZ: number;
  bombTimeRemaining: number;
  plantProgress: number;
  defuseProgress: number;
  plantingPlayerId: string;
  defusingPlayerId: string;
  isHalftime: boolean;
  setBombSync: (data: {
    attackerTeam: string;
    defenderTeam: string;
    bombState: string;
    bombCarrierId: string;
    bombSite: string;
    bombX: number;
    bombY: number;
    bombZ: number;
    bombTimeRemaining: number;
    plantProgress: number;
    defuseProgress: number;
    plantingPlayerId: string;
    defusingPlayerId: string;
    isHalftime: boolean;
  }) => void;
  bombBanner: { text: string; color: string; timestamp: number } | null;
  triggerBombBanner: (text: string, color?: string) => void;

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
  roundPhase: 'waiting',
  setRoundPhase: (roundPhase) => set({ roundPhase }),
  currentRound: 1,
  setCurrentRound: (currentRound) => set({ currentRound }),
  alphaRoundsWon: 0,
  bravoRoundsWon: 0,
  setRoundsWon: (alphaRoundsWon, bravoRoundsWon) => set({ alphaRoundsWon, bravoRoundsWon }),
  phaseTimeRemaining: 0,
  setPhaseTimeRemaining: (phaseTimeRemaining) => set({ phaseTimeRemaining }),
  mapId: MapId.DEADLOCK,
  setMapId: (mapId) => set({ mapId }),
  gameMode: GameModeId.TACTICAL,
  setGameMode: (gameMode) => set({ gameMode }),
  timeRemaining: 300,
  setTimeRemaining: (timeRemaining) => set({ timeRemaining }),
  countdown: 0,
  setCountdown: (countdown) => set({ countdown }),
  scoreLimit: 7,
  setScoreLimit: (scoreLimit) => set({ scoreLimit }),
  alphaScore: 0,
  bravoScore: 0,
  setTeamScores: (alphaScore, bravoScore) => set({ alphaScore, bravoScore }),

  health: 100,
  maxHealth: 100,
  setHealth: (health) => set({ health }),
  armor: 0,
  maxArmor: 100,
  setArmor: (armor, maxArmor) => set((s) => ({ armor, maxArmor: maxArmor !== undefined ? maxArmor : s.maxArmor })),
  credits: 800,
  setCredits: (credits) => set({ credits }),
  characterId: 'scout',
  setCharacterId: (characterId) => set({ characterId }),
  abilityCooldownSeconds: 0,
  setAbilityCooldownSeconds: (abilityCooldownSeconds) => set({ abilityCooldownSeconds }),
  isAbilityActive: false,
  setIsAbilityActive: (isAbilityActive) => set({ isAbilityActive }),
  isCrouching: false,
  setIsCrouching: (isCrouching) => set({ isCrouching }),
  isDead: false,
  setIsDead: (isDead) => set({ isDead }),
  currentWeapon: WeaponId.SIDEARM,
  setCurrentWeapon: (currentWeapon) => {
    const wep = WEAPON_REGISTRY[currentWeapon];
    set({ currentWeapon, ammo: wep ? wep.magazineSize : 12, isReloading: false });
  },
  primaryWeapon: '',
  setPrimaryWeapon: (primaryWeapon) => set({ primaryWeapon }),
  secondaryWeapon: WeaponId.SIDEARM,
  setSecondaryWeapon: (secondaryWeapon) => set({ secondaryWeapon }),
  ammo: 12,
  setAmmo: (ammo) => set({ ammo }),
  reserveAmmo: 48,
  setReserveAmmo: (reserveAmmo) => set({ reserveAmmo }),
  isReloading: false,
  setIsReloading: (isReloading) => set({ isReloading }),
  gunGameLevel: 0,
  setGunGameLevel: (gunGameLevel) => set({ gunGameLevel }),
  isBuyMenuOpen: false,
  setIsBuyMenuOpen: (isBuyMenuOpen) => set({ isBuyMenuOpen }),
  spectatorTargetId: null,
  setSpectatorTargetId: (spectatorTargetId) => set({ spectatorTargetId }),
  fragGrenades: 0,
  flashGrenades: 0,
  smokeGrenades: 0,
  setGrenades: (fragGrenades, flashGrenades, smokeGrenades) =>
    set({ fragGrenades, flashGrenades, smokeGrenades }),
  activeGrenade: null,
  setActiveGrenade: (activeGrenade) => set({ activeGrenade }),
  flashEffect: null,
  triggerFlash: (intensity, duration) =>
    set({ flashEffect: { intensity, duration, timestamp: Date.now() } }),
  radarPings: [],
  setRadarPings: (radarPings) => set({ radarPings }),
  jamEndTime: 0,
  triggerSignalJam: (durationSec) => set({ jamEndTime: Date.now() + durationSec * 1000 }),

  attackerTeam: 'alpha',
  defenderTeam: 'bravo',
  bombState: 'none',
  bombCarrierId: '',
  bombSite: '',
  bombX: 0,
  bombY: 0,
  bombZ: 0,
  bombTimeRemaining: 0,
  plantProgress: 0,
  defuseProgress: 0,
  plantingPlayerId: '',
  defusingPlayerId: '',
  isHalftime: false,
  setBombSync: (data) => set(data),
  bombBanner: null,
  triggerBombBanner: (text, color = '#f59e0b') => set({ bombBanner: { text, color, timestamp: Date.now() } }),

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
