import { Schema, type } from '@colyseus/schema';

export class PlayerState extends Schema {
  @type('string') id: string = '';
  @type('string') name: string = 'Agent';
  @type('string') team: string = 'none'; // 'alpha' | 'bravo' | 'none'
  @type('boolean') isReady: boolean = false;
  @type('boolean') isHost: boolean = false;
  @type('boolean') isDead: boolean = false;

  // Transform / Kinetics
  @type('number') x: number = 0;
  @type('number') y: number = 1.2;
  @type('number') z: number = 0;
  @type('number') vx: number = 0;
  @type('number') vy: number = 0;
  @type('number') vz: number = 0;
  @type('number') yaw: number = 0;
  @type('number') pitch: number = 0;
  @type('boolean') isGrounded: boolean = true;

  // Combat Status
  @type('number') health: number = 100;
  @type('number') maxHealth: number = 100;
  @type('number') kills: number = 0;
  @type('number') deaths: number = 0;
  @type('number') score: number = 0;
  @type('number') ping: number = 0;

  // Weapon System
  @type('string') currentWeapon: string = 'pulse_rifle';
  @type('number') ammo: number = 30;
  @type('boolean') isReloading: boolean = false;
  @type('number') gunGameLevel: number = 0;

  // Internal authoritative timers and anti-cheat tracking (not sent to clients)
  lastInputSeq: number = 0;
  lastInputTime: number = 0;
  lastShotTime: number = 0;
  reloadEndTime: number = 0;
  respawnTime: number = 0;
}
