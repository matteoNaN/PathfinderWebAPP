// Chiavi `localStorage` centralizzate. NON cambiare i valori delle stringhe:
// gli utenti hanno settings/save persistiti con queste chiavi e perdere
// retrocompatibilità significa azzerare i dati salvati.
export const STORAGE_KEYS = {
  // Tutorial
  tutorialSeen: 'dnd-combat-tutorial-seen',
  tutorialDisabled: 'dnd-combat-tutorial-disabled',
  // SaveLoadService
  encounters: 'dnd-combat-encounters',
  // NotesPanel
  notes: 'dnd-combat-notes',
  // sceneStore settings
  showFPS: 'dnd-show-fps',
  enableShadows: 'dnd-enable-shadows',
  highQuality: 'dnd-high-quality',
  enableAudio: 'dnd-enable-audio',
  showGridNumbers: 'dnd-show-grid-numbers',
  autoSave: 'dnd-auto-save',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

// Boolean serializzato come "true" / "false"
export function readBoolean(key: StorageKey, defaultValue: boolean): boolean {
  const raw = localStorage.getItem(key);
  if (raw === null) return defaultValue;
  return raw === 'true';
}

export function writeBoolean(key: StorageKey, value: boolean): void {
  localStorage.setItem(key, String(value));
}

export function removeKey(key: StorageKey): void {
  localStorage.removeItem(key);
}

// Per JSON strutturato (es. note list)
export function readJSON<T>(key: StorageKey, defaultValue: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return defaultValue;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

export function writeJSON<T>(key: StorageKey, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// Pulisce tutte le chiavi gestite (preserva chiavi di altre app/extension).
export function clearAllKnownKeys(): void {
  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }
}
