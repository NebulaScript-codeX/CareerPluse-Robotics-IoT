import { useState } from 'react';
import { Radio, Send } from 'lucide-react';
import {
  computeLoRaAirtimeMetrics,
  PROTOCOL_COMPARISON_MATRIX,
} from '../../../platform/engine/iotSimulationEngine';

interface LoRaWanLabProps {
  onInteracted: () => void;
}

export function LoRaWanLab({ onInteracted }: LoRaWanLabProps) {
  const [sf, setSf] = useState<7 | 8 | 9 | 10 | 11 | 12>(9);
  const [bwKhz, setBwKhz] = useState<125 | 250 | 500>(125);
  const [payloadBytes, setPayloadBytes] = useState(24);
  const [uplinkIntervalSec, setUplinkIntervalSec] = useState(60);
  const [showMatrix, setShowMatrix] = useState(false);
  const [logs, setLogs] = useState<Array<{ id: number; text: string; compliant: boolean }>>([]);

  const metrics = computeLoRaAirtimeMetrics(sf, bwKhz, payloadBytes);
  const compliant = uplinkIntervalSec >= metrics.minIntervalSec;

  const sendUplink = () => {
    onInteracted();
    setLogs((prev) =>
      [
        {
          id: Date.now(),
          compliant,
          text: compliant
            ? `Uplink OK · SF${sf}/${bwKhz}kHz · ${payloadBytes}B · ${metrics.airtimeMs} ms ToA · est ~${metrics.approxRangeKm} km`
            : `Duty-cycle VIOLATION · Interval ${uplinkIntervalSec}s < min ${metrics.minIntervalSec}s (1% rule)`,
        },
        ...prev,
      ].slice(0, 8)
    );
  };

  const sendDownlink = () => {
    onInteracted();
    setLogs((prev) =>
      [
        {
          id: Date.now() + 1,
          compliant: true,
          text: `Downlink RX1 OK · App Server → Network Server → Gateway → End Device (cmd: set_interval=${uplinkIntervalSec}s)`,
        },
        ...prev,
      ].slice(0, 8)
    );
  };

  const sfBars = ([7, 8, 9, 10, 11, 12] as const).map((s) => ({
    sf: s,
    ...computeLoRaAirtimeMetrics(s, bwKhz, payloadBytes),
  }));
  const maxToA = Math.max(...sfBars.map((b) => b.airtimeMs), 1);

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · Star-of-Stars Chirp Spread Spectrum
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">LoRaWAN Airtime &amp; Duty-Cycle Lab</h4>
        </div>
        <button
          onClick={() => {
            setShowMatrix((v) => !v);
            onInteracted();
          }}
          className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
        >
          {showMatrix ? 'Hide Protocol Matrix' : 'Compare All 7 Protocols'}
        </button>
      </div>

      {/* Star-of-Stars Topology Chain */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 font-mono text-[10px]">
        {[
          ['1. End Device', 'LoRa Node · Class A'],
          ['2. LoRaWAN Gateway', '8-Channel Concentrator'],
          ['3. Network Server', 'Dedup · ADR · Join'],
          ['4. App Server', 'Decode Payload · API'],
        ].map(([t, sub], idx) => (
          <div key={t} className={`border px-2.5 py-2 ${idx === 1 ? 'border-[#C7A42E] bg-[#FBF7EB]' : 'border-[#DCDCD6] bg-[#FAFAF8]'}`}>
            <div className="font-bold text-[#141414]">{t}</div>
            <div className="text-[#5C5C58]">{sub}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-3 border border-[#DCDCD6] bg-[#FAFAF8] p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#5C5C58]">Spreading Factor</span>
            <span className="font-mono font-bold text-[#141414]">SF{sf}</span>
          </div>
          <input
            type="range"
            min={7}
            max={12}
            value={sf}
            onChange={(e) => {
              setSf(Number(e.target.value) as typeof sf);
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <div className="space-y-1 text-[11px]">
          <span className="text-[#5C5C58]">Bandwidth</span>
          <div className="flex gap-1">
            {([125, 250, 500] as const).map((bw) => (
              <button
                key={bw}
                onClick={() => {
                  setBwKhz(bw);
                  onInteracted();
                }}
                className={`flex-1 border py-1 font-mono text-[10.5px] ${
                  bwKhz === bw ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                }`}
              >
                {bw}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#5C5C58]">Payload Bytes</span>
            <span className="font-mono font-bold tabular-nums text-[#141414]">{payloadBytes} B</span>
          </div>
          <input
            type="range"
            min={4}
            max={64}
            value={payloadBytes}
            onChange={(e) => {
              setPayloadBytes(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>

        <label className="space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#5C5C58]">Uplink Interval</span>
            <span className="font-mono font-bold tabular-nums text-[#141414]">{uplinkIntervalSec} s</span>
          </div>
          <input
            type="range"
            min={5}
            max={300}
            step={5}
            value={uplinkIntervalSec}
            onChange={(e) => {
              setUplinkIntervalSec(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#1D6E48]"
          />
        </label>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 font-mono text-[11px] tabular-nums">
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Time on Air</div>
          <div className="mt-0.5 text-[16px] font-bold text-[#0284C7]">{metrics.airtimeMs} ms</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Data Rate</div>
          <div className="mt-0.5 text-[16px] font-bold text-[#141414]">{metrics.dataRateBps} bps</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Min 1% Interval</div>
          <div className={`mt-0.5 text-[16px] font-bold ${compliant ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
            {metrics.minIntervalSec} s
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Approx Range*</div>
          <div className="mt-0.5 text-[16px] font-bold text-[#855B14]">~{metrics.approxRangeKm} km</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Battery Score</div>
          <div className="mt-0.5 text-[16px] font-bold text-[#1D6E48]">{metrics.batteryScore}/100</div>
        </div>
      </div>

      {/* Transmit + Compliance Log */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2">
        <div className="flex items-center gap-2 text-[11.5px]">
          <Radio className={`h-4 w-4 ${compliant ? 'text-[#1D6E48]' : 'text-[#B42318]'}`} />
          <span className={compliant ? 'font-medium text-[#1D6E48]' : 'font-medium text-[#B42318]'}>
            {compliant
              ? `Compliant with 1% duty-cycle limit (${uplinkIntervalSec}s ≥ ${metrics.minIntervalSec}s)`
              : `Duty-cycle violation! Increase interval above ${metrics.minIntervalSec}s or lower SF.`}
          </span>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={sendDownlink}
            className="border border-[#141414] bg-white px-3 py-1.5 text-[11px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
          >
            Send Downlink
          </button>
          <button
            onClick={sendUplink}
            className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Send className="h-3 w-3" /> Send Uplink
          </button>
        </div>
      </div>

      {/* SF7-SF12 Airtime Comparison SVG */}
      <div className="border border-[#DCDCD6] bg-white p-3">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[9.5px] uppercase text-[#5C5C58]">
          <span>SF7–SF12 Time-on-Air vs Approx Range ({bwKhz} kHz · {payloadBytes} B)</span>
          <span>Active: SF{sf}</span>
        </div>
        <svg viewBox="0 0 360 74" className="w-full">
          {sfBars.map((b, i) => {
            const x = 14 + i * 58;
            const h = Math.max(6, (b.airtimeMs / maxToA) * 44);
            const active = b.sf === sf;
            return (
              <g key={b.sf}>
                <rect x={x} y={50 - h} width={34} height={h} fill={active ? '#0284C7' : '#CBD5E1'} />
                <text x={x + 17} y={46 - h} textAnchor="middle" fontSize="7.5" fontFamily="monospace" fill="#141414">
                  {b.airtimeMs}ms
                </text>
                <text x={x + 17} y={62} textAnchor="middle" fontSize="8.5" fontWeight={active ? 'bold' : 'normal'} fontFamily="monospace" fill="#141414">
                  SF{b.sf}
                </text>
                <text x={x + 17} y={71} textAnchor="middle" fontSize="7" fontFamily="monospace" fill="#5C5C58">
                  ~{b.approxRangeKm}km
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {logs.length > 0 && (
        <div className="cp-scroll max-h-28 divide-y divide-[#EEEEEB] overflow-y-auto border border-[#DCDCD6] bg-white font-mono text-[10.5px]">
          {logs.map((l) => (
            <div key={l.id} className={`px-3 py-1.5 ${l.compliant ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
              {l.text}
            </div>
          ))}
        </div>
      )}

      {showMatrix && (
        <div className="overflow-x-auto border border-[#DCDCD6]">
          <table className="w-full min-w-[640px] border-collapse text-left text-[11px]">
            <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[9.5px] uppercase text-[#5C5C58]">
              <tr>
                <th className="px-2.5 py-1.5">Protocol</th>
                <th className="px-2.5 py-1.5">Range</th>
                <th className="px-2.5 py-1.5">Latency</th>
                <th className="px-2.5 py-1.5">Power</th>
                <th className="px-2.5 py-1.5">Topology</th>
                <th className="px-2.5 py-1.5">Best Use</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEB]">
              {PROTOCOL_COMPARISON_MATRIX.map((row) => (
                <tr key={row.protocol}>
                  <td className="px-2.5 py-1.5 font-semibold text-[#141414]">{row.protocol}</td>
                  <td className="px-2.5 py-1.5 font-mono text-[#5C5C58]">{row.rangeLabel}</td>
                  <td className="px-2.5 py-1.5 font-mono text-[#5C5C58]">{row.typicalLatencyMs} ms</td>
                  <td className="px-2.5 py-1.5">{row.powerProfile}</td>
                  <td className="px-2.5 py-1.5">{row.topology}</td>
                  <td className="px-2.5 py-1.5 text-[#5C5C58]">{row.bestUse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-[10px] text-[#8E8E88]">
        *Educational estimate: Time-on-Air uses a simplified Semtech-style chirp formula (CR 4/5, 8 preamble symbols). Real RF range depends heavily on terrain, antenna height, and building loss.
      </div>
    </div>
  );
}
