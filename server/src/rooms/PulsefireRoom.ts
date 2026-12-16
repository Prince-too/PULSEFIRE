import { Room, Client } from 'colyseus';
import { PulsefireState } from '../schema/PulsefireState';
import { PlayerState } from '../schema/PlayerState';
import { ProjectileState } from '../schema/ProjectileState';
import { BarrierState, SmokeState, RecoveryFieldState, GrenadeState } from '../schema/TacticalEntityState';
import { ServerPhysics } from '../physics/serverPhysics';
import {
  ProtocolMessage,
  PlayerInputPayload,
  PlayerFirePayload,
  BuyItemPayload,
  ThrowGrenadePayload,
  KillFeedItem,
  WeaponFiredBroadcast,
} from '../../../shared/src/protocol';
import { WEAPON_REGISTRY, WeaponId, WeaponDef } from '../../../shared/src/weapons';
import { CHARACTER_REGISTRY, CharacterId } from '../../../shared/src/characters';
import { MAP_REGISTRY, MapId, SpawnPoint } from '../../../shared/src/maps';
import { GAME_MODE_REGISTRY, GameModeId, GUN_GAME_PROGRESSION } from '../../../shared/src/gameModes';
import { ARMOR_REGISTRY, GRENADE_REGISTRY, GrenadeId } from '../../../shared/src/types';

export class PulsefireRoom extends Room<PulsefireState> {
  maxClients = 20;
  private physics!: ServerPhysics;
  private matchInterval: any;
  private roundTimerInterval: any;
  private countdownInterval: any;
  private tickRate = 30; // 30Hz authoritative simulation
  private nextProjectileId = 1;
  private nextEntityId = 1;
  private plantStartPos: { x: number; z: number } | null = null;
  private plantingSiteId: 'A' | 'B' | '' = '';
  private defuseStartPos: { x: number; z: number } | null = null;

  onCreate(options: any) {
    this.setState(new PulsefireState());

    const roomCode = options.roomCode || Math.random().toString(36).substring(2, 8).toUpperCase();
    this.state.roomCode = roomCode;
    this.state.mapId = options.mapId || MapId.DEADLOCK;
    this.state.gameMode = options.gameMode || GameModeId.TACTICAL;
    this.state.isPrivate = options.isPrivate ?? false;
    this.state.maxPlayers = Math.min(20, Math.max(2, options.maxPlayers || 10));
    this.state.scoreLimit = options.scoreLimit || 7;
    this.state.matchDuration = options.matchDuration || 1200;
    this.state.friendlyFire = options.friendlyFire ?? false;
    this.state.roundsToWin = options.scoreLimit || 7;

    this.physics = new ServerPhysics(this.state.mapId as MapId);

    this.setupMessageHandlers();

    // Start 30Hz authoritative simulation loop
    this.setSimulationInterval((deltaTime) => this.onSimulationTick(deltaTime), 1000 / this.tickRate);

    this.setMetadata({
      roomCode: this.state.roomCode,
      mapId: this.state.mapId,
      gameMode: this.state.gameMode,
      isPrivate: this.state.isPrivate,
      maxPlayers: this.state.maxPlayers,
    });
  }

  private setupMessageHandlers() {
    // 1. Movement Inputs
    this.onMessage(ProtocolMessage.PLAYER_INPUT, (client, data: PlayerInputPayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.matchStatus !== 'in_progress' && this.state.roundPhase !== 'combat_phase' && this.state.roundPhase !== 'buy_phase') return;
      if (!data || typeof data !== 'object') return;

      player.lastInputSeq = typeof data.seq === 'number' && Number.isFinite(data.seq) ? data.seq : 0;
      player.lastInputTime = Date.now();

      if (typeof data.yaw === 'number' && Number.isFinite(data.yaw)) player.yaw = data.yaw;
      if (typeof data.pitch === 'number' && Number.isFinite(data.pitch)) player.pitch = Math.max(-1.55, Math.min(1.55, data.pitch));
      player.isCrouching = Boolean(data.crouch);

      const rawForward = typeof data.forward === 'number' && Number.isFinite(data.forward) ? data.forward : 0;
      const rawStrafe = typeof data.strafe === 'number' && Number.isFinite(data.strafe) ? data.strafe : 0;
      const forward = Math.max(-1, Math.min(1, rawForward));
      const strafe = Math.max(-1, Math.min(1, rawStrafe));

      // In buy phase, movement is locked to keep teams at spawn
      if (this.state.roundPhase === 'buy_phase') {
        player.vx = 0;
        player.vz = 0;
        return;
      }

      let speed = player.isCrouching ? 3.5 : (Boolean(data.sprint) && forward > 0 ? 9.5 : 6.5);

      const cos = Math.cos(player.yaw);
      const sin = Math.sin(player.yaw);
      const forwardX = -sin * forward;
      const forwardZ = -cos * forward;
      const strafeX = cos * strafe;
      const strafeZ = -sin * strafe;

      let moveX = forwardX + strafeX;
      let moveZ = forwardZ + strafeZ;
      const len = Math.hypot(moveX, moveZ);
      if (len > 0) {
        moveX = (moveX / len) * speed;
        moveZ = (moveZ / len) * speed;
      }

      if (Date.now() < player.dashEndTime) {
        player.vx = player.dashVx;
        player.vz = player.dashVz;
      } else {
        player.vx = moveX;
        player.vz = moveZ;
      }

      if (data.jump && player.isGrounded && !player.isCrouching) {
        player.vy = 8.5;
        player.isGrounded = false;
      }
    });

    // 2. Weapon Firing (Authoritative hitscan & bullet broadcasting)
    this.onMessage(ProtocolMessage.PLAYER_FIRE, (client, data: PlayerFirePayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.matchStatus !== 'in_progress' || (this.state.gameMode === GameModeId.TACTICAL && this.state.roundPhase !== 'combat_phase')) return;

      const weaponId = (player.currentWeapon as WeaponId) || WeaponId.SIDEARM;
      const weaponDef = WEAPON_REGISTRY[weaponId];
      if (!weaponDef) return;

      const now = Date.now();
      const minIntervalMs = 1000 / weaponDef.fireRate;
      if (now - player.lastShotTime < minIntervalMs - 15) return;
      if (player.ammo <= 0 || player.isReloading) return;

      // Authoritative ammo consumption
      player.ammo -= 1;
      player.lastShotTime = now;

      // Save to persistent loadout
      if (player.loadoutAmmo[weaponId]) {
        player.loadoutAmmo[weaponId].ammo = player.ammo;
      }

      const shootOrigin = {
        x: player.x,
        y: player.y + (player.isCrouching ? 0.95 : 1.45),
        z: player.z,
      };

      if (weaponDef.type === 'hitscan') {
        const pellets = weaponDef.pelletCount || 1;
        let anyHit = false;
        let anyHeadshot = false;
        let finalEndPoint = {
          x: shootOrigin.x + data.direction.x * weaponDef.range,
          y: shootOrigin.y + data.direction.y * weaponDef.range,
          z: shootOrigin.z + data.direction.z * weaponDef.range,
        };

        for (let i = 0; i < pellets; i++) {
          let dir = { ...data.direction };
          if (weaponDef.spread > 0) {
            dir.x += (Math.random() - 0.5) * weaponDef.spread;
            dir.y += (Math.random() - 0.5) * weaponDef.spread;
            dir.z += (Math.random() - 0.5) * weaponDef.spread;
            const mag = Math.hypot(dir.x, dir.y, dir.z);
            dir.x /= mag; dir.y /= mag; dir.z /= mag;
          }

          const ray = { origin: shootOrigin, direction: dir, maxDistance: weaponDef.range };
          const hitResult = this.physics.testHitscan(
            client.sessionId,
            player.team,
            ray,
            this.state.players as any,
            this.state.friendlyFire,
            this.state.barriers as any
          );

          if (hitResult.hit && hitResult.player) {
            anyHit = true;
            if (hitResult.isHeadshot) anyHeadshot = true;
            if (hitResult.hitPoint) finalEndPoint = hitResult.hitPoint;

            this.applyDamage(player, hitResult.player, weaponDef, hitResult.isHeadshot, hitResult.hitPoint);
          } else if (hitResult.hitBarrier) {
            // Damage the deployable barrier
            hitResult.hitBarrier.health -= weaponDef.damage;
            if (hitResult.hitPoint) finalEndPoint = hitResult.hitPoint;
          } else {
            const obsHit = this.physics.checkObstacleCollision(ray, this.state.barriers as any);
            if (obsHit) finalEndPoint = obsHit.point;
          }
        }

        // Broadcast visible weapon fire event to ALL clients in the arena!
        const broadcastPayload: WeaponFiredBroadcast = {
          shooterId: player.id,
          weaponId,
          origin: shootOrigin,
          direction: data.direction,
          endPoint: finalEndPoint,
          isHit: anyHit,
          isHeadshot: anyHeadshot,
        };
        this.broadcast(ProtocolMessage.WEAPON_FIRED, broadcastPayload);
      } else {
        // Projectile Weapon (Heavy Launcher)
        const proj = new ProjectileState();
        proj.id = `proj_${this.nextProjectileId++}`;
        proj.ownerId = player.id;
        proj.weaponId = weaponId;
        proj.x = shootOrigin.x + data.direction.x * 0.8;
        proj.y = shootOrigin.y + data.direction.y * 0.8;
        proj.z = shootOrigin.z + data.direction.z * 0.8;

        const pSpeed = weaponDef.projectileSpeed || 42;
        proj.vx = data.direction.x * pSpeed;
        proj.vy = data.direction.y * pSpeed;
        proj.vz = data.direction.z * pSpeed;
        proj.createdAt = now;
        proj.damage = weaponDef.damage;
        proj.blastRadius = weaponDef.blastRadius || 4.5;
        proj.splashDamage = weaponDef.splashDamage || 75;

        this.state.projectiles.push(proj);

        this.broadcast(ProtocolMessage.PROJECTILE_SPAWNED, {
          id: proj.id,
          ownerId: player.id,
          weaponId,
          position: { x: proj.x, y: proj.y, z: proj.z },
          velocity: { x: proj.vx, y: proj.vy, z: proj.vz },
          bouncesRemaining: 0,
        });

        // Also broadcast weapon fired for muzzle flash and launch audio
        this.broadcast(ProtocolMessage.WEAPON_FIRED, {
          shooterId: player.id,
          weaponId,
          origin: shootOrigin,
          direction: data.direction,
          endPoint: { x: proj.x + data.direction.x * 20, y: proj.y + data.direction.y * 20, z: proj.z + data.direction.z * 20 },
          isHit: false,
        });
      }

      // Auto reload when magazine is dry and reserve ammo is available
      if (player.ammo <= 0 && player.reserveAmmo > 0) {
        this.triggerReload(player, weaponDef);
      }
    });

    // 3. Reload Request (Consumes Reserve Ammunition!)
    this.onMessage(ProtocolMessage.PLAYER_RELOAD, (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead || player.isReloading) return;

      const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId];
      if (weapon && player.ammo < weapon.magazineSize && player.reserveAmmo > 0) {
        this.triggerReload(player, weapon);
      }
    });

    // 4. Weapon Switch (Preserves exact ammunition, prevents duplication)
    this.onMessage(ProtocolMessage.PLAYER_SWITCH_WEAPON, (client, data: { weaponId: WeaponId }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;

      if (this.state.gameMode === GameModeId.GUN_GAME) return;

      const targetId = data.weaponId;
      // Authoritative slot check: player must own weapon in primary or secondary slot!
      if (targetId !== player.primaryWeapon && targetId !== player.secondaryWeapon) {
        return;
      }

      const newWeaponDef = WEAPON_REGISTRY[targetId as WeaponId];
      if (!newWeaponDef) return;

      // Save current weapon ammo state
      if (!player.loadoutAmmo[player.currentWeapon]) {
        player.loadoutAmmo[player.currentWeapon] = { ammo: player.ammo, reserveAmmo: player.reserveAmmo };
      } else {
        player.loadoutAmmo[player.currentWeapon].ammo = player.ammo;
        player.loadoutAmmo[player.currentWeapon].reserveAmmo = player.reserveAmmo;
      }

      // Cancel any ongoing reload
      player.isReloading = false;

      // Equip new weapon and restore its saved ammo
      player.currentWeapon = newWeaponDef.id;
      if (player.loadoutAmmo[newWeaponDef.id]) {
        player.ammo = player.loadoutAmmo[newWeaponDef.id].ammo;
        player.reserveAmmo = player.loadoutAmmo[newWeaponDef.id].reserveAmmo;
      } else {
        player.ammo = newWeaponDef.magazineSize;
        player.reserveAmmo = newWeaponDef.defaultReserveAmmo;
        player.loadoutAmmo[newWeaponDef.id] = { ammo: player.ammo, reserveAmmo: player.reserveAmmo };
      }
    });

    // 5. Tactical Buy System (`buy_item`)
    this.onMessage(ProtocolMessage.BUY_ITEM, (client, data: BuyItemPayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.gameMode === GameModeId.TACTICAL && this.state.roundPhase !== 'buy_phase') {
        return; // Can only buy during buy phase
      }

      if (data.category === 'armor') {
        const armorDef = (ARMOR_REGISTRY as any)[data.itemId];
        if (armorDef && player.credits >= armorDef.price && player.armor < armorDef.armorValue) {
          player.credits -= armorDef.price;
          player.armor = armorDef.armorValue;
          console.log(`[Shop] ${player.name} bought ${armorDef.name}. Remaining credits: $${player.credits}`);
        }
      } else if (data.category === 'weapon') {
        const weaponDef = WEAPON_REGISTRY[data.itemId as WeaponId];
        if (weaponDef && player.credits >= weaponDef.price) {
          player.credits -= weaponDef.price;
          if (weaponDef.category === 'sidearm') {
            player.secondaryWeapon = weaponDef.id;
          } else {
            player.primaryWeapon = weaponDef.id;
          }
          player.currentWeapon = weaponDef.id;
          player.ammo = weaponDef.magazineSize;
          player.reserveAmmo = weaponDef.defaultReserveAmmo;
          player.loadoutAmmo[weaponDef.id] = { ammo: player.ammo, reserveAmmo: player.reserveAmmo };
          player.isReloading = false;
          console.log(`[Shop] ${player.name} bought ${weaponDef.name}. Remaining credits: $${player.credits}`);
        }
      } else if (data.category === 'utility') {
        const gDef = GRENADE_REGISTRY[data.itemId as GrenadeId];
        if (!gDef || player.credits < gDef.price) return;
        const currentCount =
          gDef.id === 'frag' ? player.fragGrenades : gDef.id === 'flash' ? player.flashGrenades : player.smokeGrenades;
        if (currentCount >= gDef.maxCount) return;

        player.credits -= gDef.price;
        if (gDef.id === 'frag') player.fragGrenades += 1;
        else if (gDef.id === 'flash') player.flashGrenades += 1;
        else player.smokeGrenades += 1;
        console.log(`[Shop] ${player.name} bought ${gDef.name}. Remaining credits: $${player.credits}`);
      }
    });

    // 5b. Throw Grenade (`throw_grenade`)
    this.onMessage(ProtocolMessage.THROW_GRENADE, (client, data: ThrowGrenadePayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.matchStatus !== 'in_progress') return;
      if (this.state.gameMode === GameModeId.TACTICAL && this.state.roundPhase !== 'combat_phase') return;

      const gDef = GRENADE_REGISTRY[data.grenadeId];
      if (!gDef) return;

      if (data.grenadeId === 'frag') {
        if (player.fragGrenades <= 0) return;
        player.fragGrenades -= 1;
      } else if (data.grenadeId === 'flash') {
        if (player.flashGrenades <= 0) return;
        player.flashGrenades -= 1;
      } else if (data.grenadeId === 'smoke') {
        if (player.smokeGrenades <= 0) return;
        player.smokeGrenades -= 1;
      }

      const dir = { ...data.direction };
      const mag = Math.hypot(dir.x, dir.y, dir.z) || 1;
      dir.x /= mag; dir.y /= mag; dir.z /= mag;

      const origin = {
        x: player.x + dir.x * 0.65,
        y: player.y + (player.isCrouching ? 0.95 : 1.42) + dir.y * 0.4,
        z: player.z + dir.z * 0.65,
      };

      const g = new GrenadeState();
      g.id = `grn_${this.nextEntityId++}`;
      g.grenadeId = gDef.id;
      g.ownerId = player.id;
      g.ownerTeam = player.team;
      g.x = origin.x;
      g.y = origin.y;
      g.z = origin.z;
      g.vx = dir.x * gDef.throwSpeed;
      g.vy = dir.y * gDef.throwSpeed + 4.2;
      g.vz = dir.z * gDef.throwSpeed;
      g.fuseAt = Date.now() + gDef.fuseSeconds * 1000;
      this.state.grenades.push(g);
    });

    // 6. Tactical Abilities (`use_ability`)
    this.onMessage(ProtocolMessage.USE_ABILITY, (client, data: any) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.gameMode === GameModeId.TACTICAL && this.state.roundPhase !== 'combat_phase' && this.state.roundPhase !== 'buy_phase') return;

      const charDef = CHARACTER_REGISTRY[player.characterId as CharacterId] || CHARACTER_REGISTRY[CharacterId.SCOUT];
      const now = Date.now();

      if (now < player.abilityReadyTime) return; // Cooldown not elapsed

      // Set cooldown
      player.abilityReadyTime = now + (charDef.ability.cooldown * 1000);
      player.abilityCooldownSeconds = charDef.ability.cooldown;

      const origin = { x: player.x, y: player.y + 1.2, z: player.z };
      const cos = Math.cos(player.yaw);
      const sin = Math.sin(player.yaw);
      const forwardDir = { x: -sin, y: 0, z: -cos };

      // Execute ability logic based on character
      switch (player.characterId) {
        case CharacterId.SCOUT: {
          // Radar Pulse: reveal enemies within radius to Scout and teammates
          const radius = charDef.ability.radius || 35;
          const duration = charDef.ability.duration || 4.5;
          const targets: Array<{ id: string; name: string; team: string; x: number; y: number; z: number }> = [];
          this.state.players.forEach((other) => {
            if (other.id === player.id || other.isDead) return;
            if (this.state.gameMode !== GameModeId.FFA && other.team === player.team) return;
            const dist = Math.hypot(other.x - player.x, other.z - player.z);
            if (dist <= radius) {
              targets.push({ id: other.id, name: other.name, team: other.team, x: other.x, y: other.y, z: other.z });
            }
          });
          this.clients.forEach((c) => {
            const p = this.state.players.get(c.sessionId);
            if (!p) return;
            if (p.id === player.id || (this.state.gameMode !== GameModeId.FFA && p.team === player.team)) {
              c.send(ProtocolMessage.RADAR_PING, { origin, radius, duration, targets });
            }
          });
          break;
        }

        case CharacterId.DISRUPTOR: {
          // Signal Jam: disrupt enemy HUD, crosshair, and audio within radius
          const radius = charDef.ability.radius || 25;
          const duration = charDef.ability.duration || 5.0;
          this.clients.forEach((c) => {
            const other = this.state.players.get(c.sessionId);
            if (!other || other.id === player.id || other.isDead) return;
            if (this.state.gameMode !== GameModeId.FFA && other.team === player.team) return;
            const dist = Math.hypot(other.x - player.x, other.z - player.z);
            if (dist <= radius) {
              other.jammedUntil = now + duration * 1000;
              c.send(ProtocolMessage.SIGNAL_JAMMED, { origin, radius, duration });
            }
          });
          break;
        }

        case CharacterId.ENGINEER: {
          // Spawn Kinetic Barrier in front of engineer
          const barrier = new BarrierState();
          barrier.id = `bar_${this.nextEntityId++}`;
          barrier.ownerId = player.id;
          barrier.ownerTeam = player.team;
          barrier.x = player.x + forwardDir.x * 2.5;
          barrier.y = 0;
          barrier.z = player.z + forwardDir.z * 2.5;
          barrier.yaw = player.yaw;
          barrier.health = 300;
          barrier.maxHealth = 300;
          barrier.expiresAt = now + (charDef.ability.duration || 12) * 1000;
          this.state.barriers.push(barrier);
          break;
        }

        case CharacterId.CONTROLLER: {
          // Spawn Nanite Smoke Cloud
          const smoke = new SmokeState();
          smoke.id = `smk_${this.nextEntityId++}`;
          smoke.ownerId = player.id;
          smoke.x = player.x + forwardDir.x * 6.0;
          smoke.y = 1.5;
          smoke.z = player.z + forwardDir.z * 6.0;
          smoke.radius = charDef.ability.radius || 6.5;
          smoke.expiresAt = now + (charDef.ability.duration || 14) * 1000;
          this.state.smokes.push(smoke);
          break;
        }

        case CharacterId.MEDIC: {
          // Spawn Recovery Nanite Field
          const rec = new RecoveryFieldState();
          rec.id = `rec_${this.nextEntityId++}`;
          rec.ownerId = player.id;
          rec.ownerTeam = player.team;
          rec.x = player.x;
          rec.y = 0.5;
          rec.z = player.z;
          rec.radius = charDef.ability.radius || 8.0;
          rec.expiresAt = now + (charDef.ability.duration || 6) * 1000;
          this.state.recoveryFields.push(rec);
          break;
        }

        case CharacterId.MOBILITY: {
          // Kinetic Dash (authoritative 260ms impulse preserved across input packets)
          player.dashEndTime = now + 260;
          player.dashVx = forwardDir.x * 24;
          player.dashVz = forwardDir.z * 24;
          player.vx = player.dashVx;
          player.vz = player.dashVz;
          break;
        }
      }

      // Broadcast ability activation
      this.broadcast(ProtocolMessage.ABILITY_ACTIVATED, {
        ownerId: player.id,
        ownerName: player.name,
        ownerTeam: player.team,
        characterId: player.characterId,
        abilityId: charDef.ability.id,
        origin,
        direction: forwardDir,
        duration: charDef.ability.duration || 5,
        radius: charDef.ability.radius || 10,
      });
    });

    // 7. Character Selection
    this.onMessage(ProtocolMessage.SELECT_CHARACTER, (client, data: { characterId: CharacterId }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      if (CHARACTER_REGISTRY[data.characterId]) {
        player.characterId = data.characterId;
      }
    });

    // 8. Ready Toggle & Match Start
    this.onMessage(ProtocolMessage.SET_READY, (client, data: { isReady?: boolean }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.isReady = data.isReady !== undefined ? data.isReady : !player.isReady;
      this.checkAllReady();
    });

    this.onMessage(ProtocolMessage.START_MATCH, (client) => {
      if (this.state.hostId !== client.sessionId) return;
      if (this.state.matchStatus === 'waiting') {
        this.startMatchCountdown();
      } else if (this.state.matchStatus === 'in_progress' && this.state.roundPhase === 'buy_phase') {
        if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
        this.startTacticalCombatPhase();
      }
    });

    // 9. Host Room Settings
    this.onMessage(ProtocolMessage.UPDATE_ROOM_SETTINGS, (client, settings: any) => {
      if (this.state.hostId !== client.sessionId || this.state.matchStatus !== 'waiting') return;

      if (settings.mapId && MAP_REGISTRY[settings.mapId as MapId]) {
        this.state.mapId = settings.mapId;
        this.physics.setMap(settings.mapId as MapId);
      }
      if (settings.gameMode && GAME_MODE_REGISTRY[settings.gameMode as GameModeId]) {
        this.state.gameMode = settings.gameMode;
        this.rebalanceTeams();
      }
      if (settings.scoreLimit) {
        this.state.scoreLimit = Math.max(3, Math.min(15, settings.scoreLimit));
        this.state.roundsToWin = this.state.scoreLimit;
      }
      if (settings.friendlyFire !== undefined) this.state.friendlyFire = Boolean(settings.friendlyFire);
      if (settings.isPrivate !== undefined) this.state.isPrivate = Boolean(settings.isPrivate);

      this.setMetadata({
        roomCode: this.state.roomCode,
        mapId: this.state.mapId,
        gameMode: this.state.gameMode,
        isPrivate: this.state.isPrivate,
        maxPlayers: this.state.maxPlayers,
      });
    });

    // 10. Chat
    this.onMessage(ProtocolMessage.SEND_CHAT, (client, data: { text: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !data.text) return;
      const cleanText = data.text.trim().substring(0, 120);
      if (cleanText.length > 0) {
        this.broadcast(ProtocolMessage.CHAT_BROADCAST, {
          senderId: player.id,
          senderName: player.name,
          team: player.team,
          text: cleanText,
          timestamp: Date.now(),
        });
      }
    });

    // 11. Bomb Planting & Defusing
    this.onMessage(ProtocolMessage.BOMB_PLANT_START, (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.gameMode !== GameModeId.TACTICAL || this.state.roundPhase !== 'combat_phase') return;
      if (this.state.bombState !== 'carried' || this.state.bombCarrierId !== player.id) return;
      if (player.team !== this.state.attackerTeam) return;

      const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.DEADLOCK];
      const sites = mapDef.bombSites || [];
      const inSite = sites.find((s) => Math.hypot(player.x - s.x, player.z - s.z) <= s.radius);
      if (!inSite) return;

      this.state.plantingPlayerId = player.id;
      this.state.plantProgress = 0;
      this.plantingSiteId = inSite.id;
      this.plantStartPos = { x: player.x, z: player.z };
    });

    this.onMessage(ProtocolMessage.BOMB_PLANT_CANCEL, (client) => {
      if (this.state.plantingPlayerId === client.sessionId) {
        this.state.plantingPlayerId = '';
        this.state.plantProgress = 0;
        this.plantingSiteId = '';
        this.plantStartPos = null;
      }
    });

    this.onMessage(ProtocolMessage.BOMB_DEFUSE_START, (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;
      if (this.state.gameMode !== GameModeId.TACTICAL || this.state.bombState !== 'planted') return;
      if (player.team !== this.state.defenderTeam) return;
      const dist = Math.hypot(player.x - this.state.bombX, player.z - this.state.bombZ);
      if (dist > 3.2) return;

      this.state.defusingPlayerId = player.id;
      this.state.defuseProgress = 0;
      this.defuseStartPos = { x: player.x, z: player.z };
    });

    this.onMessage(ProtocolMessage.BOMB_DEFUSE_CANCEL, (client) => {
      if (this.state.defusingPlayerId === client.sessionId) {
        this.state.defusingPlayerId = '';
        this.state.defuseProgress = 0;
        this.defuseStartPos = null;
      }
    });
  }

  onJoin(client: Client, options: any) {
    const player = new PlayerState();
    player.id = client.sessionId;
    player.name = (options.playerName || `Operator_${client.sessionId.substring(0, 4)}`).trim().substring(0, 16);
    player.characterId = options.characterId || CharacterId.SCOUT;

    if (this.state.players.size === 0) {
      player.isHost = true;
      this.state.hostId = client.sessionId;
    }

    // Team assignment
    let alphaCount = 0;
    let bravoCount = 0;
    this.state.players.forEach((p) => {
      if (p.team === 'alpha') alphaCount++;
      if (p.team === 'bravo') bravoCount++;
    });
    player.team = alphaCount <= bravoCount ? 'alpha' : 'bravo';

    // Initial loadout: Tactical pistol with finite reserve ammo
    const sidearmDef = WEAPON_REGISTRY[WeaponId.SIDEARM];
    player.primaryWeapon = '';
    player.secondaryWeapon = sidearmDef.id;
    player.currentWeapon = sidearmDef.id;
    player.ammo = sidearmDef.magazineSize;
    player.reserveAmmo = sidearmDef.defaultReserveAmmo;
    player.loadoutAmmo[sidearmDef.id] = { ammo: player.ammo, reserveAmmo: player.reserveAmmo };
    player.credits = 800; // Starting money

    this.spawnPlayer(player);
    this.state.players.set(client.sessionId, player);

    console.log(`[PulsefireRoom ${this.state.roomCode}] Operator joined: ${player.name} (${player.team})`);
  }

  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    this.state.players.delete(client.sessionId);

    // Handle bomb carrier disconnect
    if (this.state.gameMode === GameModeId.TACTICAL && this.state.matchStatus === 'in_progress') {
      if (this.state.plantingPlayerId === player.id) {
        this.state.plantingPlayerId = '';
        this.state.plantProgress = 0;
        this.plantingSiteId = '';
        this.plantStartPos = null;
      }
      if (this.state.defusingPlayerId === player.id) {
        this.state.defusingPlayerId = '';
        this.state.defuseProgress = 0;
        this.defuseStartPos = null;
      }
      if (this.state.bombState === 'carried' && this.state.bombCarrierId === player.id) {
        const nextAttacker: PlayerState[] = [];
        this.state.players.forEach((p) => {
          if (!p.isDead && p.team === this.state.attackerTeam) nextAttacker.push(p);
        });
        if (nextAttacker.length > 0) {
          const chosen = nextAttacker[0];
          this.state.bombCarrierId = chosen.id;
          this.broadcast(ProtocolMessage.BOMB_EVENT, {
            type: 'assigned',
            playerId: chosen.id,
            playerName: chosen.name,
            attackerTeam: this.state.attackerTeam,
          });
        } else {
          this.state.bombState = 'dropped';
          this.state.bombCarrierId = '';
          this.state.bombX = player.x;
          this.state.bombY = 0;
          this.state.bombZ = player.z;
          this.broadcast(ProtocolMessage.BOMB_EVENT, {
            type: 'dropped',
            x: player.x,
            y: 0,
            z: player.z,
          });
        }
      }
    }

    // Host migration
    if (player.isHost && this.state.players.size > 0) {
      let nextHostId = '';
      let nextHost: PlayerState | null = null;
      this.state.players.forEach((p, id) => {
        if (!nextHost) {
          nextHostId = id;
          nextHost = p;
        }
      });
      if (nextHost) {
        (nextHost as PlayerState).isHost = true;
        this.state.hostId = nextHostId;
      }
    }

    if (this.state.matchStatus === 'starting' && this.state.players.size < 1) {
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
      }
      this.state.matchStatus = 'waiting';
      this.state.countdownSeconds = 0;
    }

    if (this.state.matchStatus === 'in_progress' && this.state.players.size < 1) {
      this.endMatch();
    }
  }

  // Authoritative simulation loop
  private onSimulationTick(deltaTimeMs: number) {
    const dt = deltaTimeMs / 1000;
    const now = Date.now();

    if (this.state.matchStatus === 'starting') return;

    const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.DEADLOCK];
    const gravity = mapDef.gravity;

    // 1. Update Players
    this.state.players.forEach((player) => {
      // Ability cooldown ticking
      if (player.abilityReadyTime > now) {
        player.abilityCooldownSeconds = Math.max(0, Math.ceil((player.abilityReadyTime - now) / 1000));
      } else {
        player.abilityCooldownSeconds = 0;
      }

      if (player.isDead) return;

      // Reloading check
      if (player.isReloading && now >= player.reloadEndTime) {
        const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId];
        if (weapon) {
          const needed = weapon.magazineSize - player.ammo;
          const transfer = Math.min(needed, player.reserveAmmo);
          player.ammo += transfer;
          player.reserveAmmo -= transfer;

          if (player.loadoutAmmo[weapon.id]) {
            player.loadoutAmmo[weapon.id].ammo = player.ammo;
            player.loadoutAmmo[weapon.id].reserveAmmo = player.reserveAmmo;
          }
        }
        player.isReloading = false;
      }

      // Input timeout deceleration (respect active dash)
      if (now < player.dashEndTime) {
        player.vx = player.dashVx;
        player.vz = player.dashVz;
      } else if (now - player.lastInputTime > 250) {
        player.vx = 0;
        player.vz = 0;
      }

      // Gravity
      if (!player.isGrounded) {
        player.vy -= gravity * dt;
      }

      // Integrate position
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.z += player.vz * dt;

      // Vertical ground resolution (Floor + Walkable Obstacles / Platforms)
      const groundY = this.physics.getGroundHeight(player, 0.35);
      if (player.y <= groundY) {
        player.y = groundY;
        player.vy = 0;
        player.isGrounded = true;
      } else {
        player.isGrounded = false;
      }

      // Obstacle collision resolution (Static obstacles + Dynamic Barriers)
      const resolved = this.physics.resolveObstacleCollision(player, 0.35, this.state.barriers as any);
      player.x = resolved.x;
      player.z = resolved.z;

      // Boundary clamping
      const clamped = this.physics.clampPosition(player);
      player.x = clamped.x;
      player.z = clamped.z;
    });

    // 1.5 Update Bomb Carrier Sync, Pickup, Planting & Defusing
    if (this.state.gameMode === GameModeId.TACTICAL && this.state.matchStatus === 'in_progress') {
      if (this.state.bombState === 'carried' && this.state.bombCarrierId) {
        const carrier = this.state.players.get(this.state.bombCarrierId);
        if (carrier) {
          this.state.bombX = carrier.x;
          this.state.bombY = carrier.y;
          this.state.bombZ = carrier.z;
        }
      } else if (this.state.bombState === 'dropped') {
        this.state.players.forEach((p) => {
          if (this.state.bombState !== 'dropped') return;
          if (!p.isDead && p.team === this.state.attackerTeam) {
            if (Math.hypot(p.x - this.state.bombX, p.z - this.state.bombZ) <= 2.2) {
              this.state.bombState = 'carried';
              this.state.bombCarrierId = p.id;
              this.broadcast(ProtocolMessage.BOMB_EVENT, {
                type: 'picked_up',
                playerId: p.id,
                playerName: p.name,
                attackerTeam: this.state.attackerTeam,
              });
            }
          }
        });
      }

      // Advance Bomb Plant
      if (this.state.plantingPlayerId && this.state.roundPhase === 'combat_phase') {
        const planter = this.state.players.get(this.state.plantingPlayerId);
        const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.DEADLOCK];
        const site = (mapDef.bombSites || []).find((s) => s.id === this.plantingSiteId);
        const movedTooFar =
          !planter ||
          !this.plantStartPos ||
          Math.hypot(planter.x - this.plantStartPos.x, planter.z - this.plantStartPos.z) > 1.5;

        if (!planter || planter.isDead || !site || movedTooFar || this.state.bombCarrierId !== planter.id) {
          this.state.plantingPlayerId = '';
          this.state.plantProgress = 0;
          this.plantingSiteId = '';
          this.plantStartPos = null;
        } else {
          this.state.plantProgress = Math.min(1, this.state.plantProgress + dt / 3.2);
          if (this.state.plantProgress >= 1) {
            this.completeBombPlant(planter, site.id);
          }
        }
      }

      // Advance Bomb Defuse
      if (this.state.defusingPlayerId && this.state.bombState === 'planted') {
        const defuser = this.state.players.get(this.state.defusingPlayerId);
        const movedTooFar =
          !defuser ||
          !this.defuseStartPos ||
          Math.hypot(defuser.x - this.defuseStartPos.x, defuser.z - this.defuseStartPos.z) > 1.5;
        const tooFarFromBomb =
          !defuser || Math.hypot(defuser.x - this.state.bombX, defuser.z - this.state.bombZ) > 3.2;

        if (!defuser || defuser.isDead || movedTooFar || tooFarFromBomb) {
          this.state.defusingPlayerId = '';
          this.state.defuseProgress = 0;
          this.defuseStartPos = null;
        } else {
          this.state.defuseProgress = Math.min(1, this.state.defuseProgress + dt / 5.0);
          if (this.state.defuseProgress >= 1) {
            this.completeBombDefuse(defuser);
          }
        }
      }
    }

    // 2. Active Ability Zones (Medic Recovery Field)
    for (let i = this.state.recoveryFields.length - 1; i >= 0; i--) {
      const field = this.state.recoveryFields[i];
      if (!field || now >= field.expiresAt) {
        this.state.recoveryFields.splice(i, 1);
        continue;
      }

      // Heal nearby teammates (20 HP per second)
      this.state.players.forEach((p) => {
        if (!p.isDead && p.team === field.ownerTeam) {
          const dist = Math.hypot(p.x - field.x, p.z - field.z);
          if (dist <= field.radius) {
            p.health = Math.min(p.maxHealth, p.health + 20 * dt);
          }
        }
      });
    }

    // 3. Clean expired Barriers & Smokes
    for (let i = this.state.barriers.length - 1; i >= 0; i--) {
      const b = this.state.barriers[i];
      if (!b || b.health <= 0 || now >= b.expiresAt) {
        this.state.barriers.splice(i, 1);
      }
    }
    for (let i = this.state.smokes.length - 1; i >= 0; i--) {
      const s = this.state.smokes[i];
      if (!s || now >= s.expiresAt) {
        this.state.smokes.splice(i, 1);
      }
    }

    // 4. Update Projectiles
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const proj = this.state.projectiles[i];
      if (!proj) continue;

      proj.vy -= 9.8 * dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.z += proj.vz * dt;

      let exploded = false;
      if (proj.y <= 0.2) exploded = true;

      if (!exploded) {
        const ray = {
          origin: { x: proj.x - proj.vx * dt, y: proj.y - proj.vy * dt, z: proj.z - proj.vz * dt },
          direction: { x: proj.vx, y: proj.vy, z: proj.vz },
          maxDistance: Math.hypot(proj.vx, proj.vy, proj.vz) * dt,
        };
        const obsHit = this.physics.checkObstacleCollision(ray, this.state.barriers as any);
        if (obsHit) exploded = true;
      }

      if (!exploded) {
        this.state.players.forEach((p) => {
          if (p.id === proj.ownerId || p.isDead) return;
          const distSq = (p.x - proj.x) ** 2 + (p.y + 0.9 - proj.y) ** 2 + (p.z - proj.z) ** 2;
          if (distSq < (0.6 + proj.radius) ** 2) exploded = true;
        });
      }

      if (now - proj.createdAt > 5000) exploded = true;

      if (exploded) {
        this.detonateProjectile(proj);
        this.state.projectiles.splice(i, 1);
      }
    }

    // 5. Update Thrown Grenades (Gravity, Bounces, Timed Detonation)
    for (let i = this.state.grenades.length - 1; i >= 0; i--) {
      const g = this.state.grenades[i];
      if (!g) continue;

      const prevX = g.x;
      const prevY = g.y;
      const prevZ = g.z;

      g.vy -= 22 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;

      // Floor bounce
      if (g.y <= 0.14) {
        g.y = 0.14;
        if (Math.abs(g.vy) > 1.5) {
          g.vy = -g.vy * 0.42;
        } else {
          g.vy = 0;
        }
        g.vx *= 0.74;
        g.vz *= 0.74;
      }

      // Wall/obstacle bounce
      const stepDist = Math.hypot(g.x - prevX, g.y - prevY, g.z - prevZ);
      if (stepDist > 0.001) {
        const hit = this.physics.checkObstacleCollision(
          {
            origin: { x: prevX, y: prevY, z: prevZ },
            direction: { x: (g.x - prevX) / stepDist, y: (g.y - prevY) / stepDist, z: (g.z - prevZ) / stepDist },
            maxDistance: stepDist + 0.15,
          },
          this.state.barriers as any
        );
        if (hit) {
          g.x = prevX;
          g.y = prevY;
          g.z = prevZ;
          g.vx = -g.vx * 0.48;
          g.vz = -g.vz * 0.48;
          g.vy *= 0.65;
        }
      }

      if (now >= g.fuseAt) {
        this.detonateGrenade(g);
        this.state.grenades.splice(i, 1);
      }
    }
  }

  private hasLineOfSight(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.05) return true;
    const hit = this.physics.checkObstacleCollision(
      { origin: a, direction: { x: dx / dist, y: dy / dist, z: dz / dist }, maxDistance: dist },
      this.state.barriers as any
    );
    return !hit;
  }

  private detonateGrenade(g: GrenadeState) {
    const pos = { x: g.x, y: g.y, z: g.z };
    this.broadcast(ProtocolMessage.GRENADE_DETONATED, {
      id: g.id,
      grenadeId: g.grenadeId,
      position: pos,
      ownerId: g.ownerId,
    });

    const owner = this.state.players.get(g.ownerId);

    if (g.grenadeId === 'frag') {
      const gDef = GRENADE_REGISTRY.frag;
      this.state.players.forEach((p) => {
        if (p.isDead) return;
        if (!this.state.friendlyFire && owner && owner.team !== 'none' && p.team === owner.team && p.id !== g.ownerId) {
          return;
        }
        const targetPos = { x: p.x, y: p.y + 1.0, z: p.z };
        const dist = Math.hypot(targetPos.x - pos.x, targetPos.y - pos.y, targetPos.z - pos.z);
        if (dist <= gDef.blastRadius && this.hasLineOfSight(pos, targetPos)) {
          const falloff = Math.max(0.2, 1 - dist / gDef.blastRadius);
          const dmg = Math.round(gDef.maxDamage * falloff);
          if (owner) {
            const fallbackWep = WEAPON_REGISTRY[WeaponId.HEAVY_LAUNCHER];
            this.applyDamage(owner, p, fallbackWep, false, pos, dmg);
          }
        }
      });
    } else if (g.grenadeId === 'flash') {
      const gDef = GRENADE_REGISTRY.flash;
      this.state.players.forEach((p) => {
        if (p.isDead) return;
        const eyePos = { x: p.x, y: p.y + 1.45, z: p.z };
        const dx = pos.x - eyePos.x;
        const dy = pos.y - eyePos.y;
        const dz = pos.z - eyePos.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > gDef.blastRadius || !this.hasLineOfSight(eyePos, pos)) return;

        // Check facing dot product
        const cosYaw = Math.cos(p.yaw);
        const sinYaw = Math.sin(p.yaw);
        const cosPitch = Math.cos(p.pitch);
        const sinPitch = Math.sin(p.pitch);
        const lookX = -sinYaw * cosPitch;
        const lookY = sinPitch;
        const lookZ = -cosYaw * cosPitch;
        const dot = (lookX * dx + lookY * dy + lookZ * dz) / Math.max(0.001, dist);

        const distFactor = Math.max(0.25, 1 - dist / gDef.blastRadius);
        const intensity = dot > 0.2 ? Math.min(1, distFactor * 1.15) : Math.max(0.15, distFactor * 0.35);
        const duration = Number((gDef.duration * intensity).toFixed(2));

        const targetClient = this.clients.find((c) => c.sessionId === p.id);
        if (targetClient) {
          targetClient.send(ProtocolMessage.PLAYER_FLASHED, { intensity, duration });
        }
      });
    } else if (g.grenadeId === 'smoke') {
      const gDef = GRENADE_REGISTRY.smoke;
      const smoke = new SmokeState();
      smoke.id = `smk_${this.nextEntityId++}`;
      smoke.ownerId = g.ownerId;
      smoke.x = pos.x;
      smoke.y = Math.max(0.5, pos.y);
      smoke.z = pos.z;
      smoke.radius = gDef.blastRadius;
      smoke.expiresAt = Date.now() + gDef.duration * 1000;
      this.state.smokes.push(smoke);
    }
  }

  private detonateProjectile(proj: ProjectileState) {
    const owner = this.state.players.get(proj.ownerId);
    const radius = proj.blastRadius || 4.5;
    const maxDamage = proj.splashDamage || proj.damage;

    this.broadcast(ProtocolMessage.PROJECTILE_EXPLODED, {
      id: proj.id,
      weaponId: proj.weaponId,
      position: { x: proj.x, y: proj.y, z: proj.z },
      radius,
    });

    this.state.players.forEach((player) => {
      if (player.isDead) return;
      if (!this.state.friendlyFire && owner && owner.team !== 'none' && player.team === owner.team && player.id !== proj.ownerId) return;

      const dist = Math.hypot(player.x - proj.x, (player.y + 0.9) - proj.y, player.z - proj.z);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius);
        const damage = Math.round(maxDamage * Math.max(0.25, falloff));
        if (owner) {
          const weaponDef = WEAPON_REGISTRY[proj.weaponId as WeaponId];
          this.applyDamage(owner, player, weaponDef, false, { x: proj.x, y: proj.y, z: proj.z }, damage);
        }
      }
    });
  }

  // Authoritative damage application with Armor absorption
  private applyDamage(
    attacker: PlayerState,
    victim: PlayerState,
    weapon: WeaponDef,
    isHeadshot: boolean,
    hitPoint?: { x: number; y: number; z: number },
    overrideDamage?: number
  ) {
    if (victim.isDead || this.state.matchStatus !== 'in_progress') return;

    let rawDamage = overrideDamage !== undefined
      ? overrideDamage
      : isHeadshot ? Math.round(weapon.damage * weapon.headshotMultiplier) : weapon.damage;

    let finalHealthDamage = rawDamage;

    // Armor absorption calculation
    if (victim.armor > 0) {
      const absorptionPct = victim.armor > 25 ? 0.66 : 0.50; // Heavy vs Light
      const absorbed = Math.round(rawDamage * absorptionPct);
      const armorDeduction = Math.min(victim.armor, absorbed);

      victim.armor -= armorDeduction;
      finalHealthDamage = rawDamage - armorDeduction;
    }

    victim.health = Math.max(0, victim.health - finalHealthDamage);
    const isFatal = victim.health <= 0;

    // Send hit notification to attacker
    const attackerClient = this.clients.find(c => c.sessionId === attacker.id);
    if (attackerClient) {
      attackerClient.send(ProtocolMessage.HIT_NOTIFICATION, {
        targetId: victim.id,
        targetName: victim.name,
        damage: rawDamage,
        isHeadshot,
        isFatal,
        newHealth: victim.health,
      });
    }

    // Send damage received to victim
    const victimClient = this.clients.find(c => c.sessionId === victim.id);
    if (victimClient) {
      victimClient.send(ProtocolMessage.DAMAGE_RECEIVED, {
        attackerId: attacker.id,
        attackerName: attacker.name,
        damage: rawDamage,
        isHeadshot,
        newHealth: victim.health,
        newArmor: victim.armor,
        attackerPosition: { x: attacker.x, y: attacker.y, z: attacker.z },
      });
    }

    if (isFatal) {
      this.handlePlayerDeath(attacker, victim, weapon.id, isHeadshot);
    }
  }

  private handlePlayerDeath(attacker: PlayerState, victim: PlayerState, weaponId: string, isHeadshot: boolean) {
    victim.isDead = true;
    victim.deaths += 1;
    victim.isReloading = false; // Stop reload on death

    if (attacker.id !== victim.id) {
      attacker.kills += 1;
      attacker.score += isHeadshot ? 150 : 100;
      attacker.credits += 300; // $300 kill reward
    }

    this.broadcast(ProtocolMessage.KILL_FEED, {
      id: `kill_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      killerId: attacker.id,
      killerName: attacker.name,
      killerTeam: attacker.team,
      victimId: victim.id,
      victimName: victim.name,
      victimTeam: victim.team,
      weaponId,
      isHeadshot,
      timestamp: Date.now(),
    });

    // Handle bomb drop & cancel plant/defuse on death
    if (this.state.gameMode === GameModeId.TACTICAL) {
      if (this.state.plantingPlayerId === victim.id) {
        this.state.plantingPlayerId = '';
        this.state.plantProgress = 0;
        this.plantingSiteId = '';
        this.plantStartPos = null;
      }
      if (this.state.defusingPlayerId === victim.id) {
        this.state.defusingPlayerId = '';
        this.state.defuseProgress = 0;
        this.defuseStartPos = null;
      }
      if (this.state.bombState === 'carried' && this.state.bombCarrierId === victim.id) {
        this.state.bombState = 'dropped';
        this.state.bombCarrierId = '';
        this.state.bombX = victim.x;
        this.state.bombY = 0;
        this.state.bombZ = victim.z;
        this.broadcast(ProtocolMessage.BOMB_EVENT, {
          type: 'dropped',
          playerId: victim.id,
          playerName: victim.name,
          x: victim.x,
          y: 0,
          z: victim.z,
        });
      }
    }

    // Check round victory in Tactical mode
    if (this.state.gameMode === GameModeId.TACTICAL) {
      this.checkTacticalRoundElimination();
    }
  }

  private triggerReload(player: PlayerState, weapon: WeaponDef) {
    if (player.isReloading || player.reserveAmmo <= 0) return;
    player.isReloading = true;
    player.reloadEndTime = Date.now() + (weapon.reloadTime * 1000);
  }

  private spawnPlayer(player: PlayerState) {
    const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.DEADLOCK];
    // In Tactical Bomb Defusal, Attackers always spawn on 'alpha' side and Defenders on 'bravo' side
    let spawnTeam = player.team;
    if (this.state.gameMode === GameModeId.TACTICAL) {
      spawnTeam = player.team === this.state.attackerTeam ? 'alpha' : 'bravo';
    }
    const teamSpawns = mapDef.spawnPoints.filter(sp => sp.team === spawnTeam);
    const candidateSpawns = teamSpawns.length > 0 ? teamSpawns : mapDef.spawnPoints;
    const spawn = candidateSpawns[Math.floor(Math.random() * candidateSpawns.length)] || { x: 0, y: 0, z: 0, yaw: 0 };

    player.x = spawn.x + (Math.random() - 0.5) * 1.5;
    player.y = spawn.y;
    player.z = spawn.z + (Math.random() - 0.5) * 1.5;
    player.vx = 0;
    player.vy = 0;
    player.vz = 0;
    player.yaw = spawn.yaw;
    player.pitch = 0;
    player.health = player.maxHealth;
    player.isDead = false;
    player.isGrounded = true;
    player.isCrouching = false;
    player.isReloading = false;

    // Reset current weapon magazine
    const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];
    player.ammo = weapon.magazineSize;
    if (player.loadoutAmmo[weapon.id]) {
      player.loadoutAmmo[weapon.id].ammo = player.ammo;
    }
  }

  private checkAllReady() {
    if (this.state.matchStatus !== 'waiting') return;
    if (this.state.players.size < 1) return;

    let allReady = true;
    this.state.players.forEach((p) => {
      if (!p.isReady) allReady = false;
    });

    if (allReady && this.state.players.size >= 2) {
      this.startMatchCountdown();
    }
  }

  private startMatchCountdown() {
    this.state.matchStatus = 'starting';
    this.state.countdownSeconds = 3;

    if (this.countdownInterval) clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => {
      this.state.countdownSeconds--;
      this.broadcast(ProtocolMessage.MATCH_COUNTDOWN, { secondsRemaining: this.state.countdownSeconds });

      if (this.state.countdownSeconds <= 0) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
        this.beginMatch();
      }
    }, 1000);
  }

  private beginMatch() {
    this.state.matchStatus = 'in_progress';
    this.state.currentRound = 1;
    this.state.alphaRoundsWon = 0;
    this.state.bravoRoundsWon = 0;
    this.state.alphaScore = 0;
    this.state.bravoScore = 0;

    // Reset player economies & initial loadout
    this.state.players.forEach((p) => {
      p.kills = 0;
      p.deaths = 0;
      p.score = 0;
      p.armor = 0;
      p.credits = 800; // Starting money
      p.fragGrenades = 0;
      p.flashGrenades = 0;
      p.smokeGrenades = 0;
      p.primaryWeapon = '';
      p.secondaryWeapon = WeaponId.SIDEARM;
      p.currentWeapon = WeaponId.SIDEARM;
      const sidearm = WEAPON_REGISTRY[WeaponId.SIDEARM];
      p.ammo = sidearm.magazineSize;
      p.reserveAmmo = sidearm.defaultReserveAmmo;
      p.loadoutAmmo = {
        [sidearm.id]: { ammo: p.ammo, reserveAmmo: p.reserveAmmo }
      };
    });

    if (this.state.gameMode === GameModeId.TACTICAL) {
      this.state.isHalftime = false;
      this.state.attackerTeam = 'alpha';
      this.state.defenderTeam = 'bravo';
      // Solo player rule: if only 1 player in match, ensure their team is Attackers so they always get the bomb
      if (this.state.players.size === 1) {
        this.state.players.forEach((p) => {
          this.state.attackerTeam = p.team === 'bravo' ? 'bravo' : 'alpha';
          this.state.defenderTeam = this.state.attackerTeam === 'alpha' ? 'bravo' : 'alpha';
        });
      }
      this.startTacticalBuyPhase();
    } else {
      // Continuous FFA/TDM
      this.state.players.forEach(p => this.spawnPlayer(p));
      this.startContinuousMatchTimer();
    }
  }

  // Tactical Round Lifecycle
  private startTacticalBuyPhase() {
    this.state.roundPhase = 'buy_phase';
    this.state.phaseTimeRemaining = 30; // 30s buy timer

    // Clear active barriers, smokes, recovery fields & grenades from previous round
    this.state.barriers.clear();
    this.state.smokes.clear();
    this.state.recoveryFields.clear();
    this.state.grenades.clear();

    // Respawn all players at team spawns
    this.state.players.forEach((p) => {
      if (p.isDead) {
        // Eliminated players lose primary weapon, body armor & grenades
        p.primaryWeapon = '';
        p.armor = 0;
        p.fragGrenades = 0;
        p.flashGrenades = 0;
        p.smokeGrenades = 0;
        p.currentWeapon = p.secondaryWeapon || WeaponId.SIDEARM;
      }
      // Surviving players retain their primary weapon, secondary weapon, and remaining armor!
      p.health = p.maxHealth;
      p.isDead = false;
      const wep = WEAPON_REGISTRY[p.currentWeapon as WeaponId] || WEAPON_REGISTRY[WeaponId.SIDEARM];
      p.ammo = wep.magazineSize;
      if (p.loadoutAmmo[wep.id]) {
        p.loadoutAmmo[wep.id].ammo = p.ammo;
      }
      this.spawnPlayer(p);
    });

    this.assignBombToAttacker();

    this.broadcast(ProtocolMessage.ROUND_PHASE_CHANGE, {
      phase: 'buy_phase',
      currentRound: this.state.currentRound,
      alphaRoundsWon: this.state.alphaRoundsWon,
      bravoRoundsWon: this.state.bravoRoundsWon,
      timeRemaining: 30,
    });

    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.roundTimerInterval = setInterval(() => {
      this.state.phaseTimeRemaining--;
      if (this.state.phaseTimeRemaining <= 0) {
        clearInterval(this.roundTimerInterval);
        this.startTacticalCombatPhase();
      }
    }, 1000);
  }

  private startTacticalCombatPhase() {
    this.state.roundPhase = 'combat_phase';
    this.state.phaseTimeRemaining = 100; // 100s combat timer

    this.broadcast(ProtocolMessage.ROUND_PHASE_CHANGE, {
      phase: 'combat_phase',
      currentRound: this.state.currentRound,
      alphaRoundsWon: this.state.alphaRoundsWon,
      bravoRoundsWon: this.state.bravoRoundsWon,
      timeRemaining: 100,
    });

    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.roundTimerInterval = setInterval(() => {
      this.state.phaseTimeRemaining--;
      if (this.state.phaseTimeRemaining <= 0) {
        clearInterval(this.roundTimerInterval);
        // Time expired without plant: Defending team wins
        const defTeam = (this.state.defenderTeam === 'alpha' ? 'alpha' : 'bravo') as 'alpha' | 'bravo';
        this.endTacticalRound(defTeam, 'Time Expired - Defenders Secured Sector');
      }
    }, 1000);
  }

  private assignBombToAttacker() {
    this.state.bombSite = '';
    this.state.bombTimeRemaining = 0;
    this.state.plantProgress = 0;
    this.state.defuseProgress = 0;
    this.state.plantingPlayerId = '';
    this.state.defusingPlayerId = '';
    this.plantStartPos = null;
    this.plantingSiteId = '';
    this.defuseStartPos = null;

    const candidates: PlayerState[] = [];
    this.state.players.forEach((p) => {
      if (!p.isDead && p.team === this.state.attackerTeam) {
        candidates.push(p);
      }
    });

    if (candidates.length === 0 && this.state.players.size === 1) {
      // Solo player fallback: assign solo player to attackerTeam
      this.state.players.forEach((p) => {
        this.state.attackerTeam = p.team === 'bravo' ? 'bravo' : 'alpha';
        this.state.defenderTeam = this.state.attackerTeam === 'alpha' ? 'bravo' : 'alpha';
        candidates.push(p);
      });
    }

    if (candidates.length > 0) {
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      this.state.bombState = 'carried';
      this.state.bombCarrierId = chosen.id;
      this.state.bombX = chosen.x;
      this.state.bombY = chosen.y;
      this.state.bombZ = chosen.z;
      this.broadcast(ProtocolMessage.BOMB_EVENT, {
        type: 'assigned',
        playerId: chosen.id,
        playerName: chosen.name,
        attackerTeam: this.state.attackerTeam,
      });
    } else {
      this.state.bombState = 'none';
      this.state.bombCarrierId = '';
    }
  }

  private completeBombPlant(planter: PlayerState, siteId: 'A' | 'B') {
    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.state.bombState = 'planted';
    this.state.roundPhase = 'bomb_planted';
    this.state.bombCarrierId = '';
    this.state.plantingPlayerId = '';
    this.state.plantProgress = 0;
    this.plantingSiteId = '';
    this.plantStartPos = null;
    this.state.bombSite = siteId;
    this.state.bombX = planter.x;
    this.state.bombY = 0;
    this.state.bombZ = planter.z;
    this.state.bombTimeRemaining = 40;
    this.state.phaseTimeRemaining = 40;
    planter.credits = Math.min(9000, planter.credits + 300);

    this.broadcast(ProtocolMessage.BOMB_EVENT, {
      type: 'planted',
      playerId: planter.id,
      playerName: planter.name,
      site: siteId,
      x: planter.x,
      y: 0,
      z: planter.z,
    });

    this.roundTimerInterval = setInterval(() => {
      if (this.state.bombState !== 'planted') {
        clearInterval(this.roundTimerInterval);
        return;
      }
      this.state.bombTimeRemaining--;
      this.state.phaseTimeRemaining = this.state.bombTimeRemaining;
      if (this.state.bombTimeRemaining <= 0) {
        clearInterval(this.roundTimerInterval);
        this.state.bombState = 'exploded';
        this.state.roundPhase = 'bomb_exploded';
        this.broadcast(ProtocolMessage.BOMB_EVENT, {
          type: 'exploded',
          site: siteId,
          x: this.state.bombX,
          y: 0,
          z: this.state.bombZ,
        });
        const atkTeam = (this.state.attackerTeam === 'alpha' ? 'alpha' : 'bravo') as 'alpha' | 'bravo';
        this.endTacticalRound(atkTeam, `Bomb Detonated at Site ${siteId} - Attackers Win`);
      }
    }, 1000);
  }

  private completeBombDefuse(defuser: PlayerState) {
    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.state.bombState = 'defused';
    this.state.roundPhase = 'bomb_defused';
    this.state.defusingPlayerId = '';
    this.state.defuseProgress = 0;
    this.defuseStartPos = null;
    defuser.credits = Math.min(9000, defuser.credits + 300);

    this.broadcast(ProtocolMessage.BOMB_EVENT, {
      type: 'defused',
      playerId: defuser.id,
      playerName: defuser.name,
      site: (this.state.bombSite as 'A' | 'B') || 'A',
    });

    const defTeam = (this.state.defenderTeam === 'alpha' ? 'alpha' : 'bravo') as 'alpha' | 'bravo';
    this.endTacticalRound(defTeam, 'Bomb Defused - Defenders Win');
  }

  private checkTacticalRoundElimination() {
    let alphaAlive = 0;
    let bravoAlive = 0;

    this.state.players.forEach((p) => {
      if (!p.isDead) {
        if (p.team === 'alpha') alphaAlive++;
        if (p.team === 'bravo') bravoAlive++;
      }
    });

    const atkAlive = this.state.attackerTeam === 'alpha' ? alphaAlive : bravoAlive;
    const defAlive = this.state.defenderTeam === 'alpha' ? alphaAlive : bravoAlive;
    const atkTeam = (this.state.attackerTeam === 'alpha' ? 'alpha' : 'bravo') as 'alpha' | 'bravo';
    const defTeam = (this.state.defenderTeam === 'alpha' ? 'alpha' : 'bravo') as 'alpha' | 'bravo';

    if (this.state.bombState === 'planted') {
      // After plant, attackers win only if all defenders are eliminated; defenders must defuse even if attackers die
      if (defAlive === 0 && atkAlive >= 0 && (alphaAlive > 0 || bravoAlive > 0)) {
        this.endTacticalRound(atkTeam, 'Attackers Eliminated All Defenders');
      }
      return;
    }

    if (atkAlive === 0 && defAlive > 0) {
      this.endTacticalRound(defTeam, 'Defenders Eliminated Attacking Squad');
    } else if (defAlive === 0 && atkAlive > 0) {
      this.endTacticalRound(atkTeam, 'Attackers Eliminated Defending Squad');
    }
  }

  private endTacticalRound(winningTeam: 'alpha' | 'bravo', reason: string) {
    if (
      this.state.roundPhase === 'round_end' ||
      this.state.roundPhase === 'halftime' ||
      this.state.roundPhase === 'match_ended'
    ) {
      return; // Prevent duplicate round end
    }
    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.state.roundPhase = 'round_end';
    this.state.phaseTimeRemaining = 6;
    this.state.plantingPlayerId = '';
    this.state.defusingPlayerId = '';
    this.state.plantProgress = 0;
    this.state.defuseProgress = 0;

    if (winningTeam === 'alpha') {
      this.state.alphaRoundsWon += 1;
      this.state.alphaScore += 1;
    } else {
      this.state.bravoRoundsWon += 1;
      this.state.bravoScore += 1;
    }

    // Economy Distribution
    this.state.players.forEach((p) => {
      if (p.team === winningTeam) {
        p.credits += 3250; // Win bonus
      } else {
        p.credits += 1900; // Loss compensation
      }
      p.credits = Math.min(9000, p.credits);
    });

    this.broadcast(ProtocolMessage.ROUND_ENDED, {
      winningTeam,
      reason,
      alphaRoundsWon: this.state.alphaRoundsWon,
      bravoRoundsWon: this.state.bravoRoundsWon,
      currentRound: this.state.currentRound,
    });

    // Check Match Victory
    if (this.state.alphaRoundsWon >= this.state.roundsToWin) {
      this.state.winningTeam = 'alpha';
      this.state.winnerName = 'Alpha Squad';
      this.endMatch();
      return;
    }
    if (this.state.bravoRoundsWon >= this.state.roundsToWin) {
      this.state.winningTeam = 'bravo';
      this.state.winnerName = 'Bravo Vanguard';
      this.endMatch();
      return;
    }

    // Check Halftime Side Switching
    const modeDef = GAME_MODE_REGISTRY[this.state.gameMode as GameModeId];
    const halftimeRound = modeDef?.halftimeRound || 6;
    const roundsPlayed = this.state.alphaRoundsWon + this.state.bravoRoundsWon;

    if (roundsPlayed === halftimeRound) {
      setTimeout(() => {
        if (this.state.matchStatus !== 'in_progress') return;
        this.state.isHalftime = true;
        this.state.roundPhase = 'halftime';
        this.state.phaseTimeRemaining = 5;

        // Swap Attackers <-> Defenders
        const prevAtk = this.state.attackerTeam;
        this.state.attackerTeam = this.state.defenderTeam;
        this.state.defenderTeam = prevAtk;

        // Reset economy and gear for second half
        const sidearm = WEAPON_REGISTRY[WeaponId.SIDEARM];
        this.state.players.forEach((p) => {
          p.credits = 800;
          p.armor = 0;
          p.primaryWeapon = '';
          p.fragGrenades = 0;
          p.flashGrenades = 0;
          p.smokeGrenades = 0;
          p.currentWeapon = sidearm.id;
          p.ammo = sidearm.magazineSize;
          p.reserveAmmo = sidearm.defaultReserveAmmo;
          p.loadoutAmmo = { [sidearm.id]: { ammo: p.ammo, reserveAmmo: p.reserveAmmo } };
        });

        this.broadcast(ProtocolMessage.BOMB_EVENT, {
          type: 'halftime',
          attackerTeam: this.state.attackerTeam,
          defenderTeam: this.state.defenderTeam,
        });

        setTimeout(() => {
          if (this.state.matchStatus === 'in_progress') {
            this.state.isHalftime = false;
            this.state.currentRound += 1;
            this.startTacticalBuyPhase();
          }
        }, 5000);
      }, 4500);
      return;
    }

    // Advance to next round after 6 seconds
    setTimeout(() => {
      if (this.state.matchStatus === 'in_progress') {
        this.state.currentRound += 1;
        this.startTacticalBuyPhase();
      }
    }, 6000);
  }

  private startContinuousMatchTimer() {
    this.state.matchTimeRemaining = this.state.matchDuration;
    if (this.matchInterval) clearInterval(this.matchInterval);
    this.matchInterval = setInterval(() => {
      this.state.matchTimeRemaining--;
      if (this.state.matchTimeRemaining <= 0) {
        clearInterval(this.matchInterval);
        this.endMatch();
      }
    }, 1000);
  }

  private endMatch() {
    if (this.matchInterval) clearInterval(this.matchInterval);
    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    this.state.matchStatus = 'ended';
    this.state.roundPhase = 'match_ended';

    this.broadcast(ProtocolMessage.MATCH_ENDED, {
      winnerId: this.state.winnerId,
      winnerName: this.state.winnerName,
      winningTeam: this.state.winningTeam,
      gameMode: this.state.gameMode,
      alphaScore: this.state.alphaScore,
      bravoScore: this.state.bravoScore,
    });

    setTimeout(() => {
      if (this.state.matchStatus === 'ended') {
        this.state.matchStatus = 'waiting';
        this.state.roundPhase = 'waiting';
        this.state.winnerId = '';
        this.state.winnerName = '';
        this.state.winningTeam = '';
        this.state.players.forEach(p => p.isReady = false);
      }
    }, 10000);
  }

  private rebalanceTeams() {
    let toggle = false;
    this.state.players.forEach((p) => {
      p.team = toggle ? 'alpha' : 'bravo';
      toggle = !toggle;
    });
  }

  onDispose() {
    if (this.matchInterval) clearInterval(this.matchInterval);
    if (this.roundTimerInterval) clearInterval(this.roundTimerInterval);
    if (this.countdownInterval) clearInterval(this.countdownInterval);
  }
}
