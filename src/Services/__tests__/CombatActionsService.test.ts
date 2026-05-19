import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import CombatActionsService from '../CombatActionsService';
import { ICombatStateProvider } from '../ICombatStateProvider';
import { CombatEntity, EntityType, CreatureSize } from '../../Types/Combat';

// Accesso privato per iniettare un RNG deterministico nei test.
// Il singleton cattura `Math.random` al boot, quindi vi.spyOn(Math, 'random')
// non basta: dobbiamo sostituire il riferimento interno.
function setRng(fn: () => number) {
  (CombatActionsService as unknown as { _diceRandom: () => number })._diceRandom = fn;
}

function restoreRng() {
  (CombatActionsService as unknown as { _diceRandom: () => number })._diceRandom = Math.random;
}

function makeEntity(overrides: Partial<CombatEntity> = {}): CombatEntity {
  return {
    id: 'e1',
    name: 'Test',
    type: EntityType.PLAYER,
    size: CreatureSize.MEDIUM,
    stats: { maxHP: 30, currentHP: 30, armorClass: 15, initiative: 10, speed: 30 },
    position: { x: 0, z: 0, gridX: 0, gridZ: 0, y: 0 },
    isSelected: false,
    hasMoved: false,
    hasActed: false,
    conditions: [],
    ...overrides,
  };
}

class StubProvider implements ICombatStateProvider {
  entities = new Map<string, CombatEntity>();
  getEntity(id: string) { return this.entities.get(id); }
  calculateDistance() { return 0; }
  createSpellArea() { return ''; }
  removeSpellArea() { /* noop */ }
}

describe('CombatActionsService', () => {
  let provider: StubProvider;

  beforeEach(() => {
    provider = new StubProvider();
    CombatActionsService.initialize(provider);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    restoreRng();
  });

  describe('parseDiceRoll', () => {
    it('parses "1d8+3"', () => {
      expect(CombatActionsService.parseDiceRoll('1d8+3')).toEqual({ count: 1, sides: 8, modifier: 3 });
    });

    it('parses "2d6" with no modifier', () => {
      expect(CombatActionsService.parseDiceRoll('2d6')).toEqual({ count: 2, sides: 6, modifier: 0 });
    });

    it('parses negative modifier "1d4-1"', () => {
      expect(CombatActionsService.parseDiceRoll('1d4-1')).toEqual({ count: 1, sides: 4, modifier: -1 });
    });

    it('returns default for invalid input', () => {
      expect(CombatActionsService.parseDiceRoll('garbage')).toEqual({ count: 1, sides: 6, modifier: 0 });
    });
  });

  describe('rollD20', () => {
    it('returns 1..20 based on the injected RNG', () => {
      setRng(() => 0); // floor(0*20)+1 = 1
      expect(CombatActionsService.rollD20()).toBe(1);
      setRng(() => 0.95); // floor(0.95*20)+1 = 20
      expect(CombatActionsService.rollD20()).toBe(20);
    });

    it('with advantage takes the max of two rolls', () => {
      const seq = [0.0, 0.95]; // 1 and 20
      let i = 0;
      setRng(() => seq[i++]);
      expect(CombatActionsService.rollD20(true, false)).toBe(20);
    });

    it('with disadvantage takes the min of two rolls', () => {
      const seq = [0.95, 0.0]; // 20 and 1
      let i = 0;
      setRng(() => seq[i++]);
      expect(CombatActionsService.rollD20(false, true)).toBe(1);
    });
  });

  describe('rollDice', () => {
    it('rolls N dice with given sides', () => {
      setRng(() => 0.5);
      const rolls = CombatActionsService.rollDice(6, 3);
      expect(rolls).toHaveLength(3);
      rolls.forEach((r) => {
        expect(r).toBeGreaterThanOrEqual(1);
        expect(r).toBeLessThanOrEqual(6);
      });
    });
  });

  describe('applyDamage', () => {
    it('reduces HP but never goes below 0', () => {
      const e = makeEntity({ stats: { ...makeEntity().stats, currentHP: 5 } });
      provider.entities.set(e.id, e);
      CombatActionsService.applyDamage(e.id, 100);
      expect(e.stats.currentHP).toBe(0);
    });

    it('adds unconscious condition when HP hits 0', () => {
      const e = makeEntity({ stats: { ...makeEntity().stats, currentHP: 5 } });
      provider.entities.set(e.id, e);
      CombatActionsService.applyDamage(e.id, 5);
      expect(e.conditions).toContain('unconscious');
    });

    it('is a no-op for unknown entity', () => {
      expect(() => CombatActionsService.applyDamage('missing', 10)).not.toThrow();
    });
  });

  describe('applyHealing', () => {
    it('does not exceed maxHP', () => {
      const e = makeEntity({ stats: { ...makeEntity().stats, currentHP: 25, maxHP: 30 } });
      provider.entities.set(e.id, e);
      CombatActionsService.applyHealing(e.id, 100);
      expect(e.stats.currentHP).toBe(30);
    });

    it('removes unconscious condition when healed above 0', () => {
      const e = makeEntity({ stats: { ...makeEntity().stats, currentHP: 0 }, conditions: ['unconscious'] });
      provider.entities.set(e.id, e);
      CombatActionsService.applyHealing(e.id, 5);
      expect(e.conditions).not.toContain('unconscious');
    });
  });
});
