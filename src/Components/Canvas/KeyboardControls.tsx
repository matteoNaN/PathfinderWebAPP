import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import MeasurementService from '../../Services/MeasurementService';
import eventBus from '../../Events/eventBus';

export default function KeyboardControls() {
  const { camera } = useThree();

  // Listen for resetCamera event from UI
  useEffect(() => {
    const handleReset = () => {
      camera.position.set(0, 20, 20);
      camera.lookAt(0, 0, 0);
    };
    eventBus.on('resetCamera', handleReset);
    return () => { eventBus.off('resetCamera', handleReset); };
  }, [camera]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const moveSpeed = 2;
      const dir = new THREE.Vector3();

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          camera.getWorldDirection(dir);
          dir.y = 0;
          dir.normalize().multiplyScalar(moveSpeed);
          camera.position.add(dir);
          break;
        case 'KeyS':
        case 'ArrowDown':
          camera.getWorldDirection(dir);
          dir.y = 0;
          dir.normalize().multiplyScalar(-moveSpeed);
          camera.position.add(dir);
          break;
        case 'KeyA':
        case 'ArrowLeft': {
          camera.getWorldDirection(dir);
          const right = new THREE.Vector3();
          right.crossVectors(dir, camera.up).normalize().multiplyScalar(-moveSpeed);
          right.y = 0;
          camera.position.add(right);
          break;
        }
        case 'KeyD':
        case 'ArrowRight': {
          camera.getWorldDirection(dir);
          const right = new THREE.Vector3();
          right.crossVectors(dir, camera.up).normalize().multiplyScalar(moveSpeed);
          right.y = 0;
          camera.position.add(right);
          break;
        }
        case 'KeyM':
          MeasurementService.toggleMeasurement();
          break;
        case 'KeyR':
          camera.position.set(0, 20, 20);
          camera.lookAt(0, 0, 0);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [camera]);

  return null;
}
