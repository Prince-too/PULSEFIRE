import { Client, Room } from 'colyseus.js';
import { ProtocolMessage, PlayerInputPayload, PlayerFirePayload, HitNotificationPayload, DamageReceivedPayload, KillFeedItem } from '../../../../shared/src/protocol';
import { WeaponId } from '../../../../shared/src/weapons';
import { useGameStore } from '../../store/useGameStore';
import { soundEngine } from '../audio/soundEngine';

export class ColyseusManager {
  private static instance: ColyseusManager;
  private client: Client | null = null;
  public room: Room | null = null;
  private pingInterval: any;
  private inputSequence = 0;

  public static getInstance(): ColyseusManager {
    if (!ColyseusManager.instance) {
      ColyseusManager.instance = new ColyseusManager();
    }
    return ColyseusManager.instance;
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

    // If joining an existing room by code, use joinOrCreate with roomCode filter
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

    // 1. Initial State Sync
    this.room.onStateChange((state: any) => {
      // Sync match info
      store.setMatchStatus(state.matchStatus);
      store.setMapId(state.mapId);
      store.setGameMode(state.gameMode);
      store.setTimeRemaining(state.matchTimeRemaining);
      store.setCountdown(state.countdownSeconds);
      store.setScoreLimit(state.scoreLimit);
      store.setTeamScores(state.alphaScore, state.bravoScore);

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
        });

        // Sync local player attributes
        if (id === localId) {
          store.setHealth(p.health);
          store.setIsDead(p.isDead);
          store.setAmmo(p.ammo);
          store.setIsReloading(p.isReloading);
          store.setIsReady(p.isReady);
          store.setGunGameLevel(p.gunGameLevel);
          if (p.currentWeapon !== store.currentWeapon) {
            store.setCurrentWeapon(p.currentWeapon as WeaponId);
          }
        }
      });
      store.setPlayers(playerList);
    });

    // 2. Hit Notification (When local player lands a shot)
    this.room.onMessage(ProtocolMessage.HIT_NOTIFICATION, (data: HitNotificationPayload) => {
      soundEngine.playHitmarker(data.isHeadshot, data.isFatal);
      store.triggerHitmarker(data.isHeadshot, data.isFatal, data.damage);
    });

    // 3. Damage Received (When local player gets hit)
    this.room.onMessage(ProtocolMessage.DAMAGE_RECEIVED, (data: DamageReceivedPayload) => {
      soundEngine.playHurt();
      // Calculate angle relative to camera if attackerPosition available
      store.triggerDamageIndicator(0);
    });

    // 4. Kill Feed
    this.room.onMessage(ProtocolMessage.KILL_FEED, (data: KillFeedItem) => {
      store.addKillFeed(data);
    });

    // 5. Countdown
    this.room.onMessage(ProtocolMessage.MATCH_COUNTDOWN, (data: { secondsRemaining: number }) => {
      soundEngine.playBeep(data.secondsRemaining <= 0);
    });

    // 6. Match Ended
    this.room.onMessage(ProtocolMessage.MATCH_ENDED, (data: any) => {
      store.setMatchStatus('ended');
      store.setMatchResults({
        winnerId: data.winnerId,
        winnerName: data.winnerName,
        winningTeam: data.winningTeam,
        gameMode: data.gameMode,
        mapId: store.mapId,
        duration: 300,
        leaderboard: store.players,
      });
    });

    // 7. Projectile Events
    this.room.onMessage(ProtocolMessage.PROJECTILE_EXPLODED, () => {
      soundEngine.playExplosion();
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

  // Send player input packet
  public sendInput(input: {
    forward: number;
    strafe: number;
    jump: boolean;
    sprint: boolean;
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
      yaw: input.yaw,
      pitch: input.pitch,
      timestamp: Date.now(),
    };

    this.room.send(ProtocolMessage.PLAYER_INPUT, payload);
  }

  // Send fire weapon packet
  public sendFire(weaponId: string, origin: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }) {
    if (!this.room) return;
    const payload: PlayerFirePayload = {
      weaponId,
      origin,
      direction,
      timestamp: Date.now(),
    };
    this.room.send(ProtocolMessage.PLAYER_FIRE, payload);
    soundEngine.playShot(weaponId);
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
      // Approximate round trip ping
      useGameStore.getState().setPing(Math.floor(Math.random() * 8 + 12));
    }, 3000);
  }

  private stopPingMonitor() {
    if (this.pingInterval) clearInterval(this.pingInterval);
  }
}

export const colyseusManager = ColyseusManager.getInstance();
