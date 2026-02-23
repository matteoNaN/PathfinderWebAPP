import { useState, useEffect } from 'react';
import eventBus from '../Events/eventBus';

export function useMeasurement() {
  const [isActive, setIsActive] = useState(false);
  const [currentDistance, setCurrentDistance] = useState<number | null>(null);
  const [liveDistance, setLiveDistance] = useState<number | null>(null);
  const [measurementCount, setMeasurementCount] = useState(0);

  useEffect(() => {
    const handleModeChanged = (active: boolean) => setIsActive(active);
    const handleDistance = (distance: number) => setCurrentDistance(distance);
    const handleLiveDistance = (distance: number) => setLiveDistance(distance);
    const handleCreated = () => setMeasurementCount(c => c + 1);

    eventBus.on('measurementModeChanged', handleModeChanged);
    eventBus.on('distanceCalculated', handleDistance);
    eventBus.on('liveDistanceUpdate', handleLiveDistance);
    eventBus.on('measurementCreated', handleCreated);

    return () => {
      eventBus.off('measurementModeChanged', handleModeChanged);
      eventBus.off('distanceCalculated', handleDistance);
      eventBus.off('liveDistanceUpdate', handleLiveDistance);
      eventBus.off('measurementCreated', handleCreated);
    };
  }, []);

  return { isActive, currentDistance, liveDistance, measurementCount };
}
