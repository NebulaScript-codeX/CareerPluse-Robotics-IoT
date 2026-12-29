import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Database,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import {
  evaluateAlertRules,
  generateTelemetrySample,
  queryTimeSeriesDb,
  type AlertRule,
  type CloudTelemetryRecord,
  type TriggeredAlert,
} from '../../engine/cloudMonitoringEngine';

interface CloudMonitoringConsoleProps {
  labId: string;
  onClose?: () => void;
}

export function CloudMonitoringConsole({ labId, onClose }: CloudMonitoringConsoleProps) {
  const [tab, setTab] = useState<'stream' | 'db' | 'alerts'>(
    labId === 'm9-lab-02' ? 'db' : labId === 'm9-lab-03' ? 'alerts' : 'stream'
  );
  const [running, setRunning] = useState(true);
  const [seq, setSeq] = useState(1);
  const [records, setRecords] = useState<CloudTelemetryRecord[]>(() => [
    generateTelemetrySample('node-01', 'temperature', 0, '/api/v1/telemetry', 26.2),
    generateTelemetrySample('node-01', 'humidity', 0, '/api/v1/telemetry', 54.0),
    generateTelemetrySample('node-01', 'light', 0, '/api/v1/telemetry', 410),
  ]);
  const [sensorFilter, setSensorFilter] = useState<'all' | CloudTelemetryRecord['sensorType']>('all');
  const [minVal, setMinVal] = useState('');
  const [rules] = useState<AlertRule[]>([
    { id: 'r-temp', deviceId: '*', metric: 'temperature', operator: '>', threshold: 31, severity: 'CRITICAL', channel: 'Dashboard', enabled: true },
  ]);
  const [alerts, setAlerts] = useState<TriggeredAlert[]>([]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeq((s) => {
        const next = s + 1;
        const tempSample = generateTelemetrySample('node-01', 'temperature', next, '/api/v1/telemetry');
        const humSample = generateTelemetrySample('node-01', 'humidity', next, '/api/v1/telemetry');
        setRecords((prev) => [tempSample, humSample, ...prev].slice(0, 40));
        const hits = evaluateAlertRules(tempSample, rules);
        if (hits.length) setAlerts((prev) => [...hits, ...prev].slice(0, 10));
        return next;
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [running, rules]);

  const filtered = useMemo(
    () =>
      queryTimeSeriesDb(records, {
        sensorType: sensorFilter,
        minVal: minVal === '' ? undefined : Number(minVal),
        limit: 20,
      }),
    [records, sensorFilter, minVal]
  );

  const temps = records.filter((r) => r.sensorType === 'temperature').slice(0, 12).reverse();

  const injectSpike = () => {
    const spike = generateTelemetrySample('node-01', 'temperature', seq + 1, '/api/v1/telemetry', 34.8);
    setRecords((prev) => [spike, ...prev].slice(0, 40));
    const hits = evaluateAlertRules(spike, rules);
    if (hits.length) setAlerts((prev) => [...hits, ...prev].slice(0, 10));
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-neutral-900" />
          <span className="text-xs font-bold text-neutral-900">Cloud Monitoring Console</span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600">{labId}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Close console">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-100 px-4 py-2 text-xs">
        {(
          [
            ['stream', 'Live Stream'],
            ['db', 'Time-Series DB'],
            ['alerts', `Alerts (${alerts.filter((a) => !a.acknowledged).length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-lg px-2.5 py-1 font-semibold ${tab === k ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={injectSpike} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900">
          <Plus className="h-3 w-3" /> Inject 34.8°C
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 text-xs">
        {tab === 'stream' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? 'Pause' : 'Resume'}
              </button>
              <span className="font-mono text-neutral-500">{records.length} ingested records</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3">
              <svg viewBox="0 0 320 80" className="h-24 w-full">
                <line x1="0" y1="22" x2="320" y2="22" stroke="#d97706" strokeWidth="1" strokeDasharray="4 3" />
                <polyline
                  fill="none"
                  stroke="#171717"
                  strokeWidth="2.2"
                  points={temps
                    .map((t, i) => `${(i / Math.max(1, temps.length - 1)) * 310 + 5},${74 - Math.max(0, Math.min(1, (t.value - 18) / 20)) * 66}`)
                    .join(' ')}
                />
              </svg>
              <div className="mt-1 flex justify-between text-[10px] text-neutral-500">
                <span>Threshold: 31°C (dashed)</span>
                <span>Latest: {temps[temps.length - 1]?.value ?? '--'} °C</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'db' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <select value={sensorFilter} onChange={(e) => setSensorFilter(e.target.value as typeof sensorFilter)} className="rounded-lg border border-neutral-300 px-2.5 py-1">
                <option value="all">All Metrics</option>
                <option value="temperature">Temperature</option>
                <option value="humidity">Humidity</option>
                <option value="light">Light</option>
              </select>
              <input value={minVal} onChange={(e) => setMinVal(e.target.value)} type="number" placeholder="Min value" className="w-24 rounded-lg border border-neutral-300 px-2.5 py-1" />
              <span className="ml-auto inline-flex items-center gap-1 text-neutral-500"><Database className="h-3.5 w-3.5" /> {filtered.length} rows</span>
            </div>
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="bg-neutral-50 text-neutral-500">
                <tr><th className="px-2 py-1">Time</th><th className="px-2 py-1">Metric</th><th className="px-2 py-1 text-right">Value</th></tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t border-neutral-100">
                    <td className="px-2 py-1">{r.timestamp}</td>
                    <td className="px-2 py-1">{r.sensorType}</td>
                    <td className="px-2 py-1 text-right font-bold">{r.value} {r.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'alerts' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-lg bg-neutral-50 px-3 py-2 text-[11px]">
              <Bell className="h-3.5 w-3.5" /> Active rule: <strong>temperature &gt; 31°C → CRITICAL</strong>
            </div>
            {alerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 p-4 text-center text-neutral-500">
                No alerts fired yet. Click &quot;Inject 34.8°C&quot; to trigger the threshold rule.
              </div>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${a.acknowledged ? 'border-neutral-200 bg-neutral-50' : 'border-amber-300 bg-amber-50'}`}>
                  <div className="flex items-center gap-2">
                    {a.acknowledged ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-700" />}
                    <span><strong>[{a.severity}]</strong> {a.message}</span>
                  </div>
                  {!a.acknowledged && (
                    <button type="button" onClick={() => setAlerts((p) => p.map((x) => (x.id === a.id ? { ...x, acknowledged: true, active: false } : x)))} className="rounded bg-neutral-900 px-2 py-1 text-[10px] font-semibold text-white">
                      Ack
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
