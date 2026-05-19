import { create } from 'zustand';
import {
  STORAGE_KEYS,
  type StorageKey,
  type WriteResult,
  readBoolean,
  writeBoolean,
  readJSON,
  writeJSONSafe,
  removeKey,
} from '../utils/persistence';

export interface SceneSettings {
  showFPS: boolean;
  enableShadows: boolean;
  highQuality: boolean;
  enableAudio: boolean;
  showGridNumbers: boolean;
  autoSave: boolean;
}

/**
 * Settings della battlemap di sfondo. `imageUrl` è un dataURL JPEG
 * compresso (vedi MAP_PROFILE in imageCompression.ts).
 */
export interface MapBackgroundSettings {
  imageUrl: string | null;
  enabled: boolean;
  opacity: number;       // 0..1
  scale: number;         // moltiplicatore sulla dimensione del grid
  offsetX: number;       // world units
  offsetZ: number;
  rotation: number;      // radianti
  gridOpacity: number;   // 0..1, override delle linee del grid
}

const DEFAULT_MAP_BACKGROUND: MapBackgroundSettings = {
  imageUrl: null,
  enabled: true,
  opacity: 1,
  scale: 1,
  offsetX: 0,
  offsetZ: 0,
  rotation: 0,
  // 0.8 corrisponde al rendering storico delle linee (~0.5 minor, 0.8 major).
  gridOpacity: 0.8,
};

const SETTING_KEY_MAP: Record<keyof SceneSettings, StorageKey> = {
  showFPS: STORAGE_KEYS.showFPS,
  enableShadows: STORAGE_KEYS.enableShadows,
  highQuality: STORAGE_KEYS.highQuality,
  enableAudio: STORAGE_KEYS.enableAudio,
  showGridNumbers: STORAGE_KEYS.showGridNumbers,
  autoSave: STORAGE_KEYS.autoSave,
};

const DEFAULT_SETTINGS: SceneSettings = {
  showFPS: false,
  enableShadows: true,
  highQuality: true,
  enableAudio: true,
  showGridNumbers: false,
  autoSave: true,
};

function loadSettings(): SceneSettings {
  return {
    showFPS: readBoolean(SETTING_KEY_MAP.showFPS, DEFAULT_SETTINGS.showFPS),
    enableShadows: readBoolean(SETTING_KEY_MAP.enableShadows, DEFAULT_SETTINGS.enableShadows),
    highQuality: readBoolean(SETTING_KEY_MAP.highQuality, DEFAULT_SETTINGS.highQuality),
    enableAudio: readBoolean(SETTING_KEY_MAP.enableAudio, DEFAULT_SETTINGS.enableAudio),
    showGridNumbers: readBoolean(SETTING_KEY_MAP.showGridNumbers, DEFAULT_SETTINGS.showGridNumbers),
    autoSave: readBoolean(SETTING_KEY_MAP.autoSave, DEFAULT_SETTINGS.autoSave),
  };
}

interface SceneStoreState {
  keyboardMode: 'none' | 'measurement' | 'sphere';
  cameraTarget: { x: number; y: number; z: number };
  settings: SceneSettings;
  mapBackground: MapBackgroundSettings;
  // True quando l'utente sta trascinando un'entity / spell area sulla griglia.
  // Usato da R3FCanvas per disabilitare OrbitControls (evita rotazione camera
  // durante il drag).
  isInteractingWithMesh: boolean;

  setKeyboardMode: (mode: 'none' | 'measurement' | 'sphere') => void;
  setCameraTarget: (target: { x: number; y: number; z: number }) => void;
  setInteractingWithMesh: (interacting: boolean) => void;
  updateSetting: <K extends keyof SceneSettings>(key: K, value: SceneSettings[K]) => void;
  resetSettings: () => void;
  // Map background actions
  setMapBackgroundImage: (dataUrl: string | null) => WriteResult;
  updateMapBackground: <K extends keyof MapBackgroundSettings>(
    key: K,
    value: MapBackgroundSettings[K],
  ) => WriteResult;
  resetMapBackground: () => void;
}

function loadMapBackground(): MapBackgroundSettings {
  return readJSON<MapBackgroundSettings>(STORAGE_KEYS.mapBackground, DEFAULT_MAP_BACKGROUND);
}

export const useSceneStore = create<SceneStoreState>((set, get) => ({
  keyboardMode: 'none',
  cameraTarget: { x: 0, y: 0, z: 0 },
  settings: loadSettings(),
  mapBackground: loadMapBackground(),
  isInteractingWithMesh: false,

  setKeyboardMode: (mode) => set({ keyboardMode: mode }),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  setInteractingWithMesh: (interacting) => set({ isInteractingWithMesh: interacting }),
  updateSetting: (key, value) => {
    writeBoolean(SETTING_KEY_MAP[key], value as boolean);
    set((s) => ({ settings: { ...s.settings, [key]: value } }));
  },
  resetSettings: () => {
    Object.values(SETTING_KEY_MAP).forEach(removeKey);
    removeKey(STORAGE_KEYS.tutorialDisabled);
    removeKey(STORAGE_KEYS.tutorialSeen);
    set({ settings: { ...DEFAULT_SETTINGS } });
  },

  setMapBackgroundImage: (dataUrl) => {
    const next = { ...get().mapBackground, imageUrl: dataUrl };
    const result = writeJSONSafe(STORAGE_KEYS.mapBackground, next);
    if (result.ok) {
      set({ mapBackground: next });
    }
    return result;
  },
  updateMapBackground: (key, value) => {
    const next = { ...get().mapBackground, [key]: value };
    const result = writeJSONSafe(STORAGE_KEYS.mapBackground, next);
    if (result.ok) {
      set({ mapBackground: next });
    }
    return result;
  },
  resetMapBackground: () => {
    removeKey(STORAGE_KEYS.mapBackground);
    set({ mapBackground: { ...DEFAULT_MAP_BACKGROUND } });
  },
}));
