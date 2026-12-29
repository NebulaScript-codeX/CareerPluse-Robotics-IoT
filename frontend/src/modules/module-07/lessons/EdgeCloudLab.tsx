import { useState } from 'react';
import { Cloud, Cpu, Wifi, WifiOff } from 'lucide-react';
import { computeEdgeCloudMetrics } from '../../../platform/engine/iotSimulationEngine';

interface EdgeCloudLabProps {
  onInteracted: () => void;
}

export function EdgeCloudLab({ onInteracted }: EdgeCloudLabProps) {
  const [sensorCount, setSensorCount] = useState(24);
  const [intervalSec, setIntervalSec] = useState(2);
  const [payloadBytes, setPayloadBytes] = useState(96);
  const [networkLatencyMs, setNetworkLatencyMs] = useState(85);
  const [edgeFilterRatio, setEdgeFilterRatio] = useState(0.75);
  const [online, setOnline] = useState(true);

  const edge = computeEdgeCloudMetrics({
    mode: 'edge',
    sensorCount,
    intervalSec,
    payloadBytes,
    networkLatencyMs,
    online,
    edgeFilterRatio,
  });

  const cloud = computeEdgeCloudMetrics({
    mode: 'cloud',
    sensorCount,
    intervalSec,
    payloadBytes,
    networkLatencyMs,
    online,
    edgeFilterRatio,
  });

  const maxBw = Math.max(1, cloud.rawBandwidthKbps);
  const maxLatency = Math.max(
    40,
    Number.isFinite(cloud.totalDecisionLatencyMs) ? cloud.totalDecisionLatencyMs : networkLatencyMs * 2 + 40
  );

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · Trade-Off Model Simulator
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Edge vs Cloud Computing Analyzer</h4>
        </div>
        <button
          onClick={() => {
            setOnline((v) => !v);
            onInteracted();
          }}
          className={`flex items-center gap-1.5 border px-3 py-1 text-[11px] font-medium ${
            online ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {online ? 'WAN Online' : 'WAN Outage (Offline)'}
        </button>
      </div>

      {/* Parameter Sliders */}
      <div className="grid grid-cols-1 gap-3 border border-[#DCDCD6] bg-[#FAFAF8] p-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#5C5C58]">
            <span>Sensors</span>
            <span className="font-mono font-semibold tabular-nums text-[#141414]">{sensorCount}</span>
          </div>
          <input
            type="range"
            min={2}
            max={120}
            value={sensorCount}
            onChange={(e) => {
              setSensorCount(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#5C5C58]">
            <span>Interval</span>
            <span className="font-mono font-semibold tabular-nums text-[#141414]">{intervalSec} s</span>
          </div>
          <input
            type="range"
            min={1}
            max={30}
            value={intervalSec}
            onChange={(e) => {
              setIntervalSec(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#5C5C58]">
            <span>Payload</span>
            <span className="font-mono font-semibold tabular-nums text-[#141414]">{payloadBytes} B</span>
          </div>
          <input
            type="range"
            min={16}
            max={512}
            step={16}
            value={payloadBytes}
            onChange={(e) => {
              setPayloadBytes(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#5C5C58]">
            <span>WAN Latency</span>
            <span className="font-mono font-semibold tabular-nums text-[#141414]">{networkLatencyMs} ms</span>
          </div>
          <input
            type="range"
            min={10}
            max={450}
            step={5}
            value={networkLatencyMs}
            onChange={(e) => {
              setNetworkLatencyMs(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#5C5C58]">
            <span>Edge Filter</span>
            <span className="font-mono font-semibold tabular-nums text-[#1D6E48]">{Math.round(edgeFilterRatio * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={edgeFilterRatio}
            onChange={(e) => {
              setEdgeFilterRatio(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#1D6E48]"
          />
        </label>
      </div>

      {/* Dual Comparison Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="border border-[#B6E2CA] bg-[#FAFAF8] p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#141414]">
              <Cpu className="h-4 w-4 text-[#1D6E48]" /> Edge Processing
            </div>
            <span className="font-mono text-[10px] font-semibold text-[#1D6E48]">
              {edge.canActLocally ? 'Offline Resilient' : 'Needs WAN'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Decision Latency</div>
              <div className="text-[16px] font-bold text-[#1D6E48]">{edge.totalDecisionLatencyMs} ms</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">WAN Bandwidth</div>
              <div className="text-[16px] font-bold text-[#141414]">{edge.cloudBandwidthKbps} kbps</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Synced Msgs/min</div>
              <div className="font-semibold text-[#141414]">{edge.transmittedMessagesPerMin}</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Cloud Storage/day</div>
              <div className="font-semibold text-[#141414]">{edge.dailyStorageMb} MB</div>
            </div>
          </div>
        </div>

        <div className={`border p-3 space-y-2.5 ${online ? 'border-[#DCDCD6] bg-[#FAFAF8]' : 'border-[#F3C6C3] bg-[#FEF3F2]'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#141414]">
              <Cloud className="h-4 w-4 text-[#0284C7]" /> Cloud-Only Processing
            </div>
            <span className={`font-mono text-[10px] font-semibold ${online ? 'text-[#0284C7]' : 'text-[#B42318]'}`}>
              {online ? 'WAN Dependent' : 'Control Halted'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Decision Latency</div>
              <div className={`text-[16px] font-bold ${online ? 'text-[#0284C7]' : 'text-[#B42318]'}`}>
                {Number.isFinite(cloud.totalDecisionLatencyMs) ? `${cloud.totalDecisionLatencyMs} ms` : 'UNREACHABLE'}
              </div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">WAN Bandwidth</div>
              <div className="text-[16px] font-bold text-[#141414]">{cloud.cloudBandwidthKbps} kbps</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Synced Msgs/min</div>
              <div className="font-semibold text-[#141414]">{cloud.rawMessagesPerMin}</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2">
              <div className="text-[9.5px] text-[#8E8E88]">Cloud Storage/day</div>
              <div className="font-semibold text-[#141414]">{cloud.dailyStorageMb} MB</div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Bar Comparison */}
      <div className="grid grid-cols-1 gap-3 border border-[#DCDCD6] bg-white p-3 sm:grid-cols-2 text-[11px]">
        <div className="space-y-1.5">
          <div className="font-semibold text-[#141414]">Decision Latency Comparison</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#5C5C58]">Edge</span>
              <div className="h-2.5 flex-1 bg-[#EEEEEB]">
                <div className="h-full bg-[#1D6E48]" style={{ width: `${Math.min(100, (edge.totalDecisionLatencyMs / maxLatency) * 100)}%` }} />
              </div>
              <span className="w-14 text-right font-mono tabular-nums">{edge.totalDecisionLatencyMs} ms</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#5C5C58]">Cloud</span>
              <div className="h-2.5 flex-1 bg-[#EEEEEB]">
                <div
                  className={`h-full ${online ? 'bg-[#0284C7]' : 'bg-[#B42318]'}`}
                  style={{ width: online ? `${Math.min(100, (cloud.totalDecisionLatencyMs / maxLatency) * 100)}%` : '100%' }}
                />
              </div>
              <span className="w-14 text-right font-mono tabular-nums">{online ? `${cloud.totalDecisionLatencyMs} ms` : 'FAIL'}</span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-semibold text-[#141414]">Uplink Bandwidth Consumption</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#5C5C58]">Edge</span>
              <div className="h-2.5 flex-1 bg-[#EEEEEB]">
                <div className="h-full bg-[#1D6E48]" style={{ width: `${Math.min(100, (edge.cloudBandwidthKbps / maxBw) * 100)}%` }} />
              </div>
              <span className="w-16 text-right font-mono tabular-nums">{edge.cloudBandwidthKbps} kbps</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#5C5C58]">Cloud</span>
              <div className="h-2.5 flex-1 bg-[#EEEEEB]">
                <div className="h-full bg-[#0284C7]" style={{ width: `${online ? 100 : 0}%` }} />
              </div>
              <span className="w-16 text-right font-mono tabular-nums">{cloud.cloudBandwidthKbps} kbps</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Formula Assumptions */}
      <div className="border-t border-[#EEEEEB] pt-2 text-[10px] text-[#5C5C58]">
        <strong className="text-[#141414]">Model assumptions:</strong> {edge.assumptions.join(' · ')}
      </div>
    </div>
  );
}
