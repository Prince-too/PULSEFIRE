export declare enum ProtocolMessage {
    PLAYER_INPUT = "player_input",
    PLAYER_FIRE = "player_fire",
    PLAYER_RELOAD = "player_reload",
    PLAYER_SWITCH_WEAPON = "player_switch_weapon",
    SET_READY = "set_ready",
    START_MATCH = "start_match",
    UPDATE_ROOM_SETTINGS = "update_room_settings",
    SEND_CHAT = "send_chat",
    KILL_FEED = "kill_feed",
    HIT_NOTIFICATION = "hit_notification",
    DAMAGE_RECEIVED = "damage_received",
    PLAYER_RESPAWNED = "player_respawned",
    MATCH_COUNTDOWN = "match_countdown",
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
