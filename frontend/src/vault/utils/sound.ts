let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playInspectChime(muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playClaimFanfare(muted: boolean, rankedUp = false) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Phase 1: Mechanical lock-release servo sweep (0 -> 0.28s)
  const servo = ctx.createOscillator();
  const servoGain = ctx.createGain();
  servo.type = 'sawtooth';
  servo.frequency.setValueAtTime(160, now);
  servo.frequency.exponentialRampToValueAtTime(420, now + 0.22);
  const servoFilter = ctx.createBiquadFilter();
  servoFilter.type = 'lowpass';
  servoFilter.frequency.setValueAtTime(900, now);
  servoGain.gain.setValueAtTime(0.001, now);
  servoGain.gain.linearRampToValueAtTime(0.055, now + 0.05);
  servoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  servo.connect(servoFilter);
  servoFilter.connect(servoGain);
  servoGain.connect(ctx.destination);
  servo.start(now);
  servo.stop(now + 0.28);

  // Phase 2: Impact lock sub-thump (0.28s)
  const hitStart = now + 0.28;
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(150, hitStart);
  sub.frequency.exponentialRampToValueAtTime(42, hitStart + 0.34);
  subGain.gain.setValueAtTime(0.001, hitStart);
  subGain.gain.linearRampToValueAtTime(0.22, hitStart + 0.015);
  subGain.gain.exponentialRampToValueAtTime(0.001, hitStart + 0.38);
  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(hitStart);
  sub.stop(hitStart + 0.42);

  // Phase 3: Warm harmonic triumph chord + crystalline overtone arpeggio
  const chord = rankedUp
    ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
    : [293.66, 369.99, 440.0, 587.33, 880.0];

  chord.forEach((freq, idx) => {
    const start = hitStart + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx >= chord.length - 2 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(idx < 2 ? 0.075 : 0.095, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.1);
  });

  // High metallic shimmer sparkle tail
  [1318.5, 1760.0, 2093.0].forEach((freq, i) => {
    const s = hitStart + 0.32 + i * 0.08;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, s);
    g.gain.setValueAtTime(0.001, s);
    g.gain.linearRampToValueAtTime(0.032, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, s + 0.52);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(s);
    osc.stop(s + 0.56);
  });
}

export function playUiTick(muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.03, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}
