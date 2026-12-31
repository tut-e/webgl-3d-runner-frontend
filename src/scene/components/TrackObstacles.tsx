import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface TrackItem {
  id: number;
  lane: number; // 0, 1, 2
  z: number;
  type: "barrier" | "capsule";
  collected: boolean;
}

interface TrackObstaclesProps {
  lanes: number[];
  playerLane: number;
  speed: number;
  isPlaying: boolean;
  accentColor: string;
  onCollectCapsule: () => void;
  onHitBarrier: () => void;
  onProgressUpdate: (distance: number) => void;
}

const FINISH_DISTANCE = 450; // Дистанция заезда в метрах

export function TrackObstacles({
  lanes,
  playerLane,
  speed,
  isPlaying,
  accentColor,
  onCollectCapsule,
  onHitBarrier,
  onProgressUpdate,
}: TrackObstaclesProps) {
  const itemsRef = useRef<TrackItem[]>([]);
  const meshesRef = useRef<Map<number, THREE.Group>>(new Map());
  const nextIdRef = useRef(1);
  const spawnTimerRef = useRef(0);
  const distanceRef = useRef(0);
  const lastReportedDistRef = useRef(0);
  const finishGateRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.1);
    if (!isPlaying || speed <= 0) return;

    // 1. Обновляем пройденную дистанцию
    distanceRef.current += speed * dt;
    if (Math.floor(distanceRef.current) !== lastReportedDistRef.current) {
      lastReportedDistRef.current = Math.floor(distanceRef.current);
      onProgressUpdate(Math.min(FINISH_DISTANCE, lastReportedDistRef.current));
    }

    // 2. Спавн новых барьеров и капсул (прекращаем спавн перед самым финишем)
    if (distanceRef.current < FINISH_DISTANCE - 45) {
      spawnTimerRef.current += dt;
      if (spawnTimerRef.current >= 0.95) {
        spawnTimerRef.current = 0;

        // Выбираем случайную полосу для барьера и другую для капсулы
        const barrierLane = Math.floor(Math.random() * 3);
        const capsuleLane =
          (barrierLane + 1 + Math.floor(Math.random() * 2)) % 3;

        itemsRef.current.push({
          id: nextIdRef.current++,
          lane: barrierLane,
          z: -48,
          type: "barrier",
          collected: false,
        });

        if (Math.random() > 0.25) {
          itemsRef.current.push({
            id: nextIdRef.current++,
            lane: capsuleLane,
            z: -48,
            type: "capsule",
            collected: false,
          });
        }
      }
    }

    // 3. Двигаем объекты, вращаем капсулы и проверяем столкновения с дроном (z ≈ 0)
    const elapsed = state.clock.getElapsedTime();

    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      item.z += speed * dt;

      const group = meshesRef.current.get(item.id);
      if (group) {
        group.position.set(
          lanes[item.lane],
          item.type === "capsule"
            ? 1.05 + Math.sin(elapsed * 4 + item.id) * 0.15
            : 0.75,
          item.z,
        );
        if (item.type === "capsule") {
          group.rotation.y += 3 * dt;
        }
        group.visible = !item.collected;
      }

      // Проверка попадания в зону дрона (z от -0.75 до +0.75)
      if (
        !item.collected &&
        item.z > -0.75 &&
        item.z < 0.75 &&
        item.lane === playerLane
      ) {
        item.collected = true;
        if (item.type === "capsule") {
          onCollectCapsule();
        } else {
          onHitBarrier();
        }
      }

      // Удаляем объекты, улетевшие за камеру
      if (item.z > 8) {
        itemsRef.current.splice(i, 1);
        meshesRef.current.delete(item.id);
      }
    }

    // 4. Двигаем финишную арку, когда до финиша остаётся меньше 50 метров
    if (finishGateRef.current) {
      const remaining = FINISH_DISTANCE - distanceRef.current;
      if (remaining <= 55) {
        finishGateRef.current.visible = true;
        finishGateRef.current.position.z = -remaining;
      } else {
        finishGateRef.current.visible = false;
      }
    }
  });

  // Создаём пул из 24 слотов под объекты, чтобы Three.js не пересоздавал меши в рантайме
  const poolSlots = Array.from({ length: 24 }, (_, idx) => idx);

  return (
    <group>
      {poolSlots.map((slotIdx) => {
        const item = itemsRef.current[slotIdx];
        if (!item) return null;

        return (
          <group
            key={item.id}
            ref={(el) => {
              if (el) meshesRef.current.set(item.id, el);
            }}
            position={[lanes[item.lane], 0.8, item.z]}
          >
            {item.type === "barrier" ? (
              <group>
                {/* Полупрозрачное красное силовое поле */}
                <mesh>
                  <boxGeometry args={[1.65, 1.35, 0.08]} />
                  <meshBasicMaterial
                    color="#dc2626"
                    transparent
                    opacity={0.28}
                    depthWrite={false}
                  />
                </mesh>

                {/* Приглушённые тонкие кромки сверху и снизу */}
                <mesh position={[0, 0.65, 0]}>
                  <boxGeometry args={[1.65, 0.035, 0.09]} />
                  <meshBasicMaterial
                    color="#ef4444"
                    transparent
                    opacity={0.65}
                  />
                </mesh>
                <mesh position={[0, -0.65, 0]}>
                  <boxGeometry args={[1.65, 0.035, 0.09]} />
                  <meshBasicMaterial
                    color="#ef4444"
                    transparent
                    opacity={0.65}
                  />
                </mesh>

                {/* Боковые опоры барьера */}
                <mesh position={[-0.85, 0, 0]}>
                  <boxGeometry args={[0.14, 1.5, 0.42]} />
                  <meshStandardMaterial
                    color="#1e293b"
                    metalness={0.8}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0.85, 0, 0]}>
                  <boxGeometry args={[0.14, 1.5, 0.42]} />
                  <meshStandardMaterial
                    color="#1e293b"
                    metalness={0.8}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ) : (
              /* Светящийся кристалл / энерго-капсула */
              <mesh castShadow>
                <octahedronGeometry args={[0.42, 0]} />
                <meshStandardMaterial
                  color={accentColor}
                  emissive={accentColor}
                  emissiveIntensity={1.1}
                  metalness={0.3}
                  roughness={0.15}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Финишная световая арка */}
      <group ref={finishGateRef} visible={false} position={[0, 0, -50]}>
        <mesh position={[-3.6, 2.2, 0]}>
          <boxGeometry args={[0.25, 4.4, 0.25]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={1.5}
          />
        </mesh>
        <mesh position={[3.6, 2.2, 0]}>
          <boxGeometry args={[0.25, 4.4, 0.25]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={1.5}
          />
        </mesh>
        <mesh position={[0, 4.3, 0]}>
          <boxGeometry args={[7.45, 0.35, 0.35]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>
    </group>
  );
}
