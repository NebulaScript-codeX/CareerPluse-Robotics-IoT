import { useState } from 'react';
import { Power } from 'lucide-react';
import { soundEngine } from '../../engine/audio';

interface ComparisonActivityProps {
  title: string;
  prompt: string;
  kind: 'series_parallel' | 'components_compare' | 'digital_analog_pins' | 'uno_vs_esp32';
  onInteracted: () => void;
}

export function ComparisonActivity({ title, prompt, kind, onInteracted }: ComparisonActivityProps) {
  // Series vs Parallel interactive state
  const [r1, setR1] = useState(220);
  const [r2, setR2] = useState(330);
  const [branch2Open, setBranch2Open] = useState(false);

  const vSupply = 5.0;

  // Series math
  const serReq = branch2Open ? Infinity : r1 + r2;
  const serI = branch2Open ? 0 : (vSupply / serReq) * 1000;
  const serV1 = branch2Open ? 0 : (serI / 1000) * r1;
  const serV2 = branch2Open ? 0 : (serI / 1000) * r2;

  // Parallel math
  const parI1 = (vSupply / r1) * 1000;
  const parI2 = branch2Open ? 0 : (vSupply / r2) * 1000;
  const parITot = parI1 + parI2;
  const parReq = branch2Open ? r1 : (r1 * r2) / (r1 + r2);

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="space-y-1">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
      </div>

      {kind === 'series_parallel' && (
        <div className="space-y-4">
          {/* Shared Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border border-[#DCDCD6] bg-white p-4">
            <div className="flex flex-wrap gap-6 flex-1 min-w-[260px]">
              <div className="flex-1 min-w-[140px]">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#5C5C58]">Resistor R1</span>
                  <span className="font-mono font-semibold tabular-nums">{r1} Ω</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={20}
                  value={r1}
                  onChange={(e) => {
                    setR1(Number(e.target.value));
                    onInteracted();
                  }}
                  className="mt-1.5 w-full accent-[#141414]"
                />
              </div>
              <div className="flex-1 min-w-[140px]">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#5C5C58]">Resistor R2</span>
                  <span className="font-mono font-semibold tabular-nums">{r2} Ω</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1000}
                  step={20}
                  value={r2}
                  onChange={(e) => {
                    setR2(Number(e.target.value));
                    onInteracted();
                  }}
                  className="mt-1.5 w-full accent-[#141414]"
                />
              </div>
            </div>
            <button
              onClick={() => {
                setBranch2Open((v) => !v);
                soundEngine.click();
                onInteracted();
              }}
              className={`flex items-center gap-2 border px-3.5 py-2 text-[12px] font-medium whitespace-nowrap ${
                branch2Open
                  ? 'border-[#B42318] bg-[#FEF3F2] text-[#B42318]'
                  : 'border-[#141414] bg-[#141414] text-white'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {branch2Open ? 'Reconnect R2' : 'Disconnect R2'}
            </button>
          </div>

          {/* Side by Side Live Circuits */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* SERIES */}
            <div className="border border-[#DCDCD6] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EEEEEB] pb-2">
                <h3 className="text-[15px] font-bold text-[#141414]">Series Loop (5.0 V)</h3>
                <span className={`font-mono text-[11px] font-semibold ${branch2Open ? 'text-[#B42318]' : 'text-[#1D6E48]'}`}>
                  {branch2Open ? 'OPEN — NO FLOW' : 'CLOSED LOOP'}
                </span>
              </div>
              <svg viewBox="0 0 360 120" className="w-full h-28 cp-schematic-bg border border-[#EEEEEB]">
                <rect x="30" y="24" width="300" height="72" fill="none" stroke="#141414" strokeWidth="2" />
                {!branch2Open && (
                  <rect x="30" y="24" width="300" height="72" fill="none" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />
                )}
                <rect x="92" y="10" width="66" height="28" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
                <text x="125" y="28" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono">R1 {r1}Ω</text>
                {branch2Open ? (
                  <line x1="205" y1="24" x2="255" y2="8" stroke="#B42318" strokeWidth="2.5" />
                ) : (
                  <>
                    <rect x="200" y="10" width="66" height="28" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
                    <text x="233" y="28" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono">R2 {r2}Ω</text>
                  </>
                )}
              </svg>
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <div className="text-[#5C5C58]">R<sub>eq</sub></div>
                  <div className="font-mono text-[15px] font-bold">{branch2Open ? '∞ Ω' : `${serReq} Ω`}</div>
                </div>
                <div>
                  <div className="text-[#5C5C58]">Current I</div>
                  <div className="font-mono text-[15px] font-bold">{serI.toFixed(1)} mA</div>
                </div>
                <div>
                  <div className="text-[#5C5C58]">Split Drop</div>
                  <div className="font-mono text-[12px] font-medium">
                    {serV1.toFixed(1)}V / {serV2.toFixed(1)}V
                  </div>
                </div>
              </div>
            </div>

            {/* PARALLEL */}
            <div className="border border-[#DCDCD6] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EEEEEB] pb-2">
                <h3 className="text-[15px] font-bold text-[#141414]">Parallel Branches (5.0 V)</h3>
                <span className="font-mono text-[11px] font-semibold text-[#1D6E48]">
                  {branch2Open ? 'BRANCH 1 STILL ACTIVE' : '2 ACTIVE PATHS'}
                </span>
              </div>
              <svg viewBox="0 0 360 120" className="w-full h-28 cp-schematic-bg border border-[#EEEEEB]">
                <line x1="36" y1="22" x2="324" y2="22" stroke="#141414" strokeWidth="2" />
                <line x1="36" y1="98" x2="324" y2="98" stroke="#141414" strokeWidth="2" />
                <line x1="120" y1="22" x2="120" y2="98" stroke="#141414" strokeWidth="2" />
                <line x1="120" y1="22" x2="120" y2="98" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />
                <rect x="86" y="46" width="68" height="28" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
                <text x="120" y="64" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono">R1 {r1}Ω</text>

                {branch2Open ? (
                  <line x1="240" y1="22" x2="262" y2="56" stroke="#B42318" strokeWidth="2.5" />
                ) : (
                  <>
                    <line x1="240" y1="22" x2="240" y2="98" stroke="#141414" strokeWidth="2" />
                    <line x1="240" y1="22" x2="240" y2="98" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />
                    <rect x="206" y="46" width="68" height="28" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
                    <text x="240" y="64" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono">R2 {r2}Ω</text>
                  </>
                )}
              </svg>
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <div className="text-[#5C5C58]">R<sub>eq</sub></div>
                  <div className="font-mono text-[15px] font-bold">{parReq.toFixed(0)} Ω</div>
                </div>
                <div>
                  <div className="text-[#5C5C58]">Total I</div>
                  <div className="font-mono text-[15px] font-bold">{parITot.toFixed(1)} mA</div>
                </div>
                <div>
                  <div className="text-[#5C5C58]">Branch I</div>
                  <div className="font-mono text-[12px] font-medium">
                    {parI1.toFixed(1)} / {parI2.toFixed(1)} mA
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {kind === 'components_compare' && (
        <div className="overflow-x-auto border border-[#DCDCD6] bg-white" onPointerDown={onInteracted}>
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] text-[11px] uppercase tracking-[0.05em] text-[#5C5C58]">
              <tr>
                <th className="px-4 py-3 font-semibold">Component</th>
                <th className="px-4 py-3 font-semibold">Polarity</th>
                <th className="px-4 py-3 font-semibold">Primary Role</th>
                <th className="px-4 py-3 font-semibold">Key Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEB]">
              <tr><td className="px-4 py-3 font-semibold">Resistor</td><td className="px-4 py-3">Non-polarized</td><td className="px-4 py-3">Limits current &amp; divides voltage</td><td className="px-4 py-3 font-mono">0.25 W standard</td></tr>
              <tr><td className="px-4 py-3 font-semibold">LED (5mm Red)</td><td className="px-4 py-3 text-[#9A7A17] font-medium">Polarized (A / K)</td><td className="px-4 py-3">Light emitter (one-way diode)</td><td className="px-4 py-3 font-mono">Vf ≈ 2.0 V · 20 mA max</td></tr>
              <tr><td className="px-4 py-3 font-semibold">Electrolytic Cap</td><td className="px-4 py-3 text-[#9A7A17] font-medium">Polarized (+ / −)</td><td className="px-4 py-3">Energy storage &amp; rail smoothing</td><td className="px-4 py-3 font-mono">100 µF · 16–25 V</td></tr>
              <tr><td className="px-4 py-3 font-semibold">Push Button</td><td className="px-4 py-3">Non-polarized</td><td className="px-4 py-3">Momentary digital input switch</td><td className="px-4 py-3 font-mono">Logic signal only</td></tr>
            </tbody>
          </table>
        </div>
      )}

      {kind === 'digital_analog_pins' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" onPointerDown={onInteracted}>
          {[
            { name: 'Digital Pins', range: '0 V or 5 V', ex: 'D2, D4, D7, D13', use: 'Buttons, relays, status LEDs, ultrasonic trigger/echo.' },
            { name: 'PWM Timer Pins (~)', range: '0 – 255 duty', ex: 'D3, D5, D6, D9, D10, D11', use: 'LED brightness dimming, buzzer tones, motor speed.' },
            { name: 'Analog ADC Inputs', range: '0 – 1023 steps', ex: 'A0 – A5', use: 'Potentiometers, LDR light sensors, analog temperature.' },
          ].map((c) => (
            <div key={c.name} className="border border-[#DCDCD6] bg-white p-5 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#9A7A17]">{c.range}</div>
              <h3 className="text-[16px] font-bold text-[#141414]">{c.name}</h3>
              <div className="font-mono text-[12px] text-[#5C5C58]">{c.ex}</div>
              <p className="text-[13px] leading-relaxed text-[#3F3F3B]">{c.use}</p>
            </div>
          ))}
        </div>
      )}

      {kind === 'uno_vs_esp32' && (
        <div className="overflow-x-auto border border-[#DCDCD6] bg-white" onPointerDown={onInteracted}>
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] text-[11px] uppercase tracking-[0.05em] text-[#5C5C58]">
              <tr>
                <th className="px-4 py-3 font-semibold">Specification</th>
                <th className="px-4 py-3 font-semibold">Arduino UNO R3</th>
                <th className="px-4 py-3 font-semibold">ESP32 DevKit V1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEB]">
              <tr><td className="px-4 py-3 font-medium">Logic Voltage</td><td className="px-4 py-3 font-mono">5.0 V TTL</td><td className="px-4 py-3 font-mono text-[#9A7A17]">3.3 V (not 5 V tolerant)</td></tr>
              <tr><td className="px-4 py-3 font-medium">CPU Clock</td><td className="px-4 py-3 font-mono">16 MHz (8-bit)</td><td className="px-4 py-3 font-mono">240 MHz Dual-Core (32-bit)</td></tr>
              <tr><td className="px-4 py-3 font-medium">Flash / RAM</td><td className="px-4 py-3 font-mono">32 KB / 2 KB</td><td className="px-4 py-3 font-mono">4 MB / 520 KB</td></tr>
              <tr><td className="px-4 py-3 font-medium">ADC Resolution</td><td className="px-4 py-3 font-mono">10-bit (0–1023)</td><td className="px-4 py-3 font-mono">12-bit (0–4095)</td></tr>
              <tr><td className="px-4 py-3 font-medium">Wireless</td><td className="px-4 py-3 text-[#5C5C58]">None built-in</td><td className="px-4 py-3 font-medium text-[#1D6E48]">Wi-Fi + Bluetooth / BLE</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
