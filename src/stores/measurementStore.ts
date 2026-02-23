import { create } from 'zustand';

export interface StoredMeasurementLine {
  id: string;
  startPoint: { x: number; y: number; z: number };
  endPoint: { x: number; y: number; z: number };
  distance: number;
}

export interface StoredRangeIndicator {
  id: string;
  center: { x: number; y: number; z: number };
  radius: number;
  type: 'movement' | 'weapon' | 'spell';
}

interface MeasurementStoreState {
  isActive: boolean;
  startPoint: { x: number; y: number; z: number } | null;
  activeLine: {
    start: { x: number; y: number; z: number };
    end: { x: number; y: number; z: number };
  } | null;
  endIndicator: { x: number; y: number; z: number } | null;
  measurements: StoredMeasurementLine[];
  rangeIndicators: StoredRangeIndicator[];
  liveDistance: number;

  setActive: (active: boolean) => void;
  setStartPoint: (point: { x: number; y: number; z: number } | null) => void;
  setActiveLine: (line: { start: { x: number; y: number; z: number }; end: { x: number; y: number; z: number } } | null) => void;
  setEndIndicator: (point: { x: number; y: number; z: number } | null) => void;
  addMeasurement: (m: StoredMeasurementLine) => void;
  removeMeasurement: (id: string) => void;
  clearMeasurements: () => void;
  setRangeIndicators: (indicators: StoredRangeIndicator[]) => void;
  addRangeIndicator: (indicator: StoredRangeIndicator) => void;
  removeRangeIndicator: (id: string) => void;
  clearRangeIndicators: () => void;
  clearRangeIndicatorsByType: (type: 'movement' | 'weapon' | 'spell') => void;
  setLiveDistance: (d: number) => void;
}

export const useMeasurementStore = create<MeasurementStoreState>((set) => ({
  isActive: false,
  startPoint: null,
  activeLine: null,
  endIndicator: null,
  measurements: [],
  rangeIndicators: [],
  liveDistance: 0,

  setActive: (active) => set({ isActive: active }),
  setStartPoint: (point) => set({ startPoint: point }),
  setActiveLine: (line) => set({ activeLine: line }),
  setEndIndicator: (point) => set({ endIndicator: point }),
  addMeasurement: (m) => set((s) => ({ measurements: [...s.measurements, m] })),
  removeMeasurement: (id) => set((s) => ({ measurements: s.measurements.filter((m) => m.id !== id) })),
  clearMeasurements: () => set({ measurements: [], activeLine: null, startPoint: null, endIndicator: null }),
  setRangeIndicators: (indicators) => set({ rangeIndicators: indicators }),
  addRangeIndicator: (indicator) =>
    set((s) => ({
      rangeIndicators: [...s.rangeIndicators.filter((r) => r.id !== indicator.id), indicator],
    })),
  removeRangeIndicator: (id) => set((s) => ({ rangeIndicators: s.rangeIndicators.filter((r) => r.id !== id) })),
  clearRangeIndicators: () => set({ rangeIndicators: [] }),
  clearRangeIndicatorsByType: (type) =>
    set((s) => ({ rangeIndicators: s.rangeIndicators.filter((r) => r.type !== type) })),
  setLiveDistance: (d) => set({ liveDistance: d }),
}));
