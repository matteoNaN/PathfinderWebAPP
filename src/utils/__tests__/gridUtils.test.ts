import { describe, it, expect } from 'vitest';
import {
  snapToGrid,
  worldToFeet,
  feetToWorld,
  rangeToRadius,
  worldDistance,
  getSizeMultiplier,
  getEntityColorHex,
  CELL_SIZE,
} from '../gridUtils';

describe('gridUtils', () => {
  describe('snapToGrid', () => {
    it('snaps origin to nearest cell center', () => {
      const { x, z } = snapToGrid(0, 0);
      expect(x).toBeCloseTo(CELL_SIZE / 2);
      expect(z).toBeCloseTo(CELL_SIZE / 2);
    });

    it('snaps positive coords to the next cell when past midpoint', () => {
      const { x } = snapToGrid(CELL_SIZE + 0.01, 0);
      expect(x).toBeCloseTo(CELL_SIZE + CELL_SIZE / 2);
    });

    it('is idempotent on already-snapped points', () => {
      const first = snapToGrid(5.7, -3.2);
      const second = snapToGrid(first.x, first.z);
      expect(second.x).toBeCloseTo(first.x);
      expect(second.z).toBeCloseTo(first.z);
    });
  });

  describe('worldToFeet and feetToWorld', () => {
    it('roundtrip preserves value', () => {
      const feet = 30;
      const back = worldToFeet(feetToWorld(feet));
      expect(back).toBeCloseTo(feet);
    });

    it('CELL_SIZE in world units equals 5 feet', () => {
      expect(worldToFeet(CELL_SIZE)).toBeCloseTo(5);
    });
  });

  describe('rangeToRadius', () => {
    it('converts a 30ft range to 6 cells of world radius', () => {
      expect(rangeToRadius(30)).toBeCloseTo(6 * CELL_SIZE / CELL_SIZE * CELL_SIZE);
      expect(rangeToRadius(30)).toBeCloseTo((30 / 5) * CELL_SIZE);
    });
  });

  describe('worldDistance', () => {
    it('computes euclidean distance ignoring y', () => {
      expect(worldDistance(0, 0, 3, 4)).toBeCloseTo(5);
    });
  });

  describe('getSizeMultiplier', () => {
    it.each([
      ['tiny', 0.5],
      ['small', 1],
      ['medium', 1],
      ['large', 2],
      ['huge', 3],
      ['gargantuan', 4],
    ])('%s → %s', (size, expected) => {
      expect(getSizeMultiplier(size)).toBe(expected);
    });

    it('defaults to 1 for unknown size', () => {
      expect(getSizeMultiplier('colossal')).toBe(1);
    });
  });

  describe('getEntityColorHex', () => {
    it('maps known types to colors', () => {
      expect(getEntityColorHex('player')).toBe('#0080ff');
      expect(getEntityColorHex('enemy')).toBe('#ff3333');
      expect(getEntityColorHex('npc')).toBe('#33ff33');
    });

    it('defaults to neutral gray for unknown type', () => {
      expect(getEntityColorHex('boss')).toBe('#808080');
    });
  });
});
