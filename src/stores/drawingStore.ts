import { create } from 'zustand';

export interface StoredAnnotation {
  id: string;
  type: 'pen' | 'marker';
  points: { x: number; y: number; z: number }[];
  color: string;
  thickness?: number;
  text?: string;
  fontSize?: number;
  isVisible: boolean;
  layer: 'background' | 'foreground';
  opacity: number;
}

export interface DrawingSettingsState {
  currentTool: 'pen' | 'marker' | 'eraser';
  currentColor: string;
  currentThickness: number;
  currentOpacity: number;
  currentLayer: 'background' | 'foreground';
  fontSize: number;
  gridSnap: boolean;
}

interface DrawingStoreState {
  annotations: StoredAnnotation[];
  settings: DrawingSettingsState;
  isDrawingMode: boolean;
  isDrawing: boolean;
  currentDrawingPoints: { x: number; y: number; z: number }[];

  setAnnotations: (anns: StoredAnnotation[]) => void;
  addAnnotation: (ann: StoredAnnotation) => void;
  removeAnnotation: (id: string) => void;
  clearAnnotations: () => void;
  setSettings: (s: Partial<DrawingSettingsState>) => void;
  setDrawingMode: (active: boolean) => void;
  setIsDrawing: (drawing: boolean) => void;
  setCurrentDrawingPoints: (pts: { x: number; y: number; z: number }[]) => void;
  addDrawingPoint: (pt: { x: number; y: number; z: number }) => void;
  clearCurrentDrawing: () => void;
}

export const useDrawingStore = create<DrawingStoreState>((set) => ({
  annotations: [],
  settings: {
    currentTool: 'pen',
    currentColor: '#ff0000',
    currentThickness: 2,
    currentOpacity: 0.8,
    currentLayer: 'foreground',
    fontSize: 16,
    gridSnap: true,
  },
  isDrawingMode: false,
  isDrawing: false,
  currentDrawingPoints: [],

  setAnnotations: (anns) => set({ annotations: anns }),
  addAnnotation: (ann) => set((s) => ({ annotations: [...s.annotations, ann] })),
  removeAnnotation: (id) => set((s) => ({ annotations: s.annotations.filter((a) => a.id !== id) })),
  clearAnnotations: () => set({ annotations: [] }),
  setSettings: (partial) => set((s) => ({ settings: { ...s.settings, ...partial } })),
  setDrawingMode: (active) => set({ isDrawingMode: active }),
  setIsDrawing: (drawing) => set({ isDrawing: drawing }),
  setCurrentDrawingPoints: (pts) => set({ currentDrawingPoints: pts }),
  addDrawingPoint: (pt) => set((s) => ({ currentDrawingPoints: [...s.currentDrawingPoints, pt] })),
  clearCurrentDrawing: () => set({ isDrawing: false, currentDrawingPoints: [] }),
}));
