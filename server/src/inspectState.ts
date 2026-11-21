import { Client } from '../../client/node_modules/colyseus.js';

async function inspectState() {
  const client = new Client('ws://localhost:2567');
  const room = await client.joinOrCreate('pulsefire_room', {
    roomCode: 'INSPECT',
    playerName: 'Tester',
  });

  room.onStateChange((state) => {
    console.log('Received state update from server:');
    console.log('Keys on state:', Object.keys(state));
    console.log('roomCode:', state.roomCode);
    console.log('matchStatus:', state.matchStatus);
    console.log('players:', state.players);
    console.log('players type:', typeof state.players, state.players?.constructor?.name);
    if (state.players) {
      console.log('players size/length:', (state.players as any).size, (state.players as any).length);
      state.players.forEach((val: any, key: string) => {
        console.log('  Player in map:', key, val?.name);
      });
    }
  });

  await new Promise((r) => setTimeout(r, 2000));
  room.leave();
  process.exit(0);
}

inspectState();
