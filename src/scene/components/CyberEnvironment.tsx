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
  height: number;
  depth: number;
  hasNeonBand: boolean;
}

const LOOP_LENGTH = 84;
const ROW_COUNT = 14;
const ROW_SPACING = LOOP_LENGTH / ROW_COUNT;
const DESPAWN_Z = 14; // Точка далеко позади камеры, где башня уже не видна

export function CyberEnvironment({
  speed,
  accentColor,
}: CyberEnvironmentProps) {
  const buildingRefs = useRef<(THREE.Group | null)[]>([]);

  const buildings = useMemo<BuildingData[]>(() => {
    const list: BuildingData[] = [];

    for (let i = 0; i < ROW_COUNT; i++) {
      const z = 10 - i * ROW_SPACING;

      // Левая сторона (ближний и дальний ряд)
      const leftH1 = 4 + ((i * 7) % 9);
      list.push({
        id: `l1-${i}`,
        x: -7.5 - ((i * 3) % 4),
        initialZ: z,
        width: 2.2,
        height: leftH1,
        depth: 2.2,
        hasNeonBand: i % 2 === 0,
      });

      const leftH2 = 8 + ((i * 5) % 12);
      list.push({
        id: `l2-${i}`,
        x: -13.5 - ((i * 2) % 4),
        initialZ: z - 2,
        width: 3.4,
        height: leftH2,
        depth: 3.4,
        hasNeonBand: i % 3 === 1,
      });

      // Правая сторона (ближний и дальний ряд)
      const rightH1 = 5 + ((i * 11) % 8);
      list.push({
        id: `r1-${i}`,
        x: 7.5 + ((i * 5) % 4),
        initialZ: z - 1.5,
        width: 2.2,
        height: rightH1,
        depth: 2.2,
        hasNeonBand: i % 2 === 1,
      });

      const rightH2 = 9 + ((i * 3) % 11);
      list.push({
        id: `r2-${i}`,
        x: 13.5 + ((i * 4) % 4),
        initialZ: z - 3.5,
        width: 3.4,
        height: rightH2,
        depth: 3.4,
        hasNeonBand: i % 3 === 0,
      });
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
      // Когда башня ушла за спину камеры — незаметно возвращаем её в туман на горизонте
      if (mesh.position.z > DESPAWN_Z) {
        mesh.position.z -= LOOP_LENGTH;
      }
    }
  });

  return (
    <group>
      {/* Нижняя кибер-сетка далеко под эстакадой для ощущения высоты */}
      <gridHelper
        args={[140, 35, "#1e293b", "#0f172a"]}
        position={[0, -4.5, -25]}
      />

      {/* Парящие световые частицы в воздухе */}
      <Sparkles
        count={70}
        scale={[22, 10, 45]}
        position={[0, 3, -15]}
        size={2.2}
        speed={0.4}
        opacity={0.55}
        color={accentColor}
      />

      {/* Индивидуально движущиеся башни кибер-города */}
      {buildings.map((b, idx) => (
        <group
          key={b.id}
          ref={(el) => {
            buildingRefs.current[idx] = el;
          }}
          position={[b.x, -4.5 + b.height / 2, b.initialZ]}
        >
          <mesh>
            <boxGeometry args={[b.width, b.height, b.depth]} />
            <meshStandardMaterial
              color="#090f1d"
              metalness={0.65}
              roughness={0.35}
            />
          </mesh>

          {b.hasNeonBand && (
            <mesh position={[0, b.height * 0.25, 0]}>
              <boxGeometry args={[b.width + 0.08, 0.16, b.depth + 0.08]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={0.9}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
