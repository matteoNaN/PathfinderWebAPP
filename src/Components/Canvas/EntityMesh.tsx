import { useRef, useState, useCallback, useEffect } from 'react';
import { useFrame, useLoader, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Html, Billboard } from '@react-three/drei';
import { CombatEntity } from '../../Types/Combat';
import { getSizeMultiplier, getEntityColorHex, snapToGrid, CELL_SIZE } from '../../utils/gridUtils';
import CombatService from '../../Services/CombatService';
import { useSceneStore } from '../../stores/sceneStore';

interface EntityMeshProps {
  entity: CombatEntity;
  isSelected: boolean;
}

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersectPoint = new THREE.Vector3();

export default function EntityMesh({ entity, isSelected }: EntityMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragOffset = useRef(new THREE.Vector3());

  const size = getSizeMultiplier(entity.size);
  const color = getEntityColorHex(entity.type);
  const height = 2 * size;
  const radius = (1.5 * size) / 2;
  const flyingY = entity.isFlying ? ((entity.flyingHeight || 0) / 5) * 1.5 : 0;
  const hasToken = !!entity.tokenImageUrl;

  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    CombatService.selectEntity(entity.id);
  }, [entity.id]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setIsDragging(true);
    useSceneStore.getState().setInteractingWithMesh(true);
    const target = e.nativeEvent.target as HTMLElement | null;
    if (target?.setPointerCapture) {
      target.setPointerCapture(e.nativeEvent.pointerId);
    }
    e.ray.intersectPlane(groundPlane, intersectPoint);
    dragOffset.current.set(
      entity.position.x - intersectPoint.x,
      0,
      entity.position.z - intersectPoint.z,
    );
  }, [entity.position.x, entity.position.z]);

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (!isDragging || !groupRef.current) return;
    e.ray.intersectPlane(groundPlane, intersectPoint);
    groupRef.current.position.x = intersectPoint.x + dragOffset.current.x;
    groupRef.current.position.z = intersectPoint.z + dragOffset.current.z;
  }, [isDragging]);

  const handlePointerUp = useCallback(() => {
    useSceneStore.getState().setInteractingWithMesh(false);
    if (!isDragging || !groupRef.current) return;
    setIsDragging(false);

    const snapped = snapToGrid(groupRef.current.position.x, groupRef.current.position.z);
    groupRef.current.position.x = snapped.x;
    groupRef.current.position.z = snapped.z;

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
      {hasToken ? (
        <TokenVisual
          tokenUrl={entity.tokenImageUrl!}
          radius={radius}
          color={color}
          isSelected={isSelected}
          hovered={hovered}
          onClick={handleClick}
        />
      ) : (
        <CylinderVisual
          radius={radius}
          height={height}
          color={color}
          isSelected={isSelected}
          hovered={hovered}
          onClick={handleClick}
        />
      )}

      {/* Name label above entity */}
      <Html
        center
        distanceFactor={15}
        position={[0, (hasToken ? radius * 2.5 : height + 1.5), 0]}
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
          <mesh position={[0, -flyingY / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, flyingY, 4]} />
            <meshStandardMaterial color="#ff8800" emissive="#ff8800" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0, -flyingY + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.3, 16]} />
            <meshStandardMaterial color="#ff8800" transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <coneGeometry args={[0.12, 0.3, 8]} />
            <meshStandardMaterial color="#ff8800" emissive="#ff8800" emissiveIntensity={0.3} />
          </mesh>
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

// ----------- Visual sub-components ----------- //

interface CylinderVisualProps {
  radius: number;
  height: number;
  color: string;
  isSelected: boolean;
  hovered: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}

function CylinderVisual({ radius, height, color, isSelected, hovered, onClick }: CylinderVisualProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current && isSelected) {
      const t = Math.sin(clock.getElapsedTime() * 3) * 0.15 + 0.5;
      (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = t;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, height / 2, 0]}
      castShadow
      receiveShadow
      onClick={onClick}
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
  );
}

interface TokenVisualProps {
  tokenUrl: string;
  radius: number;
  color: string;
  isSelected: boolean;
  hovered: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}

function TokenVisual({ tokenUrl, radius, color, isSelected, hovered, onClick }: TokenVisualProps) {
  const texture = useLoader(THREE.TextureLoader, tokenUrl);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return () => { texture.dispose(); };
  }, [texture]);

  // Anello indicatore tipo entità (player/enemy/npc) sotto allo sprite,
  // a livello pavimento. Pulsa quando selezionato.
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ringRef.current && isSelected) {
      const t = Math.sin(clock.getElapsedTime() * 3) * 0.2 + 0.8;
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = t;
    } else if (ringRef.current) {
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = hovered ? 0.85 : 0.6;
    }
  });

  const tokenDiameter = radius * 2.2;
  const ringInner = radius * 0.95;
  const ringOuter = radius * 1.2;

  return (
    <>
      {/* Anello colorato a terra (tipo entità + selection highlight) */}
      <mesh
        ref={ringRef}
        position={[0, 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={onClick}
      >
        <ringGeometry args={[ringInner, ringOuter, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Sprite billboard token (sempre rivolto alla camera) */}
      <Billboard
        position={[0, radius * 1.1, 0]}
        follow
        lockX={false}
        lockY={false}
        lockZ={false}
      >
        <mesh onClick={onClick}>
          <planeGeometry args={[tokenDiameter, tokenDiameter]} />
          <meshBasicMaterial
            map={texture}
            transparent
            alphaTest={0.05}
            side={THREE.DoubleSide}
            depthWrite={true}
          />
        </mesh>
      </Billboard>
    </>
  );
}
