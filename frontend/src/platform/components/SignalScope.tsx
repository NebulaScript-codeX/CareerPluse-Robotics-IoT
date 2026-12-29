interface SignalScopeProps {
  mode: 'dc' | 'ac' | 'digital' | 'pwm';
  amplitudeV?: number;
  dutyCycle?: number; // 0..100
  height?: number;
  label?: string;
}

export function SignalScope({
  mode,
  amplitudeV = 5,
  dutyCycle = 50,
  height = 128,
  label,
}: SignalScopeProps) {
  const w = 480;
  const h = height;
  const padY = 16;
  const baseline = h - padY;
  const topY = padY;
  const spanY = baseline - topY;
  const maxRef = Math.max(5, amplitudeV);

  const buildPath = (): string => {
    const pts: string[] = [];
    if (mode === 'dc') {
      const y = baseline - (amplitudeV / maxRef) * spanY;
      return `M 0 ${y.toFixed(1)} L ${w} ${y.toFixed(1)}`;
    }
    if (mode === 'ac') {
      const midY = topY + spanY / 2;
      const amp = (amplitudeV / maxRef) * (spanY * 0.44);
      for (let x = 0; x <= w; x += 4) {
        const y = midY - Math.sin((x / w) * Math.PI * 6) * amp;
        pts.push(`${x === 0 ? 'M' : 'L'} ${x} ${y.toFixed(1)}`);
      }
      return pts.join(' ');
    }
    const cycles = 4;
    const period = w / cycles;
    const d = mode === 'digital' ? 0.5 : Math.max(0.02, Math.min(0.98, dutyCycle / 100));
    const yHigh = baseline - (amplitudeV / maxRef) * spanY;
    for (let i = 0; i < cycles; i++) {
      const x0 = i * period;
      const xFall = x0 + period * d;
      const xEnd = (i + 1) * period;
      if (i === 0) pts.push(`M ${x0.toFixed(1)} ${baseline.toFixed(1)}`);
      if (d > 0.01) {
        pts.push(`L ${x0.toFixed(1)} ${yHigh.toFixed(1)}`);
        pts.push(`L ${xFall.toFixed(1)} ${yHigh.toFixed(1)}`);
        pts.push(`L ${xFall.toFixed(1)} ${baseline.toFixed(1)}`);
      }
      pts.push(`L ${xEnd.toFixed(1)} ${baseline.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const avgV = mode === 'pwm' ? (amplitudeV * dutyCycle) / 100 : mode === 'dc' ? amplitudeV : amplitudeV / 2;
  const avgY = baseline - (avgV / maxRef) * spanY;

  return (
    <div className="cp-schematic-bg border border-[#DCDCD6] p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-[#5C5C58]">
        <span className="font-medium text-[#141414]">
          {label ?? (mode === 'pwm' ? 'PWM Square Wave' : mode === 'digital' ? 'Digital Logic Signal' : mode === 'ac' ? 'AC Sine Wave' : 'DC Steady Potential')}
        </span>
        <span className="font-mono tabular-nums">
          {mode === 'pwm' ? `Duty ${dutyCycle}% · Vavg ${avgV.toFixed(2)}V` : `Vpk ${amplitudeV.toFixed(1)}V`}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }}>
        {/* Reference grid lines */}
        <line x1="0" y1={topY} x2={w} y2={topY} stroke="#DCDCD6" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="0" y1={topY + spanY / 2} x2={w} y2={topY + spanY / 2} stroke="#E4E4DE" strokeWidth="1" />
        <line x1="0" y1={baseline} x2={w} y2={baseline} stroke="#B8B8B0" strokeWidth="1.2" />

        {/* Average voltage line for PWM */}
        {mode === 'pwm' && (
          <line x1="0" y1={avgY} x2={w} y2={avgY} stroke="#C7A42E" strokeWidth="1.5" strokeDasharray="5 4" />
        )}

        {/* Primary waveform */}
        <path d={buildPath()} fill="none" stroke="#141414" strokeWidth="2.4" strokeLinejoin="miter" />

        <text x="4" y={topY - 4} fontSize="10" fill="#5C5C58" fontFamily="IBM Plex Mono">
          {amplitudeV.toFixed(1)}V
        </text>
        <text x="4" y={baseline + 12} fontSize="10" fill="#5C5C58" fontFamily="IBM Plex Mono">
          0.0V
        </text>
      </svg>
    </div>
  );
}
