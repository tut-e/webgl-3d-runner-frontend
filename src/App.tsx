import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { DRONE_SKINS, type DroneSkin } from "./config/droneSkins";
import { DeliveryDrone } from "./scene/components/DeliveryDrone";
import { NeonTrack } from "./scene/components/NeonTrack";

const LANES = [-2.1, 0, 2.1];

export function App() {
  const [laneIndex, setLaneIndex] = useState(1); // 0 = левая, 1 = центр, 2 = правая
  const [selectedSkin, setSelectedSkin] = useState<DroneSkin>(DRONE_SKINS[0]);
  const [isShowroom, setIsShowroom] = useState(false);

  const moveLeft = () => setLaneIndex((prev) => Math.max(0, prev - 1));
  const moveRight = () =>
    setLaneIndex((prev) => Math.min(LANES.length - 1, prev + 1));

  // Управление с клавиатуры (A/D или стрелки)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isShowroom) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isShowroom]);

  return (
    <div
      style={{
        width: "100%",
        height: "100dvh",
        position: "relative",
        background: "#060913",
      }}
    >
      {/* 3D WebGL Сцена */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 3.6, 5.4], fov: 48 }}
      >
        <color attach="background" args={["#060913"]} />
        <fog attach="fog" args={["#060913", 14, 48]} />

        {/* Студийное освещение */}
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[5, 8, 5]}
          intensity={1.6}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight
          position={[-3, 3, 2]}
          intensity={1.2}
          color={selectedSkin.accentColor}
        />

        {/* Отражения для металлических поверхностей */}
        <Environment preset="city" />

        {/* 3D-Дрон */}
        <DeliveryDrone
          targetX={LANES[laneIndex]}
          skin={selectedSkin}
          isShowroom={isShowroom}
        />

        {/* Бегущая неоновая трасса */}
        <NeonTrack
          speed={isShowroom ? 0 : 16}
          accentColor={selectedSkin.accentColor}
        />

        {/* Мягкие контактные тени под дроном */}
        <ContactShadows
          position={[0, 0.02, 0]}
          opacity={0.55}
          scale={12}
          blur={2.2}
          far={4}
        />

        {/* В режиме 3D-шоурума даём вращать камеру вокруг модели */}
        {isShowroom && (
          <OrbitControls
            enablePan={false}
            minDistance={2.6}
            maxDistance={6.5}
            maxPolarAngle={Math.PI / 2 - 0.05}
            autoRotate
            autoRotateSpeed={1.8}
          />
        )}
      </Canvas>

      {/* Верхняя панель управления */}
      <header
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>
            WebGL 3D Showcase
          </div>
          <h2 style={{ fontSize: 20, fontWeight: "bold" }}>AeroDrop 3D</h2>
        </div>

        <button
          type="button"
          onClick={() => setIsShowroom((prev) => !prev)}
          style={{
            pointerEvents: "auto",
            padding: "9px 14px",
            borderRadius: 999,
            border: `1px solid ${selectedSkin.accentColor}`,
            background: isShowroom
              ? selectedSkin.accentColor
              : "rgba(15, 23, 42, 0.85)",
            color: isShowroom ? "#060913" : "#f8fafc",
            fontWeight: "bold",
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          {isShowroom ? "▶ Вернуться в полёт" : "🔄 3D-Шоурум"}
        </button>
      </header>

      {/* Нижняя панель кастомизации продукта и управления */}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          padding: "0 20px",
          pointerEvents: "none",
        }}
      >
        {/* Переключатель скинов (кастомизация товара в реальном времени) */}
        <div
          style={{
            pointerEvents: "auto",
            display: "flex",
            gap: 8,
            background: "rgba(15, 23, 42, 0.85)",
            backdropFilter: "blur(8px)",
            padding: "8px 12px",
            borderRadius: 999,
            border: "1px solid #1e293b",
          }}
        >
          {DRONE_SKINS.map((skin) => {
            const active = skin.id === selectedSkin.id;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => setSelectedSkin(skin)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: active
                    ? `1.5px solid ${skin.accentColor}`
                    : "1px solid transparent",
                  background: active ? "#1e293b" : "transparent",
                  color: "#f8fafc",
                  fontSize: 12,
                  fontWeight: active ? "bold" : "normal",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: skin.accentColor,
                  }}
                />
                {skin.name}
              </button>
            );
          })}
        </div>

        {/* Кнопки управления полосами для смартфонов */}
        {!isShowroom ? (
          <div style={{ pointerEvents: "auto", display: "flex", gap: 16 }}>
            <button
              type="button"
              onClick={moveLeft}
              style={{
                width: 64,
                height: 48,
                borderRadius: 14,
                border: "1px solid #334155",
                background: "rgba(15, 23, 42, 0.85)",
                color: "#f8fafc",
                fontSize: 20,
                cursor: "pointer",
              }}
            >
              ←
            </button>
            <button
              type="button"
              onClick={moveRight}
              style={{
                width: 64,
                height: 48,
                borderRadius: 14,
                border: "1px solid #334155",
                background: "rgba(15, 23, 42, 0.85)",
                color: "#f8fafc",
                fontSize: 20,
                cursor: "pointer",
              }}
            >
              →
            </button>
          </div>
        ) : (
          <div style={{ fontSize: 12, color: "#94a3b8" }}>
            Потяните мышью или пальцем, чтобы рассмотреть 3D-модель со всех
            сторон
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
