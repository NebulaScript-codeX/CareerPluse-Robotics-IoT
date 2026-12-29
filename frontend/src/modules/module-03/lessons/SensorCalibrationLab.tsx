import { useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';

const SENSOR_PRESETS = {
  ultrasonic: { name: 'HC-SR04 Ultrasonic', unit: 'cm', trueDefault: 50, min: 10, max: 150, bias: 3.4, scaleErr: 1.06, noise: 0.9 },
  temperature: { name: 'DHT22 Temperature', unit: '°C', trueDefault: 25, min: 5, max: 55, bias: -1.8, scaleErr: 1.04, noise: 0.35 },
  ldr: { name: 'LDR Light Sensor', unit: 'lux', trueDefault: 300, min: 50, max: 800, bias: -28, scaleErr: 0.91, noise: 12 },
} as const;

interface SamplePoint {
  idx: number;
  truth: number;
  raw: number;
}

interface SensorCalibrationLabProps {
  onInteracted: () => void;
}

export function SensorCalibrationLab({ onInteracted }: SensorCalibrationLabProps) {
  const [sensorKey, setSensorKey] = useState<keyof typeof SENSOR_PRESETS>('ultrasonic');
  const preset = SENSOR_PRESETS[sensorKey];
  const [reference, setReference] = useState<number>(preset.trueDefault);
  const [offset, setOffset] = useState(0);
  const [gain, setGain] = useState(1.0);
  const [samples, setSamples] = useState<SamplePoint[]>([
    { idx: 1, truth: 50, raw: 56.1 },
    { idx: 2, truth: 50, raw: 57.0 },
    { idx: 3, truth: 50, raw: 55.8 },
  ]);

  const selectSensor = (k: keyof typeof SENSOR_PRESETS) => {
    const p = SENSOR_PRESETS[k];
    setSensorKey(k);
    setReference(p.trueDefault);
    setOffset(0);
    setGain(1.0);
    setSamples([]);
    onInteracted();
  };

  const captureSample = () => {
    const jitter = (Math.random() - 0.5) * 2 * preset.noise;
    const raw = Number((reference * preset.scaleErr + preset.bias + jitter).toFixed(2));
    setSamples((prev) => [...prev.slice(-11), { idx: (prev[prev.length - 1]?.idx ?? 0) + 1, truth: reference, raw }]);
    onInteracted();
  };

  const calibrated = samples.map((s) => ({
    ...s,
    cal: Number((s.raw * gain + offset).toFixed(2)),
  }));

  const rawRmse =
    calibrated.length > 0
      ? Math.sqrt(calibrated.reduce((sum, s) => sum + Math.pow(s.raw - s.truth, 2), 0) / calibrated.length)
      : 0;
  const calRmse =
    calibrated.length > 0
      ? Math.sqrt(calibrated.reduce((sum, s) => sum + Math.pow(s.cal - s.truth, 2), 0) / calibrated.length)
      : 0;

  const autoCal = () => {
    setGain(Number((1 / preset.scaleErr).toFixed(3)));
    setOffset(Number((-preset.bias / preset.scaleErr).toFixed(1)));
    onInteracted();
  };

  const chartMax = preset.max * 1.15;

  return (
    <div className="space-y-4">
      {/* Sensor Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(SENSOR_PRESETS) as Array<keyof typeof SENSOR_PRESETS>).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => selectSensor(k)}
            className={`border px-3 py-1.5 text-[12px] font-medium ${
              sensorKey === k
                ? 'border-[#141414] bg-[#141414] text-white'
                : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
            }`}
          >
            {SENSOR_PRESETS[k].name}
          </button>
        ))}
        <button
          type="button"
          onClick={captureSample}
          className="ml-auto flex items-center gap-1.5 bg-[#0284C7] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0369A1]"
        >
          <Crosshair className="h-3.5 w-3.5" />
          Capture Sample
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Samples Taken</div>
          <div className="mt-1 font-mono text-[20px] font-bold">{samples.length}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Raw Error (RMSE)</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#B42318]">
            {rawRmse.toFixed(2)} {preset.unit}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Calibrated RMSE</div>
          <div className={`mt-1 font-mono text-[20px] font-bold ${calRmse < rawRmse * 0.4 ? 'text-[#1D6E48]' : 'text-[#855B14]'}`}>
            {calRmse.toFixed(2)} {preset.unit}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Calibration Model</div>
          <div className="mt-1 font-mono text-[12px] font-semibold">
            y = {gain.toFixed(2)}·x {offset >= 0 ? '+' : '−'} {Math.abs(offset).toFixed(1)}
          </div>
        </div>
      </div>

      {/* Live SVG Comparison Chart */}
      <div className="border border-[#DCDCD6] bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#5C5C58]">
          <span>Reference vs Raw vs Calibrated Output ({preset.unit})</span>
          <div className="flex gap-3">
            <span className="text-[#141414]">--- True Ref</span>
            <span className="text-[#B42318]">● Raw</span>
            <span className="text-[#1D6E48]">● Calibrated</span>
          </div>
        </div>
        <svg viewBox="0 0 640 160" className="h-[160px] w-full border border-[#EEEEEB] bg-[#FAFAF8]">
          {[32, 80, 128].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#E4E4DD" />
          ))}
          {calibrated.length === 0 ? (
            <text x="320" y="84" textAnchor="middle" fill="#8E8E88" fontSize="12" fontFamily="monospace">
              Click "Capture Sample" at different reference values to populate your calibration curve.
            </text>
          ) : (
            <>
              <polyline
                fill="none"
                stroke="#141414"
                strokeWidth="1.5"
                strokeDasharray="5 4"
                points={calibrated
                  .map((s, i) => {
                    const x = calibrated.length === 1 ? 320 : 28 + (i / (calibrated.length - 1)) * 584;
                    const y = 148 - (s.truth / chartMax) * 136;
                    return `${x},${Math.max(6, Math.min(152, y))}`;
                  })
                  .join(' ')}
              />
              {calibrated.map((s, i) => {
                const x = calibrated.length === 1 ? 320 : 28 + (i / (calibrated.length - 1)) * 584;
                const yRaw = Math.max(6, Math.min(152, 148 - (s.raw / chartMax) * 136));
                const yCal = Math.max(6, Math.min(152, 148 - (s.cal / chartMax) * 136));
                return (
                  <g key={s.idx}>
                    <line x1={x} y1={yRaw} x2={x} y2={yCal} stroke="#DCDCD6" strokeWidth="1" />
                    <circle cx={x} cy={yRaw} r="4.5" fill="#B42318" />
                    <circle cx={x} cy={yCal} r="4.5" fill="#1D6E48" />
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-4">
        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>True Reference</span>
            <span className="font-mono">{reference} {preset.unit}</span>
          </div>
          <input
            type="range"
            min={preset.min}
            max={preset.max}
            value={reference}
            onChange={(e) => {
              setReference(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>Gain / Scale (m)</span>
            <span className="font-mono">{gain.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.25}
            step={0.005}
            value={gain}
            onChange={(e) => {
              setGain(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>Zero Offset (b)</span>
            <span className="font-mono">{offset.toFixed(1)} {preset.unit}</span>
          </div>
          <input
            type="range"
            min={sensorKey === 'ldr' ? -60 : -15}
            max={sensorKey === 'ldr' ? 60 : 15}
            step={sensorKey === 'ldr' ? 1 : 0.2}
            value={offset}
            onChange={(e) => {
              setOffset(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#1D6E48]"
          />
        </label>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={autoCal}
            className="flex-1 bg-[#141414] px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]"
          >
            Auto-Fit
          </button>
          <button
            type="button"
            onClick={() => {
              setOffset(0);
              setGain(1.0);
              onInteracted();
            }}
            className="border border-[#DCDCD6] bg-white p-2 text-[#5C5C58] hover:text-[#141414]"
            title="Reset calibration"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
