import { useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneStore } from '../../stores/sceneStore';
import { GRID_SIZE, CELL_SIZE } from '../../utils/gridUtils';

/**
 * Renderizza una battlemap caricata dall'utente come plane R3F
 * sotto al grid. Quando `mapBackground.enabled === false` o `imageUrl === null`,
 * cede il rendering del pavimento al fallback verde dentro `CombatGrid`.
 *
 * Il plane:
 *  - sta a Y=0.001 (sotto le linee del grid a Y=0.02)
 *  - usa aspect ratio nativo della texture, scalato da `scale`
 *  - è soggetto a opacity per blendare con il pavimento sottostante
 *  - riceve ombre come il pavimento originale
 */
export default function MapBackground() {
  const mapBg = useSceneStore((s) => s.mapBackground);
  const enableShadows = useSceneStore((s) => s.settings.enableShadows);

  const shouldRender = mapBg.enabled && mapBg.imageUrl;

  if (!shouldRender) return null;
  return (
    <MapPlane
      imageUrl={mapBg.imageUrl!}
      opacity={mapBg.opacity}
      scale={mapBg.scale}
      offsetX={mapBg.offsetX}
      offsetZ={mapBg.offsetZ}
      rotation={mapBg.rotation}
      shadows={enableShadows}
    />
  );
}

interface MapPlaneProps {
  imageUrl: string;
  opacity: number;
  scale: number;
  offsetX: number;
  offsetZ: number;
  rotation: number;
  shadows: boolean;
}

function MapPlane({
  imageUrl,
  opacity,
  scale,
  offsetX,
  offsetZ,
  rotation,
  shadows,
}: MapPlaneProps) {
  // `useLoader` cache-a per URL; al cambio imageUrl la vecchia texture viene
  // garbage collected naturalmente in unmount/re-mount del componente.
  const texture = useLoader(THREE.TextureLoader, imageUrl);

  // Configura la texture appena caricata.
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16; // valore sicuro su quasi tutte le GPU
    texture.needsUpdate = true;
  }, [texture]);

  // Cleanup esplicito su unmount (utile se imageUrl cambia frequentemente).
  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // Calcola dimensioni del plane: il lato lungo della texture viene mappato
  // sul lato del grid (GRID_SIZE * CELL_SIZE) per scale=1, e gli altri lati
  // seguono l'aspect ratio nativo.
  const { planeW, planeH } = useMemo(() => {
    const baseSize = GRID_SIZE * CELL_SIZE;
    // Fallback per il primo render dove l'image potrebbe non avere ancora
    // width/height (raro con dataURL).
    const imgW = texture.image?.width ?? baseSize;
    const imgH = texture.image?.height ?? baseSize;
    const aspectFactor = imgW >= imgH
      ? { w: baseSize, h: baseSize * (imgH / imgW) }
      : { w: baseSize * (imgW / imgH), h: baseSize };
    return { planeW: aspectFactor.w, planeH: aspectFactor.h };
  }, [texture.image?.width, texture.image?.height]);

  return (
    <group position={[offsetX, 0.001, offsetZ]} rotation={[0, rotation, 0]} scale={[scale, 1, scale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[planeW, planeH]} />
        <meshStandardMaterial
          map={texture}
          transparent={opacity < 1}
          opacity={opacity}
          roughness={0.9}
          metalness={0}
          depthWrite={opacity >= 1}
        />
      </mesh>
    </group>
  );
}
