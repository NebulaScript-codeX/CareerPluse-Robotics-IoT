import { useState } from 'react';
import { Database, RefreshCw, Router, Send, Wifi, WifiOff } from 'lucide-react';
import {
  createGatewayState,
  flushGatewayBufferOnReconnect,
  routeTelemetryThroughGateway,
  type GatewayState,
} from '../../../platform/engine/iotSimulationEngine';

interface GatewayRoutingLabProps {
  onInteracted: () => void;
}

const SENSORS = [
  { id: 'dht-01', name: 'Cold Room DHT22', topic: 'plant/coldroom/temp' },
  { id: 'soil-02', name: 'Zone B Soil Sensor', topic: 'farm/zone-b/moisture' },
  { id: 'gas-03', name: 'Boiler MQ-2 Gas', topic: 'plant/boiler/ppm' },
];

export function GatewayRoutingLab({ onInteracted }: GatewayRoutingLabProps) {
  const [gw, setGw] = useState<GatewayState>(() => createGatewayState('gw-edge-01', 8));
  const [sensorOn, setSensorOn] = useState<Record<string, boolean>>({
    'dht-01': true,
    'soil-02': true,
    'gas-03': true,
  });
  const [note, setNote] = useState('Gateway online — packets forward straight to simulated cloud broker.');

  const sendReading = (sensorId: string) => {
    onInteracted();
    if (!sensorOn[sensorId]) {
      setNote(`Sensor ${sensorId} is disabled — turn it ON to emit telemetry.`);
      return;
    }
    const dev = SENSORS.find((s) => s.id === sensorId)!;
    const payload =
      sensorId === 'dht-01'
        ? { tempC: +(18 + ((gw.seq * 7) % 10) * 0.6).toFixed(1), rh: 52 + ((gw.seq * 5) % 16) }
        : sensorId === 'soil-02'
          ? { moisturePct: 34 + ((gw.seq * 9) % 35) }
          : { ppm: 140 + ((gw.seq * 13) % 180) };

    const { next, packet } = routeTelemetryThroughGateway(gw, dev, dev.topic, payload);
    setGw(next);
    if (packet.status === 'delivered') {
      setNote(`Forwarded #${packet.seq} from ${dev.id} through ${gw.gatewayId} → cloud-broker.`);
    } else if (packet.status === 'queued') {
      setNote(`WAN down — buffered #${packet.seq} locally (${next.buffer.length}/${next.bufferLimit}).`);
    } else {
      setNote(`Buffer FULL (${next.bufferLimit}/${next.bufferLimit}) — packet #${packet.seq} dropped!`);
    }
  };

  const toggleOnline = () => {
    onInteracted();
    if (gw.online) {
      setGw((prev) => ({ ...prev, online: false }));
      setNote('WAN link disconnected — new packets queue in FIFO flash buffer until limit is hit.');
    } else {
      const { next, flushedCount } = flushGatewayBufferOnReconnect(gw);
      setGw(next);
      setNote(
        flushedCount > 0
          ? `WAN restored — flushed ${flushedCount} buffered packet(s) in order to cloud-broker.`
          : 'WAN restored — gateway forwarding resumed.'
      );
    }
  };

  const resetLab = () => {
    onInteracted();
    setGw(createGatewayState('gw-edge-01', 8));
    setNote('Gateway reset — empty buffer, online.');
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · Store-and-Forward Buffer Lab
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">IoT Gateway Routing &amp; Offline Recovery</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleOnline}
            className={`flex items-center gap-1.5 border px-3 py-1 text-[11px] font-medium ${
              gw.online ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
            }`}
          >
            {gw.online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {gw.online ? 'Go Offline (Cut WAN)' : `Reconnect & Flush (${gw.buffer.length})`}
          </button>
          <button
            onClick={resetLab}
            aria-label="Reset gateway state"
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Pipeline Status Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px] tabular-nums">
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Gateway Link</div>
          <div className={`mt-0.5 font-semibold ${gw.online ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
            {gw.online ? 'ONLINE' : 'OFFLINE'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">FIFO Buffer</div>
          <div className="mt-0.5 font-semibold text-[#855B14]">
            {gw.buffer.length} / {gw.bufferLimit}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Delivered</div>
          <div className="mt-0.5 font-semibold text-[#0284C7]">{gw.delivered.length}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
          <div className="text-[9.5px] uppercase text-[#8E8E88]">Dropped</div>
          <div className={`mt-0.5 font-semibold ${gw.droppedCount > 0 ? 'text-[#B42318]' : 'text-[#141414]'}`}>
            {gw.droppedCount}
          </div>
        </div>
      </div>

      <div className="border border-[#DCDCD6] bg-[#FBF7EB] px-3 py-1.5 text-[11.5px] text-[#141414]">{note}</div>

      {/* Sensor Nodes */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {SENSORS.map((s) => (
          <div key={s.id} className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[12px] font-semibold text-[#141414]">{s.name}</div>
                <div className="font-mono text-[10px] text-[#5C5C58]">{s.topic}</div>
              </div>
              <button
                onClick={() => {
                  setSensorOn((p) => ({ ...p, [s.id]: !p[s.id] }));
                  onInteracted();
                }}
                className={`border px-1.5 py-0.5 font-mono text-[9.5px] ${
                  sensorOn[s.id] ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#DCDCD6] bg-white text-[#8E8E88]'
                }`}
              >
                {sensorOn[s.id] ? 'ON' : 'OFF'}
              </button>
            </div>
            <button
              onClick={() => sendReading(s.id)}
              disabled={!sensorOn[s.id]}
              className="flex w-full items-center justify-center gap-1.5 bg-[#141414] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#2E2E2E] disabled:opacity-40"
            >
              <Send className="h-3 w-3" /> Send Telemetry
            </button>
          </div>
        ))}
      </div>

      {/* Buffer vs Delivered Columns */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="border border-[#DCDCD6]">
          <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            <span className="flex items-center gap-1">
              <Router className="h-3 w-3" /> Local Gateway Queue
            </span>
            <span>{gw.buffer.length} queued</span>
          </div>
          <div className="cp-scroll max-h-40 divide-y divide-[#EEEEEB] overflow-y-auto">
            {gw.buffer.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-[#8E8E88]">Queue empty</div>
            ) : (
              gw.buffer.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-3 py-1.5 font-mono text-[10.5px]">
                  <span className="text-[#855B14]">#{p.seq} {p.deviceId}</span>
                  <span className="truncate max-w-[160px] text-[#5C5C58]">{JSON.stringify(p.payload)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border border-[#DCDCD6]">
          <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            <span className="flex items-center gap-1">
              <Database className="h-3 w-3" /> Cloud Broker Ingest Log
            </span>
            <span>{gw.delivered.length} received</span>
          </div>
          <div className="cp-scroll max-h-40 divide-y divide-[#EEEEEB] overflow-y-auto">
            {gw.delivered.length === 0 ? (
              <div className="px-3 py-4 text-center text-[11px] text-[#8E8E88]">No packets ingested yet</div>
            ) : (
              gw.delivered.slice(0, 12).map((p) => (
                <div key={p.id} className="px-3 py-1.5 font-mono text-[10.5px]">
                  <div className="flex justify-between">
                    <span className="text-[#1D6E48]">#{p.seq} {p.deviceId}</span>
                    <span className="text-[#8E8E88]">{p.latencyMs} ms</span>
                  </div>
                  <div className="text-[9.5px] text-[#5C5C58]">{p.routePath.join(' → ')}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
