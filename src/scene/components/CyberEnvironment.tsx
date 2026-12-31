import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";

interface CyberEnvironmentProps {
  speed: number;
  accentColor: string;
}

interface BuildingData {
  id: string;
  x: number;
  initialZ: number;
  width: number;
  topY: number;
  totalHeight: number;
  depth: number;
  hasNeonBand: boolean;
  bandOffsetY: number;
}

const LOOP_LENGTH = 84;
const ROW_COUNT = 14;
const ROW_SPACING = LOOP_LENGTH / ROW_COUNT;
const DESPAWN_Z = 14;
const ABYSS_BOTTOM_Y = -28;
const BAND_WORLD_Y = 0.5; // Мировая высота неонового пояса

export function CyberEnvironment({
  speed,
  accentColor,
}: CyberEnvironmentProps) {
  const buildingRefs = useRef<(THREE.Group | null)[]>([]);

  const buildings = useMemo<BuildingData[]>(() => {
    const list: BuildingData[] = [];

    const createTower = (
      id: string,
      x: number,
      z: number,
      width: number,
      topY: number,
      wantsBand: boolean,
    ): BuildingData => {
      const totalHeight = topY - ABYSS_BOTTOM_Y;
      const centerY = ABYSS_BOTTOM_Y + totalHeight / 2;

      // Пояс рисуем ТОЛЬКО если башня достаточно высокая и крыша минимум на 0.8 выше линии пояса
      const isTallEnough = topY >= BAND_WORLD_Y + 0.8;
      const hasNeonBand = wantsBand && isTallEnough;

      return {
        id,
        x,
        initialZ: z,
        width,
        topY,
        totalHeight,
        depth: width,
        hasNeonBand,
        bandOffsetY: BAND_WORLD_Y - centerY,
      };
    };

    for (let i = 0; i < ROW_COUNT; i++) {
      const z = 10 - i * ROW_SPACING;

      // Левая сторона (ближний и дальний ряд)
      const leftTop1 = -0.5 + ((i * 7) % 9);
      list.push(
        createTower(
          `l1-${i}`,
          -7.5 - ((i * 3) % 4),
          z,
          2.2,
          leftTop1,
          i % 2 === 0,
        ),
      );

      const leftTop2 = 3.5 + ((i * 5) % 12);
      list.push(
        createTower(
          `l2-${i}`,
          -13.5 - ((i * 2) % 4),
          z - 2,
          3.4,
          leftTop2,
          i % 3 === 1,
        ),
      );

      // Правая сторона (ближний и дальний ряд)
      const rightTop1 = 0.5 + ((i * 11) % 8);
      list.push(
        createTower(
          `r1-${i}`,
          7.5 + ((i * 5) % 4),
          z - 1.5,
          2.2,
          rightTop1,
          i % 2 === 1,
        ),
      );

      const rightTop2 = 4.5 + ((i * 3) % 11);
      list.push(
        createTower(
          `r2-${i}`,
          13.5 + ((i * 4) % 4),
          z - 3.5,
          3.4,
          rightTop2,
          i % 3 === 0,
        ),
      );
    }

    return list;
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    if (speed <= 0) return;

    const moveZ = speed * dt;
    for (let i = 0; i < buildingRefs.current.length; i++) {
      const mesh = buildingRefs.current[i];
      if (!mesh) continue;

      mesh.position.z += moveZ;
      if (mesh.position.z > DESPAWN_Z) {
        mesh.position.z -= LOOP_LENGTH;
      }
    }
  });

  return (
    <group>
      {/* Парящие световые частицы в воздухе */}
      <Sparkles
        count={75}
        scale={[22, 12, 45]}
        position={[0, 2, -15]}
        size={2.2}
        speed={0.4}
        opacity={0.55}
        color={accentColor}
      />

      {/* Небоскрёбы, уходящие бесконечно глубоко вниз */}
      {buildings.map((b, idx) => {
        const centerY = ABYSS_BOTTOM_Y + b.totalHeight / 2;
        return (
          <group
            key={b.id}
            ref={(el) => {
              buildingRefs.current[idx] = el;
            }}
            position={[b.x, centerY, b.initialZ]}
          >
            {/* Монолитная башня в глубину */}
            <mesh>
              <boxGeometry args={[b.width, b.totalHeight, b.depth]} />
              <meshStandardMaterial
                color="#090f1d"
                metalness={0.65}
                roughness={0.35}
              />
            </mesh>

            {/* Неоновый пояс только на высоких башнях */}
            {b.hasNeonBand && (
              <mesh position={[0, b.bandOffsetY, 0]}>
                <boxGeometry args={[b.width + 0.08, 0.16, b.depth + 0.08]} />
                <meshStandardMaterial
                  color={accentColor}
                  emissive={accentColor}
                  emissiveIntensity={0.9}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
