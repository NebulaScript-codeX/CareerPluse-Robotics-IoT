import { useEffect, useState } from 'react';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface EnvSensorLab3DProps {
  onInteracted: () => void;
}

export function EnvSensorLab3D({ onInteracted }: EnvSensorLab3DProps) {
  const [tempC, setTempC] = useState(24.6);
  const [humidityPct, setHumidityPct] = useState(52.4);
  const [samples, setSamples] = useState<Array<{ t: number; dht11: number; dht22: number; rh11: number; rh22: number }>>([]);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);

  // Real sensor clamping & resolution characteristics
  const dht11Temp = Math.round(Math.min(50, Math.max(0, tempC)));
  const dht11Rh = Math.round(Math.min(80, Math.max(20, humidityPct)));
  const dht11Clamped = tempC < 0 || tempC > 50 || humidityPct < 20 || humidityPct > 80;

  const dht22Temp = Number(Math.min(80, Math.max(-40, tempC)).toFixed(1));
  const dht22Rh = Number(Math.min(100, Math.max(0, humidityPct)).toFixed(1));

  useEffect(() => {
    const id = window.setInterval(() => {
      setSamples((prev) => {
        const nextIdx = (prev[prev.length - 1]?.t ?? 0) + 1;
        const n11 = Math.round(Math.min(50, Math.max(0, tempC)) + (Math.random() - 0.5) * 1.1);
        const n22 = Number((Math.min(80, Math.max(-40, tempC)) + (Math.random() - 0.5) * 0.2).toFixed(1));
        return [...prev.slice(-17), { t: nextIdx, dht11: n11, dht22: n22, rh11: dht11Rh, rh22: dht22Rh }];
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [tempC, dht11Rh, dht22Rh]);

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[0.0, 2.0, 3.8]}
          cameraTarget={[0, 0.45, 0]}
          className="h-[290px] w-full"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene, maxAniso }) => {
            const dht11 = buildComponent3D('dht11_sensor', null, maxAniso);
            dht11.root.position.set(-0.95, 0, 0);
            scene.add(dht11.root);

            const dht22 = buildComponent3D('dht22_sensor', null, maxAniso);
            dht22.root.position.set(0.95, 0, 0);
            scene.add(dht22.root);
            return {};
          }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex gap-2 font-mono text-[11px]">
          <span className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[#141414]">Left: DHT11 (Blue)</span>
          <span className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[#141414]">Right: DHT22 (White)</span>
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      {/* Side-by-side live readings */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className={`border p-4 ${dht11Clamped ? 'border-[#C7A42E] bg-[#FBF7EB]' : 'border-[#DCDCD6] bg-white'}`}>
          <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
            <span>DHT11 Output (1 Hz · Integer)</span>
            <span className={dht11Clamped ? 'text-[#855B14]' : 'text-[#1D6E48]'}>
              {dht11Clamped ? 'RANGE CLAMPED' : 'IN RANGE'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-6 font-mono">
            <div>
              <span className="text-[26px] font-bold text-[#141414]">{dht11Temp}°C</span>
              <span className="ml-1 text-[11px] text-[#5C5C58]">±2°C</span>
            </div>
            <div>
              <span className="text-[26px] font-bold text-[#0284C7]">{dht11Rh}%</span>
              <span className="ml-1 text-[11px] text-[#5C5C58]">RH</span>
            </div>
          </div>
          <div className="mt-1 text-[11px] text-[#5C5C58]">Valid: 0–50°C · 20–80% RH</div>
        </div>

        <div className="border border-[#141414] bg-white p-4">
          <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
            <span>DHT22 / AM2302 Output (0.5 Hz · 0.1° Res)</span>
            <span className="text-[#1D6E48]">HIGH PRECISION</span>
          </div>
          <div className="mt-2 flex items-baseline gap-6 font-mono">
            <div>
              <span className="text-[26px] font-bold text-[#141414]">{dht22Temp.toFixed(1)}°C</span>
              <span className="ml-1 text-[11px] text-[#5C5C58]">±0.5°C</span>
            </div>
            <div>
              <span className="text-[26px] font-bold text-[#0284C7]">{dht22Rh.toFixed(1)}%</span>
              <span className="ml-1 text-[11px] text-[#5C5C58]">RH</span>
            </div>
          </div>
          <div className="mt-1 text-[11px] text-[#5C5C58]">Valid: −40 to +80°C · 0–100% RH</div>
        </div>
      </div>

      {/* Live Temperature Sampling SVG Chart */}
      <div className="border border-[#DCDCD6] bg-white p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-[#5C5C58]">
          <span>Live Temperature Comparison Stream</span>
          <span className="flex gap-3">
            <span className="text-[#C7A42E]">— DHT11 (±2°C)</span>
            <span className="text-[#0284C7]">— DHT22 (±0.5°C)</span>
          </span>
        </div>
        <svg viewBox="0 0 600 100" className="h-[100px] w-full bg-[#FAFAF8] border border-[#EEEEEB]">
          {[20, 50, 80].map((y) => (
            <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="#E4E4DD" strokeDasharray="3 3" />
          ))}
          {samples.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="#C7A42E"
                strokeWidth="2"
                points={samples
                  .map((s, i) => {
                    const x = (i / Math.max(1, samples.length - 1)) * 590 + 5;
                    const y = 92 - ((s.dht11 + 10) / 80) * 84;
                    return `${x},${Math.max(4, Math.min(96, y))}`;
                  })
                  .join(' ')}
              />
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth="2"
                points={samples
                  .map((s, i) => {
                    const x = (i / Math.max(1, samples.length - 1)) * 590 + 5;
                    const y = 92 - ((s.dht22 + 10) / 80) * 84;
                    return `${x},${Math.max(4, Math.min(96, y))}`;
                  })
                  .join(' ')}
              />
            </>
          )}
        </svg>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-2">
        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Ambient Air Temperature</span>
            <span className="font-mono">{tempC.toFixed(1)}°C</span>
          </div>
          <input
            type="range"
            min={-10}
            max={65}
            step={0.2}
            value={tempC}
            onChange={(e) => {
              setTempC(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
          <div className="flex justify-between text-[10px] text-[#8E8E88]">
            <span>−10°C (Tests DHT11 floor)</span>
            <span>+65°C (Tests DHT11 ceiling)</span>
          </div>
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Relative Humidity</span>
            <span className="font-mono">{humidityPct.toFixed(1)}% RH</span>
          </div>
          <input
            type="range"
            min={5}
            max={98}
            step={0.5}
            value={humidityPct}
            onChange={(e) => {
              setHumidityPct(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
          <div className="flex justify-between text-[10px] text-[#8E8E88]">
            <span>5% RH (Desert dry)</span>
            <span>98% RH (Condensing)</span>
          </div>
        </label>
      </div>
    </div>
  );
}
