class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      const saved = localStorage.getItem('cashquest_muted');
      this.muted = saved === 'true';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('cashquest_muted', String(muted));
    } catch {
      // ignore storage errors
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noteAdd(denomination: number): void {
    const pitch = 320 + Math.min(Math.log2(Math.max(denomination, 1)) * 42, 460);
    this.tone(pitch, 0.075, 'triangle', 0.06);
  }

  noteRemove(): void {
    this.tone(240, 0.06, 'sine', 0.045);
  }

  clear(): void {
    this.tone(280, 0.06, 'sine', 0.04, 0);
    this.tone(210, 0.08, 'sine', 0.04, 0.045);
  }

  optimal(): void {
    this.tone(523.25, 0.14, 'triangle', 0.07, 0);
    this.tone(659.25, 0.16, 'triangle', 0.07, 0.065);
    this.tone(783.99, 0.24, 'sine', 0.08, 0.13);
  }

  suboptimal(): void {
    this.tone(392, 0.12, 'triangle', 0.055, 0);
    this.tone(349.23, 0.18, 'triangle', 0.055, 0.08);
  }

  error(): void {
    this.tone(185, 0.14, 'sawtooth', 0.04, 0);
    this.tone(155, 0.18, 'sawtooth', 0.035, 0.08);
  }

  countdown(): void {
    this.tone(600, 0.07, 'sine', 0.045);
  }

  victory(): void {
    this.tone(523.25, 0.15, 'triangle', 0.07, 0);
    this.tone(659.25, 0.15, 'triangle', 0.07, 0.09);
    this.tone(783.99, 0.16, 'triangle', 0.075, 0.18);
    this.tone(1046.5, 0.36, 'sine', 0.085, 0.27);
  }
}

export const soundEngine = new SoundEngine();
