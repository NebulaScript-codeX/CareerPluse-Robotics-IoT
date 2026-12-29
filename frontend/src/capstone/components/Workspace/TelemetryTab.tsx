import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Trash2, Activity } from 'lucide-react';
import {
  AgricultureTelemetrySnapshot,
  CapstoneProjectState,
  FactoryTelemetrySnapshot,
  WarehouseTelemetrySnapshot,
} from '../../types/studio';

interface TelemetryTabProps {
  project: CapstoneProjectState;
  warehouseSnap: WarehouseTelemetrySnapshot | null;
  agricultureSnap: AgricultureTelemetrySnapshot | null;
  factorySnap: FactoryTelemetrySnapshot | null;
  onClearTelemetry: () => void;
}

export function TelemetryTab({
  project,
  warehouseSnap,
  agricultureSnap,
  factorySnap,
  onClearTelemetry,
}: TelemetryTabProps) {
  const history = project.telemetryHistory;

  const renderLiveReadouts = () => {
    if (project.id === 'warehouse') {
      const s = warehouseSnap;
      return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricBlock label="Mission State" value={s ? s.missionState : 'Standby'} />
          <MetricBlock label="Linear Speed" value={s ? `${s.speed.toFixed(2)} m/s` : '0.00 m/s'} />
          <MetricBlock label="Front LiDAR" value={s ? `${s.frontDistance.toFixed(2)} m` : '—'} />
          <MetricBlock label="Collisions" value={s ? String(s.collisions) : '0'} highlight={Boolean(s && s.collisions > 0)} />
        </div>
      );
    }

    if (project.id === 'agriculture') {
      const s = agricultureSnap;
      const avgMoist = s
        ? (s.zones.reduce((a, z) => a + z.moisture, 0) / s.zones.length).toFixed(1)
        : '—';
      return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricBlock label="Avg Soil Moisture" value={`${avgMoist}%`} />
          <MetricBlock label="Main Pump" value={s?.pumpActive ? 'ACTIVE' : 'IDLE'} />
          <MetricBlock label="Total Flow" value={s ? `${s.totalFlowLpm} L/min` : '0 L/min'} />
          <MetricBlock label="Traceable Events" value={s ? String(s.traceableEventCount) : '0'} />
        </div>
      );
    }

    const s = factorySnap;
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock label="Produced / Passed" value={s ? `${s.producedCount} / ${s.passedCount}` : '0 / 0'} />
        <MetricBlock label="Rejected Units" value={s ? String(s.rejectedCount) : '0'} highlight={Boolean(s && s.rejectedCount > 0)} />
        <MetricBlock label="Digital Twin Sync" value={s ? `${s.twinSyncPct.toFixed(1)}%` : '—'} />
        <MetricBlock label="Line Health" value={s ? `${s.healthPct}%` : '—'} />
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Live Simulation Stream</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Telemetry &amp; Monitoring</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-[#686868] tabular-nums">
            {history.length} samples captured
          </span>
          <button
            type="button"
            onClick={onClearTelemetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E7E7E5] bg-white text-xs text-[#686868] hover:text-[#171717] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Series
          </button>
        </div>
      </div>

      {renderLiveReadouts()}

      {/* Real-Time Chart */}
      <div className="bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#171717]">
            {project.id === 'warehouse'
              ? 'Speed & LiDAR Sector Clearances'
              : project.id === 'agriculture'
              ? 'Zone Soil Moisture Trends (%)'
              : 'Production Output, QC Score & Twin Sync'}
          </h2>
          <Activity className="w-4 h-4 text-[#686868]" />
        </div>

        {history.length < 2 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center bg-[#F7F7F5] rounded-md border border-dashed border-[#E7E7E5] p-6">
            <p className="text-sm font-medium text-[#171717]">Waiting for simulation samples</p>
            <p className="text-xs text-[#686868] mt-1 max-w-sm">
              Start the 3D simulation in the Simulation tab. Real readings will stream into this chart automatically—no random placeholder numbers.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history.slice(-40)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E7E5" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#686868' }} />
                <YAxis tick={{ fontSize: 11, fill: '#686868' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E7E5',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {project.id === 'warehouse' && (
                  <>
                    <Line type="monotone" dataKey="speed" name="Speed (m/s)" stroke="#F2B705" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="frontDist" name="Front LiDAR (m)" stroke="#171717" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="leftDist" name="Left LiDAR (m)" stroke="#0284C7" strokeWidth={1.5} dot={false} />
                  </>
                )}
                {project.id === 'agriculture' && (
                  <>
                    <Line type="monotone" dataKey="zoneA" name="Zone A (%)" stroke="#16A34A" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="zoneB" name="Zone B (%)" stroke="#0284C7" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="zoneC" name="Zone C (%)" stroke="#F2B705" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="zoneD" name="Zone D (%)" stroke="#171717" strokeWidth={1.5} dot={false} />
                  </>
                )}
                {project.id === 'factory' && (
                  <>
                    <Line type="monotone" dataKey="score" name="QC Score" stroke="#F2B705" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="twinSync" name="Twin Sync (%)" stroke="#06B6D4" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="health" name="Line Health (%)" stroke="#16A34A" strokeWidth={2} dot={false} />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Capstone-Specific Device / Zone Status Table */}
      <div className="bg-white border border-[#E7E7E5] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E7E7E5]">
          <h2 className="font-display text-sm font-semibold text-[#171717]">
            {project.id === 'agriculture' ? 'Crop Zone Sensors & Valves' : 'Connected Module Status'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          {project.id === 'agriculture' && agricultureSnap ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F5] text-[#686868] border-b border-[#E7E7E5]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Zone</th>
                  <th className="px-5 py-2.5 font-medium">Crop</th>
                  <th className="px-5 py-2.5 font-medium text-right">Moisture</th>
                  <th className="px-5 py-2.5 font-medium text-right">Temp</th>
                  <th className="px-5 py-2.5 font-medium text-right">Humidity</th>
                  <th className="px-5 py-2.5 font-medium">Valve</th>
                  <th className="px-5 py-2.5 font-medium">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E7E5] font-mono tabular-nums">
                {agricultureSnap.zones.map((z) => (
                  <tr key={z.id} className="hover:bg-[#F7F7F5]/60">
                    <td className="px-5 py-2.5 font-sans font-medium text-[#171717]">{z.name}</td>
                    <td className="px-5 py-2.5 font-sans text-[#686868]">{z.crop}</td>
                    <td className="px-5 py-2.5 text-right">{z.moisture.toFixed(1)}%</td>
                    <td className="px-5 py-2.5 text-right">{z.temperature.toFixed(1)}°C</td>
                    <td className="px-5 py-2.5 text-right">{z.humidity.toFixed(1)}%</td>
                    <td className="px-5 py-2.5 font-sans">{z.valveOpen ? 'OPEN' : 'CLOSED'}</td>
                    <td className="px-5 py-2.5 font-sans">{z.health}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F5] text-[#686868] border-b border-[#E7E7E5]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Module</th>
                  <th className="px-5 py-2.5 font-medium">Part Number</th>
                  <th className="px-5 py-2.5 font-medium">Category</th>
                  <th className="px-5 py-2.5 font-medium">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E7E5]">
                {project.components.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F7F5]/60">
                    <td className="px-5 py-2.5 font-medium text-[#171717]">{c.name}</td>
                    <td className="px-5 py-2.5 font-mono text-[#686868]">{c.partNumber}</td>
                    <td className="px-5 py-2.5 text-[#686868]">{c.category}</td>
                    <td className="px-5 py-2.5 font-medium text-[#171717]">
                      {c.enabled ? 'Online' : 'Offline'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricBlock({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3.5">
      <p className="text-xs text-[#686868]">{label}</p>
      <p
        className={`font-mono text-lg font-semibold mt-1 tabular-nums ${
          highlight ? 'text-[#DC2626]' : 'text-[#171717]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
