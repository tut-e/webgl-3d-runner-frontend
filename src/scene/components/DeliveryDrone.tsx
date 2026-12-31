import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { DroneSkin } from "../../config/droneSkins";

interface DeliveryDroneProps {
  targetX: number;
  skin: DroneSkin;
  isShowroom: boolean;
}

const ROTOR_POSITIONS: [number, number, number][] = [
  [-0.85, 0.18, -0.75],
  [0.85, 0.18, -0.75],
  [-0.85, 0.18, 0.75],
  [0.85, 0.18, 0.75],
];

export function DeliveryDrone({
  targetX,
  skin,
  isShowroom,
}: DeliveryDroneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rotorsRef = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    const group = groupRef.current;
    if (!group) return;

    // Вращение всех 4 винтов
    rotorsRef.current.forEach((rotor, idx) => {
      if (rotor) {
        rotor.rotation.y += (idx % 2 === 0 ? 1 : -1) * 38 * dt;
      }
    });

    const elapsed = state.clock.getElapsedTime();

    if (isShowroom) {
      // В режиме шоурума дрон плавно парит в центре, чтобы его можно было крутить камерой
      group.position.x = THREE.MathUtils.lerp(group.position.x, 0, 6 * dt);
      group.position.y = THREE.MathUtils.lerp(
        group.position.y,
        1.1 + Math.sin(elapsed * 2.5) * 0.12,
        6 * dt,
      );
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, 0, 6 * dt);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, 0.08, 6 * dt);
    } else {
      // В режиме полёта дрон плавно смещается по полосам и кренится в сторону поворота
      const prevX = group.position.x;
      group.position.x = THREE.MathUtils.lerp(
        group.position.x,
        targetX,
        11 * dt,
      );
      const velocityX = (group.position.x - prevX) / Math.max(dt, 0.001);

      group.position.y = 1.05 + Math.sin(elapsed * 5) * 0.08;
      group.rotation.z = THREE.MathUtils.clamp(-velocityX * 0.06, -0.45, 0.45);
      group.rotation.x = -0.18; // Лёгкий наклон вперёд при разгоне
    }
  });

  return (
    <group ref={groupRef} position={[0, 1.05, 0]}>
      {/* Локальная мягкая тень строго под дроном */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.03, 0]}>
        <circleGeometry args={[0.95, 24]} />
        <meshBasicMaterial color="#02040a" transparent opacity={0.55} />
      </mesh>

      {/* Основной аэродинамический корпус */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.32, 1.25]} />
        <meshStandardMaterial
          color={skin.bodyColor}
          metalness={skin.metalness}
          roughness={skin.roughness}
        />
      </mesh>

      {/* Верхняя неоновая накладка */}
      <mesh position={[0, 0.18, 0]} castShadow>
        <boxGeometry args={[0.62, 0.08, 0.9]} />
        <meshStandardMaterial
          color={skin.accentColor}
          emissive={skin.emissiveColor}
          emissiveIntensity={0.65}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Грузовой контейнер снизу */}
      <mesh position={[0, -0.28, 0.05]} castShadow>
        <boxGeometry args={[0.56, 0.28, 0.65]} />
        <meshStandardMaterial
          color={skin.accentColor}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>

      {/* Передний визор / камера */}
      <mesh position={[0, 0.02, -0.64]}>
        <boxGeometry args={[0.48, 0.14, 0.06]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={skin.accentColor}
          emissiveIntensity={1.5}
        />
      </mesh>

      {/* Диагональные лучи к моторам */}
      <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[2.25, 0.08, 0.12]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[2.25, 0.08, 0.12]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* 4 мотора и вращающиеся лопасти */}
      {ROTOR_POSITIONS.map((pos, index) => (
        <group key={index} position={pos}>
          {/* Мотор */}
          <mesh position={[0, -0.06, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.13, 0.16, 16]} />
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
          {/* Лопасть */}
          <mesh
            ref={(el) => {
              rotorsRef.current[index] = el;
            }}
            position={[0, 0.05, 0]}
          >
            <boxGeometry args={[0.78, 0.015, 0.09]} />
            <meshStandardMaterial
              color={skin.accentColor}
              transparent
              opacity={0.85}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
