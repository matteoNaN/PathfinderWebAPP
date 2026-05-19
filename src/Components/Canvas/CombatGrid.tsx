import { useMemo } from 'react';
import { Line, Html } from '@react-three/drei';
import { GRID_SIZE, CELL_SIZE, HALF_GRID } from '../../utils/gridUtils';
import { useSceneStore } from '../../stores/sceneStore';

export default function CombatGrid() {
  const showGridNumbers = useSceneStore((s) => s.settings.showGridNumbers);
  const enableShadows = useSceneStore((s) => s.settings.enableShadows);
  // Quando una battlemap è caricata e abilitata, MapBackground rende il
  // pavimento; qui omettiamo il plane verde per evitare z-fighting.
  const mapEnabled = useSceneStore((s) => s.mapBackground.enabled);
  const mapHasImage = useSceneStore((s) => s.mapBackground.imageUrl !== null);
  const gridOpacityOverride = useSceneStore((s) => s.mapBackground.gridOpacity);
  const showMapPavement = !(mapEnabled && mapHasImage);
  // gridOpacity 0..1 controlla direttamente la visibilità delle linee.
  // Le linee major (ogni 25ft) sono il 60% più opache delle minor.
  const minorOpacity = gridOpacityOverride * 0.6;
  const majorOpacity = gridOpacityOverride;

  const { majorLines, minorLines } = useMemo(() => {
    const major: [number, number, number][][] = [];
    const minor: [number, number, number][][] = [];

    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = i * CELL_SIZE - HALF_GRID;
      const isMajor = i % 5 === 0;
      const target = isMajor ? major : minor;

      // Vertical line (along Z)
      target.push([[pos, 0.02, -HALF_GRID], [pos, 0.02, HALF_GRID]]);
      // Horizontal line (along X)
      target.push([[-HALF_GRID, 0.02, pos], [HALF_GRID, 0.02, pos]]);
    }

    return { majorLines: major, minorLines: minor };
  }, []);

  // Grid coordinate labels every 5 cells
  const gridLabels = useMemo(() => {
    if (!showGridNumbers) return [];
    const labels: { pos: [number, number, number]; text: string }[] = [];

    for (let i = 0; i <= GRID_SIZE; i += 5) {
      const pos = i * CELL_SIZE - HALF_GRID;
      const feet = i * 5;
      // Column labels along X (top edge)
      labels.push({ pos: [pos, 0.03, -HALF_GRID - 1.2], text: `${feet}` });
      // Row labels along Z (left edge)
      labels.push({ pos: [-HALF_GRID - 1.2, 0.03, pos], text: `${feet}` });
    }

    return labels;
  }, [showGridNumbers]);

  return (
    <>
      {/* Ground plane (verde) — solo se NON c'è una battlemap caricata.
          Quando MapBackground rende il pavimento texturizzato, evitiamo
          z-fighting omettendo questo. */}
      {showMapPavement && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
          receiveShadow={enableShadows}
        >
          <planeGeometry args={[GRID_SIZE * CELL_SIZE, GRID_SIZE * CELL_SIZE]} />
          <meshStandardMaterial
            color="#3a4a3a"
            roughness={0.85}
            metalness={0.05}
          />
        </mesh>
      )}

      {/* Minor grid lines (every square) — opacità da gridOpacity */}
      {minorOpacity > 0.001 && minorLines.map((pts, i) => (
        <Line
          key={`minor-${i}`}
          points={pts}
          color="#888888"
          lineWidth={1.5}
          transparent
          opacity={minorOpacity}
        />
      ))}

      {/* Major grid lines (every 5 squares = 25ft) */}
      {majorOpacity > 0.001 && majorLines.map((pts, i) => (
        <Line
          key={`major-${i}`}
          points={pts}
          color="#dddddd"
          lineWidth={2.5}
          transparent
          opacity={majorOpacity}
        />
      ))}

      {/* Grid coordinate labels */}
      {gridLabels.map((label, i) => (
        <Html
          key={`label-${i}`}
          position={label.pos}
          center
          distanceFactor={20}
          style={{
            color: 'rgba(255, 255, 255, 0.6)',
            fontSize: '10px',
            fontFamily: 'monospace',
            fontWeight: 'bold',
            pointerEvents: 'none',
            userSelect: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {label.text}ft
        </Html>
      ))}
    </>
  );
}
