import { useEffect, useRef } from 'react';
import R3FCanvas from './R3FCanvas';
import CombatService from '../../Services/CombatService';
import SaveLoadService from '../../Services/SaveLoadService';
import { useSceneStore } from '../../stores/sceneStore';

const CanvasWrapper: React.FC = () => {
  const autoSave = useSceneStore((s) => s.settings.autoSave);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    CombatService.initializeHeadless();
  }, []);

  // Auto-save every 5 minutes when enabled
  useEffect(() => {
    if (autoSave) {
      intervalRef.current = setInterval(() => {
        try {
          const state = CombatService.getCombatState();
          SaveLoadService.saveEncounter('autosave', 'Automatic save', state, []);
        } catch { /* ignore save errors */ }
      }, 5 * 60 * 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoSave]);

  return <R3FCanvas />;
};

export default CanvasWrapper;
