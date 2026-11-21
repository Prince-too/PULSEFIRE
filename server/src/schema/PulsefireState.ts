import { Schema, MapSchema, ArraySchema, type } from '@colyseus/schema';
import { PlayerState } from './PlayerState';
import { ProjectileState } from './ProjectileState';

export class PulsefireState extends Schema {
  @type('string') roomCode: string = '';
  @type('string') hostId: string = '';

  // Match Status: 'waiting' | 'starting' | 'in_progress' | 'ended'
  @type('string') matchStatus: string = 'waiting';
  @type('string') mapId: string = 'neon_factory';
  @type('string') gameMode: string = 'ffa';

  // Config limits
  @type('number') maxPlayers: number = 20;
  @type('number') scoreLimit: number = 20;
  @type('number') matchDuration: number = 300; // in seconds
  @type('boolean') friendlyFire: boolean = false;
  @type('boolean') isPrivate: boolean = false;

  // Realtime match timers
  @type('number') matchTimeRemaining: number = 300;
  @type('number') countdownSeconds: number = 0;

  // Team scores
  @type('number') alphaScore: number = 0;
  @type('number') bravoScore: number = 0;

  // Post match outcome
  @type('string') winnerId: string = '';
  @type('string') winnerName: string = '';
  @type('string') winningTeam: string = '';

  // Entities
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type([ ProjectileState ]) projectiles = new ArraySchema<ProjectileState>();
}
