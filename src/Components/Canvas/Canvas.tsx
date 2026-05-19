import { useEffect, useRef } from 'react';
import R3FCanvas from './R3FCanvas';
import CombatService from '../../Services/CombatService';
import SaveLoadService from '../../Services/SaveLoadService';
import { useSceneStore } from '../../stores/sceneStore';
import { AUTOSAVE_INTERVAL_MS } from '../../constants/scene';

const CanvasWrapper = () => {
  const autoSave = useSceneStore((s) => s.settings.autoSave);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    CombatService.initializeHeadless();
  }, []);

  useEffect(() => {
    if (autoSave) {
      intervalRef.current = setInterval(() => {
        try {
          const state = CombatService.getCombatState();
          SaveLoadService.saveEncounter('autosave', 'Automatic save', state, []);
        } catch { /* ignore save errors */ }
      }, AUTOSAVE_INTERVAL_MS);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoSave]);

  return <R3FCanvas />;
};

export default CanvasWrapper;
