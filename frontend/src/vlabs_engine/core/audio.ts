class EngineeringAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.05, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(520, 0.045, 'triangle', 0.035);
  }

  snap() {
    this.tone(360, 0.05, 'triangle', 0.04);
    this.tone(720, 0.07, 'sine', 0.03, 0.025);
  }

  toggle(on: boolean) {
    this.tone(on ? 440 : 280, 0.06, 'sine', 0.035);
    this.tone(on ? 660 : 210, 0.08, 'sine', 0.025, 0.03);
  }

  alert() {
    this.tone(240, 0.14, 'sawtooth', 0.035);
    this.tone(185, 0.18, 'sawtooth', 0.03, 0.12);
  }

  ping() {
    this.tone(880, 0.06, 'sine', 0.02);
  }

  pass() {
    this.tone(523.25, 0.14, 'triangle', 0.045, 0);
    this.tone(659.25, 0.14, 'triangle', 0.045, 0.09);
    this.tone(783.99, 0.28, 'triangle', 0.05, 0.18);
  }
}

export const labAudio = new EngineeringAudio();
