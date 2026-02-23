import { useRef, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { CombatEntity } from '../../Types/Combat';
import { getSizeMultiplier, getEntityColorHex, snapToGrid, CELL_SIZE } from '../../utils/gridUtils';
import CombatService from '../../Services/CombatService';

interface EntityMeshProps {
  entity: CombatEntity;
  isSelected: boolean;
}

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersectPoint = new THREE.Vector3();

export default function EntityMesh({ entity, isSelected }: EntityMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragOffset = useRef(new THREE.Vector3());

  const size = getSizeMultiplier(entity.size);
  const color = getEntityColorHex(entity.type);
  const height = 2 * size;
  const radius = (1.5 * size) / 2;
  const flyingY = entity.isFlying ? ((entity.flyingHeight || 0) / 5) * 1.5 : 0;

  // Selection highlight animation
  useFrame(({ clock }) => {
    if (meshRef.current && isSelected) {
      const t = Math.sin(clock.getElapsedTime() * 3) * 0.15 + 0.5;
      (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = t;
    }
  });

  const handleClick = useCallback((e: THREE.Event & { stopPropagation: () => void }) => {
    e.stopPropagation();
    CombatService.selectEntity(entity.id);
  }, [entity.id]);

  const handlePointerDown = useCallback((e: THREE.Event & { stopPropagation: () => void; ray: THREE.Ray }) => {
    e.stopPropagation();
    setIsDragging(true);
    // Capture pointer on the canvas element
    const target = (e as any).target as HTMLElement;
    if (target?.setPointerCapture && (e as any).pointerId !== undefined) {
      target.setPointerCapture((e as any).pointerId);
    }
    // Calculate offset from entity position to intersection point
    const ray = (e as any).ray as THREE.Ray;
    if (ray) {
      ray.intersectPlane(groundPlane, intersectPoint);
      dragOffset.current.set(
        entity.position.x - intersectPoint.x,
        0,
        entity.position.z - intersectPoint.z,
      );
    }
  }, [entity.position.x, entity.position.z]);

  const handlePointerMove = useCallback((e: THREE.Event) => {
    if (!isDragging || !groupRef.current) return;
    const ray = (e as any).ray as THREE.Ray;
    if (ray) {
      ray.intersectPlane(groundPlane, intersectPoint);
      groupRef.current.position.x = intersectPoint.x + dragOffset.current.x;
      groupRef.current.position.z = intersectPoint.z + dragOffset.current.z;
    }
  }, [isDragging]);

  const handlePointerUp = useCallback(() => {
    if (!isDragging || !groupRef.current) return;
    setIsDragging(false);

    // Snap to grid
    const snapped = snapToGrid(groupRef.current.position.x, groupRef.current.position.z);
    groupRef.current.position.x = snapped.x;
    groupRef.current.position.z = snapped.z;

    // Update service
    CombatService.moveEntity(entity.id, {
      x: snapped.x,
      z: snapped.z,
      gridX: Math.round(snapped.x / CELL_SIZE),
      gridZ: Math.round(snapped.z / CELL_SIZE),
      y: entity.position.y,
    });
  }, [isDragging, entity.id, entity.position.y]);

  // Entity theme color for label
  const labelBg = entity.type === 'player' ? 'rgba(0,100,255,0.9)'
    : entity.type === 'enemy' ? 'rgba(220,50,50,0.9)'
    : 'rgba(50,200,50,0.9)';

  return (
    <group
      ref={groupRef}
      position={[entity.position.x, flyingY, entity.position.z]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => { setHovered(false); if (isDragging) handlePointerUp(); }}
    >
      {/* Main cylinder */}
      <mesh
        ref={meshRef}
        position={[0, height / 2, 0]}
        castShadow
        receiveShadow
        onClick={handleClick}
      >
        <cylinderGeometry args={[radius, radius, height, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={isSelected ? '#cccc00' : hovered ? '#444400' : '#000000'}
          emissiveIntensity={isSelected ? 0.5 : hovered ? 0.3 : 0}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>

      {/* Name label above entity */}
      <Html
        center
        distanceFactor={15}
        position={[0, height + 1.5, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div style={{
          background: labelBg,
          color: 'white',
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '13px',
          fontWeight: 'bold',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          whiteSpace: 'nowrap',
          textAlign: 'center',
          border: '1px solid rgba(255,255,255,0.4)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          userSelect: 'none',
        }}>
          {entity.name}
          {entity.stats.currentHP < entity.stats.maxHP && (
            <span style={{ marginLeft: 6, opacity: 0.85, fontSize: '11px' }}>
              {entity.stats.currentHP}/{entity.stats.maxHP}
            </span>
          )}
        </div>
      </Html>

      {/* Flying indicator */}
      {entity.isFlying && flyingY > 0 && (
        <>
          {/* Vertical line from ground to entity */}
          <mesh position={[0, -flyingY / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, flyingY, 4]} />
            <meshStandardMaterial color="#ff8800" emissive="#ff8800" emissiveIntensity={0.3} />
          </mesh>
          {/* Ground marker */}
          <mesh position={[0, -flyingY + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.3, 16]} />
            <meshStandardMaterial color="#ff8800" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          {/* Arrow head at top of vertical line */}
          <mesh position={[0, 0.15, 0]}>
            <coneGeometry args={[0.12, 0.3, 8]} />
            <meshStandardMaterial color="#ff8800" emissive="#ff8800" emissiveIntensity={0.3} />
          </mesh>
          {/* Height text */}
          <Html
            center
            distanceFactor={15}
            position={[0.8, -flyingY / 2, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div style={{
              background: 'rgba(0,0,0,0.7)',
              color: '#ff8800',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 'bold',
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}>
              {entity.flyingHeight}ft
            </div>
          </Html>
        </>
      )}
    </group>
  );
}
