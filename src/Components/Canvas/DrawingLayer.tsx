import { useCallback, useEffect } from 'react';
import { Line } from '@react-three/drei';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useDrawingStore } from '../../stores/drawingStore';
import DrawingService from '../../Services/DrawingService';
import eventBus from '../../Events/eventBus';
import { snapToGrid as gridSnap } from '../../utils/gridUtils';

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersectPoint = new THREE.Vector3();

export default function DrawingLayer() {
  const isDrawingMode = useDrawingStore((s) => s.isDrawingMode);
  const annotations = useDrawingStore((s) => s.annotations);
  const settings = useDrawingStore((s) => s.settings);
  const isDrawing = useDrawingStore((s) => s.isDrawing);
  const currentDrawingPoints = useDrawingStore((s) => s.currentDrawingPoints);

  // Sync drawing mode & settings from DrawingService (NOT annotations — store is source of truth)
  useEffect(() => {
    const onSettingsChanged = () => {
      const active = DrawingService.isDrawingModeActive();
      useDrawingStore.getState().setDrawingMode(active);
      const svc = DrawingService.getSettings();
      useDrawingStore.getState().setSettings({
        currentTool: svc.currentTool,
        currentColor: svc.currentColor,
        currentThickness: svc.currentThickness,
        currentOpacity: svc.currentOpacity,
        currentLayer: svc.currentLayer,
        fontSize: svc.fontSize,
        gridSnap: svc.gridSnap,
      });
    };
    eventBus.on('drawingSettingsChanged', onSettingsChanged);
    return () => { eventBus.off('drawingSettingsChanged', onSettingsChanged); };
  }, []);

  const getGroundPoint = useCallback((e: ThreeEvent<PointerEvent>): { x: number; y: number; z: number } | null => {
    e.ray.intersectPlane(groundPlane, intersectPoint);
    let x = intersectPoint.x;
    let z = intersectPoint.z;
    const snap = useDrawingStore.getState().settings.gridSnap;
    if (snap) {
      const snapped = gridSnap(x, z);
      x = snapped.x;
      z = snapped.z;
    }
    return { x, y: 0.01, z };
  }, []);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    const state = useDrawingStore.getState();
    if (!state.isDrawingMode) return;
    e.stopPropagation();

    const pt = getGroundPoint(e);
    if (!pt) return;

    const tool = state.settings.currentTool;
    if (tool === 'pen') {
      state.setIsDrawing(true);
      state.setCurrentDrawingPoints([pt]);
    } else if (tool === 'marker') {
      const id = Date.now().toString(36) + Math.random().toString(36).substr(2);
      state.addAnnotation({
        id,
        type: 'marker',
        points: [pt],
        color: state.settings.currentColor,
        thickness: state.settings.currentThickness,
        isVisible: true,
        layer: state.settings.currentLayer,
        opacity: state.settings.currentOpacity,
      });
    }
  }, [getGroundPoint]);

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    const state = useDrawingStore.getState();
    if (!state.isDrawing || state.settings.currentTool !== 'pen') return;

    const pt = getGroundPoint(e);
    if (!pt) return;

    const pts = state.currentDrawingPoints;
    const last = pts[pts.length - 1];
    const minDist = state.settings.gridSnap ? 0.3 : 0.2;
    if (last && Math.sqrt((pt.x - last.x) ** 2 + (pt.z - last.z) ** 2) < minDist) return;

    state.addDrawingPoint(pt);
  }, [getGroundPoint]);

  const handlePointerUp = useCallback(() => {
    // Read directly from store to avoid stale closure
    const state = useDrawingStore.getState();
    if (!state.isDrawing) return;

    const pts = state.currentDrawingPoints;
    if (pts.length >= 2) {
      const id = Date.now().toString(36) + Math.random().toString(36).substr(2);
      state.addAnnotation({
        id,
        type: 'pen',
        points: [...pts],
        color: state.settings.currentColor,
        thickness: state.settings.currentThickness,
        isVisible: true,
        layer: state.settings.currentLayer,
        opacity: state.settings.currentOpacity,
      });
    }
    state.clearCurrentDrawing();
  }, []);

  // Use window-level pointerup to guarantee we catch the release
  useEffect(() => {
    if (!isDrawingMode) return;
    const onWindowPointerUp = () => handlePointerUp();
    window.addEventListener('pointerup', onWindowPointerUp);
    return () => window.removeEventListener('pointerup', onWindowPointerUp);
  }, [isDrawingMode, handlePointerUp]);

  return (
    <>
      {/* Invisible capture plane for drawing */}
      {isDrawingMode && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.005, 0]}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
        >
          <planeGeometry args={[200, 200]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Current drawing preview */}
      {isDrawing && currentDrawingPoints.length >= 2 && (
        <Line
          points={currentDrawingPoints.map((p) => [p.x, p.y + 0.02, p.z] as [number, number, number])}
          color={settings.currentColor}
          lineWidth={settings.currentThickness}
          transparent
          opacity={0.7}
        />
      )}

      {/* Saved annotations */}
      {annotations.map((ann) => {
        if (!ann.isVisible) return null;
        const layerY = ann.layer === 'background' ? 0.03 : 0.05;

        if (ann.type === 'pen' && ann.points.length >= 2) {
          return (
            <Line
              key={ann.id}
              points={ann.points.map((p) => [p.x, layerY, p.z] as [number, number, number])}
              color={ann.color}
              lineWidth={ann.thickness || 2}
              transparent
              opacity={ann.opacity}
            />
          );
        }

        if (ann.type === 'marker' && ann.points.length >= 1) {
          return (
            <mesh key={ann.id} position={[ann.points[0].x, 0.25, ann.points[0].z]}>
              <sphereGeometry args={[0.25, 16, 16]} />
              <meshStandardMaterial
                color={ann.color}
                emissive={ann.color}
                emissiveIntensity={0.3}
                transparent
                opacity={ann.opacity}
              />
            </mesh>
          );
        }

        return null;
      })}
    </>
  );
}
