export class SoundFx {
  private static ctx: AudioContext | null = null;
  private static isMuted = false;
  private static bgmTimer: number | null = null;
  private static bgmFilter: BiquadFilterNode | null = null;
  private static step = 0;

  private static getContext(): AudioContext | null {
    if (this.isMuted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public static getMuted(): boolean {
    return this.isMuted;
  }

  public static toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.isMuted;
  }

  // Автоматическая пауза аудио-контекста при уходе пользователя с вкладки
  public static setTabHidden(hidden: boolean): void {
    if (!this.ctx) return;

    if (hidden) {
      if (this.ctx.state === "running") {
        this.ctx.suspend().catch(() => {});
      }
    } else if (!this.isMuted && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  // Запуск процедурного киберпанк-бита
  public static startMusic(): void {
    if (this.isMuted || this.bgmTimer !== null) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.bgmFilter = ctx.createBiquadFilter();
    this.bgmFilter.type = "lowpass";
    this.bgmFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    this.bgmFilter.connect(ctx.destination);

    // Ноты баса (A1, F1, C2, G1) и арпеджио в ля-миноре
    const bassNotes = [55, 55, 55, 55, 43.65, 43.65, 65.41, 49.0];
    const arpNotes = [220, 261.63, 329.63, 392.0, 440, 329.63, 261.63, 196.0];

    this.bgmTimer = window.setInterval(() => {
      if (this.isMuted || !this.ctx || !this.bgmFilter) return;
      const now = this.ctx.currentTime;
      const idx = this.step % 8;

      // 1. Пульсирующий синт-бас на каждую долю
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = "sawtooth";
      bassOsc.frequency.setValueAtTime(bassNotes[idx], now);

      bassGain.gain.setValueAtTime(0.055, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      bassOsc.connect(bassGain);
      bassGain.connect(this.bgmFilter);
      bassOsc.start(now);
      bassOsc.stop(now + 0.23);

      // 2. Лёгкий неоновый арпеджиатор поверх баса
      const arpOsc = this.ctx.createOscillator();
      const arpGain = this.ctx.createGain();
      arpOsc.type = "triangle";
      arpOsc.frequency.setValueAtTime(arpNotes[idx], now);

      arpGain.gain.setValueAtTime(0.028, now);
      arpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      arpOsc.connect(arpGain);
      arpGain.connect(this.bgmFilter);
      arpOsc.start(now);
      arpOsc.stop(now + 0.17);

      this.step++;
    }, 240); // ~125 BPM
  }

  public static stopMusic(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // Приглушение музыки в режиме 3D-шоурума / паузы (эффект лоу-пасс фильтра)
  public static setMuffled(muffled: boolean): void {
    if (!this.ctx || !this.bgmFilter) return;
    const targetFreq = muffled ? 360 : 2200;
    this.bgmFilter.frequency.setTargetAtTime(
      targetFreq,
      this.ctx.currentTime,
      0.15,
    );
  }

  public static playSwipe(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.09);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  public static playCollect(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.06);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  public static playHit(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  public static playFinish(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.25);
    });
  }
}
