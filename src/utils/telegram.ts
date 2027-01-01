interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  sendData?: (data: string) => void;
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

  // Отправка данных (промокода, очков и выбранного скина) обратно в Telegram-бота
  public static sendPromoToBot(payload: {
    promoCode: string;
    discount: number;
    score: number;
    skinId: string;
  }): boolean {
    const wa = this.wa;
    if (!wa?.sendData) return false;

    try {
      wa.sendData(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
}
