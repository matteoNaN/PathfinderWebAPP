import { create } from 'zustand';
import { CombatEntity, CombatState, Position, SpellArea, TurnOrder } from '../Types/Combat';
import eventBus from '../Events/eventBus';

interface CombatStoreState {
  entities: Map<string, CombatEntity>;
  turnOrder: TurnOrder[];
  currentTurnIndex: number;
  round: number;
  isActive: boolean;
  selectedEntityId: string | undefined;
  spellAreas: Map<string, SpellArea>;

  // Entity management
  addEntity: (entity: Omit<CombatEntity, 'id'>) => string;
  removeEntity: (entityId: string) => void;
  moveEntity: (entityId: string, newPosition: Position) => boolean;
  updateEntityStats: (
    entityId: string,
    updates: Partial<{ currentHP: number; maxHP: number; armorClass: number; speed: number; initiative: number }>,
  ) => void;
  renameEntity: (entityId: string, newName: string) => void;
  setEntityTokenImage: (entityId: string, tokenImageUrl: string | null) => void;
  addCondition: (entityId: string, condition: string) => void;
  removeCondition: (entityId: string, condition: string) => void;
  selectEntity: (entityId: string) => void;
  setEntityFlying: (entityId: string, height: number) => void;
  landEntity: (entityId: string) => void;

  // Combat flow
  startCombat: () => void;
  endCombat: () => void;
  nextTurn: () => void;
  setEntityInitiative: (entityId: string, initiative: number) => void;
  swapInitiativeOrder: (fromIndex: number, toIndex: number) => void;

  // Spell areas
  createSpellArea: (area: Omit<SpellArea, 'id' | 'meshId'>) => string;
  removeSpellArea: (areaId: string) => void;
  clearAllSpellAreas: () => void;

  // Serialization / load
  replaceState: (state: CombatState) => void;
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

function rollInitiative(entities: Map<string, CombatEntity>): void {
  entities.forEach((entity) => {
    const roll = Math.floor(Math.random() * 20) + 1;
    const dexModifier = 2;
    entity.stats.initiative = roll + dexModifier;
  });
}

function buildTurnOrder(entities: Map<string, CombatEntity>): TurnOrder[] {
  return Array.from(entities.values())
    .map((e) => ({ entityId: e.id, initiative: e.stats.initiative, hasGone: false }))
    .sort((a, b) => b.initiative - a.initiative);
}

function canMove(entity: CombatEntity, newPosition: Position): boolean {
  const distance = Math.sqrt(
    (newPosition.x - entity.position.x) ** 2 + (newPosition.z - entity.position.z) ** 2,
  );
  return distance * 5 <= entity.stats.speed;
}

export const useCombatStore = create<CombatStoreState>((set, get) => ({
  entities: new Map(),
  turnOrder: [],
  currentTurnIndex: 0,
  round: 1,
  isActive: false,
  selectedEntityId: undefined,
  spellAreas: new Map(),

  addEntity: (entity) => {
    const id = generateId();
    const newEntity: CombatEntity = {
      ...entity,
      id,
      isSelected: false,
      hasMoved: false,
      hasActed: false,
      conditions: entity.conditions ?? [],
    };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(id, newEntity);
      const turnOrder = s.isActive ? buildTurnOrder(entities) : s.turnOrder;
      return { entities, turnOrder };
    });
    eventBus.emit('entityAdded', newEntity);
    return id;
  },

  removeEntity: (entityId) => {
    const state = get();
    if (!state.entities.has(entityId)) return;
    set((s) => {
      const entities = new Map(s.entities);
      entities.delete(entityId);
      const turnOrder = s.turnOrder.filter((t) => t.entityId !== entityId);
      const currentTurnIndex = s.currentTurnIndex >= turnOrder.length ? 0 : s.currentTurnIndex;
      const selectedEntityId = s.selectedEntityId === entityId ? undefined : s.selectedEntityId;
      return { entities, turnOrder, currentTurnIndex, selectedEntityId };
    });
    eventBus.emit('entityRemoved', entityId);
  },

  moveEntity: (entityId, newPosition) => {
    const state = get();
    const entity = state.entities.get(entityId);
    if (!entity) return false;
    if (state.isActive && !canMove(entity, newPosition)) return false;

    set((s) => {
      const entities = new Map(s.entities);
      const updated: CombatEntity = {
        ...entity,
        position: newPosition,
        hasMoved: s.isActive ? true : entity.hasMoved,
      };
      entities.set(entityId, updated);
      return { entities };
    });
    return true;
  },

  updateEntityStats: (entityId, updates) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated: CombatEntity = {
      ...entity,
      stats: { ...entity.stats, ...updates },
    };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  renameEntity: (entityId, newName) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated = { ...entity, name: newName };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  setEntityTokenImage: (entityId, tokenImageUrl) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated: CombatEntity = {
      ...entity,
      tokenImageUrl: tokenImageUrl ?? undefined,
    };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  addCondition: (entityId, condition) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated = { ...entity, conditions: [...entity.conditions, condition] };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  removeCondition: (entityId, condition) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated = { ...entity, conditions: entity.conditions.filter((c) => c !== condition) };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  selectEntity: (entityId) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    set((s) => {
      const entities = new Map(s.entities);
      entities.forEach((e, id) => {
        entities.set(id, { ...e, isSelected: false });
      });
      entities.set(entityId, { ...entity, isSelected: true });
      return { entities, selectedEntityId: entityId };
    });
    eventBus.emit('entitySelected', { ...entity, isSelected: true });
  },

  setEntityFlying: (entityId, height) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated: CombatEntity = {
      ...entity,
      isFlying: true,
      flyingHeight: height,
      position: { ...entity.position, y: (height / 5) * 1.5 },
    };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  landEntity: (entityId) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated: CombatEntity = {
      ...entity,
      isFlying: false,
      flyingHeight: 0,
      position: { ...entity.position, y: 0 },
    };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      return { entities };
    });
    eventBus.emit('entityUpdated', updated);
  },

  startCombat: () => {
    const state = get();
    if (state.entities.size === 0) return;

    const entities = new Map(state.entities);
    rollInitiative(entities);
    const turnOrder = buildTurnOrder(entities);

    set({ entities, turnOrder, currentTurnIndex: 0, round: 1, isActive: true });
    eventBus.emit('combatStarted', {
      entities,
      turnOrder,
      currentTurnIndex: 0,
      round: 1,
      isActive: true,
      spellAreas: state.spellAreas,
    });
  },

  endCombat: () => {
    set((s) => {
      const entities = new Map(s.entities);
      entities.forEach((e, id) => {
        entities.set(id, { ...e, hasMoved: false, hasActed: false, isSelected: false });
      });
      return { entities, isActive: false };
    });
    eventBus.emit('combatEnded');
  },

  nextTurn: () => {
    const state = get();
    if (!state.isActive || state.turnOrder.length === 0) return;

    const entities = new Map(state.entities);
    const currentTurn = state.turnOrder[state.currentTurnIndex];
    if (currentTurn) {
      const currentEntity = entities.get(currentTurn.entityId);
      if (currentEntity) {
        entities.set(currentTurn.entityId, { ...currentEntity, hasMoved: false, hasActed: false });
      }
    }

    let nextIndex = state.currentTurnIndex + 1;
    let round = state.round;
    if (nextIndex >= state.turnOrder.length) {
      nextIndex = 0;
      round += 1;
      eventBus.emit('newRound', round);
    }

    const nextTurnEntry = state.turnOrder[nextIndex];
    const nextEntity = entities.get(nextTurnEntry.entityId) ?? null;
    const selectedEntityId = nextEntity?.id;

    set({ entities, currentTurnIndex: nextIndex, round, selectedEntityId });
    if (nextEntity) {
      eventBus.emit('turnChanged', { entity: nextEntity, round });
    }
  },

  setEntityInitiative: (entityId, initiative) => {
    const entity = get().entities.get(entityId);
    if (!entity) return;
    const updated = { ...entity, stats: { ...entity.stats, initiative } };
    set((s) => {
      const entities = new Map(s.entities);
      entities.set(entityId, updated);
      const turnOrder = buildTurnOrder(entities);
      return { entities, turnOrder };
    });
    eventBus.emit('turnOrderChanged', {
      entities: get().entities,
      turnOrder: get().turnOrder,
      currentTurnIndex: get().currentTurnIndex,
      round: get().round,
      isActive: get().isActive,
      spellAreas: get().spellAreas,
    });
  },

  swapInitiativeOrder: (fromIndex, toIndex) => {
    const state = get();
    if (
      fromIndex < 0 || toIndex < 0 ||
      fromIndex >= state.turnOrder.length || toIndex >= state.turnOrder.length
    ) {
      return;
    }
    const turnOrder = [...state.turnOrder];
    [turnOrder[fromIndex], turnOrder[toIndex]] = [turnOrder[toIndex], turnOrder[fromIndex]];
    let currentTurnIndex = state.currentTurnIndex;
    if (currentTurnIndex === fromIndex) currentTurnIndex = toIndex;
    else if (currentTurnIndex === toIndex) currentTurnIndex = fromIndex;
    set({ turnOrder, currentTurnIndex });
    eventBus.emit('turnOrderChanged', {
      entities: get().entities,
      turnOrder,
      currentTurnIndex,
      round: state.round,
      isActive: state.isActive,
      spellAreas: state.spellAreas,
    });
  },

  createSpellArea: (area) => {
    const id = generateId();
    const spellArea: SpellArea = { ...area, id };
    set((s) => {
      const spellAreas = new Map(s.spellAreas);
      spellAreas.set(id, spellArea);
      return { spellAreas };
    });
    return id;
  },

  removeSpellArea: (areaId) => {
    set((s) => {
      const spellAreas = new Map(s.spellAreas);
      spellAreas.delete(areaId);
      return { spellAreas };
    });
  },

  clearAllSpellAreas: () => {
    set({ spellAreas: new Map() });
  },

  replaceState: (newState) => {
    set({
      entities: new Map(newState.entities),
      turnOrder: [...newState.turnOrder],
      currentTurnIndex: newState.currentTurnIndex,
      round: newState.round,
      isActive: newState.isActive,
      selectedEntityId: newState.selectedEntityId,
      spellAreas: new Map(newState.spellAreas),
    });
  },
}));

// Helper selectors (per CombatService facade e callers esterni)
export function getCurrentEntity(): CombatEntity | null {
  const state = useCombatStore.getState();
  if (state.turnOrder.length === 0) return null;
  const currentTurn = state.turnOrder[state.currentTurnIndex];
  return state.entities.get(currentTurn.entityId) ?? null;
}

export function getCombatStateSnapshot(): CombatState {
  const s = useCombatStore.getState();
  return {
    entities: s.entities,
    turnOrder: s.turnOrder,
    currentTurnIndex: s.currentTurnIndex,
    round: s.round,
    isActive: s.isActive,
    selectedEntityId: s.selectedEntityId,
    spellAreas: s.spellAreas,
  };
}
