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
  // Map background (battlemap upload)
  mapBackground: 'dnd-map-background',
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

export type WriteResult = { ok: true } | { ok: false; error: 'quota' | 'unknown' };

/**
 * Write JSON con gestione tipata della quota localStorage (5MB).
 * Restituisce un risultato discriminated invece di throw, così il chiamante
 * può mostrare un messaggio utente specifico (es. "Storage full, reduce
 * image resolution") senza confondere col errore generico.
 */
export function writeJSONSafe<T>(key: StorageKey, value: T): WriteResult {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    // Quota: DOMException con name "QuotaExceededError" o code 22 (legacy),
    // o "NS_ERROR_DOM_QUOTA_REACHED" / code 1014 su Firefox.
    if (err instanceof DOMException) {
      const isQuota =
        err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014;
      if (isQuota) return { ok: false, error: 'quota' };
    }
    return { ok: false, error: 'unknown' };
  }
}

// Pulisce tutte le chiavi gestite (preserva chiavi di altre app/extension).
export function clearAllKnownKeys(): void {
  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }
}
