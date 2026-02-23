import { useState, useEffect, useCallback } from 'react';
import { CombatState } from '../Types/Combat';
import CombatService from '../Services/CombatService';
import eventBus from '../Events/eventBus';

export function useCombatState() {
  const [combatState, setCombatState] = useState<CombatState>(CombatService.getCombatState());

  const handleUpdate = useCallback(() => {
    setCombatState(CombatService.getCombatState());
  }, []);

  useEffect(() => {
    eventBus.on('combatStarted', handleUpdate);
    eventBus.on('combatEnded', handleUpdate);
    eventBus.on('turnChanged', handleUpdate);
    eventBus.on('turnOrderChanged', handleUpdate);
    eventBus.on('entityAdded', handleUpdate);
    eventBus.on('entityRemoved', handleUpdate);

    return () => {
      eventBus.off('combatStarted', handleUpdate);
      eventBus.off('combatEnded', handleUpdate);
      eventBus.off('turnChanged', handleUpdate);
      eventBus.off('turnOrderChanged', handleUpdate);
      eventBus.off('entityAdded', handleUpdate);
      eventBus.off('entityRemoved', handleUpdate);
    };
  }, [handleUpdate]);

  return combatState;
}
