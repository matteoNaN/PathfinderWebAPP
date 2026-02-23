import { useState, useEffect } from 'react';
import DrawingService from '../Services/DrawingService';
import eventBus from '../Events/eventBus';

export function useDrawingSettings() {
  const [settings, setSettings] = useState(DrawingService.getSettings());

  useEffect(() => {
    const handleChanged = () => {
      setSettings(DrawingService.getSettings());
    };

    eventBus.on('drawingSettingsChanged', handleChanged);

    return () => {
      eventBus.off('drawingSettingsChanged', handleChanged);
    };
  }, []);

  return settings;
}
