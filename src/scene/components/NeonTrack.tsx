import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface NeonTrackProps {
  speed: number;
  accentColor: string;
}

const LANE_DIVIDERS_X = [-1.05, 1.05];
const DASH_COUNT = 26;
const DASH_SPACING = 4;

// Создаём бесшовную микро-текстуру асфальта (убивает 8-битный бандинг тумана)
function createRoadNoiseTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const grain = (Math.random() - 0.5) * 10;
      data[i] = Math.max(0, Math.min(255, 15 + grain)); // R
      data[i + 1] = Math.max(0, Math.min(255, 24 + grain)); // G
      data[i + 2] = Math.max(0, Math.min(255, 42 + grain)); // B
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 80);
  texture.needsUpdate = true;
  return texture;
}

export function NeonTrack({ speed, accentColor }: NeonTrackProps) {
  const dashesGroupRef = useRef<THREE.Group>(null);
  const roadTexture = useMemo(() => createRoadNoiseTexture(), []);

  useEffect(() => {
    return () => {
      roadTexture.dispose();
    };
  }, [roadTexture]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    if (dashesGroupRef.current && speed > 0) {
      dashesGroupRef.current.position.z += speed * dt;
      if (dashesGroupRef.current.position.z >= DASH_SPACING) {
        dashesGroupRef.current.position.z -= DASH_SPACING;
      }
    }
  });

  const dashIndices = Array.from({ length: DASH_COUNT }, (_, i) => i);

  return (
    <group>
      {/* Основное полотно трассы с анти-бандинг текстурой */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -15]}>
        <planeGeometry args={[6.6, 110, 16, 64]} />
        <meshBasicMaterial map={roadTexture} />
      </mesh>

      {/* Массивное тёмное основание эстакады под полотном */}
      <mesh position={[0, -0.32, -15]}>
        <boxGeometry args={[6.5, 0.6, 110]} />
        <meshBasicMaterial color="#060913" />
      </mesh>

      {/* Бегущая прерывистая разметка между 3 полосами */}
      <group ref={dashesGroupRef}>
        {LANE_DIVIDERS_X.map((xPos) =>
          dashIndices.map((idx) => {
            const zPos = 16 - idx * DASH_SPACING;
            return (
              <mesh
                key={`${xPos}-${idx}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[xPos, 0.015, zPos]}
              >
                <planeGeometry args={[0.1, 1.85]} />
                <meshBasicMaterial
                  color={accentColor}
                  transparent
                  opacity={0.7}
                />
              </mesh>
            );
          }),
        )}
      </group>

      {/* Левый неоновый бортик */}
      <mesh position={[-3.35, 0.15, -15]}>
        <boxGeometry args={[0.14, 0.3, 110]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Правый неоновый бортик */}
      <mesh position={[3.35, 0.15, -15]}>
        <boxGeometry args={[0.14, 0.3, 110]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
        />
      </mesh>
    </group>
  );
}
