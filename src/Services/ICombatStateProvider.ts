import { CombatEntity, SpellArea } from '../Types/Combat';

export interface ICombatStateProvider {
  getEntity(id: string): CombatEntity | undefined;
  calculateDistance(id1: string, id2: string): number;
  createSpellArea(area: Omit<SpellArea, 'id' | 'meshId'>): string;
  removeSpellArea(id: string): void;
}
