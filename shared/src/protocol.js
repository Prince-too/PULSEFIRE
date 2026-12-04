"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProtocolMessage = void 0;
var ProtocolMessage;
(function (ProtocolMessage) {
    // Client -> Server
    ProtocolMessage["PLAYER_INPUT"] = "player_input";
    ProtocolMessage["PLAYER_FIRE"] = "player_fire";
    ProtocolMessage["PLAYER_RELOAD"] = "player_reload";
    ProtocolMessage["PLAYER_SWITCH_WEAPON"] = "player_switch_weapon";
    ProtocolMessage["SET_READY"] = "set_ready";
    ProtocolMessage["START_MATCH"] = "start_match";
    ProtocolMessage["UPDATE_ROOM_SETTINGS"] = "update_room_settings";
    ProtocolMessage["SEND_CHAT"] = "send_chat";
    ProtocolMessage["BUY_ITEM"] = "buy_item";
    ProtocolMessage["SELECT_CHARACTER"] = "select_character";
    ProtocolMessage["USE_ABILITY"] = "use_ability";
    ProtocolMessage["THROW_GRENADE"] = "throw_grenade";
    // Server -> Client RPC / Broadcasts
    ProtocolMessage["WEAPON_FIRED"] = "weapon_fired";
    ProtocolMessage["ABILITY_ACTIVATED"] = "ability_activated";
    ProtocolMessage["ABILITY_EFFECT_SPAWNED"] = "ability_effect_spawned";
    ProtocolMessage["GRENADE_DETONATED"] = "grenade_detonated";
    ProtocolMessage["PLAYER_FLASHED"] = "player_flashed";
    ProtocolMessage["KILL_FEED"] = "kill_feed";
    ProtocolMessage["HIT_NOTIFICATION"] = "hit_notification";
    ProtocolMessage["DAMAGE_RECEIVED"] = "damage_received";
    ProtocolMessage["PLAYER_RESPAWNED"] = "player_respawned";
    ProtocolMessage["MATCH_COUNTDOWN"] = "match_countdown";
    ProtocolMessage["ROUND_PHASE_CHANGE"] = "round_phase_change";
    ProtocolMessage["ROUND_ENDED"] = "round_ended";
    ProtocolMessage["MATCH_ENDED"] = "match_ended";
    ProtocolMessage["PROJECTILE_SPAWNED"] = "projectile_spawned";
    ProtocolMessage["PROJECTILE_BOUNCED"] = "projectile_bounced";
    ProtocolMessage["PROJECTILE_EXPLODED"] = "projectile_exploded";
    ProtocolMessage["CHAT_BROADCAST"] = "chat_broadcast";
})(ProtocolMessage || (exports.ProtocolMessage = ProtocolMessage = {}));
