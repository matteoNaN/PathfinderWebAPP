// Costanti di scena (grid, camera, tempi).
// Le costanti `GRID_SIZE`, `CELL_SIZE`, `HALF_GRID` vivono in utils/gridUtils.ts
// e sono ri-esposte qui per riferimento e per altre future costanti.

// --- Camera (R3FCanvas) ---
export const MIN_CAMERA_DISTANCE = 8;
export const MAX_CAMERA_DISTANCE = 80;

// --- D&D scale ---
export const FEET_PER_CELL = 5;
export const MAX_FLYING_HEIGHT_FT = 200;

// --- Autosave ---
export const AUTOSAVE_INTERVAL_MS = 5 * 60 * 1000; // 5 minuti

// --- localStorage quota stimata (per warning) ---
export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // 5MB
