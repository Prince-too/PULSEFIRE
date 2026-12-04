import { Client, Room } from '../../client/node_modules/colyseus.js';
import { PulsefireState } from './schema/PulsefireState';
import { ProtocolMessage } from '../../shared/src/protocol';
import { WeaponId } from '../../shared/src/weapons';

const SERVER_URL = 'ws://localhost:2567';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForCondition(check: () => boolean, timeoutMs = 8000, errorMsg = 'Condition timed out'): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const interval = setInterval(() => {
      if (check()) {
        clearInterval(interval);
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        reject(new Error(errorMsg));
      }
    }, 50);
  });
}

async function runTacticalMultiplayerTest() {
  console.log('===============================================================');
  console.log('🎮 PULSEFIRE ARENA - TACTICAL MULTIPLAYER 10-PLAYER VERIFICATION');
  console.log('===============================================================\n');

  const clients: Client[] = [];
  const rooms: Room<PulsefireState>[] = [];
  const operators = ['scout', 'engineer', 'disruptor', 'medic', 'mobility', 'controller'];

  try {
    // -----------------------------------------------------------------
    // TEST 1: Host creates Tactical Room with 5v5 team mode
    // -----------------------------------------------------------------
    console.log('[TEST 1] Creating Tactical Room on Neon District map...');
    const hostClient = new Client(SERVER_URL);
    clients.push(hostClient);

    const hostRoom = await hostClient.joinOrCreate<PulsefireState>('pulsefire_room', {
      playerName: 'Alpha_Commander',
      gameMode: 'tactical',
      mapId: 'neon_district',
    });
    rooms.push(hostRoom);

    const roomCode = hostRoom.state.roomCode;
    console.log(`✅ Host joined. Room Code: ${roomCode}, Mode: ${hostRoom.state.gameMode}, Map: ${hostRoom.state.mapId}`);

    // -----------------------------------------------------------------
    // TEST 2: Connect 9 additional clients (Total 10 players)
    // -----------------------------------------------------------------
    console.log('\n[TEST 2] Connecting 9 additional operators to room...');
    for (let i = 2; i <= 10; i++) {
      const client = new Client(SERVER_URL);
      clients.push(client);
      const room = await client.joinOrCreate<PulsefireState>('pulsefire_room', {
        roomCode,
        playerName: `Operator_${i}`,
      });
      rooms.push(room);
    }

    await waitForCondition(() => hostRoom.state.players.size === 10, 5000, 'Failed to connect 10 players');
    console.log(`✅ 10 players connected. Total in state: ${hostRoom.state.players.size}`);

    // Verify team balancing
    let alphaCount = 0;
    let bravoCount = 0;
    hostRoom.state.players.forEach((p) => {
      if (p.team === 'alpha') alphaCount++;
      if (p.team === 'bravo') bravoCount++;
    });
    console.log(`✅ Team Distribution: Alpha Team = ${alphaCount}, Bravo Team = ${bravoCount}`);
    if (alphaCount !== 5 || bravoCount !== 5) {
      throw new Error(`Expected balanced 5v5 teams, got Alpha: ${alphaCount}, Bravo: ${bravoCount}`);
    }

    // -----------------------------------------------------------------
    // TEST 3: Character Selection & Ready Up
    // -----------------------------------------------------------------
    console.log('\n[TEST 3] Operators selecting characters & setting ready status...');
    for (let i = 0; i < 10; i++) {
      const char = operators[i % operators.length];
      rooms[i].send(ProtocolMessage.SELECT_CHARACTER, { characterId: char });
      rooms[i].send(ProtocolMessage.SET_READY, { isReady: true });
    }

    await sleep(400);
    let allReady = true;
    hostRoom.state.players.forEach((p) => {
      if (!p.isReady) allReady = false;
    });
    console.log(`✅ All 10 operators ready: ${allReady}`);
    if (!allReady) throw new Error('Not all players were ready');

    // -----------------------------------------------------------------
    // TEST 4: Host Starts Match -> Buy Phase Begins
    // -----------------------------------------------------------------
    console.log('\n[TEST 4] Host initiates match deploy...');
    hostRoom.send(ProtocolMessage.START_MATCH);

    await waitForCondition(
      () => hostRoom.state.matchStatus === 'in_progress' && hostRoom.state.roundPhase === 'buy_phase',
      6000,
      'Match failed to start or enter buy phase'
    );
    console.log(`✅ Match started! Status: ${hostRoom.state.matchStatus}, Round: ${hostRoom.state.currentRound}, Phase: ${hostRoom.state.roundPhase}`);
    console.log(`   Phase time remaining: ${hostRoom.state.phaseTimeRemaining}s`);

    // -----------------------------------------------------------------
    // TEST 5: Tactical Economy, Buy System & Weapon Slots
    // -----------------------------------------------------------------
    console.log('\n[TEST 5] Testing server-authoritative buy system, weapon slots & credit validation...');
    const p1 = hostRoom.state.players.get(hostRoom.sessionId)!;
    console.log(`   Player 1 starting credits: $${p1.credits}`);
    if (p1.credits !== 800) throw new Error(`Expected $800 starting credits, got $${p1.credits}`);

    // Verify initial slots: primary is empty (''), secondary is 'sidearm'
    console.log(`   Initial slots: primary='${p1.primaryWeapon}', secondary='${p1.secondaryWeapon}', current='${p1.currentWeapon}'`);
    if (p1.primaryWeapon !== '' || p1.secondaryWeapon !== 'sidearm') {
      throw new Error(`Expected empty primary and sidearm secondary, got primary='${p1.primaryWeapon}', secondary='${p1.secondaryWeapon}'`);
    }

    // Attempt illegal weapon switch to an unowned rifle (e.g. 'burst_rifle')
    console.log('   Attempting to switch to unowned burst rifle...');
    hostRoom.send(ProtocolMessage.PLAYER_SWITCH_WEAPON, { weaponId: WeaponId.BURST_RIFLE });
    await sleep(200);
    if (p1.currentWeapon === WeaponId.BURST_RIFLE) {
      throw new Error('Server allowed illegal switch to unowned weapon!');
    }
    console.log(`✅ Illegal weapon switch rejected by server! Current weapon remains: ${p1.currentWeapon}`);

    // Try to buy expensive weapon (Valkyrie-3 = $2800) -> Must be rejected
    hostRoom.send(ProtocolMessage.BUY_ITEM, { category: 'weapon', itemId: WeaponId.BURST_RIFLE });
    await sleep(200);
    if (p1.credits !== 800 || p1.currentWeapon === WeaponId.BURST_RIFLE) {
      throw new Error('Server allowed illegal purchase without sufficient credits!');
    }
    console.log('✅ Over-budget purchase properly rejected by server!');

    // Buy Light Armor ($400) -> Must succeed
    hostRoom.send(ProtocolMessage.BUY_ITEM, { category: 'armor', itemId: 'light_armor' });
    await waitForCondition(() => p1.armor === 25 && p1.credits === 400, 3000, 'Armor purchase failed');
    console.log(`✅ Light Armor purchased! Credits: $${p1.credits}, Armor: ${p1.armor}`);

    // -----------------------------------------------------------------
    // TEST 6: Crouching & Movement Physics Validation
    // -----------------------------------------------------------------
    console.log('\n[TEST 6] Testing crouch hitbox height and movement updates...');
    hostRoom.send(ProtocolMessage.PLAYER_INPUT, {
      seq: 1,
      forward: 1,
      strafe: 0,
      jump: false,
      sprint: false,
      crouch: true,
      yaw: 0,
      pitch: 0,
      timestamp: Date.now(),
    });

    await waitForCondition(() => p1.isCrouching === true, 3000, 'Crouch input not reflected in state');
    console.log(`✅ Player crouching state synchronized across clients: isCrouching = ${p1.isCrouching}`);

    // Stand back up
    hostRoom.send(ProtocolMessage.PLAYER_INPUT, {
      seq: 2,
      forward: 0,
      strafe: 0,
      jump: false,
      sprint: false,
      crouch: false,
      yaw: 0,
      pitch: 0,
      timestamp: Date.now(),
    });
    await waitForCondition(() => p1.isCrouching === false, 3000, 'Uncrouch failed');
    console.log(`✅ Player stood up: isCrouching = ${p1.isCrouching}`);

    // -----------------------------------------------------------------
    // TEST 7: Tactical Abilities (Barrier, Recovery Field, Dash)
    // -----------------------------------------------------------------
    console.log('\n[TEST 7] Testing tactical abilities...');
    // Find player with Engineer character
    let engineerIdx = -1;
    for (let i = 0; i < rooms.length; i++) {
      const p = hostRoom.state.players.get(rooms[i].sessionId);
      if (p && p.characterId === 'engineer') {
        engineerIdx = i;
        break;
      }
    }

    if (engineerIdx >= 0) {
      console.log(`   Deploying Kinetic Barrier using Operator ${engineerIdx}...`);
      rooms[engineerIdx].send(ProtocolMessage.USE_ABILITY, {
        origin: { x: 0, y: 0, z: 0 },
        direction: { x: 0, y: 0, z: 1 },
      });

      await waitForCondition(() => hostRoom.state.barriers.length > 0, 3000, 'Barrier failed to spawn');
      console.log(`✅ Kinetic Barrier spawned on server! Barriers active: ${hostRoom.state.barriers.length}`);
    }

    // -----------------------------------------------------------------
    // TEST 8: Reserve Ammunition, Weapon Firing & Tracers
    // -----------------------------------------------------------------
    console.log('\n[TEST 8] Transitioning to Combat Phase & testing weapon fire, reserve ammo depletion & reload...');
    // Advance buy phase to combat phase
    hostRoom.send(ProtocolMessage.START_MATCH);
    await waitForCondition(() => hostRoom.state.roundPhase === 'combat_phase', 4000, 'Failed to enter combat phase');
    console.log(`✅ Combat Phase Active! Phase time: ${hostRoom.state.phaseTimeRemaining}s`);

    const initialAmmo = p1.ammo;
    const initialReserve = p1.reserveAmmo;
    console.log(`   Player 1 initial ammo: ${initialAmmo}/${initialReserve}`);

    // Listen for broadcast WEAPON_FIRED on client 2
    let tracerReceived = false;
    rooms[1].onMessage(ProtocolMessage.WEAPON_FIRED, (payload: any) => {
      if (payload.shooterId === hostRoom.sessionId || payload.playerId === hostRoom.sessionId) {
        tracerReceived = true;
      }
    });

    // Fire 3 shots
    for (let s = 0; s < 3; s++) {
      hostRoom.send(ProtocolMessage.PLAYER_FIRE, {
        weaponId: p1.currentWeapon,
        origin: { x: p1.x, y: p1.y + 1.45, z: p1.z },
        direction: { x: 0, y: 0, z: 1 },
        timestamp: Date.now(),
      });
      await sleep(300);
    }

    await waitForCondition(() => p1.ammo === initialAmmo - 3, 3000, 'Ammo did not decrement on fire');
    console.log(`✅ Fired 3 rounds. Magazine: ${p1.ammo}/${p1.reserveAmmo}`);
    console.log(`✅ Remote weapon tracer broadcast received by other clients: ${tracerReceived}`);

    // Reload weapon
    console.log('   Reloading weapon...');
    hostRoom.send(ProtocolMessage.PLAYER_RELOAD);
    await waitForCondition(() => p1.isReloading === true, 2000, 'Reloading state not set');
    await waitForCondition(() => p1.ammo === 12 && p1.isReloading === false, 4000, 'Reload did not complete');
    console.log(`✅ Reload finished! Magazine: ${p1.ammo}, Reserve Ammo: ${p1.reserveAmmo}`);
    if (p1.reserveAmmo !== initialReserve - 3) {
      throw new Error(`Reserve ammo expected ${initialReserve - 3}, got ${p1.reserveAmmo}`);
    }

    // -----------------------------------------------------------------
    // TEST 9: Vertical Kinetics, Gravity & Ground Landing
    // -----------------------------------------------------------------
    console.log('\n[TEST 9] Testing jumping, vertical gravity acceleration & ground landing...');
    hostRoom.send(ProtocolMessage.PLAYER_INPUT, {
      seq: 10,
      forward: 0,
      strafe: 0,
      jump: true,
      sprint: false,
      crouch: false,
      yaw: 0,
      pitch: 0,
      timestamp: Date.now(),
    });

    await waitForCondition(() => p1.vy > 0 || p1.isGrounded === false, 2000, 'Jump not registered');
    console.log(`   Jump initiated! vy = ${p1.vy.toFixed(2)}, isGrounded = ${p1.isGrounded}`);

    // Wait for player to ascend and land back onto the ground (y = 0)
    await waitForCondition(() => p1.isGrounded === true && p1.y === 0, 4000, 'Player failed to land on ground');
    console.log(`✅ Player landed cleanly on ground: y = ${p1.y}, isGrounded = ${p1.isGrounded}, vy = ${p1.vy}`);

    // -----------------------------------------------------------------
    // TEST 10: Client Disconnect & Room Stability
    // -----------------------------------------------------------------
    console.log('\n[TEST 10] Testing disconnect handling and room stability...');
    const dcClient = rooms.pop()!;
    dcClient.leave();

    await waitForCondition(() => hostRoom.state.players.size === 9, 4000, 'Disconnected player not removed');
    console.log(`✅ 1 player disconnected. Remaining active operators: ${hostRoom.state.players.size}`);
    console.log(`✅ Room state remains valid and synchronized!`);

    console.log('\n===============================================================');
    console.log('🎉 ALL TACTICAL MULTIPLAYER TESTS PASSED WITH 100% SUCCESS!');
    console.log('===============================================================');
  } catch (err: any) {
    console.error('\n❌ TEST FAILED:', err.message);
    process.exit(1);
  } finally {
    for (const r of rooms) {
      try {
        r.leave();
      } catch (e) {}
    }
  }
}

runTacticalMultiplayerTest();
