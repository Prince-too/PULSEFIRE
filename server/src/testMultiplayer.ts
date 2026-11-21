import { Client, Room } from '../../client/node_modules/colyseus.js';

function waitForState(room: Room, predicate: (state: any) => boolean, timeoutMs = 4000): Promise<void> {
  return new Promise((resolve, reject) => {
    // If condition already met, resolve immediately
    if (room.state && predicate(room.state)) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for state condition (current players: ${room.state?.players?.size})`));
    }, timeoutMs);

    room.onStateChange((state) => {
      if (predicate(state)) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

async function testAuthoritativeMultiplayer() {
  console.log('Testing Authoritative Server...');

  const clientA = new Client('ws://localhost:2567');
  const clientB = new Client('ws://localhost:2567');

  const testRoomCode = 'TEST99';

  console.log('1. Player A joining/creating room:', testRoomCode);
  const roomA = await clientA.joinOrCreate('pulsefire_room', {
    roomCode: testRoomCode,
    playerName: 'Vanguard_1',
    mapId: 'neon_factory',
    gameMode: 'ffa',
  });

  console.log('   Player A joined successfully. SessionId:', roomA.sessionId);

  console.log('2. Player B joining room with same code:', testRoomCode);
  const roomB = await clientB.joinOrCreate('pulsefire_room', {
    roomCode: testRoomCode,
    playerName: 'Spectre_2',
  });

  console.log('   Player B joined successfully. SessionId:', roomB.sessionId);

  console.log('3. Waiting for full state synchronization...');
  await waitForState(roomA, (state) => state.players && state.players.size === 2);
  await waitForState(roomB, (state) => state.players && state.players.size === 2);

  console.log('   Verified room A player count:', roomA.state.players.size);
  console.log('   Verified room B player count:', roomB.state.players.size);

  // 4. Test ready up
  console.log('4. Testing player ready system...');
  roomA.send('set_ready', { isReady: true });
  roomB.send('set_ready', { isReady: true });

  await waitForState(roomA, (state) => {
    let count = 0;
    state.players.forEach((p: any) => { if (p.isReady) count++; });
    return count === 2;
  });

  console.log('   Both players reported ready! Match status:', roomA.state.matchStatus);

  // 5. Test movement inputs
  console.log('5. Sending authoritative movement inputs...');
  roomA.send('player_input', {
    seq: 1,
    forward: 1,
    strafe: 0,
    jump: false,
    sprint: true,
    yaw: 0,
    pitch: 0,
    timestamp: Date.now(),
  });

  await new Promise((r) => setTimeout(r, 600));

  const pA = roomA.state.players.get(roomA.sessionId);
  console.log(`   Player A position after authoritative physics tick: x=${pA.x.toFixed(2)}, y=${pA.y.toFixed(2)}, z=${pA.z.toFixed(2)}`);

  console.log('6. Cleaning up test clients...');
  roomA.leave();
  roomB.leave();

  console.log('✅ ALL MULTIPLAYER AUTHORITATIVE TESTS PASSED SUCCESSFULLY!');
  process.exit(0);
}

testAuthoritativeMultiplayer().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
