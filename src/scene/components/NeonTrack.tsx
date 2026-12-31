import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface NeonTrackProps {
  speed: number;
  accentColor: string;
}

const LANE_DIVIDERS_X = [-1.05, 1.05];
const DASH_COUNT = 20;
const DASH_SPACING = 4;

export function NeonTrack({ speed, accentColor }: NeonTrackProps) {
  const dashesGroupRef = useRef<THREE.Group>(null);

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
      {/* Основное полотно трассы */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -15]}
        receiveShadow
      >
        <planeGeometry args={[6.6, 110]} />
        <meshStandardMaterial color="#0b1120" metalness={0.4} roughness={0.7} />
      </mesh>

      {/* Массивное тёмное основание эстакады под полотном */}
      <mesh position={[0, -0.32, -15]}>
        <boxGeometry args={[6.5, 0.6, 110]} />
        <meshStandardMaterial color="#060913" metalness={0.5} roughness={0.8} />
      </mesh>

      {/* Бегущая прерывистая разметка между 3 полосами */}
      <group ref={dashesGroupRef}>
        {LANE_DIVIDERS_X.map((xPos) =>
          dashIndices.map((idx) => {
            const zPos = 8 - idx * DASH_SPACING;
            return (
              <mesh
                key={`${xPos}-${idx}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[xPos, 0.015, zPos]}
              >
                <planeGeometry args={[0.1, 1.85]} />
                <meshStandardMaterial
                  color={accentColor}
                  emissive={accentColor}
                  emissiveIntensity={0.65}
                  transparent
                  opacity={0.75}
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
