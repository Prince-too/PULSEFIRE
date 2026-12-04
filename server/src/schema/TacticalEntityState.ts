import { Schema, type } from '@colyseus/schema';

export class BarrierState extends Schema {
  @type('string') id: string = '';
  @type('string') ownerId: string = '';
  @type('string') ownerTeam: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') yaw: number = 0;
  @type('number') health: number = 300;
  @type('number') maxHealth: number = 300;
  @type('number') expiresAt: number = 0;
}

export class SmokeState extends Schema {
  @type('string') id: string = '';
  @type('string') ownerId: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') radius: number = 6.5;
  @type('number') expiresAt: number = 0;
}

export class RecoveryFieldState extends Schema {
  @type('string') id: string = '';
  @type('string') ownerId: string = '';
  @type('string') ownerTeam: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') radius: number = 8.0;
  @type('number') expiresAt: number = 0;
}

export class GrenadeState extends Schema {
  @type('string') id: string = '';
  @type('string') grenadeId: string = 'frag';
  @type('string') ownerId: string = '';
  @type('string') ownerTeam: string = '';
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') vx: number = 0;
  @type('number') vy: number = 0;
  @type('number') vz: number = 0;
  @type('number') fuseAt: number = 0;
}
