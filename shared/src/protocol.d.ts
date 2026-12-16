export declare enum ProtocolMessage {
    PLAYER_INPUT = "player_input",
    PLAYER_FIRE = "player_fire",
    PLAYER_RELOAD = "player_reload",
    PLAYER_SWITCH_WEAPON = "player_switch_weapon",
    SET_READY = "set_ready",
    START_MATCH = "start_match",
    UPDATE_ROOM_SETTINGS = "update_room_settings",
    SEND_CHAT = "send_chat",
    BUY_ITEM = "buy_item",
    SELECT_CHARACTER = "select_character",
    USE_ABILITY = "use_ability",
    THROW_GRENADE = "throw_grenade",
    BOMB_PLANT_START = "bomb_plant_start",
    BOMB_PLANT_CANCEL = "bomb_plant_cancel",
    BOMB_DEFUSE_START = "bomb_defuse_start",
    BOMB_DEFUSE_CANCEL = "bomb_defuse_cancel",
    WEAPON_FIRED = "weapon_fired",
    ABILITY_ACTIVATED = "ability_activated",
    ABILITY_EFFECT_SPAWNED = "ability_effect_spawned",
    GRENADE_DETONATED = "grenade_detonated",
    PLAYER_FLASHED = "player_flashed",
    RADAR_PING = "radar_ping",
    SIGNAL_JAMMED = "signal_jammed",
    BOMB_EVENT = "bomb_event",
    KILL_FEED = "kill_feed",
    HIT_NOTIFICATION = "hit_notification",
    DAMAGE_RECEIVED = "damage_received",
    PLAYER_RESPAWNED = "player_respawned",
    MATCH_COUNTDOWN = "match_countdown",
    ROUND_PHASE_CHANGE = "round_phase_change",
    ROUND_ENDED = "round_ended",
    MATCH_ENDED = "match_ended",
    PROJECTILE_SPAWNED = "projectile_spawned",
    PROJECTILE_BOUNCED = "projectile_bounced",
    PROJECTILE_EXPLODED = "projectile_exploded",
    CHAT_BROADCAST = "chat_broadcast"
}
export interface PlayerInputPayload {
    seq: number;
    forward: number;
    strafe: number;
    jump: boolean;
    sprint: boolean;
    crouch?: boolean;
    yaw: number;
    pitch: number;
    timestamp: number;
}
export interface PlayerFirePayload {
    weaponId: string;
    origin: {
        x: number;
        y: number;
        z: number;
    };
    direction: {
        x: number;
        y: number;
        z: number;
    };
    timestamp: number;
}
export interface WeaponFiredBroadcast {
    shooterId: string;
    playerId?: string;
    tracerId?: string;
    weaponId: string;
    origin: {
        x: number;
        y: number;
        z: number;
    };
    direction: {
        x: number;
        y: number;
        z: number;
    };
    endPoint: {
        x: number;
        y: number;
        z: number;
    };
    isHit: boolean;
    isHeadshot?: boolean;
}
export interface AbilityActivatedPayload {
    ownerId: string;
    ownerName: string;
    ownerTeam: string;
    characterId: string;
    abilityId: string;
    origin: {
        x: number;
        y: number;
        z: number;
    };
    direction: {
        x: number;
        y: number;
        z: number;
    };
    duration: number;
    radius: number;
}
export interface BuyItemPayload {
    category: 'weapon' | 'armor' | 'utility';
    itemId: string;
}
export interface ThrowGrenadePayload {
    grenadeId: 'frag' | 'flash' | 'smoke';
    origin: {
        x: number;
        y: number;
        z: number;
    };
    direction: {
        x: number;
        y: number;
        z: number;
    };
}
export interface GrenadeDetonatedPayload {
    id: string;
    grenadeId: 'frag' | 'flash' | 'smoke';
    position: {
        x: number;
        y: number;
        z: number;
    };
    ownerId: string;
}
export interface PlayerFlashedPayload {
    intensity: number;
    duration: number;
}
export interface RoundPhaseChangePayload {
    phase: 'waiting' | 'buy_phase' | 'combat_phase' | 'round_end' | 'match_end';
    currentRound: number;
    roundNumber?: number;
    alphaRoundsWon: number;
    bravoRoundsWon: number;
    timeRemaining: number;
}
export interface RoundEndedPayload {
    roundNumber?: number;
    winningTeam: 'alpha' | 'bravo';
    reason: string;
    alphaRoundsWon: number;
    bravoRoundsWon: number;
}
export interface HitNotificationPayload {
    targetId: string;
    targetName: string;
    damage: number;
    isHeadshot: boolean;
    isFatal: boolean;
    newHealth: number;
}
export interface DamageReceivedPayload {
    attackerId: string;
    attackerName: string;
    damage: number;
    isHeadshot: boolean;
    newHealth: number;
    newArmor?: number;
    attackerPosition?: {
        x: number;
        y: number;
        z: number;
    };
}
export interface KillFeedItem {
    id: string;
    killerId: string;
    killerName: string;
    killerTeam?: string;
    victimId: string;
    victimName: string;
    victimTeam?: string;
    weaponId: string;
    isHeadshot: boolean;
    timestamp: number;
}
export interface ProjectileSpawnPayload {
    id: string;
    ownerId: string;
    weaponId: string;
    position: {
        x: number;
        y: number;
        z: number;
    };
    velocity: {
        x: number;
        y: number;
        z: number;
    };
    bouncesRemaining: number;
}
export interface ProjectileExplodedPayload {
    id: string;
    weaponId: string;
    position: {
        x: number;
        y: number;
        z: number;
    };
    radius: number;
}
export interface RadarPingPayload {
    origin: {
        x: number;
        y: number;
        z: number;
    };
    radius: number;
    duration: number;
    targets: Array<{
        id: string;
        name: string;
        team: string;
        x: number;
        y: number;
        z: number;
    }>;
}
export interface SignalJammedPayload {
    origin: {
        x: number;
        y: number;
        z: number;
    };
    radius: number;
    duration: number;
}
export interface BombEventPayload {
    type: 'assigned' | 'dropped' | 'picked_up' | 'planted' | 'defused' | 'exploded' | 'halftime';
    playerId?: string;
    playerName?: string;
    site?: 'A' | 'B';
    attackerTeam?: string;
    defenderTeam?: string;
    x?: number;
    y?: number;
    z?: number;
}
