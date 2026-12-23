import { Schema, type } from '@colyseus/schema';

export class PlayerState extends Schema {
  @type('string') id: string = '';
  @type('string') name: string = 'Agent';
  @type('string') team: string = 'none'; // 'alpha' | 'bravo' | 'none'
  @type('string') characterId: string = 'scout'; // 'scout' | 'engineer' | 'disruptor' | 'medic' | 'mobility' | 'controller'
  @type('boolean') isReady: boolean = false;
  @type('boolean') isHost: boolean = false;
  @type('boolean') isDead: boolean = false;

  // Transform / Kinetics
  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 0;
  @type('number') vx: number = 0;
  @type('number') vy: number = 0;
  @type('number') vz: number = 0;
  @type('number') yaw: number = 0;
  @type('number') pitch: number = 0;
  @type('boolean') isGrounded: boolean = true;
  @type('boolean') isCrouching: boolean = false;

  // Combat Status
  @type('number') health: number = 100;
  @type('number') maxHealth: number = 100;
  @type('number') armor: number = 0;
  @type('number') maxArmor: number = 50;
  @type('number') credits: number = 800; // Starting tactical cash
  @type('number') kills: number = 0;
  @type('number') deaths: number = 0;
  @type('number') score: number = 0;
  @type('number') ping: number = 0;

  // Weapon & Inventory Slots
  @type('string') primaryWeapon: string = '';
  @type('string') secondaryWeapon: string = 'sidearm';
  @type('string') currentWeapon: string = 'sidearm';
  @type('number') ammo: number = 12;
  @type('number') reserveAmmo: number = 36;
  @type('boolean') isReloading: boolean = false;
  @type('number') gunGameLevel: number = 0;

  // Tactical Ability System
  @type('number') abilityCooldownSeconds: number = 0;
  @type('boolean') isAbilityActive: boolean = false;

  // Attackers carry the sector charge in tactical rounds
  @type('boolean') hasBomb: boolean = false;

  // Throwable Grenades Inventory
  @type('number') fragGrenades: number = 0;
  @type('number') flashGrenades: number = 0;
  @type('number') smokeGrenades: number = 0;

  // Internal authoritative timers and tracking
  lastInputSeq: number = 0;
  lastInputTime: number = 0;
  lastShotTime: number = 0;
  reloadEndTime: number = 0;
  respawnTime: number = 0;
  abilityReadyTime: number = 0;
  dashEndTime: number = 0;
  dashVx: number = 0;
  dashVz: number = 0;
  jammedUntil: number = 0;

  // Persistent weapon ammo per loadout to prevent ammo duplication on weapon switch
  loadoutAmmo: Record<string, { ammo: number; reserveAmmo: number }> = {};
}
