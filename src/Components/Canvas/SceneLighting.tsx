import * as THREE from 'three';
import { useSceneStore } from '../../stores/sceneStore';

export default function SceneLighting() {
  const enableShadows = useSceneStore((s) => s.settings.enableShadows);
  const highQuality = useSceneStore((s) => s.settings.highQuality);
  const shadowMapSize = highQuality ? 2048 : 1024;

  return (
    <>
      {/* Ambient hemisphere light */}
      <hemisphereLight
        args={[new THREE.Color(0.8, 0.8, 1.0), new THREE.Color(0.2, 0.2, 0.2), 0.4]}
      />

      {/* Main directional "sun" light with shadows */}
      <directionalLight
        position={[10, 20, 10]}
        intensity={1.2}
        color={new THREE.Color(1.0, 0.95, 0.8)}
        castShadow={enableShadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={0.5}
        shadow-camera-far={100}
        shadow-bias={-0.001}
      />
    </>
  );
}
