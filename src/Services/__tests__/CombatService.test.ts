import { describe, it, expect, beforeEach } from 'vitest';
import CombatService from '../CombatService';
import { CombatEntity, CombatState, EntityType, CreatureSize } from '../../Types/Combat';

// Reset del singleton tra test (rebuild dello stato interno).
function resetService() {
  const initialState: CombatState = {
    entities: new Map(),
    turnOrder: [],
    currentTurnIndex: 0,
    round: 1,
    isActive: false,
    spellAreas: new Map(),
  };
  (CombatService as unknown as { _combatState: CombatState })._combatState = initialState;
}

function baseEntity(overrides: Partial<Omit<CombatEntity, 'id'>> = {}): Omit<CombatEntity, 'id'> {
  return {
    name: 'Hero',
    type: EntityType.PLAYER,
    size: CreatureSize.MEDIUM,
    stats: { maxHP: 30, currentHP: 30, armorClass: 15, initiative: 0, speed: 30 },
    position: { x: 0, z: 0, gridX: 0, gridZ: 0 },
    isSelected: false,
    hasMoved: false,
    hasActed: false,
    conditions: [],
    ...overrides,
  };
}

describe('CombatService', () => {
  beforeEach(() => {
    resetService();
  });

  describe('addEntity / removeEntity', () => {
    it('aggiunge un\'entità con id generato e la indicizza in entities', async () => {
      const id = await CombatService.addEntity(baseEntity({ name: 'Aragorn' }));
      const e = CombatService.getEntity(id);
      expect(e?.name).toBe('Aragorn');
      expect(CombatService.getAllEntities()).toHaveLength(1);
    });

    it('rimuove l\'entità dallo state e dal turnOrder', async () => {
      const id = await CombatService.addEntity(baseEntity());
      CombatService.startCombat();
      CombatService.removeEntity(id);
      expect(CombatService.getEntity(id)).toBeUndefined();
      expect(CombatService.getCombatState().turnOrder).toHaveLength(0);
    });

    it('removeEntity è no-op per id inesistente', () => {
      expect(() => CombatService.removeEntity('missing')).not.toThrow();
    });
  });

  describe('startCombat', () => {
    it('è no-op senza entità', () => {
      CombatService.startCombat();
      expect(CombatService.getCombatState().isActive).toBe(false);
    });

    it('attiva combat e calcola turnOrder ordinato per initiative (desc)', async () => {
      await CombatService.addEntity(baseEntity({ name: 'A', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 5, speed: 30 } }));
      await CombatService.addEntity(baseEntity({ name: 'B', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 18, speed: 30 } }));
      await CombatService.addEntity(baseEntity({ name: 'C', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 12, speed: 30 } }));

      CombatService.startCombat();
      const state = CombatService.getCombatState();
      expect(state.isActive).toBe(true);
      expect(state.round).toBe(1);
      expect(state.turnOrder.length).toBe(3);
      const initiatives = state.turnOrder.map((t) => t.initiative);
      // Ordine decrescente per initiative
      expect(initiatives[0]).toBeGreaterThanOrEqual(initiatives[1]);
      expect(initiatives[1]).toBeGreaterThanOrEqual(initiatives[2]);
    });
  });

  describe('nextTurn', () => {
    it('è no-op se combat non attivo', () => {
      CombatService.nextTurn();
      expect(CombatService.getCombatState().round).toBe(1);
    });

    it('avanza il turn index e incrementa round quando completa il ciclo', async () => {
      await CombatService.addEntity(baseEntity({ name: 'A', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 10, speed: 30 } }));
      await CombatService.addEntity(baseEntity({ name: 'B', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 5, speed: 30 } }));
      CombatService.startCombat();

      const startRound = CombatService.getCombatState().round;
      CombatService.nextTurn(); // turn 0 → turn 1
      CombatService.nextTurn(); // turn 1 → wrap, round++
      expect(CombatService.getCombatState().round).toBe(startRound + 1);
    });
  });

  describe('condizioni', () => {
    it('addCondition aggiunge anche se duplicata (current behavior)', async () => {
      const id = await CombatService.addEntity(baseEntity());
      CombatService.addCondition(id, 'poisoned');
      CombatService.addCondition(id, 'poisoned');
      expect(CombatService.getEntity(id)!.conditions.filter((c) => c === 'poisoned').length).toBe(2);
    });

    it('removeCondition rimuove la condizione', async () => {
      const id = await CombatService.addEntity(baseEntity());
      CombatService.addCondition(id, 'stunned');
      CombatService.removeCondition(id, 'stunned');
      expect(CombatService.getEntity(id)!.conditions).not.toContain('stunned');
    });
  });

  describe('flying', () => {
    it('setEntityFlying setta i flags e aggiorna position.y', async () => {
      const id = await CombatService.addEntity(baseEntity());
      CombatService.setEntityFlying(id, 30);
      const e = CombatService.getEntity(id)!;
      expect(e.isFlying).toBe(true);
      expect(e.flyingHeight).toBe(30);
      expect(e.position.y).toBeCloseTo((30 / 5) * 1.5);
    });

    it('landEntity riporta a terra', async () => {
      const id = await CombatService.addEntity(baseEntity());
      CombatService.setEntityFlying(id, 30);
      CombatService.landEntity(id);
      const e = CombatService.getEntity(id)!;
      expect(e.isFlying).toBe(false);
      expect(e.flyingHeight).toBe(0);
      expect(e.position.y).toBe(0);
    });
  });

  describe('initiative', () => {
    it('setEntityInitiative aggiorna stats e re-ordina turnOrder', async () => {
      const aId = await CombatService.addEntity(baseEntity({ name: 'A', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 5, speed: 30 } }));
      await CombatService.addEntity(baseEntity({ name: 'B', stats: { maxHP: 10, currentHP: 10, armorClass: 10, initiative: 18, speed: 30 } }));
      CombatService.startCombat();

      // A era sotto B; portiamo A a 30 e dovrebbe diventare primo.
      CombatService.setEntityInitiative(aId, 30);
      const state = CombatService.getCombatState();
      expect(state.turnOrder[0].entityId).toBe(aId);
    });
  });

  describe('spell areas', () => {
    it('createSpellArea aggiunge alla mappa e ritorna un id', () => {
      const id = CombatService.createSpellArea({
        type: 'circle',
        radius: 10,
        origin: { x: 0, y: 0, z: 0 },
        color: '#ff0000',
      });
      expect(id).toBeTruthy();
      expect(CombatService.getCombatState().spellAreas.has(id)).toBe(true);
    });

    it('clearAllSpellAreas svuota la mappa', () => {
      CombatService.createSpellArea({ type: 'circle', radius: 5, origin: { x: 0, y: 0, z: 0 }, color: '#fff' });
      CombatService.createSpellArea({ type: 'square', width: 5, length: 5, origin: { x: 0, y: 0, z: 0 }, color: '#fff' });
      CombatService.clearAllSpellAreas();
      expect(CombatService.getCombatState().spellAreas.size).toBe(0);
    });
  });
});
