export interface StatusEffect {
  id: string;
  name: string;
  description: string;
  duration: number; // rounds remaining, -1 for permanent
  color: string;
  icon?: string;
}

export type StatusEffectPreset = Omit<StatusEffect, 'id'>;

export const PRESET_STATUS_EFFECTS: Record<string, StatusEffectPreset> = {
  poisoned: { name: 'Poisoned', description: 'Disadvantage on attack rolls and ability checks', duration: 10, color: '#8BC34A' },
  paralyzed: { name: 'Paralyzed', description: 'Incapacitated and cannot move or speak', duration: 5, color: '#9C27B0' },
  stunned: { name: 'Stunned', description: 'Incapacitated and cannot move', duration: 1, color: '#FF9800' },
  unconscious: { name: 'Unconscious', description: 'Incapacitated and unaware of surroundings', duration: -1, color: '#607D8B' },
  bleeding: { name: 'Bleeding', description: 'Takes 1d4 damage at start of turn', duration: 5, color: '#F44336' },
  blessed: { name: 'Blessed', description: '+1d4 to attack rolls and saving throws', duration: 10, color: '#FFD700' },
  hasted: { name: 'Hasted', description: 'Additional action and movement', duration: 10, color: '#00BCD4' },
  frightened: { name: 'Frightened', description: 'Disadvantage on ability checks and attacks', duration: 3, color: '#795548' },
};
