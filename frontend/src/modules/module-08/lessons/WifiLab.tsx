import { useState } from 'react';
import { Send, Wifi, WifiOff } from 'lucide-react';
import { computeWifiLinkMetrics } from '../../../platform/engine/iotSimulationEngine';

interface WifiLabProps {
  onInteracted: () => void;
}

const INITIAL_LEASES = [
  { mac: 'A4:CF:12:91:08:2B', host: 'esp32-climate-01', ip: '192.168.10.21' },
  { mac: 'B8:27:EB:44:72:C9', host: 'iot-gateway-01', ip: '192.168.10.10' },
  { mac: '5C:CF:7F:18:3A:60', host: 'smart-relay-02', ip: '192.168.10.35' },
];

export function WifiLab({ onInteracted }: WifiLabProps) {
  const [ssid, setSsid] = useState('CareerPluse-Lab-IoT');
  const [auth, setAuth] = useState<'WPA3' | 'WPA2' | 'Open'>('WPA2');
  const [band, setBand] = useState<2.4 | 5>(2.4);
  const [rssiDbm, setRssiDbm] = useState(-58);
  const [interferencePct, setInterferencePct] = useState(18);
  const [associated, setAssociated] = useState(true);
  const [txLog, setTxLog] = useState<Array<{ id: number; status: 'ok' | 'lost'; detail: string }>>([]);

  const metrics = computeWifiLinkMetrics(rssiDbm, interferencePct, band);
  const activeLink = associated && metrics.connected;

  const transmitBurst = () => {
    onInteracted();
    if (!associated) {
      setTxLog((p) => [{ id: Date.now(), status: 'lost' as const, detail: 'Station disassociated — reconnect to AP first.' }, ...p].slice(0, 8));
      return;
    }
    if (!metrics.connected) {
      setTxLog((p) => [{ id: Date.now(), status: 'lost' as const, detail: `Signal too weak (${metrics.effectiveRssiDbm} dBm) — association dropped.` }, ...p].slice(0, 8));
      return;
    }
    const lost = metrics.packetLossPct >= 40;
    setTxLog((p) =>
      [
        {
          id: Date.now(),
          status: (lost ? 'lost' : 'ok') as 'ok' | 'lost',
          detail: lost
            ? `Burst degraded on ${band} GHz (${metrics.packetLossPct}% loss, ${metrics.latencyMs} ms).`
            : `10 frames ACKed on "${ssid}" (${band} GHz · ${metrics.throughputMbps} Mbps · ${metrics.latencyMs} ms).`,
        },
        ...p,
      ].slice(0, 8)
    );
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · 802.11 Access Point Simulator
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Wi-Fi Network &amp; Signal Attenuation Lab</h4>
        </div>
        <button
          onClick={() => {
            setAssociated((v) => !v);
            onInteracted();
          }}
          className={`flex items-center gap-1.5 border px-3 py-1 text-[11px] font-medium ${
            activeLink ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          {activeLink ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {activeLink ? 'Associated' : 'Disconnected'}
        </button>
      </div>

      {/* AP Configuration */}
      <div className="grid grid-cols-1 gap-2.5 border border-[#DCDCD6] bg-[#FAFAF8] p-3 sm:grid-cols-3">
        <label className="space-y-1 text-[11px]">
          <span className="text-[#5C5C58]">SSID</span>
          <input
            value={ssid}
            onChange={(e) => {
              setSsid(e.target.value);
              onInteracted();
            }}
            className="w-full border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11.5px]"
          />
        </label>
        <label className="space-y-1 text-[11px]">
          <span className="text-[#5C5C58]">Security Mode</span>
          <select
            value={auth}
            onChange={(e) => {
              setAuth(e.target.value as 'WPA3' | 'WPA2' | 'Open');
              onInteracted();
            }}
            className="w-full border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px]"
          >
            <option value="WPA3">WPA3-Personal (Recommended)</option>
            <option value="WPA2">WPA2-AES (Legacy IoT)</option>
            <option value="Open">Open (Unencrypted)</option>
          </select>
        </label>
        <div className="space-y-1 text-[11px]">
          <span className="text-[#5C5C58]">Radio Band</span>
          <div className="flex gap-1">
            {([2.4, 5] as const).map((b) => (
              <button
                key={b}
                onClick={() => {
                  setBand(b);
                  onInteracted();
                }}
                className={`flex-1 border py-1.5 font-mono text-[11.5px] font-medium ${
                  band === b ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                }`}
              >
                {b} GHz
              </button>
            ))}
          </div>
        </div>
      </div>

      {auth === 'Open' && (
        <div className="border border-[#E5D6B2] bg-[#FBF7EB] px-3 py-1.5 text-[11px] text-[#855B14]">
          Security warning: Open Wi-Fi broadcasts plaintext traffic. Always enable WPA2-AES or WPA3 for production IoT nodes.
        </div>
      )}

      {/* RF Sliders */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="border border-[#DCDCD6] bg-white p-3 space-y-1.5">
          <div className="flex justify-between text-[11.5px]">
            <span className="text-[#5C5C58]">Station RSSI (Distance)</span>
            <span className="font-mono font-semibold tabular-nums text-[#141414]">{rssiDbm} dBm</span>
          </div>
          <input
            type="range"
            min={-95}
            max={-35}
            value={rssiDbm}
            onChange={(e) => {
              setRssiDbm(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
          <div className="flex justify-between text-[9.5px] font-mono text-[#8E8E88]">
            <span>-95 dBm (Far edge)</span>
            <span>-35 dBm (Next to AP)</span>
          </div>
        </label>

        <label className="border border-[#DCDCD6] bg-white p-3 space-y-1.5">
          <div className="flex justify-between text-[11.5px]">
            <span className="text-[#5C5C58]">Channel Interference</span>
            <span className="font-mono font-semibold tabular-nums text-[#855B14]">{interferencePct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            value={interferencePct}
            onChange={(e) => {
              setInterferencePct(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#C7A42E]"
          />
          <div className="flex justify-between text-[9.5px] font-mono text-[#8E8E88]">
            <span>0% (Clean channel)</span>
            <span>80% (Congested)</span>
          </div>
        </label>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px] tabular-nums">
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Link Quality</div>
          <div className="mt-0.5 text-[18px] font-bold text-[#141414]">{activeLink ? `${metrics.qualityPct}%` : '0%'}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Throughput</div>
          <div className="mt-0.5 text-[18px] font-bold text-[#0284C7]">{activeLink ? `${metrics.throughputMbps}` : '0'} <span className="text-[11px]">Mbps</span></div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Latency</div>
          <div className="mt-0.5 text-[18px] font-bold text-[#141414]">{activeLink ? `${metrics.latencyMs} ms` : '∞'}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Packet Loss</div>
          <div className={`mt-0.5 text-[18px] font-bold ${metrics.packetLossPct > 15 ? 'text-[#B42318]' : 'text-[#1D6E48]'}`}>
            {activeLink ? `${metrics.packetLossPct}%` : '100%'}
          </div>
        </div>
      </div>

      {/* Test + DHCP Leases */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="border border-[#DCDCD6]">
          <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5">
            <span className="font-mono text-[10px] uppercase text-[#5C5C58]">Packet Burst Test</span>
            <button
              onClick={transmitBurst}
              className="flex items-center gap-1 bg-[#141414] px-2.5 py-1 text-[10.5px] font-medium text-white hover:bg-[#2E2E2E]"
            >
              <Send className="h-3 w-3" /> Send 10 Frames
            </button>
          </div>
          <div className="cp-scroll max-h-32 divide-y divide-[#EEEEEB] overflow-y-auto px-3 py-1 text-[11px]">
            {txLog.length === 0 ? (
              <div className="py-4 text-center text-[#8E8E88]">Run a burst test to measure simulated Wi-Fi delivery.</div>
            ) : (
              txLog.map((t) => (
                <div key={t.id} className={`py-1.5 font-mono text-[10.5px] ${t.status === 'ok' ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                  {t.detail}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border border-[#DCDCD6]">
          <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            Simulated DHCP Lease Table
          </div>
          <div className="divide-y divide-[#EEEEEB] text-[10.5px] font-mono">
            {INITIAL_LEASES.map((l) => (
              <div key={l.mac} className="flex items-center justify-between px-3 py-1.5">
                <span className="text-[#141414]">{l.host}</span>
                <span className="text-[#0284C7]">{l.ip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="text-[10px] text-[#8E8E88]">
        Educational RF attenuation model: Values illustrate RSSI, interference, and band trade-offs locally (not site-survey RF prediction).
      </div>
    </div>
  );
}
