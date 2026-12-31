import { useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import { DRONE_SKINS, type DroneSkin } from "./config/droneSkins";
import { DeliveryDrone } from "./scene/components/DeliveryDrone";
import { NeonTrack } from "./scene/components/NeonTrack";
import { TrackObstacles } from "./scene/components/TrackObstacles";
import { FinishOfferOverlay } from "./ui/FinishOfferOverlay";
import { SoundFx } from "./scene/core/SoundFx";

const LANES = [-2.1, 0, 2.1];
const TARGET_DISTANCE = 450;

export function App() {
  const [runId, setRunId] = useState(1);
  const [laneIndex, setLaneIndex] = useState(1);
  const [selectedSkin, setSelectedSkin] = useState<DroneSkin>(DRONE_SKINS[0]);

  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [distance, setDistance] = useState(0);
  const [phase, setPhase] = useState<
    "playing" | "showroom_manual" | "finished"
  >("playing");

  const isShowroom = phase !== "playing";

  const moveLeft = () => {
    setLaneIndex((prev) => {
      if (prev > 0) SoundFx.playSwipe();
      return Math.max(0, prev - 1);
    });
  };

  const moveRight = () => {
    setLaneIndex((prev) => {
      if (prev < LANES.length - 1) SoundFx.playSwipe();
      return Math.min(LANES.length - 1, prev + 1);
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isShowroom) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isShowroom]);

  const handleCollectCapsule = useCallback(() => {
    setScore((prev) => prev + 100);
    SoundFx.playCollect();
  }, []);

  const handleHitBarrier = useCallback(() => {
    setShields((prev) => {
      const next = prev - 1;
      if (next <= 0) {
        setPhase("finished");
      }
      return Math.max(0, next);
    });
    SoundFx.playHit();
  }, []);

  const handleProgressUpdate = useCallback((dist: number) => {
    setDistance(dist);
    SoundFx.playFinish();
    if (dist >= TARGET_DISTANCE) {
      setPhase("finished");
    }
  }, []);

  const handleRestart = () => {
    setRunId((prev) => prev + 1);
    setLaneIndex(1);
    setScore(0);
    setShields(3);
    setDistance(0);
    setPhase("playing");
  };

  const progressPercent = Math.min(
    100,
    Math.round((distance / TARGET_DISTANCE) * 100),
  );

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

        <Environment preset="city" />

        <DeliveryDrone
          targetX={LANES[laneIndex]}
          skin={selectedSkin}
          isShowroom={isShowroom}
        />

        <NeonTrack
          speed={isShowroom ? 0 : 18}
          accentColor={selectedSkin.accentColor}
        />

        <TrackObstacles
          key={runId}
          lanes={LANES}
          playerLane={laneIndex}
          speed={isShowroom ? 0 : 18}
          isPlaying={phase === "playing"}
          accentColor={selectedSkin.accentColor}
          onCollectCapsule={handleCollectCapsule}
          onHitBarrier={handleHitBarrier}
          onProgressUpdate={handleProgressUpdate}
        />

        <ContactShadows
          position={[0, 0.02, 0]}
          opacity={0.55}
          scale={12}
          blur={2.2}
          far={4}
        />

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

      {/* Верхняя панель HUD (скрывается на экране финишного оффера) */}
      {phase !== "finished" && (
        <header
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            padding: "14px 18px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid #1e293b",
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: "bold",
                }}
              >
                ⚡ {score}
              </div>
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid #1e293b",
                  padding: "6px 12px",
                  borderRadius: 999,
                  fontSize: 13,
                }}
              >
                {"🛡️".repeat(shields) || "💥"}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setPhase((prev) =>
                  prev === "playing" ? "showroom_manual" : "playing",
                )
              }
              style={{
                pointerEvents: "auto",
                padding: "8px 14px",
                borderRadius: 999,
                border: `1px solid ${selectedSkin.accentColor}`,
                background:
                  phase === "showroom_manual"
                    ? selectedSkin.accentColor
                    : "rgba(15, 23, 42, 0.85)",
                color: phase === "showroom_manual" ? "#060913" : "#f8fafc",
                fontWeight: "bold",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {phase === "showroom_manual" ? "▶ В полёт" : "🔄 3D-Шоурум"}
            </button>
          </div>

          {/* Полоса прогресса до финиша */}
          <div
            style={{
              width: "100%",
              height: 6,
              background: "rgba(15, 23, 42, 0.85)",
              borderRadius: 999,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                background: selectedSkin.accentColor,
                transition: "width 0.2s linear",
              }}
            />
          </div>
        </header>
      )}

      {/* Нижняя панель смены скинов и управления (во время игры и ручного шоурума) */}
      {phase !== "finished" && (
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

          {phase === "playing" ? (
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
      )}

      {/* Финальный экран шоурума с выдачей промокода */}
      {phase === "finished" && (
        <FinishOfferOverlay
          isVictory={shields > 0}
          score={score}
          skin={selectedSkin}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}

export default App;
