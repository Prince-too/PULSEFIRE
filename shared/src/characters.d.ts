export declare enum CharacterId {
    SCOUT = "scout",
    ENGINEER = "engineer",
    DISRUPTOR = "disruptor",
    MEDIC = "medic",
    MOBILITY = "mobility",
    CONTROLLER = "controller"
}
export interface CharacterDef {
    id: CharacterId;
    name: string;
    role: string;
    callsign: string;
    tagline: string;
    accentColor: string;
    armorColor: string;
    secondaryColor: string;
    visorColor: string;
    ability: {
        id: string;
        name: string;
        tagline: string;
        cooldown: number;
        duration?: number;
        radius?: number;
        healAmount?: number;
        keybind: string;
    };
}
export declare const CHARACTER_REGISTRY: Record<CharacterId, CharacterDef>;
