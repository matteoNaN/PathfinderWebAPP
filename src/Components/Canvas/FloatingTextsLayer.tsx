import { useState, useEffect, useRef, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import eventBus from '../../Events/eventBus';

interface FloatingTextItem {
  id: string;
  text: string;
  color: string;
  position: { x: number; y: number; z: number };
  startTime: number;
  duration: number;
}

function FloatingText({ item, onDone }: { item: FloatingTextItem; onDone: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null);
  const startY = item.position.y + 2;

  useFrame(() => {
    if (!ref.current) return;
    const elapsed = Date.now() - item.startTime;
    const progress = Math.min(elapsed / item.duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);

    ref.current.position.y = startY + ease * 3;
    // Opacity handled via CSS

    if (progress >= 1) {
      onDone(item.id);
    }
  });

  const elapsed = Date.now() - item.startTime;
  const progress = Math.min(elapsed / item.duration, 1);
  const opacity = 1 - progress;

  return (
    <group ref={ref} position={[item.position.x, startY, item.position.z]}>
      <Html center style={{ pointerEvents: 'none' }} distanceFactor={12}>
        <div style={{
          color: item.color,
          fontSize: '22px',
          fontWeight: 'bold',
          fontFamily: 'Arial, sans-serif',
          textShadow: '0 2px 6px rgba(0,0,0,0.8)',
          opacity,
          transition: 'opacity 0.1s',
          userSelect: 'none',
        }}>
          {item.text}
        </div>
      </Html>
    </group>
  );
}

export default function FloatingTextsLayer() {
  const [texts, setTexts] = useState<FloatingTextItem[]>([]);

  const removeDone = useCallback((id: string) => {
    setTexts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const handleDamage = (data: { entityId: string; damage: number; position?: { x: number; y: number; z: number } }) => {
      if (!data.position) return;
      setTexts((prev) => [...prev, {
        id: Math.random().toString(36).substr(2, 9),
        text: `-${data.damage}`,
        color: '#ff4444',
        position: data.position!,
        startTime: Date.now(),
        duration: 2000,
      }]);
    };

    const handleHeal = (data: { entityId: string; healing: number; position?: { x: number; y: number; z: number } }) => {
      if (!data.position) return;
      setTexts((prev) => [...prev, {
        id: Math.random().toString(36).substr(2, 9),
        text: `+${data.healing}`,
        color: '#44ff44',
        position: data.position!,
        startTime: Date.now(),
        duration: 2000,
      }]);
    };

    eventBus.on('entityDamaged', handleDamage);
    eventBus.on('entityHealed', handleHeal);
    return () => {
      eventBus.off('entityDamaged', handleDamage);
      eventBus.off('entityHealed', handleHeal);
    };
  }, []);

  return (
    <>
      {texts.map((item) => (
        <FloatingText key={item.id} item={item} onDone={removeDone} />
      ))}
    </>
  );
}
