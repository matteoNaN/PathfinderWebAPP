import { useRef, useState, useCallback, useMemo } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SpellArea } from '../../Types/Combat';
import CombatService from '../../Services/CombatService';
import eventBus, { type SpellAreaResizeValues } from '../../Events/eventBus';
import { useSceneStore } from '../../stores/sceneStore';

interface SpellAreaMeshProps {
  area: SpellArea;
}

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersectPoint = new THREE.Vector3();

export default function SpellAreaMesh({ area }: SpellAreaMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [rotation, setRotation] = useState(0);

  const color = new THREE.Color(area.color);
  const alpha = hovered ? 0.5 : 0.3;

  // Cone geometry
  const coneGeometry = useMemo(() => {
    if (area.type !== 'cone') return null;
    const radius = (area.radius || 15) / 5 * 1.5;
    const angle = (area.angle || 60) * Math.PI / 180;
    const segments = 32;

    const positions: number[] = [0, 0, 0]; // origin vertex
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const currentAngle = -angle / 2 + (angle * i) / segments;
      const x = radius * Math.cos(currentAngle);
      const z = radius * Math.sin(currentAngle);
      positions.push(x, 0, z);

      if (i > 0) {
        indices.push(0, i, i + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [area.type, area.radius, area.angle]);

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (area.type === 'cone' || area.type === 'line') {
      setRotation((r) => r + Math.PI / 6);
    }
  }, [area.type]);

  const handleContextMenu = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    eventBus.emit('showSpellAreaControls', {
      area,
      onResize: (newValues: SpellAreaResizeValues) => {
        CombatService.removeSpellArea(area.id);
        CombatService.createSpellArea({
          ...area,
          ...newValues,
          origin: area.origin,
        });
      },
      onRotate: (rot: number) => setRotation(rot),
      onDelete: () => CombatService.removeSpellArea(area.id),
    });
  }, [area]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setIsDragging(true);
    useSceneStore.getState().setInteractingWithMesh(true);
    const target = e.nativeEvent.target as HTMLElement | null;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.nativeEvent.pointerId);
    }
  }, []);

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (!isDragging || !groupRef.current) return;
    e.ray.intersectPlane(groundPlane, intersectPoint);
    groupRef.current.position.x = intersectPoint.x;
    groupRef.current.position.z = intersectPoint.z;
  }, [isDragging]);

  const handlePointerUp = useCallback(() => {
    useSceneStore.getState().setInteractingWithMesh(false);
    if (!isDragging) return;
    setIsDragging(false);
    if (groupRef.current) {
      area.origin.x = groupRef.current.position.x;
      area.origin.z = groupRef.current.position.z;
    }
  }, [isDragging, area]);

  const renderShape = () => {
    switch (area.type) {
      case 'circle': {
        const circleRadius = (area.radius || 5) / 5 * 1.5;
        return (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[circleRadius, 32]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={alpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      }
      case 'square': {
        const w = (area.width || 10) / 5 * 1.5;
        const h = (area.length || 10) / 5 * 1.5;
        return (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={alpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      }
      case 'line': {
        const lineW = (area.width || 5) / 5 * 1.5;
        const lineL = (area.length || 30) / 5 * 1.5;
        return (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[lineW, lineL]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={alpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      }
      case 'cone': {
        if (!coneGeometry) return null;
        return (
          <mesh geometry={coneGeometry}>
            <meshStandardMaterial
              color={color}
              transparent
              opacity={alpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      }
      default: {
        return (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.5, 32]} />
            <meshStandardMaterial
              color={color}
              transparent
              opacity={alpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      }
    }
  };

  return (
    <group
      ref={groupRef}
      position={[area.origin.x, 0.01, area.origin.z]}
      rotation={[0, rotation, 0]}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => { setHovered(false); if (isDragging) handlePointerUp(); }}
    >
      {renderShape()}
      {/* Center indicator */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.2, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={area.color}
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}
