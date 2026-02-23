import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stats } from '@react-three/drei';
import * as THREE from 'three';
import SceneLighting from './SceneLighting';
import CombatGrid from './CombatGrid';
import KeyboardControls from './KeyboardControls';
import EntitiesLayer from './EntitiesLayer';
import SpellAreasLayer from './SpellAreasLayer';
import FloatingTextsLayer from './FloatingTextsLayer';
import MeasurementLayer from './MeasurementLayer';
import DrawingLayer from './DrawingLayer';
import { useDrawingStore } from '../../stores/drawingStore';
import { useMeasurementStore } from '../../stores/measurementStore';
import { useSceneStore } from '../../stores/sceneStore';

function SceneContent() {
  const orbitRef = useRef<any>(null);
  const isDrawingMode = useDrawingStore((s) => s.isDrawingMode);
  const isMeasuring = useMeasurementStore((s) => s.isActive);
  const showFPS = useSceneStore((s) => s.settings.showFPS);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 20, 20]} fov={50} />
      <OrbitControls
        ref={orbitRef}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={8}
        maxDistance={80}
        enableDamping
        dampingFactor={0.1}
        panSpeed={1}
        enabled={!isDrawingMode && !isMeasuring}
      />
      <SceneLighting />
      <CombatGrid />
      <EntitiesLayer />
      <SpellAreasLayer />
      <FloatingTextsLayer />
      <MeasurementLayer />
      <DrawingLayer />
      <KeyboardControls />
      {showFPS && <Stats />}
    </>
  );
}

export default function R3FCanvas() {
  const settings = useSceneStore((s) => s.settings);

  return (
    <Canvas
      shadows={settings.enableShadows}
      style={{ width: '100%', height: '100%' }}
      gl={{
        antialias: settings.highQuality,
      }}
      dpr={settings.highQuality ? [1, 2] : [1, 1.5]}
      onCreated={({ gl }) => {
        if (settings.enableShadows) {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }
      }}
    >
      <SceneContent />
    </Canvas>
  );
}
