import { useRef, useCallback, useEffect } from 'react';
import { Line, Html } from '@react-three/drei';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useMeasurementStore } from '../../stores/measurementStore';
import { useCombatStore } from '../../stores/combatStore';
import { snapToGrid, worldToFeet, rangeToRadius } from '../../utils/gridUtils';
import eventBus from '../../Events/eventBus';

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const intersectPoint = new THREE.Vector3();

export default function MeasurementLayer() {
  const isActive = useMeasurementStore((s) => s.isActive);
  const startPoint = useMeasurementStore((s) => s.startPoint);
  const activeLine = useMeasurementStore((s) => s.activeLine);
  const endIndicator = useMeasurementStore((s) => s.endIndicator);
  const measurements = useMeasurementStore((s) => s.measurements);
  const rangeIndicators = useMeasurementStore((s) => s.rangeIndicators);

  useEffect(() => {
    const onModeChanged = (active: boolean) => {
      const state = useMeasurementStore.getState();
      state.setActive(active);
      if (!active) {
        state.clearMeasurements();
      }
    };
    eventBus.on('measurementModeChanged', onModeChanged);
    return () => { eventBus.off('measurementModeChanged', onModeChanged); };
  }, []);

  const entities = useCombatStore((s) => s.entities);
  const isActiveState = useCombatStore((s) => s.isActive);
  const currentTurnIndex = useCombatStore((s) => s.currentTurnIndex);
  const turnOrder = useCombatStore((s) => s.turnOrder);

  useEffect(() => {
    if (!isActiveState || turnOrder.length === 0) {
      useMeasurementStore.getState().clearRangeIndicatorsByType('movement');
      return;
    }
    const currentTurn = turnOrder[currentTurnIndex];
    if (!currentTurn) return;
    const entity = entities.get(currentTurn.entityId);
    if (!entity) return;

    useMeasurementStore.getState().addRangeIndicator({
      id: `movement-${entity.id}`,
      center: { x: entity.position.x, y: 0.01, z: entity.position.z },
      radius: entity.stats.speed,
      type: 'movement',
    });
  }, [isActiveState, currentTurnIndex, turnOrder, entities]);

  const planeRef = useRef<THREE.Mesh>(null);

  const handlePlanePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (!isActive) return;
    e.stopPropagation();

    e.ray.intersectPlane(groundPlane, intersectPoint);
    const snapped = snapToGrid(intersectPoint.x, intersectPoint.z);
    const pt = { x: snapped.x, y: 0.02, z: snapped.z };

    const state = useMeasurementStore.getState();
    const current = state.startPoint;
    if (!current) {
      state.setStartPoint(pt);
    } else {
      const dist = worldToFeet(
        Math.sqrt((pt.x - current.x) ** 2 + (pt.z - current.z) ** 2)
      );
      state.addMeasurement({
        id: Math.random().toString(36).substr(2, 9),
        startPoint: current,
        endPoint: pt,
        distance: dist,
      });
      state.setStartPoint(null);
      state.setActiveLine(null);
      state.setEndIndicator(null);
      state.setLiveDistance(0);
      eventBus.emit('distanceCalculated', dist);
    }
  }, [isActive]);

  const handlePlanePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (!isActive) return;
    const state = useMeasurementStore.getState();
    const current = state.startPoint;
    if (!current) return;

    e.ray.intersectPlane(groundPlane, intersectPoint);
    const snapped = snapToGrid(intersectPoint.x, intersectPoint.z);
    const end = { x: snapped.x, y: 0.02, z: snapped.z };

    state.setActiveLine({ start: current, end });
    state.setEndIndicator(end);

    const dist = worldToFeet(
      Math.sqrt((end.x - current.x) ** 2 + (end.z - current.z) ** 2)
    );
    state.setLiveDistance(dist);
    eventBus.emit('liveDistanceUpdate', dist);
  }, [isActive]);

  return (
    <>
      {/* Invisible capture plane — only active in measurement mode */}
      {isActive && (
        <mesh
          ref={planeRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.001, 0]}
          onPointerDown={handlePlanePointerDown}
          onPointerMove={handlePlanePointerMove}
          visible={false}
        >
          <planeGeometry args={[200, 200]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}

      {/* Start point indicator */}
      {startPoint && (
        <mesh position={[startPoint.x, 0.5, startPoint.z]}>
          <sphereGeometry args={[0.4, 8, 8]} />
          <meshStandardMaterial color="#00ff00" emissive="#00ff00" emissiveIntensity={0.8} />
        </mesh>
      )}

      {/* Active (preview) line */}
      {activeLine && (
        <>
          <Line
            points={[
              [activeLine.start.x, activeLine.start.y, activeLine.start.z],
              [activeLine.end.x, activeLine.end.y, activeLine.end.z],
            ]}
            color="#ffff00"
            lineWidth={2}
          />
          {/* Distance label at midpoint */}
          <Html
            center
            distanceFactor={12}
            position={[
              (activeLine.start.x + activeLine.end.x) / 2,
              1.5,
              (activeLine.start.z + activeLine.end.z) / 2,
            ]}
            style={{ pointerEvents: 'none' }}
          >
            <div style={{
              background: 'rgba(0,0,0,0.75)',
              color: '#ffff00',
              padding: '2px 8px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 'bold',
              whiteSpace: 'nowrap',
              userSelect: 'none',
            }}>
              {useMeasurementStore.getState().liveDistance.toFixed(0)} ft
            </div>
          </Html>
        </>
      )}

      {/* End point indicator */}
      {endIndicator && (
        <mesh position={[endIndicator.x, 0.5, endIndicator.z]}>
          <sphereGeometry args={[0.4, 8, 8]} />
          <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.8} />
        </mesh>
      )}

      {/* Permanent measurement lines */}
      {measurements.map((m) => (
        <group key={m.id}>
          <Line
            points={[
              [m.startPoint.x, m.startPoint.y, m.startPoint.z],
              [m.endPoint.x, m.endPoint.y, m.endPoint.z],
            ]}
            color="#ccccff"
            lineWidth={1.5}
          />
          <Html
            center
            distanceFactor={12}
            position={[
              (m.startPoint.x + m.endPoint.x) / 2,
              1.2,
              (m.startPoint.z + m.endPoint.z) / 2,
            ]}
            style={{ pointerEvents: 'none' }}
          >
            <div style={{
              background: 'rgba(0,0,0,0.6)',
              color: '#ccccff',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 'bold',
              userSelect: 'none',
            }}>
              {m.distance.toFixed(0)} ft
            </div>
          </Html>
        </group>
      ))}

      {/* Range indicators (movement/weapon/spell) */}
      {rangeIndicators.map((ri) => {
        const worldRadius = rangeToRadius(ri.radius);
        const indicatorColor = ri.type === 'movement' ? '#33cc33'
          : ri.type === 'weapon' ? '#ff6633'
          : '#8833ff';
        const indicatorAlpha = ri.type === 'movement' ? 0.3 : 0.25;
        return (
          <mesh
            key={ri.id}
            position={[ri.center.x, 0.01, ri.center.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[worldRadius, 48]} />
            <meshStandardMaterial
              color={indicatorColor}
              transparent
              opacity={indicatorAlpha}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </>
  );
}
