import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { DroneSkin } from "../../config/droneSkins";

interface DeliveryDroneProps {
  targetX: number;
  skin: DroneSkin;
  isShowroom: boolean;
  isCrashed?: boolean;
  isPlaying?: boolean;
}

const ROTOR_POSITIONS: [number, number, number][] = [
  [-0.85, 0.18, -0.75],
  [0.85, 0.18, -0.75],
  [-0.85, 0.18, 0.75],
  [0.85, 0.18, 0.75],
];

// Создаём размытую радиальную тень в памяти (0 внешних файлов)
function createBlurredShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
    grad.addColorStop(0.0, "rgba(2, 4, 10, 0.72)");
    grad.addColorStop(0.45, "rgba(2, 4, 10, 0.35)");
    grad.addColorStop(1.0, "rgba(2, 4, 10, 0.0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function DeliveryDrone({
  targetX,
  skin,
  isShowroom,
  isCrashed = false,
  isPlaying = false,
}: DeliveryDroneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const rotorsRef = useRef<(THREE.Mesh | null)[]>([]);
  const trailsRef = useRef<(THREE.Mesh | null)[]>([]);

  const shadowTexture = useMemo(() => createBlurredShadowTexture(), []);

  useEffect(() => {
    return () => {
      shadowTexture.dispose();
    };
  }, [shadowTexture]);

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

    // Пульсация реактивного дыма
    const pulse = 0.85 + Math.sin(elapsed * 28) * 0.15;
    trailsRef.current.forEach((trail) => {
      if (trail) {
        trail.visible = isPlaying;
        trail.scale.set(1, pulse, 1);
      }
    });

    if (isShowroom) {
      // При аварии дрон отскакивает назад перед барьером (z = 1.45), при победе/осмотре остаётся на z = 0
      const targetZ = isCrashed ? 1.45 : 0;
      const targetPitch = isCrashed ? -0.22 : 0.08;

      group.position.x = THREE.MathUtils.lerp(
        group.position.x,
        targetX,
        6 * dt,
      );
      group.position.z = THREE.MathUtils.lerp(
        group.position.z,
        targetZ,
        8 * dt,
      );
      group.position.y = THREE.MathUtils.lerp(
        group.position.y,
        (isCrashed ? 0.92 : 1.1) + Math.sin(elapsed * 2.5) * 0.12,
        6 * dt,
      );
      group.rotation.z = THREE.MathUtils.lerp(
        group.rotation.z,
        isCrashed ? 0.14 : 0,
        6 * dt,
      );
      group.rotation.x = THREE.MathUtils.lerp(
        group.rotation.x,
        targetPitch,
        6 * dt,
      );
    } else {
      // В режиме полёта дрон плавно смещается по полосам и кренится в сторону поворота
      const prevX = group.position.x;
      group.position.x = THREE.MathUtils.lerp(
        group.position.x,
        targetX,
        11 * dt,
      );
      group.position.z = THREE.MathUtils.lerp(group.position.z, 0, 10 * dt);
      const velocityX = (group.position.x - prevX) / Math.max(dt, 0.001);

      group.position.y = 1.05 + Math.sin(elapsed * 5) * 0.08;
      group.rotation.z = THREE.MathUtils.clamp(-velocityX * 0.06, -0.45, 0.45);
      group.rotation.x = -0.18; // Лёгкий наклон вперёд при разгоне
    }

    // Тень всегда лежит строго горизонтально на трассе и плавно масштабируется от высоты
    if (shadowRef.current) {
      shadowRef.current.position.x = group.position.x;
      shadowRef.current.position.z = group.position.z;
      const heightScale = THREE.MathUtils.clamp(
        1.25 - group.position.y * 0.22,
        0.75,
        1.15,
      );
      shadowRef.current.scale.set(heightScale, heightScale, 1);
    }
  });

  return (
    <>
      {/* Мягкая размытая тень строго на поверхности трассы (не наклоняется с дроном) */}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.015, 0]}
      >
        <planeGeometry args={[2.3, 2.3]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <group ref={groupRef} position={[0, 1.05, 0]}>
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

        {/* Реактивный белый полупрозрачный дым из сопел (жёстко привязан к корпусу дрона) */}
        {[-0.28, 0.28].map((offsetX, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              trailsRef.current[idx] = el;
            }}
            position={[offsetX, -0.02, 1.32]}
            rotation={[Math.PI / 2, 0, 0]}
            visible={false}
          >
            <coneGeometry args={[0.1, 1.45, 14]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={0.32}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Диагональные лучи к моторам */}
        <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
          <boxGeometry args={[2.25, 0.08, 0.12]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
        <mesh rotation={[0, -Math.PI / 4, 0]} castShadow>
          <boxGeometry args={[2.25, 0.08, 0.12]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.8}
            roughness={0.3}
          />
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
    </>
  );
}
