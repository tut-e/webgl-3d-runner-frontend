import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface NeonTrackProps {
  speed: number;
  accentColor: string;
}

export function NeonTrack({ speed, accentColor }: NeonTrackProps) {
  const gridRef = useRef<THREE.GridHelper>(null);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    if (gridRef.current && speed > 0) {
      gridRef.current.position.z += speed * dt;
      if (gridRef.current.position.z >= 2) {
        gridRef.current.position.z -= 2;
      }
    }
  });

  return (
    <group>
      {/* Полотно трассы */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -25]}
        receiveShadow
      >
        <planeGeometry args={[7.5, 80]} />
        <meshStandardMaterial color="#0b1120" metalness={0.4} roughness={0.7} />
      </mesh>

      {/* Бегущая сетка разметки */}
      <gridHelper
        ref={gridRef}
        args={[80, 40, accentColor, "#1e293b"]}
        position={[0, 0.01, -25]}
      />

      {/* Левый неоновый бортик */}
      <mesh position={[-3.75, 0.15, -25]}>
        <boxGeometry args={[0.14, 0.3, 80]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
        />
      </mesh>

      {/* Правый неоновый бортик */}
      <mesh position={[3.75, 0.15, -25]}>
        <boxGeometry args={[0.14, 0.3, 80]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={1.2}
        />
      </mesh>
    </group>
  );
}
