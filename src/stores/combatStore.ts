import { create } from 'zustand';
import { CombatEntity, SpellArea } from '../Types/Combat';

interface CombatStoreState {
  entities: Map<string, CombatEntity>;
  turnOrder: { entityId: string; initiative: number; hasGone: boolean }[];
  currentTurnIndex: number;
  round: number;
  isActive: boolean;
  selectedEntityId: string | undefined;
  spellAreas: Map<string, SpellArea>;

  // Actions — called by CombatService after mutations
  syncFromService: (state: {
    entities: Map<string, CombatEntity>;
    turnOrder: { entityId: string; initiative: number; hasGone: boolean }[];
    currentTurnIndex: number;
    round: number;
    isActive: boolean;
    selectedEntityId?: string;
    spellAreas: Map<string, SpellArea>;
  }) => void;
}

export const useCombatStore = create<CombatStoreState>((set) => ({
  entities: new Map(),
  turnOrder: [],
  currentTurnIndex: 0,
  round: 1,
  isActive: false,
  selectedEntityId: undefined,
  spellAreas: new Map(),

  syncFromService: (state) =>
    set({
      entities: new Map(state.entities),
      turnOrder: [...state.turnOrder],
      currentTurnIndex: state.currentTurnIndex,
      round: state.round,
      isActive: state.isActive,
      selectedEntityId: state.selectedEntityId,
      spellAreas: new Map(state.spellAreas),
    }),
}));
