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

  private noiseBurst(duration: number, filterFreq: number, gainPeak: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  atmBeep(digit?: number): void {
    const freq = digit !== undefined ? 1150 + digit * 28 : 1320;
    this.tone(freq, 0.055, 'sine', 0.055);
  }

  atmCardInsert(): void {
    this.tone(240, 0.16, 'sawtooth', 0.018, 0);
    this.tone(190, 0.22, 'triangle', 0.03, 0.14);
    this.noiseBurst(0.28, 650, 0.025, 0.05);
  }

  atmProcessing(): void {
    for (let i = 0; i < 4; i += 1) {
      this.tone(140 + i * 18, 0.14, 'triangle', 0.022, i * 0.22);
      this.noiseBurst(0.09, 480, 0.015, i * 0.22 + 0.05);
    }
  }

  atmCashDispense(noteCount = 6): void {
    const count = Math.max(2, Math.min(noteCount, 14));
    // Mechanical shutter open click
    this.noiseBurst(0.06, 900, 0.045, 0);
    this.tone(180, 0.08, 'square', 0.02, 0.02);

    // Rhythmic currency bill counting / fluttering ticks
    for (let i = 0; i < count; i += 1) {
      const t = 0.18 + i * 0.135;
      this.noiseBurst(0.075, 2400 + (i % 3) * 320, 0.055, t);
      this.tone(260 + (i % 2) * 35, 0.035, 'triangle', 0.018, t);
    }

    // Tray presentation chime
    const endT = 0.25 + count * 0.135;
    this.tone(880, 0.11, 'sine', 0.05, endT);
    this.tone(1174.66, 0.16, 'sine', 0.05, endT + 0.12);
  }

  atmReceiptPrint(): void {
    for (let i = 0; i < 6; i += 1) {
      this.noiseBurst(0.055, 3200, 0.028, i * 0.075);
      this.tone(420, 0.04, 'sawtooth', 0.008, i * 0.075);
    }
  }

  atmCardReturn(): void {
    this.tone(987.77, 0.1, 'sine', 0.055, 0);
    this.tone(783.99, 0.1, 'sine', 0.055, 0.16);
    this.tone(987.77, 0.12, 'sine', 0.055, 0.32);
  }
}

export const soundEngine = new SoundEngine();
