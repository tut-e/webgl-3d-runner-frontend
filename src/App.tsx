import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { DRONE_SKINS, type DroneSkin } from "./config/droneSkins";
import { CameraRig } from "./scene/components/CameraRig";
import { CyberEnvironment } from "./scene/components/CyberEnvironment";
import { DeliveryDrone } from "./scene/components/DeliveryDrone";
import { NeonTrack } from "./scene/components/NeonTrack";
import { TrackObstacles } from "./scene/components/TrackObstacles";
import { SoundFx } from "./scene/core/SoundFx";
import { FinishOfferOverlay } from "./ui/FinishOfferOverlay";
import { TelegramService } from "./utils/telegram";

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
    "ready" | "playing" | "showroom_manual" | "finished"
  >("ready");

  const [isMuted, setIsMuted] = useState(false);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [damageFlash, setDamageFlash] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const menuOpenedAtRef = useRef<number>(0);

  const [tgUserName, setTgUserName] = useState<string | null>(null);

  useEffect(() => {
    TelegramService.loadAndInit(() => {
      setTgUserName(TelegramService.getUserFirstName());
    });
  }, []);

  const isShowroom =
    phase === "showroom_manual" || phase === "finished" || phase === "ready";

  const handleToggleSound = () => {
    const muted = SoundFx.toggleMute();
    setIsMuted(muted);
  };

  useEffect(() => {
    SoundFx.setMuffled(phase !== "playing");
  }, [phase]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      SoundFx.setTabHidden(document.hidden);
    };

    const handleWindowBlur = () => {
      SoundFx.setTabHidden(true);
    };

    const handleWindowFocus = () => {
      if (!document.hidden) {
        SoundFx.setTabHidden(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  const moveLeft = useCallback(() => {
    setLaneIndex((prev) => {
      if (prev > 0) {
        SoundFx.playSwipe();
        TelegramService.hapticImpact("light");
      }
      return Math.max(0, prev - 1);
    });
  }, []);

  const moveRight = useCallback(() => {
    setLaneIndex((prev) => {
      if (prev < LANES.length - 1) {
        SoundFx.playSwipe();
        TelegramService.hapticImpact("light");
      }
      return Math.min(LANES.length - 1, prev + 1);
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, moveLeft, moveRight]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (phase !== "playing") return;
    touchStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (phase !== "playing" || touchStartX.current === null) return;
    const deltaX = e.clientX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) > 28) {
      if (deltaX < 0) moveLeft();
      else moveRight();
    }
  };

  const handleCollectCapsule = useCallback(() => {
    SoundFx.playCollect();
    TelegramService.hapticImpact("medium");
    setScore((prev) => prev + 100);
  }, []);

  const handleHitBarrier = useCallback(() => {
    SoundFx.playHit();
    TelegramService.hapticNotification("error");
    setShakeTrigger(0.45);
    setDamageFlash(true);
    setTimeout(() => {
      setShakeTrigger(0);
      setDamageFlash(false);
    }, 220);

    setShields((prev) => {
      const next = prev - 1;
      if (next <= 0) {
        setPhase("finished");
      }
      return Math.max(0, next);
    });
  }, []);

  const handleProgressUpdate = useCallback((dist: number) => {
    setDistance(dist);
    if (dist >= TARGET_DISTANCE) {
      SoundFx.playFinish();
      TelegramService.hapticNotification("success");
      setPhase("finished");
    }
  }, []);

  const handleStartGame = () => {
    // Защита от сквозного тапа при переходе с экрана финиша в главное меню
    if (Date.now() - menuOpenedAtRef.current < 350) return;

    setPhase("playing");
    try {
      SoundFx.startMusic?.();
      SoundFx.setMuffled?.(false);
      SoundFx.playSwipe?.();
    } catch (err) {
      console.warn("Audio start skipped:", err);
    }
  };

  const handleRestart = () => {
    menuOpenedAtRef.current = Date.now();
    setRunId((prev) => prev + 1);
    setLaneIndex(1);
    setScore(0);
    setShields(3);
    setDistance(0);
    setPhase("ready");
  };

  const progressPercent = Math.min(
    100,
    Math.round((distance / TARGET_DISTANCE) * 100),
  );
  const isCrashed = phase === "finished" && shields <= 0;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{
        width: "100%",
        height: "100dvh",
        position: "relative",
        background: "#060913",
      }}
    >
      {damageFlash && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 80px rgba(239, 68, 68, 0.75)",
            pointerEvents: "none",
            zIndex: 25,
          }}
        />
      )}

      <Canvas flat dpr={[1, 2]} camera={{ position: [0, 3.6, 5.4], fov: 48 }}>
        <color attach="background" args={["#060913"]} />
        <fog attach="fog" args={["#060913", 14, 48]} />

        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#38bdf8", "#060913", 0.65]} />
        <directionalLight position={[5, 8, 5]} intensity={1.35} />
        <pointLight
          position={[-3, 3, 2]}
          intensity={1.1}
          color={selectedSkin.accentColor}
        />

        <CameraRig
          targetX={LANES[laneIndex]}
          isShowroom={isShowroom}
          shakeIntensity={shakeTrigger}
        />

        <DeliveryDrone
          targetX={LANES[laneIndex]}
          skin={selectedSkin}
          isShowroom={isShowroom}
          isCrashed={isCrashed}
          isPlaying={phase === "playing"}
        />

        <NeonTrack
          speed={phase === "playing" ? 18 : 0}
          accentColor={selectedSkin.accentColor}
        />

        <CyberEnvironment
          speed={phase === "playing" ? 18 : 0}
          accentColor={selectedSkin.accentColor}
        />

        <TrackObstacles
          key={runId}
          lanes={LANES}
          playerLane={laneIndex}
          speed={phase === "playing" ? 18 : 0}
          isPlaying={phase === "playing"}
          accentColor={selectedSkin.accentColor}
          onCollectCapsule={handleCollectCapsule}
          onHitBarrier={handleHitBarrier}
          onProgressUpdate={handleProgressUpdate}
        />

        {isShowroom && (
          <OrbitControls
            target={[LANES[laneIndex], 1.05, isCrashed ? 1.45 : 0]}
            enablePan={false}
            minDistance={3.2}
            maxDistance={6.2}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2 - 0.18}
            autoRotate
            autoRotateSpeed={phase === "ready" ? 1.2 : 1.8}
          />
        )}
      </Canvas>
      {phase === "ready" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "28px 20px 32px",
            pointerEvents: "none",
            zIndex: 20,
          }}
        >
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label="Переключить звук"
            style={{
              position: "absolute",
              top: 14,
              right: 18,
              pointerEvents: "auto",
              width: 34,
              height: 34,
              borderRadius: "50%",
              border: "1px solid #1e293b",
              background: "rgba(15, 23, 42, 0.85)",
              color: "#f8fafc",
              fontSize: 15,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            {isMuted ? "🔇" : "🔊"}
          </button>

          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: 12,
                color: selectedSkin.accentColor,
                fontWeight: "bold",
                letterSpacing: 1,
              }}
            >
              INTERACTIVE 3D SHOWCASE
            </div>
            <h1 style={{ fontSize: 28, marginTop: 4 }}>
              {tgUserName ? `Привет, ${tgUserName}!` : "AeroDrop 3D"}
            </h1>
            <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 6 }}>
              Выберите расцветку, покрутите модель и пройдите трассу ради скидки
              до 25%
            </p>
          </div>

          <div
            style={{
              pointerEvents: "auto",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
              width: "100%",
              maxWidth: 360,
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 6,
                background: "rgba(15, 23, 42, 0.85)",
                backdropFilter: "blur(8px)",
                padding: "8px 10px",
                borderRadius: 20,
                border: "1px solid #1e293b",
                width: "100%",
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

            <button
              type="button"
              onClick={handleStartGame}
              style={{
                position: "relative",
                zIndex: 30,
                touchAction: "manipulation",
                width: "100%",
                padding: "14px 20px",
                borderRadius: 14,
                border: "none",
                background: selectedSkin.accentColor,
                color: "#060913",
                fontWeight: "bold",
                fontSize: 16,
                cursor: "pointer",
              }}
            >
              Запустить доставку 🚀
            </button>
          </div>
        </div>
      )}

      {(phase === "playing" || phase === "showroom_manual") && (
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
              gap: 6,
            }}
          >
            {/* Левая группа: очки и щиты */}
            <div
              style={{
                display: "flex",
                gap: 6,
                alignItems: "center",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid #1e293b",
                  padding: "6px 10px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                ⚡ {score}
              </div>
              <div
                style={{
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid #1e293b",
                  padding: "6px 10px",
                  borderRadius: 999,
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  letterSpacing: 1,
                }}
              >
                {"🛡️".repeat(shields) || "💥"}
              </div>
            </div>

            {/* Правая группа: кнопка 3D-шоурума и звук */}
            <div
              style={{
                display: "flex",
                gap: 6,
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setPhase((prev) =>
                    prev === "playing" ? "showroom_manual" : "playing",
                  )
                }
                style={{
                  pointerEvents: "auto",
                  padding: "7px 12px",
                  borderRadius: 999,
                  border: `1px solid ${selectedSkin.accentColor}`,
                  background:
                    phase === "showroom_manual"
                      ? selectedSkin.accentColor
                      : "rgba(15, 23, 42, 0.85)",
                  color: phase === "showroom_manual" ? "#060913" : "#f8fafc",
                  fontWeight: "bold",
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  cursor: "pointer",
                }}
              >
                {phase === "showroom_manual" ? "▶ В полёт" : "🔄 3D-Шоурум"}
              </button>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-label="Переключить звук"
                style={{
                  pointerEvents: "auto",
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  border: "1px solid #1e293b",
                  background: "rgba(15, 23, 42, 0.85)",
                  color: "#f8fafc",
                  fontSize: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  cursor: "pointer",
                }}
              >
                {isMuted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>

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

      {phase === "playing" && (
        <div
          style={{
            position: "absolute",
            bottom: 20,
            left: 0,
            right: 0,
            textAlign: "center",
            pointerEvents: "none",
            fontSize: 12,
            color: "#64748b",
          }}
        >
          Свайпайте влево / вправо или используйте клавиши ← →
        </div>
      )}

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
