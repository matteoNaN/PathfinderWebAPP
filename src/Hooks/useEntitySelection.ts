import { useState, useEffect, useCallback } from 'react';
import { CombatEntity } from '../Types/Combat';
import eventBus from '../Events/eventBus';

export function useEntitySelection() {
  const [selectedEntity, setSelectedEntity] = useState<CombatEntity | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<CombatEntity | null>(null);

  const handleEntitySelected = useCallback((entity: CombatEntity) => {
    setSelectedEntity(prev => {
      if (!prev) {
        return entity;
      } else if (prev.id === entity.id) {
        setSelectedTarget(null);
        return null;
      } else {
        setSelectedTarget(entity);
        return prev;
      }
    });
  }, []);

  const handleEntityRemoved = useCallback((entityId: string) => {
    setSelectedEntity(prev => prev?.id === entityId ? null : prev);
    setSelectedTarget(prev => prev?.id === entityId ? null : prev);
  }, []);

  useEffect(() => {
    eventBus.on('entitySelected', handleEntitySelected);
    eventBus.on('entityRemoved', handleEntityRemoved);

    return () => {
      eventBus.off('entitySelected', handleEntitySelected);
      eventBus.off('entityRemoved', handleEntityRemoved);
    };
  }, [handleEntitySelected, handleEntityRemoved]);

  return { selectedEntity, selectedTarget, setSelectedEntity, setSelectedTarget };
}
