interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  initDataUnsafe?: {
    user?: {
      first_name?: string;
      username?: string;
    };
  };
  HapticFeedback?: {
    impactOccurred: (
      style: "light" | "medium" | "heavy" | "rigid" | "soft",
    ) => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export class TelegramService {
  private static get wa(): TelegramWebApp | undefined {
    return typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
  }

  public static isTelegram(): boolean {
    return Boolean(this.wa && this.wa.initDataUnsafe);
  }

  // Инициализация TMA: разворачиваем на весь экран, красим шапку и блокируем случайное закрытие свайпом вниз
  public static init(): void {
    const wa = this.wa;
    if (!wa) return;

    wa.ready();
    wa.expand();
    wa.setHeaderColor?.("#060913");
    wa.setBackgroundColor?.("#060913");
    wa.disableVerticalSwipes?.();
  }

  public static getUserFirstName(): string | null {
    return this.wa?.initDataUnsafe?.user?.first_name ?? null;
  }

  // Нативный виброотклик (Taptic Engine на iPhone / вибромотор на Android)
  public static hapticImpact(
    style: "light" | "medium" | "heavy" = "light",
  ): void {
    this.wa?.HapticFeedback?.impactOccurred(style);
  }

  public static hapticNotification(
    type: "success" | "error" | "warning",
  ): void {
    this.wa?.HapticFeedback?.notificationOccurred(type);
  }

  // Универсальная отправка промокода в бота через диплинк ?start=... (работает из любого места)
  public static sendPromoToBot(payload: {
    promoCode: string;
    discount: number;
    score: number;
    skinId: string;
  }): boolean {
    const wa = this.wa;
    if (!wa) return false;

    const botUsername = "aerodrop_3d_demo_bot"; // замените на юзернейм вашего бота из @BotFather
    const cleanCode = payload.promoCode.replace(/[^a-zA-Z0-9]/g, "");
    const startParam = [
      "claim",
      cleanCode,
      payload.discount,
      payload.score,
      payload.skinId,
    ].join("_");

    // Собираем ссылку по частям без шаблонной строки, чтобы гарантировать наличие слэша
    const protocol = "https:";
    const domain = "t.me";
    const url =
      [protocol, "", domain, botUsername].join("/") + "?start=" + startParam;

    if (wa.openTelegramLink) {
      wa.openTelegramLink(url);
      wa.close();
      return true;
    }

    return false;
  }
}
