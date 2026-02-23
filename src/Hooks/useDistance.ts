// useDistance.ts
import { useState, useEffect } from 'react';
import eventBus from '../Events/eventBus';

export function useDistance() {
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    const handleDistanceCalculated = (newDistance: number) => {
      setDistance(newDistance);
    };

    eventBus.on('distanceCalculated', handleDistanceCalculated);

    return () => {
      eventBus.off('distanceCalculated', handleDistanceCalculated);
    };
  }, []);

  return distance;
}
