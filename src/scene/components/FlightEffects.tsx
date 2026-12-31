import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface FlightEffectsProps {
  targetX: number;
  accentColor: string;
  isPlaying: boolean;
}

export function FlightEffects({
  targetX,
  accentColor,
  isPlaying,
}: FlightEffectsProps) {
  const leftTrailRef = useRef<THREE.Mesh>(null);
  const rightTrailRef = useRef<THREE.Mesh>(null);
  const currentX = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    currentX.current = THREE.MathUtils.lerp(currentX.current, targetX, 11 * dt);
    const pulse = 0.85 + Math.sin(state.clock.getElapsedTime() * 28) * 0.15;

    if (leftTrailRef.current && rightTrailRef.current) {
      leftTrailRef.current.visible = isPlaying;
      rightTrailRef.current.visible = isPlaying;

      leftTrailRef.current.position.set(currentX.current - 0.32, 1.02, 1.35);
      rightTrailRef.current.position.set(currentX.current + 0.32, 1.02, 1.35);

      leftTrailRef.current.scale.set(1, 1, pulse);
      rightTrailRef.current.scale.set(1, 1, pulse);
    }
  });

  return (
    <group>
      <mesh ref={leftTrailRef} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.09, 1.4, 12]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={2}
          transparent
          opacity={0.65}
        />
      </mesh>
      <mesh ref={rightTrailRef} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.09, 1.4, 12]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={2}
          transparent
          opacity={0.65}
        />
      </mesh>
    </group>
  );
}
