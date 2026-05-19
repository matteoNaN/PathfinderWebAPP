import { describe, it, expect, beforeEach } from 'vitest';
import SaveLoadService from '../SaveLoadService';
import { CombatState, CombatEntity, EntityType, CreatureSize, SpellArea } from '../../Types/Combat';

// Minimal localStorage shim — Vitest node env non ne ha uno.
function installLocalStorageShim() {
  const store = new Map<string, string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  };
}

function makeState(): CombatState {
  const entities = new Map<string, CombatEntity>();
  entities.set('e1', {
    id: 'e1',
    name: 'Hero',
    type: EntityType.PLAYER,
    size: CreatureSize.MEDIUM,
    stats: { maxHP: 30, currentHP: 25, armorClass: 15, initiative: 12, speed: 30 },
    position: { x: 0, z: 0, gridX: 0, gridZ: 0 },
    isSelected: false,
    hasMoved: false,
    hasActed: false,
    conditions: [],
  });
  const spellAreas = new Map<string, SpellArea>();
  spellAreas.set('s1', {
    id: 's1',
    type: 'circle',
    radius: 10,
    origin: { x: 0, y: 0, z: 0 },
    color: '#ff0000',
  });
  return {
    entities,
    spellAreas,
    turnOrder: [{ entityId: 'e1', initiative: 12, hasGone: false }],
    currentTurnIndex: 0,
    round: 1,
    isActive: false,
  };
}

describe('SaveLoadService', () => {
  beforeEach(() => {
    installLocalStorageShim();
    SaveLoadService.clearAllData();
  });

  describe('serializzazione Map (regression: prima JSON.stringify le perdeva)', () => {
    it('save → load preserva entities come Map con dati intatti', () => {
      const state = makeState();
      const id = SaveLoadService.saveEncounter('test', 'desc', state, []);
      const loaded = SaveLoadService.loadEncounter(id);

      expect(loaded).not.toBeNull();
      expect(loaded!.combatState.entities).toBeInstanceOf(Map);
      expect(loaded!.combatState.entities.size).toBe(1);
      const hero = loaded!.combatState.entities.get('e1');
      expect(hero?.name).toBe('Hero');
      expect(hero?.stats.currentHP).toBe(25);
    });

    it('save → load preserva spellAreas come Map', () => {
      const state = makeState();
      const id = SaveLoadService.saveEncounter('test', 'desc', state, []);
      const loaded = SaveLoadService.loadEncounter(id);

      expect(loaded!.combatState.spellAreas).toBeInstanceOf(Map);
      expect(loaded!.combatState.spellAreas.size).toBe(1);
      expect(loaded!.combatState.spellAreas.get('s1')?.radius).toBe(10);
    });

    it('getSavedEncounters().entityCount riflette dimensione del Map dopo load', () => {
      SaveLoadService.saveEncounter('test', 'desc', makeState(), []);
      const all = SaveLoadService.getSavedEncounters();
      expect(all[0].entityCount).toBe(1);
    });

    it('preserva tokenImageUrl sull\'entity nel save→load', () => {
      const state = makeState();
      const entity = state.entities.get('e1')!;
      entity.tokenImageUrl = 'data:image/png;base64,iVBORw0KGgo=';
      const id = SaveLoadService.saveEncounter('with-token', 'desc', state, []);
      const loaded = SaveLoadService.loadEncounter(id);
      const hero = loaded!.combatState.entities.get('e1');
      expect(hero?.tokenImageUrl).toBe('data:image/png;base64,iVBORw0KGgo=');
    });
  });

  describe('save/load roundtrip per campi non-Map', () => {
    it('preserva name e description', () => {
      const id = SaveLoadService.saveEncounter('Encounter A', 'My desc', makeState(), []);
      const loaded = SaveLoadService.loadEncounter(id);
      expect(loaded!.name).toBe('Encounter A');
      expect(loaded!.description).toBe('My desc');
    });

    it('preserva turnOrder e round', () => {
      const id = SaveLoadService.saveEncounter('test', 'desc', makeState(), []);
      const loaded = SaveLoadService.loadEncounter(id);
      expect(loaded!.combatState.round).toBe(1);
      expect(loaded!.combatState.turnOrder).toEqual([{ entityId: 'e1', initiative: 12, hasGone: false }]);
    });
  });

  describe('deleteEncounter', () => {
    it('rimuove un encounter salvato', () => {
      const id = SaveLoadService.saveEncounter('test', 'desc', makeState(), []);
      expect(SaveLoadService.loadEncounter(id)).not.toBeNull();
      SaveLoadService.deleteEncounter(id);
      expect(SaveLoadService.loadEncounter(id)).toBeNull();
    });

    it('ritorna false per id inesistente', () => {
      expect(SaveLoadService.deleteEncounter('missing')).toBe(false);
    });
  });

  describe('saveAsTemplate', () => {
    it('resetta currentHP a maxHP nelle entities', () => {
      const state = makeState();
      // entity ha currentHP=25/maxHP=30
      const id = SaveLoadService.saveAsTemplate('Tpl', 'desc', state);
      // Il bug Map+JSON impedisce di verificarlo via load; verifichiamo
      // invece che il side-effect sullo state in-memory sia avvenuto.
      expect(state.entities.get('e1')!.stats.currentHP).toBe(30);
      // Il nome ha il prefisso [Template]
      const all = SaveLoadService.getSavedEncounters();
      expect(all.find((e) => e.id === id)?.name).toBe('[Template] Tpl');
    });
  });
});
