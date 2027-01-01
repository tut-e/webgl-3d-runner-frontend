import { useState } from "react";
import type { DroneSkin } from "../config/droneSkins";
import { TelegramService } from "../utils/telegram";

interface FinishOfferOverlayProps {
  isVictory: boolean;
  score: number;
  skin: DroneSkin;
  onRestart: () => void;
}

export function FinishOfferOverlay({
  isVictory,
  score,
  skin,
  onRestart,
}: FinishOfferOverlayProps) {
  const [copied, setCopied] = useState(false);

  // Размер скидки растёт от набранных очков
  const discount = score >= 500 ? 25 : score >= 200 ? 15 : 10;
  const promoCode = `AERO${discount}-${skin.id.slice(0, 4).toUpperCase()}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promoCode);
      setCopied(true);
    } catch {
      setCopied(true);
    }
  };

  const handleSendToBot = () => {
    TelegramService.hapticNotification("success");
    const sent = TelegramService.sendPromoToBot({
      promoCode,
      discount,
      score,
      skinId: skin.id,
    });
    if (!sent) {
      handleCopy();
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "20px 18px 24px",
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {/* Верхняя подсказка, что 3D-модель в центре экрана можно крутить пальцем */}
      <div
        style={{
          alignSelf: "center",
          background: "rgba(15, 23, 42, 0.85)",
          backdropFilter: "blur(8px)",
          border: `1px solid ${skin.accentColor}55`,
          padding: "8px 16px",
          borderRadius: 999,
          fontSize: 12,
          color: "#e2e8f0",
        }}
      >
        🔄 Покрутите вашу 3D-модель ({skin.name}) пальцем или мышью
      </div>

      {/* Нижняя карточка оффера и промокода */}
      <div
        style={{
          pointerEvents: "auto",
          alignSelf: "center",
          width: "100%",
          maxWidth: 400,
          background: "rgba(15, 23, 42, 0.92)",
          backdropFilter: "blur(12px)",
          border: `1px solid ${skin.accentColor}66`,
          borderRadius: 20,
          padding: 20,
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "#1e293b",
            color: isVictory ? "#34d399" : "#fbbf24",
            padding: "4px 12px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: "bold",
          }}
        >
          {isVictory
            ? "🏆 Доставка завершена!"
            : "⚡ Щит разряжен — заезд окончен"}
        </div>

        <h3 style={{ fontSize: 21, marginTop: 10 }}>
          Ваша скидка {discount}% на {skin.name}
        </h3>
        <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
          Набрано очков: <strong style={{ color: "#fff" }}>{score}</strong>.
          Используйте промокод при оформлении заказа:
        </p>

        <div
          style={{
            marginTop: 14,
            background: "#060913",
            border: `1px dashed ${skin.accentColor}`,
            borderRadius: 12,
            padding: "10px 12px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: "monospace",
              fontSize: 16,
              fontWeight: "bold",
              letterSpacing: 1.5,
              color: skin.accentColor,
            }}
          >
            {promoCode}
          </span>

          <button
            type="button"
            onClick={handleCopy}
            style={{
              padding: "7px 12px",
              borderRadius: 8,
              border: "none",
              background: copied ? "#22c55e" : skin.accentColor,
              color: "#060913",
              fontWeight: "bold",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            {copied ? "Скопировано ✓" : "Копировать"}
          </button>
        </div>

        {TelegramService.isTelegram() && (
          <button
            type="button"
            onClick={handleSendToBot}
            style={{
              marginTop: 10,
              width: "100%",
              padding: "12px",
              borderRadius: 12,
              border: "none",
              background: skin.accentColor,
              color: "#060913",
              fontWeight: "bold",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Отправить промокод в чат бота ✈️
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRestart();
          }}
          style={{
            marginTop: 14,
            width: "100%",
            padding: "12px",
            borderRadius: 12,
            border: "none",
            background: "#1e293b",
            color: "#f8fafc",
            fontWeight: "bold",
            fontSize: 14,
            cursor: "pointer",
            touchAction: "manipulation",
          }}
        >
          В главное меню
        </button>
      </div>
    </div>
  );
}
