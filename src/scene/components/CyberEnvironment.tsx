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
const ROW_COUNT = 16;
const ROW_SPACING = LOOP_LENGTH / ROW_COUNT;
const DESPAWN_Z = 14;
const ABYSS_BOTTOM_Y = -12;
const BAND_WORLD_Y = 0.5;

// Генерируем мягкую радиальную текстуру дымки в памяти (без внешних файлов)
function createSoftMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(6, 9, 19, 0.95)");
    grad.addColorStop(0.5, "rgba(6, 9, 19, 0.65)");
    grad.addColorStop(1, "rgba(6, 9, 19, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function CyberEnvironment({
  speed,
  accentColor,
}: CyberEnvironmentProps) {
  const buildingRefs = useRef<(THREE.Group | null)[]>([]);
  const mistTexture = useMemo(() => createSoftMistTexture(), []);

  // Материал башен: плавно растворяет их в тёмном фоне сразу под уровнем дороги
  const towerMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: "#0b1224",
      metalness: 0.6,
      roughness: 0.4,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFogColor = { value: new THREE.Color("#060913") };
      shader.uniforms.uFogBottom = { value: -7.5 };
      shader.uniforms.uFogTop = { value: -0.2 };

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
      mistTexture.dispose();
    };
  }, [towerMaterial, mistTexture]);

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
          -7.2 - ((i * 3) % 3),
          z,
          2.4,
          leftTop1,
          i % 2 === 0,
        ),
      );

      const leftTop2 = 3.5 + ((i * 5) % 12);
      list.push(
        createTower(
          `l2-${i}`,
          -12.5 - ((i * 2) % 4),
          z - 2,
          3.6,
          leftTop2,
          i % 3 === 1,
        ),
      );

      const rightTop1 = 0.5 + ((i * 11) % 8);
      list.push(
        createTower(
          `r1-${i}`,
          7.2 + ((i * 5) % 3),
          z - 1.5,
          2.4,
          rightTop1,
          i % 2 === 1,
        ),
      );

      const rightTop2 = 4.5 + ((i * 3) % 11);
      list.push(
        createTower(
          `r2-${i}`,
          12.5 + ((i * 4) % 4),
          z - 3.5,
          3.6,
          rightTop2,
          i % 3 === 0,
        ),
      );
    }

    return list;
  }, []);

  // Клубы тёмного тумана под дорогой, заполняющие пространство между башнями
  const mistPuffs = useMemo(() => {
    const puffs: { x: number; y: number; z: number; scale: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const z = 8 - i * 4.2;
      puffs.push({ x: -5.5 + ((i * 3) % 4), y: -4.2, z, scale: 16 });
      puffs.push({ x: 5.5 - ((i * 5) % 4), y: -4.6, z: z - 2, scale: 17 });
      puffs.push({ x: 0, y: -5.5, z: z - 1, scale: 22 });
    }
    return puffs;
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
      {/* Объёмные клубы тёмного тумана под эстакадой и между колоннами */}
      {mistPuffs.map((p, idx) => (
        <sprite
          key={idx}
          position={[p.x, p.y, p.z]}
          scale={[p.scale, p.scale * 0.65, 1]}
        >
          <spriteMaterial
            map={mistTexture}
            transparent
            opacity={0.85}
            depthWrite={false}
          />
        </sprite>
      ))}

      {/* Парящие световые частицы в воздухе */}
      <Sparkles
        count={85}
        scale={[22, 10, 45]}
        position={[0, 1, -15]}
        size={2.2}
        speed={0.35}
        opacity={0.5}
        color={accentColor}
      />

      {/* Небоскрёбы, плавно сливающиеся с темнотой внизу */}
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
