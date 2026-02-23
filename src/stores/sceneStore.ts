import { create } from 'zustand';

export interface SceneSettings {
  showFPS: boolean;
  enableShadows: boolean;
  highQuality: boolean;
  enableAudio: boolean;
  showGridNumbers: boolean;
  autoSave: boolean;
}

function loadSettings(): SceneSettings {
  return {
    showFPS: localStorage.getItem('dnd-show-fps') === 'true',
    enableShadows: localStorage.getItem('dnd-enable-shadows') !== 'false',
    highQuality: localStorage.getItem('dnd-high-quality') !== 'false',
    enableAudio: localStorage.getItem('dnd-enable-audio') !== 'false',
    showGridNumbers: localStorage.getItem('dnd-show-grid-numbers') === 'true',
    autoSave: localStorage.getItem('dnd-auto-save') !== 'false',
  };
}

interface SceneStoreState {
  keyboardMode: 'none' | 'measurement' | 'sphere';
  cameraTarget: { x: number; y: number; z: number };
  settings: SceneSettings;

  setKeyboardMode: (mode: 'none' | 'measurement' | 'sphere') => void;
  setCameraTarget: (target: { x: number; y: number; z: number }) => void;
  updateSetting: <K extends keyof SceneSettings>(key: K, value: SceneSettings[K]) => void;
  resetSettings: () => void;
}

export const useSceneStore = create<SceneStoreState>((set) => ({
  keyboardMode: 'none',
  cameraTarget: { x: 0, y: 0, z: 0 },
  settings: loadSettings(),

  setKeyboardMode: (mode) => set({ keyboardMode: mode }),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  updateSetting: (key, value) => {
    const lsKey = 'dnd-' + key.replace(/([A-Z])/g, '-$1').toLowerCase();
    localStorage.setItem(lsKey, String(value));
    set((s) => ({ settings: { ...s.settings, [key]: value } }));
  },
  resetSettings: () => {
    const keys = ['dnd-show-fps', 'dnd-enable-shadows', 'dnd-high-quality', 'dnd-enable-audio', 'dnd-show-grid-numbers', 'dnd-auto-save'];
    keys.forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem('dnd-combat-tutorial-disabled');
    localStorage.removeItem('dnd-combat-tutorial-seen');
    set({
      settings: {
        showFPS: false,
        enableShadows: true,
        highQuality: true,
        enableAudio: true,
        showGridNumbers: false,
        autoSave: true,
      },
    });
  },
}));
