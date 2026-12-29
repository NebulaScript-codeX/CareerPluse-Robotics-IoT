import { useState } from 'react';
import { Radio, Wifi } from 'lucide-react';
import { soundEngine } from '../../engine/audio';
import { SignalScope } from '../SignalScope';

interface InteractiveDiagramActivityProps {
  title: string;
  prompt: string;
  kind: 'breadboard_interactive' | 'arduino_pinout' | 'esp32_pinout' | 'signal_waveform' | 'wireless_iot';
  onInteracted: () => void;
}

const UNO_PINS = [
  { id: 'd13', group: 'Digital', label: 'D13', role: 'Digital I/O + Built-in LED', limit: '20 mA safe', detail: 'Connected directly to the onboard amber "L" LED. Great for quick blink diagnostics.' },
  { id: 'd9', group: 'PWM (~)', label: 'D9 (~)', role: 'Digital I/O + Hardware PWM', limit: '490 Hz PWM', detail: 'Supports analogWrite(9, 0..255) for smooth LED dimming and servo control.' },
  { id: 'd2', group: 'Digital', label: 'D2', role: 'Digital I/O + Interrupt INT0', limit: 'INPUT_PULLUP', detail: 'Ideal for push buttons, rotary encoders, and time-critical triggers.' },
  { id: 'a0', group: 'Analog', label: 'A0', role: '10-bit ADC Input', limit: '0 – 5.0 V', detail: 'Maps input voltage to integer 0–1023 (~4.88 mV per step).' },
  { id: '5v', group: 'Power', label: '5V', role: 'Regulated Supply Rail', limit: '~400 mA USB', detail: 'Powers breadboard logic rails and 5 V sensor modules.' },
  { id: 'gnd', group: 'Power', label: 'GND', role: 'System Ground Reference', limit: '0.0 V', detail: 'All external supplies and loads must share a common GND reference.' },
];

const ESP_PINS = [
  { id: 'g2', group: 'Digital', label: 'GPIO 2', role: 'Onboard Blue LED + Output', limit: '3.3 V logic', detail: 'Standard output LED pin; also acts as a strapping pin during boot.' },
  { id: 'g18', group: 'PWM / SPI', label: 'GPIO 18', role: 'Safe Bidirectional GPIO', limit: '3.3 V / LEDC PWM', detail: 'Clean general-purpose pin for LEDs, PWM dimming, or SPI clock.' },
  { id: 'g34', group: 'ADC1', label: 'GPIO 34', role: '12-bit Input-Only ADC', limit: '0 – 3.3 V', detail: 'Reliable analog reading even while Wi-Fi is active. Cannot drive outputs or pull-ups.' },
  { id: 'g32', group: 'ADC1', label: 'GPIO 32', role: '12-bit ADC + Touch + Output', limit: '0 – 4095 counts', detail: 'Flexible pin supporting both analogRead() and digitalWrite().' },
  { id: '3v3', group: 'Power', label: '3V3', role: 'Regulated 3.3 V Output', limit: 'Max ~500 mA', detail: 'Strict 3.3 V rail — never connect 5 V directly to any ESP32 GPIO.' },
  { id: 'gnd', group: 'Power', label: 'GND', role: 'Common Ground', limit: '0.0 V', detail: 'Return reference for all connected sensors, displays, and level shifters.' },
];

export function InteractiveDiagramActivity({
  title,
  prompt,
  kind,
  onInteracted,
}: InteractiveDiagramActivityProps) {
  // Breadboard states
  const [bbView, setBbView] = useState<'normal' | 'internal' | 'simplified'>('internal');
  const [selectedBbNode, setSelectedBbNode] = useState<string>('col4_top');

  // Pinout state
  const [selectedUnoPin, setSelectedUnoPin] = useState(UNO_PINS[0]);
  const [selectedEspPin, setSelectedEspPin] = useState(ESP_PINS[0]);

  // Waveform state
  const [waveMode, setWaveMode] = useState<'pwm' | 'digital' | 'ac' | 'dc'>('pwm');
  const [freqHz, setFreqHz] = useState(500);
  const [ampV, setAmpV] = useState(5.0);
  const [dutyPct, setDutyPct] = useState(40);

  // Wireless state
  const [iotMode, setIotMode] = useState<'wifi' | 'ble'>('wifi');

  const mark = () => onInteracted();

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="space-y-1">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
      </div>

      {/* 1. Interactive Breadboard */}
      {kind === 'breadboard_interactive' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1 border border-[#DCDCD6] bg-white p-0.5">
              {([
                { id: 'normal', label: 'Normal View' },
                { id: 'internal', label: 'Internal Copper Strips' },
                { id: 'simplified', label: 'Simplified Node Map' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setBbView(tab.id);
                    mark();
                  }}
                  className={`px-3 py-1 text-[12px] font-medium transition-colors ${
                    bbView === tab.id ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:text-[#141414]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="font-mono text-[11.5px] text-[#5C5C58]">
              Selected node: <strong className="text-[#141414]">{selectedBbNode.replace('_', ' ').toUpperCase()}</strong>
            </span>
          </div>

          <div className="border border-[#141414] bg-[#F7F6F1] p-5 space-y-3 overflow-x-auto">
            {/* Positive Rail */}
            <button
              onClick={() => {
                setSelectedBbNode('rail_pos');
                soundEngine.click();
                mark();
              }}
              className={`flex w-full min-w-[520px] items-center justify-between border px-4 py-2 font-mono text-[11.5px] transition-colors ${
                selectedBbNode === 'rail_pos'
                  ? 'border-[#B42318] bg-[#FEF3F2] text-[#B42318]'
                  : bbView === 'internal'
                    ? 'border-[#B42318]/40 bg-white'
                    : 'border-[#DCDCD6] bg-white'
              }`}
            >
              <span>+ Positive Rail (horizontal bus)</span>
              <span className="tracking-[0.45em]">••••••••••</span>
            </button>

            {/* Terminal Strips A-E */}
            <div className="grid min-w-[520px] grid-cols-10 gap-2">
              {Array.from({ length: 10 }).map((_, idx) => {
                const col = idx + 1;
                const key = `col${col}_top`;
                const active = selectedBbNode === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setSelectedBbNode(key);
                      soundEngine.click();
                      mark();
                    }}
                    className={`flex flex-col items-center gap-1 border py-2 font-mono text-[10px] transition-colors ${
                      active
                        ? 'border-[#C7A42E] bg-[#F7F2DF] font-bold text-[#141414]'
                        : bbView === 'internal'
                          ? 'border-[#C7A42E]/40 bg-white hover:border-[#141414]'
                          : 'border-[#DCDCD6] bg-white hover:border-[#141414]'
                    }`}
                  >
                    <span>{col}</span>
                    {bbView === 'simplified' ? (
                      <span className="h-12 w-3 bg-[#DCDCD6]" />
                    ) : (
                      <div className="flex flex-col gap-1">
                        {['A', 'B', 'C', 'D', 'E'].map((r) => (
                          <span
                            key={r}
                            className={`h-2 w-2 border ${
                              active ? 'border-[#9A7A17] bg-[#C7A42E]' : 'border-[#8E8E88] bg-[#262626]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    <span className="text-[9px] text-[#5C5C58]">A–E</span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-[520px] border-y border-dashed border-[#C2C2BA] py-1.5 text-center font-mono text-[10px] text-[#5C5C58]">
              Center Isolation Trench — Rows A–E and F–J are NEVER connected across this gap
            </div>

            {/* Terminal Strips F-J */}
            <div className="grid min-w-[520px] grid-cols-10 gap-2">
              {Array.from({ length: 10 }).map((_, idx) => {
                const col = idx + 1;
                const key = `col${col}_bot`;
                const active = selectedBbNode === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setSelectedBbNode(key);
                      soundEngine.click();
                      mark();
                    }}
                    className={`flex flex-col items-center gap-1 border py-2 font-mono text-[10px] transition-colors ${
                      active
                        ? 'border-[#C7A42E] bg-[#F7F2DF] font-bold text-[#141414]'
                        : bbView === 'internal'
                          ? 'border-[#C7A42E]/40 bg-white hover:border-[#141414]'
                          : 'border-[#DCDCD6] bg-white hover:border-[#141414]'
                    }`}
                  >
                    <span className="text-[9px] text-[#5C5C58]">F–J</span>
                    {bbView === 'simplified' ? (
                      <span className="h-12 w-3 bg-[#DCDCD6]" />
                    ) : (
                      <div className="flex flex-col gap-1">
                        {['F', 'G', 'H', 'I', 'J'].map((r) => (
                          <span
                            key={r}
                            className={`h-2 w-2 border ${
                              active ? 'border-[#9A7A17] bg-[#C7A42E]' : 'border-[#8E8E88] bg-[#262626]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                    <span>{col}</span>
                  </button>
                );
              })}
            </div>

            {/* Ground Rail */}
            <button
              onClick={() => {
                setSelectedBbNode('rail_neg');
                soundEngine.click();
                mark();
              }}
              className={`flex w-full min-w-[520px] items-center justify-between border px-4 py-2 font-mono text-[11.5px] transition-colors ${
                selectedBbNode === 'rail_neg'
                  ? 'border-[#1E40AF] bg-[#EFF6FF] text-[#1E40AF]'
                  : bbView === 'internal'
                    ? 'border-[#1E40AF]/35 bg-white'
                    : 'border-[#DCDCD6] bg-white'
              }`}
            >
              <span>− Ground Rail (horizontal bus)</span>
              <span className="tracking-[0.45em]">••••••••••</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Clickable Arduino UNO / ESP32 Pinout */}
      {(kind === 'arduino_pinout' || kind === 'esp32_pinout') && (() => {
        const isUno = kind === 'arduino_pinout';
        const list = isUno ? UNO_PINS : ESP_PINS;
        const active = isUno ? selectedUnoPin : selectedEspPin;
        const setActive = isUno ? setSelectedUnoPin : setSelectedEspPin;
        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 border border-[#DCDCD6] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[12px] font-semibold text-[#141414]">
                  {isUno ? 'Arduino UNO R3 · 5V Logic' : 'ESP32 DevKit V1 · 3.3V Logic'}
                </span>
                <span className="text-[11px] text-[#5C5C58]">Click any pin to inspect</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {list.map((pin) => {
                  const sel = active.id === pin.id;
                  return (
                    <button
                      key={pin.id}
                      onClick={() => {
                        setActive(pin);
                        soundEngine.click();
                        mark();
                      }}
                      className={`border p-3 text-left transition-colors ${
                        sel
                          ? 'border-[#141414] bg-[#141414] text-white'
                          : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414] hover:border-[#141414]'
                      }`}
                    >
                      <div className={`text-[10px] font-mono ${sel ? 'text-[#E7CE68]' : 'text-[#5C5C58]'}`}>
                        {pin.group}
                      </div>
                      <div className="mt-0.5 font-mono text-[15px] font-bold">{pin.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 border-l-2 border-[#C7A42E] border-y border-r border-y-[#DCDCD6] border-r-[#DCDCD6] bg-white p-5 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[18px] font-bold text-[#141414]">{active.label}</span>
                  <span className="border border-[#DCDCD6] bg-[#F6F6F4] px-2 py-0.5 font-mono text-[11px] text-[#5C5C58]">
                    {active.limit}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-[#9A7A17]">{active.role}</div>
                <p className="text-[13.5px] leading-relaxed text-[#3F3F3B]">{active.detail}</p>
              </div>
              <div className="mt-4 border-t border-[#EEEEEB] pt-3 text-[11.5px] text-[#5C5C58]">
                {isUno
                  ? 'Tip: Hardware PWM pins on UNO are marked with a tilde (~).'
                  : 'Warning: ESP32 GPIOs are NOT 5 V tolerant — always level-shift external 5 V sensors.'}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 3. Signal Waveform Explorer */}
      {kind === 'signal_waveform' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 border border-[#DCDCD6] bg-white p-0.5">
              {(['pwm', 'digital', 'ac', 'dc'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setWaveMode(mode);
                    mark();
                  }}
                  className={`px-3 py-1 text-[11.5px] font-medium uppercase ${
                    waveMode === mode ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:text-[#141414]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <div className="font-mono text-[12px] text-[#141414]">
              Period T = <strong>{waveMode === 'dc' ? '∞' : `${(1000 / freqHz).toFixed(2)} ms`}</strong>
              {waveMode === 'pwm' && (
                <>
                  {' '}· V<sub>avg</sub> = <strong>{((ampV * dutyPct) / 100).toFixed(2)} V</strong>
                </>
              )}
            </div>
          </div>

          <SignalScope mode={waveMode} amplitudeV={ampV} dutyCycle={dutyPct} height={180} />

          <div className="grid grid-cols-1 gap-4 border border-[#DCDCD6] bg-white p-4 sm:grid-cols-3">
            <div>
              <div className="flex justify-between text-[12px]">
                <span className="text-[#5C5C58]">Amplitude (V<sub>pk</sub>)</span>
                <span className="font-mono font-semibold tabular-nums">{ampV.toFixed(1)} V</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={ampV}
                onChange={(e) => {
                  setAmpV(Number(e.target.value));
                  mark();
                }}
                className="mt-1.5 w-full accent-[#141414]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px]">
                <span className="text-[#5C5C58]">Frequency</span>
                <span className="font-mono font-semibold tabular-nums">{freqHz} Hz</span>
              </div>
              <input
                type="range"
                min={50}
                max={2000}
                step={50}
                value={freqHz}
                onChange={(e) => {
                  setFreqHz(Number(e.target.value));
                  mark();
                }}
                className="mt-1.5 w-full accent-[#141414]"
              />
            </div>

            <div className={waveMode === 'pwm' ? '' : 'opacity-40'}>
              <div className="flex justify-between text-[12px]">
                <span className="text-[#5C5C58]">PWM Duty Cycle</span>
                <span className="font-mono font-semibold tabular-nums">{dutyPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={waveMode !== 'pwm'}
                value={dutyPct}
                onChange={(e) => {
                  setDutyPct(Number(e.target.value));
                  mark();
                }}
                className="mt-1.5 w-full accent-[#C7A42E]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. Wireless IoT Architecture */}
      {kind === 'wireless_iot' && (
        <div className="space-y-4">
          <div className="flex gap-1 border border-[#DCDCD6] bg-white p-0.5 w-fit">
            <button
              onClick={() => {
                setIotMode('wifi');
                mark();
              }}
              className={`flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium ${
                iotMode === 'wifi' ? 'bg-[#141414] text-white' : 'text-[#5C5C58]'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              Wi-Fi (802.11 b/g/n)
            </button>
            <button
              onClick={() => {
                setIotMode('ble');
                mark();
              }}
              className={`flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium ${
                iotMode === 'ble' ? 'bg-[#141414] text-white' : 'text-[#5C5C58]'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Bluetooth Low Energy (BLE)
            </button>
          </div>

          <div className="cp-schematic-bg border border-[#DCDCD6] p-5">
            <svg viewBox="0 0 640 165" className="w-full h-40">
              {/* ESP32 Node */}
              <rect x="34" y="48" width="140" height="72" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
              <text x="104" y="80" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono">ESP32 NODE</text>
              <text x="104" y="98" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">2.4 GHz Radio</text>

              {/* Dashed radio link */}
              <line x1="174" y1="84" x2="292" y2="84" stroke="#141414" strokeWidth="2" />
              <line x1="174" y1="84" x2="292" y2="84" stroke="#C7A42E" strokeWidth="2.5" className="cp-flow-dash" />
              <text x="233" y="70" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#9A7A17">
                {iotMode === 'wifi' ? 'MQTT / HTTP' : 'GATT NOTIFY'}
              </text>

              {/* Gateway / Phone */}
              <rect x="292" y="48" width="142" height="72" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
              <text x="363" y="80" textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono">
                {iotMode === 'wifi' ? 'WI-FI ROUTER' : 'PHONE APP'}
              </text>
              <text x="363" y="98" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">
                {iotMode === 'wifi' ? '50–100 m range' : '10–30 m low-power'}
              </text>

              {iotMode === 'wifi' && (
                <>
                  <line x1="434" y1="84" x2="492" y2="84" stroke="#141414" strokeWidth="2" className="cp-flow-dash-slow" />
                  <rect x="492" y="48" width="118" height="72" fill="#141414" />
                  <text x="551" y="80" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#FFFFFF">CLOUD</text>
                  <text x="551" y="98" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#E7CE68">Dashboard</text>
                </>
              )}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
