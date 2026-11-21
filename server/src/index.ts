import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server, matchMaker } from 'colyseus';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { PulsefireRoom } from './rooms/PulsefireRoom';

const port = Number(process.env.PORT || 2567);
const app = express();

app.use(cors());
app.use(express.json());

// HTTP API Endpoints
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    game: 'Pulsefire Arena',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: Date.now(),
  });
});

// List available public rooms
app.get('/api/rooms', async (req, res) => {
  try {
    const rooms = await matchMaker.query({ name: 'pulsefire_room' });
    const publicRooms = rooms
      .filter((r) => !r.metadata?.isPrivate && r.clients < r.maxClients)
      .map((r) => ({
        roomId: r.roomId,
        roomCode: r.metadata?.roomCode,
        mapId: r.metadata?.mapId,
        gameMode: r.metadata?.gameMode,
        clients: r.clients,
        maxClients: r.maxClients,
      }));
    res.json(publicRooms);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const server = http.createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({
    server,
  }),
});

// Register Pulsefire match room
gameServer.define('pulsefire_room', PulsefireRoom)
  .filterBy(['roomCode'])
  .enableRealtimeListing();

server.listen(port, () => {
  console.log(`===============================================`);
  console.log(`🚀 PULSEFIRE ARENA Authoritative Server running`);
  console.log(`   Port: ${port}`);
  console.log(`   WebSocket: ws://localhost:${port}`);
  console.log(`   Health: http://localhost:${port}/health`);
  console.log(`   Rooms API: http://localhost:${port}/api/rooms`);
  console.log(`===============================================`);
});
