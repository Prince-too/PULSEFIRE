import { Schema, MapSchema, ArraySchema, type } from '@colyseus/schema';
import { PlayerState } from './PlayerState';
import { ProjectileState } from './ProjectileState';
import { BarrierState, SmokeState, RecoveryFieldState, GrenadeState } from './TacticalEntityState';

export class PulsefireState extends Schema {
  @type('string') roomCode: string = '';
  @type('string') hostId: string = '';

  // Match Status: 'waiting' | 'starting' | 'in_progress' | 'ended'
  @type('string') matchStatus: string = 'waiting';
  @type('string') mapId: string = 'deadlock';
  @type('string') gameMode: string = 'tactical';

  // Tactical Round System: 'waiting' | 'buy_phase' | 'combat_phase' | 'bomb_planted' | 'bomb_defused' | 'bomb_exploded' | 'round_end' | 'halftime' | 'match_ended'
  @type('string') roundPhase: string = 'waiting';
  @type('number') currentRound: number = 1;
  @type('number') roundsToWin: number = 7;
  @type('number') alphaRoundsWon: number = 0;
  @type('number') bravoRoundsWon: number = 0;
  @type('number') phaseTimeRemaining: number = 0;
  @type('boolean') isHalftime: boolean = false;

  // Competitive Attack/Defend & Bomb Defusal State
  @type('string') attackerTeam: string = 'alpha';
  @type('string') defenderTeam: string = 'bravo';
  @type('string') bombState: string = 'none'; // 'none' | 'carried' | 'dropped' | 'planted' | 'defused' | 'exploded'
  @type('string') bombCarrierId: string = '';
  @type('string') bombSite: string = ''; // '' | 'A' | 'B'
  @type('number') bombX: number = 0;
  @type('number') bombY: number = 0;
  @type('number') bombZ: number = 0;
  @type('number') bombTimeRemaining: number = 0;
  @type('number') plantProgress: number = 0;
  @type('number') defuseProgress: number = 0;
  @type('string') plantingPlayerId: string = '';
  @type('string') defusingPlayerId: string = '';

  // Config limits
  @type('number') maxPlayers: number = 10;
  @type('number') scoreLimit: number = 7;
  @type('number') matchDuration: number = 1200;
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
  @type([ BarrierState ]) barriers = new ArraySchema<BarrierState>();
  @type([ SmokeState ]) smokes = new ArraySchema<SmokeState>();
  @type([ RecoveryFieldState ]) recoveryFields = new ArraySchema<RecoveryFieldState>();
  @type([ GrenadeState ]) grenades = new ArraySchema<GrenadeState>();
}
