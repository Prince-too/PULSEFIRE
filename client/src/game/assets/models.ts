import { WeaponId } from '../../../../shared/src/weapons';

export const WEAPON_MODEL: Record<string, string> = {
  [WeaponId.SIDEARM]: '/models/apex9.glb',
  [WeaponId.PULSE_RIFLE]: '/models/pulse_carbine.glb',
  [WeaponId.BURST_RIFLE]: '/models/valkyrie.glb',
  [WeaponId.HEAVY_SHOTGUN]: '/models/breach12.glb',
  [WeaponId.PRECISION_RIFLE]: '/models/spectre.glb',
  [WeaponId.HEAVY_LAUNCHER]: '/models/titan.glb',
};

export const GRENADE_MODEL = {
  frag: '/models/frag.glb',
  flash: '/models/flash.glb',
  smoke: '/models/smoke.glb',
} as const;

export const OPERATOR_COLORS: Record<string, { cloth: string; accent: string }> = {
  scout: { cloth: '#1d3b6e', accent: '#38bdf8' },
  engineer: { cloth: '#4b5d36', accent: '#f59e0b' },
  disruptor: { cloth: '#16161d', accent: '#a855f7' },
  medic: { cloth: '#e7e5e4', accent: '#14b8a6' },
  mobility: { cloth: '#18181b', accent: '#ef4444' },
  controller: { cloth: '#121018', accent: '#8b5cf6' },
};

export function accessoryVisible(characterId: string, name: string) {
  const cipher = characterId === 'disruptor';
  const mason = characterId === 'engineer';
  const onyx = characterId === 'controller';
  const vector = characterId === 'scout';
  if (name === 'acc_mask') return cipher;
  if (name === 'acc_hood' || name === 'acc_cape') return onyx;
  if (name === 'acc_plate') return mason;
  if (name === 'acc_collar') return cipher || vector;
  if (name === 'acc_visor') return vector;
  if (name === 'acc_medic') return characterId === 'medic';
  if (name === 'acc_stripe') return characterId === 'mobility';
  if (name === 'acc_pack') return mason || vector || characterId === 'medic' || characterId === 'mobility';
  return true;
}
