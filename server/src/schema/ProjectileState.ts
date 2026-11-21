import { Schema, type } from '@colyseus/schema';

export class ProjectileState extends Schema {
  @type('string') id: string = '';
  @type('string') ownerId: string = '';
  @type('string') weaponId: string = '';

  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;

  @type('number') vx: number = 0;
  @type('number') vy: number = 0;
  @type('number') vz: number = 0;

  @type('number') bouncesRemaining: number = 0;
  @type('number') createdAt: number = 0;

  // Internal
  radius: number = 0.25;
  damage: number = 35;
  blastRadius: number = 0;
  splashDamage: number = 0;
}
