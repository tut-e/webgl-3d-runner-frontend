import { useEffect, useMemo, useRef } from "react";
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
const ABYSS_BOTTOM_Y = -16;
const BAND_WORLD_Y = 0.5;

export function CyberEnvironment({
  speed,
  accentColor,
}: CyberEnvironmentProps) {
  const buildingRefs = useRef<(THREE.Group | null)[]>([]);

  // Материал башен с плавным высотным туманом (растворяет низ башен в цвет фона #060913)
  const towerMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: "#0b1224",
      metalness: 0.6,
      roughness: 0.4,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFogColor = { value: new THREE.Color("#060913") };
      shader.uniforms.uFogBottom = { value: -14.0 };
      shader.uniforms.uFogTop = { value: -2.0 };

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vWorldPos;`,
        )
        .replace(
          "#include <worldpos_vertex>",
          `#include <worldpos_vertex>
           vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying vec3 vWorldPos;
           uniform vec3 uFogColor;
           uniform float uFogBottom;
           uniform float uFogTop;`,
        )
        .replace(
          "#include <dithering_fragment>",
          `float heightFactor = smoothstep(uFogBottom, uFogTop, vWorldPos.y);
           gl_FragColor.rgb = mix(uFogColor, gl_FragColor.rgb, heightFactor);
           #include <dithering_fragment>`,
        );
    };

    return mat;
  }, []);

  useEffect(() => {
    return () => {
      towerMaterial.dispose();
    };
  }, [towerMaterial]);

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
      const isTallEnough = topY >= BAND_WORLD_Y + 0.8;

      return {
        id,
        x,
        initialZ: z,
        width,
        topY,
        totalHeight,
        depth: width,
        hasNeonBand: wantsBand && isTallEnough,
        bandOffsetY: BAND_WORLD_Y - centerY,
      };
    };

    for (let i = 0; i < ROW_COUNT; i++) {
      const z = 10 - i * ROW_SPACING;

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
      {/* Парящие световые частицы в воздухе и внизу ущелья */}
      <Sparkles
        count={90}
        scale={[24, 14, 48]}
        position={[0, -1, -15]}
        size={2.4}
        speed={0.35}
        opacity={0.5}
        color={accentColor}
      />

      {/* Небоскрёбы с бесшовным шейдерным туманом снизу */}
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
            <mesh material={towerMaterial}>
              <boxGeometry args={[b.width, b.totalHeight, b.depth]} />
            </mesh>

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
