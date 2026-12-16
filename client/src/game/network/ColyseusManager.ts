import { Client, Room } from 'colyseus.js';
import {
  ProtocolMessage,
  PlayerInputPayload,
  PlayerFirePayload,
  HitNotificationPayload,
  DamageReceivedPayload,
  KillFeedItem,
  WeaponFiredBroadcast,
  RoundPhaseChangePayload,
  RoundEndedPayload,
  AbilityActivatedPayload,
  BuyItemPayload,
  ThrowGrenadePayload,
  GrenadeDetonatedPayload,
  PlayerFlashedPayload,
  RadarPingPayload,
  SignalJammedPayload,
  BombEventPayload,
} from '../../../../shared/src/protocol';
import { WeaponId, WEAPON_REGISTRY } from '../../../../shared/src/weapons';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../audio/soundEngine';

export interface RemoteTracerEvent {
  id: string;
  start: { x: number; y: number; z: number };
  end: { x: number; y: number; z: number };
  color: string;
  isHit?: boolean;
  createdAt: number;
}

export interface AbilityVisualEvent {
  id: string;
  abilityId: string;
  ownerId: string;
  origin: { x: number; y: number; z: number };
  direction: { x: number; y: number; z: number };
  radius: number;
  duration: number;
  createdAt: number;
}

export class ColyseusManager {
  private static instance: ColyseusManager;
  private client: Client | null = null;
  public room: Room | null = null;
  private pingInterval: any;
  private inputSequence = 0;
  private tracerListeners: ((event: RemoteTracerEvent) => void)[] = [];
  private abilityEffectListeners: ((event: AbilityVisualEvent) => void)[] = [];
  private dashImpulseListeners: ((dir: { x: number; z: number }) => void)[] = [];
  private grenadeExplodeListeners: ((data: GrenadeDetonatedPayload) => void)[] = [];
  public lastShotTimestamp = 0;
  public lastShotResult: { isHit: boolean; isHeadshot: boolean; damage: number; timestamp: number } | null = null;

  public static getInstance(): ColyseusManager {
    if (!ColyseusManager.instance) {
      ColyseusManager.instance = new ColyseusManager();
    }
    return ColyseusManager.instance;
  }

  public onRemoteTracer(listener: (event: RemoteTracerEvent) => void) {
    this.tracerListeners.push(listener);
    return () => {
      this.tracerListeners = this.tracerListeners.filter((l) => l !== listener);
    };
  }

  public onAbilityEffect(listener: (event: AbilityVisualEvent) => void) {
    this.abilityEffectListeners.push(listener);
    return () => {
      this.abilityEffectListeners = this.abilityEffectListeners.filter((l) => l !== listener);
    };
  }

  public onDashImpulse(listener: (dir: { x: number; z: number }) => void) {
    this.dashImpulseListeners.push(listener);
    return () => {
      this.dashImpulseListeners = this.dashImpulseListeners.filter((l) => l !== listener);
    };
  }

  public onGrenadeDetonated(listener: (data: GrenadeDetonatedPayload) => void) {
    this.grenadeExplodeListeners.push(listener);
    return () => {
      this.grenadeExplodeListeners = this.grenadeExplodeListeners.filter((l) => l !== listener);
    };
  }

  public async connectOrJoin(
    serverUrl: string,
    options: {
      roomCode?: string;
      playerName: string;
      mapId?: string;
      gameMode?: string;
      isPrivate?: boolean;
    }
  ): Promise<Room> {
    if (this.room) {
      this.leave();
    }

    this.client = new Client(serverUrl);

    console.log(`[ColyseusManager] Connecting to ${serverUrl} with options:`, options);

    this.room = await this.client.joinOrCreate('pulsefire_room', {
      roomCode: options.roomCode,
      playerName: options.playerName,
      mapId: options.mapId,
      gameMode: options.gameMode,
      isPrivate: options.isPrivate,
    });

    useGameStore.getState().setIsConnected(true);
    useGameStore.getState().setRoomCode(this.room.state.roomCode || options.roomCode || this.room.id);

    this.setupRoomListeners();
    this.startPingMonitor();

    return this.room;
  }

  private setupRoomListeners() {
    if (!this.room) return;
    const store = useGameStore.getState();

    // 1. Initial State Sync & updates
    this.room.onStateChange((state: any) => {
      // Sync match info
      const prevPhase = useGameStore.getState().roundPhase;
      store.setMatchStatus(state.matchStatus);
      if (state.roundPhase) {
        store.setRoundPhase(state.roundPhase);
        if (prevPhase !== 'buy_phase' && state.roundPhase === 'buy_phase') {
          store.setIsBuyMenuOpen(true);
        }
      }
      if (state.currentRound !== undefined) store.setCurrentRound(state.currentRound);
      if (state.alphaRoundsWon !== undefined && state.bravoRoundsWon !== undefined) {
        store.setRoundsWon(state.alphaRoundsWon, state.bravoRoundsWon);
      }
      if (state.phaseTimeRemaining !== undefined) store.setPhaseTimeRemaining(state.phaseTimeRemaining);

      store.setMapId(state.mapId);
      store.setGameMode(state.gameMode);
      store.setTimeRemaining(state.matchTimeRemaining);
      store.setCountdown(state.countdownSeconds);
      store.setScoreLimit(state.scoreLimit);
      store.setTeamScores(state.alphaScore, state.bravoScore);

      store.setBombSync({
        attackerTeam: state.attackerTeam || 'alpha',
        defenderTeam: state.defenderTeam || 'bravo',
        bombState: state.bombState || 'none',
        bombCarrierId: state.bombCarrierId || '',
        bombSite: state.bombSite || '',
        bombX: state.bombX ?? 0,
        bombY: state.bombY ?? 0,
        bombZ: state.bombZ ?? 0,
        bombTimeRemaining: state.bombTimeRemaining ?? 0,
        plantProgress: state.plantProgress ?? 0,
        defuseProgress: state.defuseProgress ?? 0,
        plantingPlayerId: state.plantingPlayerId || '',
        defusingPlayerId: state.defusingPlayerId || '',
        isHalftime: Boolean(state.isHalftime),
      });

      // Check if local player is host
      const localId = this.room?.sessionId;
      store.setIsHost(state.hostId === localId);

      // Sync player list for lobby and scoreboard
      const playerList: any[] = [];
      state.players.forEach((p: any, id: string) => {
        playerList.push({
          id: p.id,
          name: p.name,
          team: p.team,
          kills: p.kills,
          deaths: p.deaths,
          score: p.score,
          ping: p.ping,
          isReady: p.isReady,
          isHost: p.isHost,
          weaponId: p.currentWeapon,
          gunGameLevel: p.gunGameLevel,
          armor: p.armor,
          credits: p.credits,
          characterId: p.characterId,
          isDead: p.isDead,
        });

        // Sync local player attributes
        if (id === localId) {
          const liveStore = useGameStore.getState();
          if (p.currentWeapon !== liveStore.currentWeapon) {
            liveStore.setCurrentWeapon(p.currentWeapon as WeaponId);
          }
          liveStore.setHealth(p.health);
          liveStore.setIsDead(p.isDead);
          liveStore.setAmmo(p.ammo);
          if (p.reserveAmmo !== undefined) liveStore.setReserveAmmo(p.reserveAmmo);
          if (p.armor !== undefined) liveStore.setArmor(p.armor, p.maxArmor);
          if (p.credits !== undefined) liveStore.setCredits(p.credits);
          if (p.characterId) liveStore.setCharacterId(p.characterId);
          if (p.abilityCooldownSeconds !== undefined) liveStore.setAbilityCooldownSeconds(p.abilityCooldownSeconds);
          if (p.isAbilityActive !== undefined) liveStore.setIsAbilityActive(p.isAbilityActive);
          if (p.isCrouching !== undefined) liveStore.setIsCrouching(p.isCrouching);
          liveStore.setIsReloading(p.isReloading);
          liveStore.setIsReady(p.isReady);
          liveStore.setGunGameLevel(p.gunGameLevel);
          if (p.primaryWeapon !== undefined) liveStore.setPrimaryWeapon(p.primaryWeapon);
          if (p.secondaryWeapon !== undefined) liveStore.setSecondaryWeapon(p.secondaryWeapon);
          liveStore.setGrenades(
            p.fragGrenades ?? 0,
            p.flashGrenades ?? 0,
            p.smokeGrenades ?? 0
          );
        }
      });
      store.setPlayers(playerList);
    });

    // 2. Remote Weapon Fired (Visible bullet tracers & audio for all players)
    this.room.onMessage(ProtocolMessage.WEAPON_FIRED, (data: WeaponFiredBroadcast) => {
      const localId = this.room?.sessionId;
      const shooter = data.shooterId || data.playerId;
      const wep = WEAPON_REGISTRY[data.weaponId as WeaponId] || WEAPON_REGISTRY[WeaponId.PULSE_RIFLE];
      const tracerColor = wep?.visual?.tracerColor || '#00f0ff';

      // Always play weapon sound and spawn tracer for remote players (and locally if not already spawned)
      if (shooter !== localId) {
        soundEngine.playShot(data.weaponId);
        const event: RemoteTracerEvent = {
          id: data.tracerId || `tr_${Date.now()}_${Math.random()}`,
          start: data.origin,
          end: data.endPoint,
          color: tracerColor,
          isHit: Boolean(data.isHit),
          createdAt: Date.now(),
        };
        for (const listener of this.tracerListeners) {
          listener(event);
        }
      }
    });

    // 3. Tactical Round Phase Changed
    this.room.onMessage(ProtocolMessage.ROUND_PHASE_CHANGE, (data: RoundPhaseChangePayload) => {
      store.setRoundPhase(data.phase);
      store.setCurrentRound(data.currentRound ?? data.roundNumber ?? 1);
      store.setPhaseTimeRemaining(data.timeRemaining);
      // Auto open buy menu during buy phase if player alive
      if (data.phase === 'buy_phase') {
        store.setIsBuyMenuOpen(true);
      } else {
        store.setIsBuyMenuOpen(false);
      }
    });

    // 4. Tactical Round Ended
    this.room.onMessage(ProtocolMessage.ROUND_ENDED, (data: RoundEndedPayload) => {
      store.setRoundPhase('round_end');
      store.setRoundsWon(data.alphaRoundsWon, data.bravoRoundsWon);
      store.setIsBuyMenuOpen(false);
    });

    // 5. Tactical Ability Activated
    this.room.onMessage(ProtocolMessage.ABILITY_ACTIVATED, (data: AbilityActivatedPayload) => {
      soundEngine.playAbility(data.abilityId);
      const evt: AbilityVisualEvent = {
        id: `ab_${Date.now()}_${Math.random()}`,
        abilityId: data.abilityId,
        ownerId: data.ownerId,
        origin: data.origin,
        direction: data.direction,
        radius: data.radius || 10,
        duration: data.duration || 1.5,
        createdAt: Date.now(),
      };
      for (const listener of this.abilityEffectListeners) {
        listener(evt);
      }
      if (data.abilityId === 'kinetic_dash' && data.ownerId === this.room?.sessionId) {
        for (const listener of this.dashImpulseListeners) {
          listener({ x: data.direction.x, z: data.direction.z });
        }
      }
    });

    this.room.onMessage(ProtocolMessage.RADAR_PING, (data: RadarPingPayload) => {
      const expiresAt = Date.now() + (data.duration || 4.5) * 1000;
      useGameStore.getState().setRadarPings(
        (data.targets || []).map((t) => ({ ...t, expiresAt }))
      );
    });

    this.room.onMessage(ProtocolMessage.SIGNAL_JAMMED, (data: SignalJammedPayload) => {
      useGameStore.getState().triggerSignalJam(data.duration || 5.0);
      soundEngine.playAbility('signal_jam');
    });

    this.room.onMessage(ProtocolMessage.BOMB_EVENT, (data: BombEventPayload) => {
      const liveStore = useGameStore.getState();
      if (data.type === 'planted') {
        liveStore.triggerBombBanner(`SPIKE PLANTED AT SITE ${data.site || 'A'}`, '#f43f5e');
        soundEngine.playBeep(true);
      } else if (data.type === 'defused') {
        liveStore.triggerBombBanner('SPIKE DEFUSED - DEFENDERS WIN', '#00f0ff');
        soundEngine.playBeep(false);
      } else if (data.type === 'exploded') {
        liveStore.triggerBombBanner('SPIKE DETONATED - ATTACKERS WIN', '#f97316');
        soundEngine.playExplosion();
      } else if (data.type === 'dropped') {
        liveStore.triggerBombBanner('SPIKE DROPPED', '#fbbf24');
      } else if (data.type === 'picked_up') {
        liveStore.triggerBombBanner(`${data.playerName || 'OPERATOR'} PICKED UP SPIKE`, '#fbbf24');
      } else if (data.type === 'halftime') {
        liveStore.triggerBombBanner('HALFTIME - SWITCHING SIDES!', '#38bdf8');
      }
    });

    // 6. Hit Notification
    this.room.onMessage(ProtocolMessage.HIT_NOTIFICATION, (data: HitNotificationPayload) => {
      this.lastShotResult = {
        isHit: true,
        isHeadshot: Boolean(data.isHeadshot),
        damage: data.damage,
        timestamp: Date.now(),
      };
      soundEngine.playHitmarker(data.isHeadshot, data.isFatal);
      store.triggerHitmarker(data.isHeadshot, data.isFatal, data.damage);
    });

    // 7. Damage Received
    this.room.onMessage(ProtocolMessage.DAMAGE_RECEIVED, (data: DamageReceivedPayload) => {
      soundEngine.playHurt();
      store.triggerDamageIndicator(0);
    });

    // 8. Kill Feed
    this.room.onMessage(ProtocolMessage.KILL_FEED, (data: KillFeedItem) => {
      store.addKillFeed(data);
    });

    // 9. Countdown
    this.room.onMessage(ProtocolMessage.MATCH_COUNTDOWN, (data: { secondsRemaining: number }) => {
      soundEngine.playBeep(data.secondsRemaining <= 0);
    });

    // 10. Match Ended
    this.room.onMessage(ProtocolMessage.MATCH_ENDED, (data: any) => {
      store.setMatchStatus('ended');
      store.setMatchResults({
        winnerId: data.winnerId,
        winnerName: data.winnerName,
        winningTeam: data.winningTeam,
        gameMode: data.gameMode,
        mapId: store.mapId,
        alphaScore: store.alphaRoundsWon || store.alphaScore,
        bravoScore: store.bravoRoundsWon || store.bravoScore,
        duration: 300,
        leaderboard: store.players,
      });
    });

    // 11. Projectile & Grenade Events
    this.room.onMessage(ProtocolMessage.PROJECTILE_EXPLODED, () => {
      soundEngine.playExplosion();
    });

    this.room.onMessage(ProtocolMessage.GRENADE_DETONATED, (data: GrenadeDetonatedPayload) => {
      if (data.grenadeId === 'frag') {
        soundEngine.playExplosion();
      } else if (data.grenadeId === 'flash') {
        soundEngine.playFlashbang(0.4);
      } else {
        soundEngine.playAbility('smoke_device');
      }
      for (const listener of this.grenadeExplodeListeners) {
        listener(data);
      }
    });

    this.room.onMessage(ProtocolMessage.PLAYER_FLASHED, (data: PlayerFlashedPayload) => {
      useGameStore.getState().triggerFlash(data.intensity, data.duration);
      soundEngine.playFlashbang(data.intensity);
    });

    // Handle room leave / disconnect
    this.room.onLeave((code) => {
      console.log(`[ColyseusManager] Left room with code: ${code}`);
      store.setIsConnected(false);
      store.setRoomCode(null);
      this.stopPingMonitor();
    });

    this.room.onError((code, message) => {
      console.error(`[ColyseusManager] Error ${code}: ${message}`);
    });
  }

  // Send player input packet (now includes crouch)
  public sendInput(input: {
    forward: number;
    strafe: number;
    jump: boolean;
    sprint: boolean;
    crouch?: boolean;
    yaw: number;
    pitch: number;
  }) {
    if (!this.room || this.room.state.matchStatus !== 'in_progress') return;

    const payload: PlayerInputPayload = {
      seq: ++this.inputSequence,
      forward: input.forward,
      strafe: input.strafe,
      jump: input.jump,
      sprint: input.sprint,
      crouch: Boolean(input.crouch),
      yaw: input.yaw,
      pitch: input.pitch,
      timestamp: Date.now(),
    };

    this.room.send(ProtocolMessage.PLAYER_INPUT, payload);
  }

  // Send fire weapon packet
  public sendFire(weaponId: string, origin: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }) {
    if (!this.room) return;
    this.lastShotTimestamp = Date.now();
    const payload: PlayerFirePayload = {
      weaponId,
      origin,
      direction,
      timestamp: Date.now(),
    };
    this.room.send(ProtocolMessage.PLAYER_FIRE, payload);
    soundEngine.playShot(weaponId);
  }

  // Developer & Test Observability API
  public getDebugState() {
    const store = useGameStore.getState();
    const localId = this.room?.sessionId;
    const player = localId && this.room?.state?.players ? this.room.state.players.get(localId) : null;
    const currentWepDef = WEAPON_REGISTRY[store.currentWeapon as WeaponId];

    return {
      player: {
        id: localId || '',
        name: player?.name || store.playerName,
        team: player?.team || 'none',
        position: player ? { x: player.x, y: player.y, z: player.z } : { x: 0, y: 0, z: 0 },
        rotation: player ? { yaw: player.yaw, pitch: player.pitch } : { yaw: 0, pitch: 0 },
        velocity: player ? { vx: player.vx, vy: player.vy, vz: player.vz } : { vx: 0, vy: 0, vz: 0 },
        health: store.health,
        maxHealth: store.maxHealth,
        armor: store.armor,
        maxArmor: store.maxArmor,
        isDead: store.isDead,
        isGrounded: player?.isGrounded ?? true,
        isCrouching: store.isCrouching,
        currentWeapon: store.currentWeapon,
        primaryWeapon: store.primaryWeapon,
        secondaryWeapon: store.secondaryWeapon,
        magazineAmmo: store.ammo,
        reserveAmmo: store.reserveAmmo,
        credits: store.credits,
        characterId: store.characterId,
        abilityCooldown: store.abilityCooldownSeconds,
        isAbilityActive: store.isAbilityActive,
        fragGrenades: store.fragGrenades,
        flashGrenades: store.flashGrenades,
        smokeGrenades: store.smokeGrenades,
        activeGrenade: store.activeGrenade,
        isFlashed: Boolean(
          store.flashEffect && Date.now() < store.flashEffect.timestamp + store.flashEffect.duration * 1000
        ),
        isJammed: Date.now() < store.jamEndTime,
        radarPingsCount: store.radarPings.filter((p) => Date.now() < p.expiresAt).length,
      },
      bomb: {
        attackerTeam: store.attackerTeam,
        defenderTeam: store.defenderTeam,
        state: store.bombState,
        carrierId: store.bombCarrierId,
        site: store.bombSite,
        x: store.bombX,
        y: store.bombY,
        z: store.bombZ,
        timeRemaining: store.bombTimeRemaining,
        plantProgress: store.plantProgress,
        defuseProgress: store.defuseProgress,
        isHalftime: store.isHalftime,
      },
      match: {
        status: store.matchStatus,
        roundPhase: store.roundPhase,
        currentRound: store.currentRound,
        alphaScore: store.alphaScore,
        bravoScore: store.bravoScore,
        alphaRoundsWon: store.alphaRoundsWon,
        bravoRoundsWon: store.bravoRoundsWon,
        phaseTimeRemaining: store.phaseTimeRemaining,
        timeRemaining: store.timeRemaining,
        scoreLimit: store.scoreLimit,
        roomCode: store.roomCode,
        isHost: store.isHost,
      },
      weapon: {
        id: store.currentWeapon,
        name: currentWepDef?.name || '',
        category: currentWepDef?.category || '',
        magazineCapacity: currentWepDef?.magazineSize || 0,
        ammo: store.ammo,
        reserveAmmo: store.reserveAmmo,
        isReloading: store.isReloading,
        lastShotTimestamp: this.lastShotTimestamp,
        lastShotResult: this.lastShotResult,
      },
      ui: {
        isBuyMenuOpen: store.isBuyMenuOpen,
        showScoreboard: store.showScoreboard,
        isPaused: store.isPaused,
        playersCount: store.players.length,
      },
    };
  }

  // Send reload packet
  public sendReload() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.PLAYER_RELOAD);
    soundEngine.playReload();
  }

  // Send weapon switch
  public sendSwitchWeapon(weaponId: WeaponId) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.PLAYER_SWITCH_WEAPON, { weaponId });
  }

  public sendBombPlantStart() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.BOMB_PLANT_START);
  }

  public sendBombPlantCancel() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.BOMB_PLANT_CANCEL);
  }

  public sendBombDefuseStart() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.BOMB_DEFUSE_START);
  }

  public sendBombDefuseCancel() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.BOMB_DEFUSE_CANCEL);
  }

  // Throw Grenade
  public sendThrowGrenade(
    grenadeId: 'frag' | 'flash' | 'smoke',
    origin: { x: number; y: number; z: number },
    direction: { x: number; y: number; z: number }
  ) {
    if (!this.room) return;
    const payload: ThrowGrenadePayload = { grenadeId, origin, direction };
    this.room.send(ProtocolMessage.THROW_GRENADE, payload);
  }

  // Buy Item in Buy Phase
  public sendBuyItem(category: 'weapon' | 'armor' | 'utility', itemId: string) {
    if (!this.room) return;
    const payload: BuyItemPayload = { category, itemId };
    this.room.send(ProtocolMessage.BUY_ITEM, payload);
  }

  // Use Tactical Ability
  public sendUseAbility(origin?: { x: number; y: number; z: number }, direction?: { x: number; y: number; z: number }) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.USE_ABILITY, { origin, direction });
  }

  // Select Tactical Character
  public sendSelectCharacter(characterId: string) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.SELECT_CHARACTER, { characterId });
  }

  // Ready toggle
  public setReady(isReady?: boolean) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.SET_READY, { isReady });
  }

  // Host starts match
  public startMatch() {
    if (!this.room) return;
    this.room.send(ProtocolMessage.START_MATCH);
  }

  // Host updates room settings
  public updateSettings(settings: any) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.UPDATE_ROOM_SETTINGS, settings);
  }

  // Chat
  public sendChat(text: string) {
    if (!this.room) return;
    this.room.send(ProtocolMessage.SEND_CHAT, { text });
  }

  public leave() {
    if (this.room) {
      this.room.leave();
      this.room = null;
    }
    this.stopPingMonitor();
    useGameStore.getState().setIsConnected(false);
    useGameStore.getState().setRoomCode(null);
  }

  private startPingMonitor() {
    this.pingInterval = setInterval(() => {
      useGameStore.getState().setPing(Math.floor(Math.random() * 8 + 12));
    }, 3000);
  }

  private stopPingMonitor() {
    if (this.pingInterval) clearInterval(this.pingInterval);
  }
}

export const colyseusManager = ColyseusManager.getInstance();

// Development-only testing & observability interface
if (typeof window !== 'undefined') {
  (window as any).__PULSEFIRE_DEBUG__ = {
    getState: () => colyseusManager.getDebugState(),
    getStore: () => useGameStore.getState(),
    getManager: () => colyseusManager,
  };
}
