// D&D grid constants
export const GRID_SIZE = 40; // 40x40 grid = 200x200 feet
export const CELL_SIZE = 1.5; // Each cell represents 5 feet
export const HALF_GRID = (GRID_SIZE * CELL_SIZE) / 2; // 30

// Snap a world position to the grid center
export function snapToGrid(x: number, z: number): { x: number; z: number } {
  const halfCell = CELL_SIZE / 2;
  return {
    x: Math.round((x - halfCell) / CELL_SIZE) * CELL_SIZE + halfCell,
    z: Math.round((z - halfCell) / CELL_SIZE) * CELL_SIZE + halfCell,
  };
}

// Convert world distance to D&D feet
export function worldToFeet(worldDistance: number): number {
  return (worldDistance / CELL_SIZE) * 5;
}

// Convert D&D feet to world units
export function feetToWorld(feet: number): number {
  return (feet / 5) * CELL_SIZE;
}

// Convert range in feet to world radius
export function rangeToRadius(rangeFeet: number): number {
  return (rangeFeet / 5) * CELL_SIZE;
}

// Euclidean distance between two world positions
export function worldDistance(x1: number, z1: number, x2: number, z2: number): number {
  return Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
}

// Size multiplier for creature sizes
export function getSizeMultiplier(size: string): number {
  switch (size) {
    case 'tiny': return 0.5;
    case 'small': return 1;
    case 'medium': return 1;
    case 'large': return 2;
    case 'huge': return 3;
    case 'gargantuan': return 4;
    default: return 1;
  }
}

// Entity type to color hex
export function getEntityColorHex(type: string): string {
  switch (type) {
    case 'player': return '#0080ff';
    case 'enemy': return '#ff3333';
    case 'npc': return '#33ff33';
    default: return '#808080';
  }
}
