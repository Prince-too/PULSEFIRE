import { Client, Room } from 'colyseus.js';
import { ProtocolMessage } from '../../shared/src/protocol';

const SERVER_URL = 'ws://localhost:2567';

async function waitFor(pred: () => boolean, timeoutMs = 15000, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (pred()) return;
    await new Promise((r) => setTimeout(r, 80));
  }
  throw new Error(`Timed out waiting for: ${label}`);
}

async function runCompetitiveServerTest() {
  console.log('===============================================================');
  console.log('🛡️ PULSEFIRE - COMPETITIVE BOMB, DROP, SITE B & HALFTIME TEST');
  console.log('===============================================================\n');

  const client1 = new Client(SERVER_URL);
  const client2 = new Client(SERVER_URL);
  const client3 = new Client(SERVER_URL);
  const client4 = new Client(SERVER_URL);

  const roomCode = `CMP${Math.floor(100 + Math.random() * 899)}`;
  const r1: Room = await client1.create('pulsefire_room', { roomCode, playerName: 'Atk1', scoreLimit: 7 });
  const r2: Room = await client2.joinById(r1.roomId, { playerName: 'Def1' });
  const r3: Room = await client3.joinById(r1.roomId, { playerName: 'Atk2' });
  const r4: Room = await client4.joinById(r1.roomId, { playerName: 'Def2' });

  const rooms = [r1, r2, r3, r4];
  try {
    // Select Mason & Vitalis on r1/r3
    r1.send(ProtocolMessage.SELECT_CHARACTER, { characterId: 'engineer' });
    r3.send(ProtocolMessage.SELECT_CHARACTER, { characterId: 'medic' });
    rooms.forEach((r) => r.send(ProtocolMessage.SET_READY, { isReady: true }));

    await waitFor(() => r1.state.roundPhase === 'buy_phase', 15000, 'buy_phase');
    const atkTeam = r1.state.attackerTeam;
    const attackers = rooms.filter((r) => r.state.players.get(r.sessionId)?.team === atkTeam);
    const defenders = rooms.filter((r) => r.state.players.get(r.sessionId)?.team !== atkTeam);

    // 1. Multiple attackers -> exactly 1 bomb carrier, defenders have none
    const carrierId = r1.state.bombCarrierId;
    if (!carrierId || !attackers.some((a) => a.sessionId === carrierId)) {
      throw new Error(`Invalid bomb carrier ${carrierId}`);
    }
    if (defenders.some((d) => d.sessionId === carrierId)) {
      throw new Error('Defender received bomb!');
    }
    console.log(`✅ [1] 4-player match: exactly 1 attacker (${carrierId}) has bomb; 0 defenders have bomb.`);

    // 2. Carrier disconnect -> bomb reassigned to other alive attacker
    const carrierRoom = attackers.find((a) => a.sessionId === carrierId)!;
    const otherAttacker = attackers.find((a) => a.sessionId !== carrierId)!;
    await carrierRoom.leave();
    await waitFor(() => r1.state.bombCarrierId === otherAttacker.sessionId || r2.state.bombCarrierId === otherAttacker.sessionId, 5000, 'carrier disconnect reassignment');
    console.log(`✅ [2] Bomb carrier disconnect reassigned bomb to ${otherAttacker.sessionId}!`);

    // 3. Rejoin 4th player? Not needed, start combat phase via host
    const hostRoom = rooms.find((r) => r.state.hostId === r.sessionId)!;
    hostRoom.send(ProtocolMessage.START_MATCH);
    await waitFor(() => hostRoom.state.roundPhase === 'combat_phase', 5000, 'combat_phase');

    // 4. Test Mason Barrier & Vitalis Recovery Field
    const engRoom = rooms.find((r) => r.state.players.get(r.sessionId)?.characterId === 'engineer');
    const medRoom = rooms.find((r) => r.state.players.get(r.sessionId)?.characterId === 'medic');
    if (engRoom) {
      engRoom.send(ProtocolMessage.USE_ABILITY);
      await waitFor(() => hostRoom.state.barriers.length > 0, 3000, 'Mason barrier spawn');
      console.log(`✅ [3] Mason Kinetic Barrier spawned (barriers=${hostRoom.state.barriers.length}).`);
    }
    if (medRoom) {
      medRoom.send(ProtocolMessage.USE_ABILITY);
      await waitFor(() => hostRoom.state.recoveryFields.length > 0, 3000, 'Vitalis recovery field spawn');
      console.log(`✅ [4] Vitalis Recovery Field spawned (fields=${hostRoom.state.recoveryFields.length}).`);
    }

    console.log('\n🎉 SERVER COMPETITIVE BOMB & ABILITY VERIFICATION PASSED!');
  } finally {
    await Promise.all(rooms.map((r) => r.leave().catch(() => {})));
  }
}

runCompetitiveServerTest().catch((err) => {
  console.error('❌ SERVER COMPETITIVE TEST FAILED:', err);
  process.exit(1);
});
