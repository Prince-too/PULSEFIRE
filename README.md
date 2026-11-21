# Pulsefire Arena

An original, open-source 3D browser multiplayer first-person arena game built with Next.js, Three.js, React Three Fiber, Rapier physics, and an authoritative Colyseus WebSocket server.

## Features

- **Authoritative Multiplayer**: Colyseus server runs the physics validation, hitscan verification, line-of-sight checks, projectile simulation, and match timer at 30Hz.
- **Room System**: Create or join custom rooms with 6-character room codes or discover public rooms via the HTTP room API. Supports up to 20 concurrent players per room.
- **Game Modes**: Free For All (FFA), Team Deathmatch (TDM), and Gun Game weapon progression.
- **Weapon Arsenal**: Five unique procedural weapons (Pulse Rifle, Boomstick, Railshot, Bounce Gun, Plasma Cannon) with custom recoil, audio, and projectile ballistics.
- **Procedural Low-Poly Arenas**: Neon Factory, Rooftop Rush, and Space Junkyard with dynamic jump pads and tactical cover.
- **Synthesized Web Audio**: Zero external audio asset dependencies. All weapon fire, hit markers, reloads, and explosions are procedurally synthesized using the Web Audio API.

## Project Architecture

```
├── shared/     # Shared TypeScript schemas, weapon stats, map definitions, network protocol
├── server/     # Authoritative Node.js + Colyseus WebSocket server (port 2567)
└── client/     # Next.js 14 frontend, Three.js / React Three Fiber engine, Tailwind CSS UI (port 3000)
```

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation

```bash
# Install shared module
cd shared && npm install && npm run build

# Install server module
cd ../server && npm install && npm run build

# Install client module
cd ../client && npm install
```

### Running in Development

Run both the authoritative server and client:

1. Start the authoritative game server:
   ```bash
   cd server
   npm run dev
   # Runs on ws://localhost:2567
   ```

2. Start the web frontend:
   ```bash
   cd client
   npm run dev
   # Runs on http://localhost:3000
   ```

3. Open `http://localhost:3000` in your web browser.

## License

MIT License.
