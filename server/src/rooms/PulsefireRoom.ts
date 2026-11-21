import { Room, Client } from 'colyseus';
import { PulsefireState } from '../schema/PulsefireState';
import { PlayerState } from '../schema/PlayerState';
import { ProjectileState } from '../schema/ProjectileState';
import { ServerPhysics } from '../physics/serverPhysics';
import { ProtocolMessage, PlayerInputPayload, PlayerFirePayload, KillFeedItem } from '../../../shared/src/protocol';
import { WEAPON_REGISTRY, WeaponId, WeaponDef } from '../../../shared/src/weapons';
import { MAP_REGISTRY, MapId, SpawnPoint } from '../../../shared/src/maps';
import { GAME_MODE_REGISTRY, GameModeId, GUN_GAME_PROGRESSION } from '../../../shared/src/gameModes';

export class PulsefireRoom extends Room<PulsefireState> {
  maxClients = 20;
  private physics!: ServerPhysics;
  private matchInterval: any;
  private countdownInterval: any;
  private tickRate = 30; // 30Hz authoritative simulation
  private nextProjectileId = 1;

  onCreate(options: any) {
    this.setState(new PulsefireState());

    const roomCode = options.roomCode || Math.random().toString(36).substring(2, 8).toUpperCase();
    this.state.roomCode = roomCode;
    this.state.mapId = options.mapId || MapId.NEON_FACTORY;
    this.state.gameMode = options.gameMode || GameModeId.FFA;
    this.state.isPrivate = options.isPrivate ?? false;
    this.state.maxPlayers = Math.min(20, Math.max(2, options.maxPlayers || 16));
    this.state.scoreLimit = options.scoreLimit || 20;
    this.state.matchDuration = options.matchDuration || 300;
    this.state.friendlyFire = options.friendlyFire ?? false;

    this.physics = new ServerPhysics(this.state.mapId as MapId);

    // Register network RPC message handlers
    this.setupMessageHandlers();

    // Start simulation loop (30 times/sec)
    this.setSimulationInterval((deltaTime) => this.onSimulationTick(deltaTime), 1000 / this.tickRate);

    // Make room search metadata discoverable for public listing
    this.setMetadata({
      roomCode: this.state.roomCode,
      mapId: this.state.mapId,
      gameMode: this.state.gameMode,
      isPrivate: this.state.isPrivate,
      maxPlayers: this.state.maxPlayers,
    });
  }

  private setupMessageHandlers() {
    // 1. Player Input
    this.onMessage(ProtocolMessage.PLAYER_INPUT, (client, data: PlayerInputPayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead || this.state.matchStatus !== 'in_progress') return;
      if (!data || typeof data !== 'object') return;

      player.lastInputSeq = typeof data.seq === 'number' && Number.isFinite(data.seq) ? data.seq : 0;
      player.lastInputTime = Date.now();

      // Validate rotation angles (reject NaN / Infinity)
      if (typeof data.yaw === 'number' && Number.isFinite(data.yaw)) {
        player.yaw = data.yaw;
      }
      if (typeof data.pitch === 'number' && Number.isFinite(data.pitch)) {
        player.pitch = Math.max(-1.55, Math.min(1.55, data.pitch));
      }

      // Authoritative movement validation:
      // Clamp inputs to [-1, 1] to prevent speed hacking or invalid vectors
      const rawForward = typeof data.forward === 'number' && Number.isFinite(data.forward) ? data.forward : 0;
      const rawStrafe = typeof data.strafe === 'number' && Number.isFinite(data.strafe) ? data.strafe : 0;

      const forward = Math.max(-1, Math.min(1, rawForward));
      const strafe = Math.max(-1, Math.min(1, rawStrafe));

      // Sprint only allowed when moving forward
      const isSprinting = Boolean(data.sprint) && forward > 0;
      const speed = isSprinting ? 9.5 : 6.5;

      const cos = Math.cos(player.yaw);
      const sin = Math.sin(player.yaw);

      // Camera relative direction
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

      player.vx = moveX;
      player.vz = moveZ;

      // Jump: only allowed when server verifies isGrounded
      if (data.jump && player.isGrounded) {
        player.vy = 8.5;
        player.isGrounded = false;
      }
    });

    // 2. Weapon Firing (Authoritative hitscan / projectile launch)
    this.onMessage(ProtocolMessage.PLAYER_FIRE, (client, data: PlayerFirePayload) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead || this.state.matchStatus !== 'in_progress') return;

      const weaponId = (player.currentWeapon as WeaponId) || WeaponId.PULSE_RIFLE;
      const weaponDef = WEAPON_REGISTRY[weaponId];
      if (!weaponDef) return;

      const now = Date.now();
      const minIntervalMs = 1000 / weaponDef.fireRate;
      if (now - player.lastShotTime < minIntervalMs - 15) {
        return; // Exceeded fire rate limit
      }

      if (player.ammo <= 0 || player.isReloading) {
        return;
      }

      // Decrement ammo
      player.ammo -= 1;
      player.lastShotTime = now;

      // Process Hitscan vs Projectile
      if (weaponDef.type === 'hitscan') {
        const pellets = weaponDef.pelletCount || 1;
        for (let i = 0; i < pellets; i++) {
          let dir = { ...data.direction };
          // Apply spread for shotgun
          if (weaponDef.spread && pellets > 1) {
            dir.x += (Math.random() - 0.5) * weaponDef.spread;
            dir.y += (Math.random() - 0.5) * weaponDef.spread;
            dir.z += (Math.random() - 0.5) * weaponDef.spread;
            const mag = Math.hypot(dir.x, dir.y, dir.z);
            dir.x /= mag; dir.y /= mag; dir.z /= mag;
          }

          const ray = {
            origin: { x: player.x, y: player.y + 1.45, z: player.z },
            direction: dir,
            maxDistance: weaponDef.range,
          };

          const hitResult = this.physics.testHitscan(
            client.sessionId,
            player.team,
            ray,
            this.state.players as any,
            this.state.friendlyFire
          );

          if (hitResult.hit && hitResult.player) {
            this.applyDamage(
              player,
              hitResult.player,
              weaponDef,
              hitResult.isHeadshot,
              hitResult.hitPoint
            );
          }
        }
      } else {
        // Projectile Weapon (Bounce Gun, Plasma Cannon)
        const proj = new ProjectileState();
        proj.id = `proj_${this.nextProjectileId++}`;
        proj.ownerId = player.id;
        proj.weaponId = weaponId;
        proj.x = player.x + data.direction.x * 0.8;
        proj.y = player.y + 1.4 + data.direction.y * 0.8;
        proj.z = player.z + data.direction.z * 0.8;

        const pSpeed = weaponDef.projectileSpeed || 40;
        proj.vx = data.direction.x * pSpeed;
        proj.vy = data.direction.y * pSpeed;
        proj.vz = data.direction.z * pSpeed;
        proj.bouncesRemaining = weaponDef.maxBounces || 0;
        proj.createdAt = now;
        proj.damage = weaponDef.damage;
        proj.blastRadius = weaponDef.blastRadius || 0;
        proj.splashDamage = weaponDef.splashDamage || 0;

        this.state.projectiles.push(proj);

        this.broadcast(ProtocolMessage.PROJECTILE_SPAWNED, {
          id: proj.id,
          ownerId: player.id,
          weaponId,
          position: { x: proj.x, y: proj.y, z: proj.z },
          velocity: { x: proj.vx, y: proj.vy, z: proj.vz },
          bouncesRemaining: proj.bouncesRemaining,
        });
      }

      // Auto-reload on empty
      if (player.ammo <= 0) {
        this.triggerReload(player, weaponDef);
      }
    });

    // 3. Reload Request
    this.onMessage(ProtocolMessage.PLAYER_RELOAD, (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead || player.isReloading) return;

      const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId];
      if (weapon && player.ammo < weapon.magazineSize) {
        this.triggerReload(player, weapon);
      }
    });

    // 4. Weapon Switch (Free in FFA/TDM, locked in Gun Game)
    this.onMessage(ProtocolMessage.PLAYER_SWITCH_WEAPON, (client, data: { weaponId: WeaponId }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || player.isDead) return;

      if (this.state.gameMode === GameModeId.GUN_GAME) {
        return; // locked to progression
      }

      const weapon = WEAPON_REGISTRY[data.weaponId];
      if (weapon) {
        player.currentWeapon = weapon.id;
        player.ammo = weapon.magazineSize;
        player.isReloading = false;
      }
    });

    // 5. Ready Toggle
    this.onMessage(ProtocolMessage.SET_READY, (client, data: { isReady?: boolean }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.isReady = data.isReady !== undefined ? data.isReady : !player.isReady;

      // Auto-start check if all are ready and at least 2 players (or host forces start)
      this.checkAllReady();
    });

    // 6. Host starts match
    this.onMessage(ProtocolMessage.START_MATCH, (client) => {
      if (this.state.hostId !== client.sessionId) return;
      if (this.state.matchStatus === 'waiting') {
        this.startMatchCountdown();
      }
    });

    // 7. Host updates settings
    this.onMessage(ProtocolMessage.UPDATE_ROOM_SETTINGS, (client, settings: any) => {
      if (this.state.hostId !== client.sessionId || this.state.matchStatus !== 'waiting') return;

      if (settings.mapId && MAP_REGISTRY[settings.mapId as MapId]) {
        this.state.mapId = settings.mapId;
        this.physics.setMap(settings.mapId as MapId);
      }
      if (settings.gameMode && GAME_MODE_REGISTRY[settings.gameMode as GameModeId]) {
        this.state.gameMode = settings.gameMode;
        // Re-assign weapons or teams if needed
        this.rebalanceTeamsOrLoadouts();
      }
      if (settings.scoreLimit) this.state.scoreLimit = Math.max(5, Math.min(100, settings.scoreLimit));
      if (settings.matchDuration) this.state.matchDuration = Math.max(60, Math.min(1200, settings.matchDuration));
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

    // 8. Chat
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
  }

  onJoin(client: Client, options: any) {
    const player = new PlayerState();
    player.id = client.sessionId;
    player.name = (options.playerName || `Agent_${client.sessionId.substring(0, 4)}`).trim().substring(0, 16);

    // Host assignment
    if (this.state.players.size === 0) {
      player.isHost = true;
      this.state.hostId = client.sessionId;
    }

    // Team assignment for TDM
    if (this.state.gameMode === GameModeId.TDM) {
      let alphaCount = 0;
      let bravoCount = 0;
      this.state.players.forEach((p) => {
        if (p.team === 'alpha') alphaCount++;
        if (p.team === 'bravo') bravoCount++;
      });
      player.team = alphaCount <= bravoCount ? 'alpha' : 'bravo';
    } else {
      player.team = 'none';
    }

    // Gun Game initial weapon setup
    if (this.state.gameMode === GameModeId.GUN_GAME) {
      player.gunGameLevel = 0;
      player.currentWeapon = GUN_GAME_PROGRESSION[0];
    } else {
      player.currentWeapon = options.favoriteWeapon || WeaponId.PULSE_RIFLE;
    }

    const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId] || WEAPON_REGISTRY[WeaponId.PULSE_RIFLE];
    player.ammo = weapon.magazineSize;

    // Spawn player in arena
    this.spawnPlayer(player);
    this.state.players.set(client.sessionId, player);

    console.log(`[PulsefireRoom ${this.state.roomCode}] Player joined: ${player.name} (${client.sessionId})`);
  }

  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    console.log(`[PulsefireRoom ${this.state.roomCode}] Player left: ${player.name}`);
    this.state.players.delete(client.sessionId);

    // If host left, elect new host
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
        console.log(`[PulsefireRoom ${this.state.roomCode}] New host elected: ${(nextHost as PlayerState).name}`);
      }
    }

    // If not enough players during countdown, abort back to waiting
    if (this.state.matchStatus === 'starting' && this.state.players.size < 2) {
      if (this.countdownInterval) {
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
      }
      this.state.matchStatus = 'waiting';
      this.state.countdownSeconds = 0;
      console.log(`[PulsefireRoom ${this.state.roomCode}] Countdown aborted: insufficient players`);
    }

    // If not enough players to continue match
    if (this.state.matchStatus === 'in_progress' && this.state.players.size < 1) {
      this.endMatch();
    }
  }

  // Simulation tick (authoritative physics & entity updates)
  private onSimulationTick(deltaTimeMs: number) {
    const dt = deltaTimeMs / 1000;
    const now = Date.now();

    // 1. Process match countdown
    if (this.state.matchStatus === 'starting') {
      return; // handled in interval
    }

    // 2. Update authoritative player movements & respawns
    const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
    const gravity = mapDef.gravity;

    this.state.players.forEach((player) => {
      // Dead player respawn check
      if (player.isDead) {
        if (now >= player.respawnTime) {
          this.spawnPlayer(player);
          this.broadcast(ProtocolMessage.PLAYER_RESPAWNED, {
            playerId: player.id,
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: player.yaw,
          });
        }
        return;
      }

      // Check reload completion
      if (player.isReloading && now >= player.reloadEndTime) {
        const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId];
        if (weapon) {
          player.ammo = weapon.magazineSize;
        }
        player.isReloading = false;
      }

      // Check jump pads
      const boost = this.physics.checkJumpPads(player);
      if (boost) {
        player.vx = boost.x;
        player.vy = boost.y;
        player.vz = boost.z;
        player.isGrounded = false;
      }

      // Gravity & vertical velocity
      if (!player.isGrounded) {
        player.vy -= gravity * dt;
      }

      // Input timeout: if player stopped sending inputs for >250ms, stop horizontal motion
      if (now - player.lastInputTime > 250) {
        player.vx = 0;
        player.vz = 0;
      }

      // Integrate position
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.z += player.vz * dt;

      // Arena floor check
      if (player.y <= 1.2) {
        player.y = 1.2;
        player.vy = 0;
        player.isGrounded = true;
      }

      // Obstacle collision resolution
      const resolved = this.physics.resolveObstacleCollision(player);
      player.x = resolved.x;
      player.z = resolved.z;

      // Map bounds clamping
      const clamped = this.physics.clampPosition(player);
      player.x = clamped.x;
      player.z = clamped.z;
    });

    // 3. Update Authoritative Projectiles
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const proj = this.state.projectiles[i];
      if (!proj) continue;

      proj.vy -= 9.8 * dt; // slight projectile drop

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.z += proj.vz * dt;

      let exploded = false;

      // Floor bounce / hit
      if (proj.y <= 0.2) {
        if (proj.bouncesRemaining > 0) {
          proj.y = 0.25;
          proj.vy = -proj.vy * 0.75;
          proj.vx *= 0.85;
          proj.vz *= 0.85;
          proj.bouncesRemaining--;
          this.broadcast(ProtocolMessage.PROJECTILE_BOUNCED, { id: proj.id, x: proj.x, y: proj.y, z: proj.z });
        } else {
          exploded = true;
        }
      }

      // Obstacle collision
      if (!exploded) {
        const ray = {
          origin: { x: proj.x - proj.vx * dt, y: proj.y - proj.vy * dt, z: proj.z - proj.vz * dt },
          direction: { x: proj.vx, y: proj.vy, z: proj.vz },
          maxDistance: Math.hypot(proj.vx, proj.vy, proj.vz) * dt,
        };
        const obsHit = this.physics.checkObstacleCollision(ray);
        if (obsHit) {
          if (proj.bouncesRemaining > 0 && obsHit.normal) {
            // Reflect velocity
            const dot = proj.vx * obsHit.normal.x + proj.vy * obsHit.normal.y + proj.vz * obsHit.normal.z;
            proj.vx = (proj.vx - 2 * dot * obsHit.normal.x) * 0.75;
            proj.vy = (proj.vy - 2 * dot * obsHit.normal.y) * 0.75;
            proj.vz = (proj.vz - 2 * dot * obsHit.normal.z) * 0.75;
            proj.bouncesRemaining--;
            this.broadcast(ProtocolMessage.PROJECTILE_BOUNCED, { id: proj.id, x: proj.x, y: proj.y, z: proj.z });
          } else {
            exploded = true;
          }
        }
      }

      // Direct player collision test
      if (!exploded) {
        this.state.players.forEach((player) => {
          if (player.id === proj.ownerId || player.isDead) return;
          const distSq = (player.x - proj.x) ** 2 + (player.y + 0.9 - proj.y) ** 2 + (player.z - proj.z) ** 2;
          if (distSq < (0.6 + proj.radius) ** 2) {
            exploded = true;
          }
        });
      }

      // Lifetime timeout (5s max)
      if (now - proj.createdAt > 5000) {
        exploded = true;
      }

      if (exploded) {
        this.detonateProjectile(proj);
        this.state.projectiles.splice(i, 1);
      }
    }
  }

  // Detonates explosive or impact projectile
  private detonateProjectile(proj: ProjectileState) {
    const owner = this.state.players.get(proj.ownerId);
    const radius = proj.blastRadius || 1.5;
    const maxDamage = proj.splashDamage || proj.damage;

    this.broadcast(ProtocolMessage.PROJECTILE_EXPLODED, {
      id: proj.id,
      weaponId: proj.weaponId,
      position: { x: proj.x, y: proj.y, z: proj.z },
      radius,
    });

    this.state.players.forEach((player) => {
      if (player.isDead) return;
      if (player.id === proj.ownerId && proj.weaponId !== WeaponId.PLASMA_CANNON) return; // plasma can blast jump
      if (!this.state.friendlyFire && owner && owner.team !== 'none' && player.team === owner.team && player.id !== proj.ownerId) return;

      const dist = Math.hypot(player.x - proj.x, (player.y + 0.9) - proj.y, player.z - proj.z);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius);
        const damage = Math.round(maxDamage * Math.max(0.2, falloff));
        if (owner) {
          const weaponDef = WEAPON_REGISTRY[proj.weaponId as WeaponId];
          this.applyDamage(owner, player, weaponDef, false, { x: proj.x, y: proj.y, z: proj.z }, damage);
        }
      }
    });
  }

  // Authoritative damage application
  private applyDamage(
    attacker: PlayerState,
    victim: PlayerState,
    weapon: WeaponDef,
    isHeadshot: boolean,
    hitPoint?: { x: number; y: number; z: number },
    overrideDamage?: number
  ) {
    if (victim.isDead || this.state.matchStatus !== 'in_progress') return;

    let dmg = overrideDamage !== undefined
      ? overrideDamage
      : isHeadshot ? Math.round(weapon.damage * weapon.headshotMultiplier) : weapon.damage;

    victim.health = Math.max(0, victim.health - dmg);

    const isFatal = victim.health <= 0;

    // Send hit notification to attacker
    const attackerClient = this.clients.find(c => c.sessionId === attacker.id);
    if (attackerClient) {
      attackerClient.send(ProtocolMessage.HIT_NOTIFICATION, {
        targetId: victim.id,
        targetName: victim.name,
        damage: dmg,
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
        damage: dmg,
        isHeadshot,
        newHealth: victim.health,
        attackerPosition: { x: attacker.x, y: attacker.y, z: attacker.z },
      });
    }

    // Process kill
    if (isFatal) {
      this.handlePlayerDeath(attacker, victim, weapon.id, isHeadshot);
    }
  }

  private handlePlayerDeath(attacker: PlayerState, victim: PlayerState, weaponId: string, isHeadshot: boolean) {
    victim.isDead = true;
    victim.deaths += 1;
    const modeDef = GAME_MODE_REGISTRY[this.state.gameMode as GameModeId] || GAME_MODE_REGISTRY[GameModeId.FFA];
    victim.respawnTime = Date.now() + (modeDef.respawnDelaySeconds * 1000);

    // Attacker rewards
    if (attacker.id !== victim.id) {
      attacker.kills += 1;
      attacker.score += isHeadshot ? 150 : 100;

      // Mode specific progress
      if (this.state.gameMode === GameModeId.TDM) {
        if (attacker.team === 'alpha') this.state.alphaScore += 1;
        if (attacker.team === 'bravo') this.state.bravoScore += 1;
      } else if (this.state.gameMode === GameModeId.GUN_GAME) {
        attacker.gunGameLevel += 1;
        if (attacker.gunGameLevel >= GUN_GAME_PROGRESSION.length) {
          // Instant victory!
          this.triggerVictory(attacker);
          return;
        } else {
          // Upgrade weapon immediately
          attacker.currentWeapon = GUN_GAME_PROGRESSION[attacker.gunGameLevel];
          const newWep = WEAPON_REGISTRY[attacker.currentWeapon as WeaponId];
          attacker.ammo = newWep.magazineSize;
          attacker.isReloading = false;
        }
      }
    } else {
      // Suicide penalty
      victim.score = Math.max(0, victim.score - 50);
    }

    // Broadcast kill feed
    const killFeedItem: KillFeedItem = {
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
    };
    this.broadcast(ProtocolMessage.KILL_FEED, killFeedItem);

    // Check score limits
    if (this.state.gameMode === GameModeId.FFA && attacker.kills >= this.state.scoreLimit) {
      this.triggerVictory(attacker);
    } else if (this.state.gameMode === GameModeId.TDM) {
      if (this.state.alphaScore >= this.state.scoreLimit || this.state.bravoScore >= this.state.scoreLimit) {
        this.triggerTeamVictory();
      }
    }
  }

  private triggerReload(player: PlayerState, weapon: WeaponDef) {
    if (player.isReloading) return;
    player.isReloading = true;
    player.reloadEndTime = Date.now() + (weapon.reloadTime * 1000);
  }

  private spawnPlayer(player: PlayerState) {
    const mapDef = MAP_REGISTRY[this.state.mapId as MapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
    let candidateSpawns = mapDef.spawnPoints;

    // Filter by team if in TDM
    if (this.state.gameMode === GameModeId.TDM && (player.team === 'alpha' || player.team === 'bravo')) {
      const teamSpawns = candidateSpawns.filter(sp => sp.team === player.team);
      if (teamSpawns.length > 0) candidateSpawns = teamSpawns;
    }

    // Pick random spawn point
    const spawn = candidateSpawns[Math.floor(Math.random() * candidateSpawns.length)] || { x: 0, y: 1.2, z: 0, yaw: 0 };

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

    const weapon = WEAPON_REGISTRY[player.currentWeapon as WeaponId];
    if (weapon) {
      player.ammo = weapon.magazineSize;
    }
    player.isReloading = false;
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
    this.state.matchTimeRemaining = this.state.matchDuration;
    this.state.alphaScore = 0;
    this.state.bravoScore = 0;

    // Reset player scores & respawn all
    this.state.players.forEach((p) => {
      p.kills = 0;
      p.deaths = 0;
      p.score = 0;
      p.gunGameLevel = 0;
      if (this.state.gameMode === GameModeId.GUN_GAME) {
        p.currentWeapon = GUN_GAME_PROGRESSION[0];
      }
      this.spawnPlayer(p);
    });

    if (this.matchInterval) clearInterval(this.matchInterval);
    this.matchInterval = setInterval(() => {
      if (this.state.matchStatus !== 'in_progress') {
        clearInterval(this.matchInterval);
        return;
      }

      this.state.matchTimeRemaining--;
      if (this.state.matchTimeRemaining <= 0) {
        clearInterval(this.matchInterval);
        this.endMatch();
      }
    }, 1000);
  }

  private triggerVictory(winner: PlayerState) {
    this.state.winnerId = winner.id;
    this.state.winnerName = winner.name;
    this.endMatch();
  }

  private triggerTeamVictory() {
    if (this.state.alphaScore > this.state.bravoScore) {
      this.state.winningTeam = 'alpha';
      this.state.winnerName = 'Neon Alpha';
    } else if (this.state.bravoScore > this.state.alphaScore) {
      this.state.winningTeam = 'bravo';
      this.state.winnerName = 'Cyber Bravo';
    } else {
      this.state.winningTeam = 'draw';
      this.state.winnerName = 'Draw';
    }
    this.endMatch();
  }

  private endMatch() {
    if (this.matchInterval) clearInterval(this.matchInterval);
    this.state.matchStatus = 'ended';

    // In FFA, if winner not set, highest score wins
    if (this.state.gameMode === GameModeId.FFA && !this.state.winnerId) {
      let topPlayer: PlayerState | null = null;
      this.state.players.forEach((p) => {
        if (!topPlayer || p.kills > topPlayer.kills || (p.kills === topPlayer.kills && p.score > topPlayer.score)) {
          topPlayer = p;
        }
      });
      if (topPlayer) {
        this.state.winnerId = (topPlayer as PlayerState).id;
        this.state.winnerName = (topPlayer as PlayerState).name;
      }
    } else if (this.state.gameMode === GameModeId.TDM && !this.state.winningTeam) {
      this.triggerTeamVictory();
    }

    this.broadcast(ProtocolMessage.MATCH_ENDED, {
      winnerId: this.state.winnerId,
      winnerName: this.state.winnerName,
      winningTeam: this.state.winningTeam,
      gameMode: this.state.gameMode,
    });

    // Reset back to waiting after 10s post-match display
    setTimeout(() => {
      if (this.state.matchStatus === 'ended') {
        this.state.matchStatus = 'waiting';
        this.state.winnerId = '';
        this.state.winnerName = '';
        this.state.winningTeam = '';
        this.state.players.forEach(p => p.isReady = false);
      }
    }, 10000);
  }

  private rebalanceTeamsOrLoadouts() {
    if (this.state.gameMode === GameModeId.TDM) {
      let toggle = false;
      this.state.players.forEach((p) => {
        p.team = toggle ? 'alpha' : 'bravo';
        toggle = !toggle;
      });
    } else {
      this.state.players.forEach(p => p.team = 'none');
    }
  }

  onDispose() {
    if (this.matchInterval) clearInterval(this.matchInterval);
    if (this.countdownInterval) clearInterval(this.countdownInterval);
  }
}
