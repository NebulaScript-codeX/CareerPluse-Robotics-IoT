import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cloud,
  Database,
  LayoutDashboard,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  evaluateAlertRules,
  generateTelemetrySample,
  queryTimeSeriesDb,
  type AlertRule,
  type CloudTelemetryRecord,
  type TriggeredAlert,
} from '../../../platform/engine/cloudMonitoringEngine';

interface LabProps {
  onInteracted: () => void;
}

/* 1. Device Connectivity Lab (m9-l1) */
export function M9DeviceConnectivityLab({ onInteracted }: LabProps) {
  const [nodes, setNodes] = useState([
    { id: 'dht-01', name: 'DHT22 Climate', linked: true, value: '25.4 °C' },
    { id: 'lux-01', name: 'BH1750 Light', linked: true, value: '420 lx' },
    { id: 'mtr-01', name: 'PZEM Meter', linked: false, value: '1.2 kW' },
  ]);
  const [gatewayOnline, setGatewayOnline] = useState(true);
  const [buffered, setBuffered] = useState(0);
  const [delivered, setDelivered] = useState(14);
  const [log, setLog] = useState<string[]>([
    'Gateway GW-01 online · heartbeat 5s · cloud synced',
  ]);

  const linkedCount = nodes.filter((n) => n.linked).length;

  useEffect(() => {
    const id = window.setInterval(() => {
      if (linkedCount === 0) return;
      if (gatewayOnline) {
        setDelivered((d) => d + linkedCount);
      } else {
        setBuffered((b) => b + linkedCount);
      }
    }, 2000);
    return () => window.clearInterval(id);
  }, [gatewayOnline, linkedCount]);

  const toggleNode = (nodeId: string) => {
    onInteracted();
    setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, linked: !n.linked } : n)));
    setLog((prev) => [`Toggled uplink for ${nodeId}`, ...prev].slice(0, 6));
  };

  const toggleGateway = () => {
    onInteracted();
    setGatewayOnline((was) => {
      const next = !was;
      if (next && buffered > 0) {
        setDelivered((d) => d + buffered);
        setLog((prev) => [`RECONNECT: flushed ${buffered} buffered frames to Cloud Server`, ...prev].slice(0, 6));
        setBuffered(0);
      } else if (!next) {
        setLog((prev) => ['WAN DROP: gateway buffering frames locally in ring queue', ...prev].slice(0, 6));
      } else {
        setLog((prev) => ['Gateway reconnected · heartbeat OK', ...prev].slice(0, 6));
      }
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-3">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            Field Sensors ({linkedCount}/3 linked)
          </div>
          <div className="space-y-2">
            {nodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => toggleNode(n.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                  n.linked ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 bg-white opacity-60'
                }`}
              >
                <div>
                  <div className="font-semibold text-neutral-900">{n.name}</div>
                  <div className="text-[11px] text-neutral-500">{n.value}</div>
                </div>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${n.linked ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-500'}`}>
                  {n.linked ? 'LINKED' : 'OFFLINE'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center">
          <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-xl border ${gatewayOnline ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-amber-300 bg-amber-50 text-amber-700'}`}>
            {gatewayOnline ? <Wifi className="h-6 w-6" /> : <WifiOff className="h-6 w-6" />}
          </div>
          <div className="text-xs font-bold text-neutral-900">IoT Gateway GW-01</div>
          <div className="mt-0.5 text-[11px] text-neutral-500">
            {gatewayOnline ? 'Uplink Active · TLS 1.3' : `Buffering (${buffered} queued)`}
          </div>
          <button
            type="button"
            onClick={toggleGateway}
            className="mt-3 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            {gatewayOnline ? 'Simulate WAN Drop' : 'Reconnect Gateway'}
          </button>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            <Cloud className="h-3.5 w-3.5" /> Cloud Server
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-neutral-50 p-2">
              <div className="text-[10px] text-neutral-500">Ingested</div>
              <div className="font-mono text-lg font-bold text-neutral-900">{delivered}</div>
            </div>
            <div className="rounded-lg bg-neutral-50 p-2">
              <div className="text-[10px] text-neutral-500">Queued</div>
              <div className="font-mono text-lg font-bold text-amber-700">{buffered}</div>
            </div>
          </div>
          <div className="mt-2 text-[10px] text-neutral-500">
            Mode: store-and-forward ring buffer (preserves timestamps on replay).
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-200">
        {log.map((line, i) => (
          <div key={i} className={i === 0 ? 'text-amber-300' : 'text-neutral-400'}>
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. REST API Playground Lab (m9-l2) */
export function M9RestApiLab({ onInteracted }: LabProps) {
  const [method, setMethod] = useState<'POST' | 'GET' | 'PUT' | 'DELETE'>('POST');
  const [endpoint, setEndpoint] = useState('/api/v1/telemetry');
  const [apiKey, setApiKey] = useState('cp-live-demo-key');
  const [body, setBody] = useState('{"deviceId":"node-01","sensorType":"temperature","value":26.8,"unit":"°C"}');
  const [store, setStore] = useState<Array<Record<string, unknown>>>([
    { id: 'rec-1', deviceId: 'node-01', sensorType: 'temperature', value: 25.2, unit: '°C' },
  ]);
  const [response, setResponse] = useState<{ status: number; label: string; payload: string } | null>(null);

  const send = () => {
    onInteracted();
    if (!apiKey.trim()) {
      setResponse({ status: 401, label: 'Unauthorized', payload: JSON.stringify({ error: 'Missing X-API-Key header' }, null, 2) });
      return;
    }
    if (endpoint !== '/api/v1/telemetry') {
      setResponse({ status: 404, label: 'Not Found', payload: JSON.stringify({ error: `Unknown path ${endpoint}` }, null, 2) });
      return;
    }
    if (method === 'GET') {
      setResponse({ status: 200, label: 'OK', payload: JSON.stringify({ count: store.length, items: store }, null, 2) });
      return;
    }
    if (method === 'DELETE') {
      setStore([]);
      setResponse({ status: 200, label: 'OK', payload: JSON.stringify({ deleted: true, remaining: 0 }, null, 2) });
      return;
    }
    try {
      const parsed = JSON.parse(body);
      if (typeof parsed !== 'object' || !parsed || !parsed.deviceId) {
        setResponse({ status: 400, label: 'Bad Request', payload: JSON.stringify({ error: 'Schema requires deviceId field' }, null, 2) });
        return;
      }
      const rec = { id: `rec-${store.length + 1}`, ...parsed };
      if (method === 'POST') {
        setStore((prev) => [rec, ...prev].slice(0, 8));
        setResponse({ status: 201, label: 'Created', payload: JSON.stringify(rec, null, 2) });
      } else {
        setStore((prev) => (prev.length ? [rec, ...prev.slice(1)] : [rec]));
        setResponse({ status: 200, label: 'OK', payload: JSON.stringify({ updated: rec }, null, 2) });
      }
    } catch {
      setResponse({ status: 400, label: 'Bad Request', payload: JSON.stringify({ error: 'Malformed JSON body' }, null, 2) });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as typeof method)}
          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
        >
          <option value="POST">POST</option>
          <option value="GET">GET</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>
        <input
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          className="min-w-[200px] flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-mono text-xs"
        />
        <input
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="X-API-Key"
          className="w-40 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-mono text-xs"
        />
        <button
          type="button"
          onClick={send}
          className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
        >
          <Send className="h-3.5 w-3.5" /> Send
        </button>
      </div>

      {(method === 'POST' || method === 'PUT') && (
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3 font-mono text-xs text-neutral-900"
        />
      )}

      {response && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-950 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
            <span className={response.status < 300 ? 'text-emerald-400' : 'text-red-400'}>
              HTTP {response.status} {response.label}
            </span>
            <span className="text-neutral-400">Stored rows: {store.length}</span>
          </div>
          <pre className="max-h-40 overflow-auto font-mono text-[11px] text-neutral-200">{response.payload}</pre>
        </div>
      )}
    </div>
  );
}

/* 3. Real-Time Telemetry Pipeline Lab (m9-l3) */
export function M9RealtimeTelemetryLab({ onInteracted }: LabProps) {
  const [running, setRunning] = useState(true);
  const [intervalMs, setIntervalMs] = useState(1200);
  const [seq, setSeq] = useState(1);
  const [records, setRecords] = useState<CloudTelemetryRecord[]>(() => [
    generateTelemetrySample('gh-01', 'temperature', 0, '/api/v1/telemetry'),
    generateTelemetrySample('gh-01', 'humidity', 0, '/api/v1/telemetry'),
  ]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeq((s) => {
        const next = s + 1;
        setRecords((prev) => [
          generateTelemetrySample('gh-01', 'temperature', next, '/api/v1/telemetry'),
          generateTelemetrySample('gh-01', 'humidity', next, '/api/v1/telemetry'),
          ...prev,
        ].slice(0, 20));
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [running, intervalMs]);

  const temps = records.filter((r) => r.sensorType === 'temperature').slice(0, 10).reverse();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onInteracted();
              setRunning((r) => !r);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause Stream' : 'Resume Stream'}
          </button>
          <button
            type="button"
            onClick={() => {
              onInteracted();
              setRecords((prev) => [
                generateTelemetrySample('gh-01', 'temperature', seq + 1, '/api/v1/telemetry', 34.8),
                ...prev,
              ].slice(0, 20));
            }}
            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900"
          >
            Inject 34.8°C Spike
          </button>
        </div>
        <select
          value={intervalMs}
          onChange={(e) => {
            onInteracted();
            setIntervalMs(Number(e.target.value));
          }}
          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value={2000}>Sample every 2.0s</option>
          <option value={1200}>Sample every 1.2s</option>
          <option value={500}>Sample every 0.5s</option>
        </select>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-neutral-600">
          <span className="inline-flex items-center gap-1"><Activity className="h-3.5 w-3.5" /> Live Temperature Trend</span>
          <span className="font-mono">{temps[temps.length - 1]?.value ?? '--'} °C</span>
        </div>
        <svg viewBox="0 0 320 76" className="h-20 w-full">
          <line x1="0" y1="68" x2="320" y2="68" stroke="#e5e5e5" strokeWidth="1" />
          <polyline
            fill="none"
            stroke="#171717"
            strokeWidth="2.2"
            points={temps
              .map((t, idx) => {
                const x = (idx / Math.max(1, temps.length - 1)) * 310 + 5;
                const y = 66 - Math.max(0, Math.min(1, (t.value - 18) / 20)) * 58;
                return `${x},${y}`;
              })
              .join(' ')}
          />
        </svg>
      </div>

      <div className="max-h-36 overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 text-[11px]">
        <table className="w-full text-left font-mono">
          <thead className="bg-neutral-100 text-neutral-500">
            <tr>
              <th className="px-2 py-1">Time</th>
              <th className="px-2 py-1">Device</th>
              <th className="px-2 py-1">Metric</th>
              <th className="px-2 py-1 text-right">Value</th>
            </tr>
          </thead>
          <tbody>
            {records.slice(0, 6).map((r) => (
              <tr key={r.id} className="border-t border-neutral-200">
                <td className="px-2 py-1">{r.timestamp}</td>
                <td className="px-2 py-1">{r.deviceId}</td>
                <td className="px-2 py-1">{r.sensorType}</td>
                <td className="px-2 py-1 text-right font-semibold">{r.value} {r.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* 4. Cloud Database Explorer Lab (m9-l4) */
export function M9CloudDatabaseLab({ onInteracted }: LabProps) {
  const [seed] = useState<CloudTelemetryRecord[]>(() => [
    generateTelemetrySample('gh-01', 'temperature', 1, '/api/v1/telemetry', 23.4),
    generateTelemetrySample('gh-01', 'temperature', 2, '/api/v1/telemetry', 31.8),
    generateTelemetrySample('gh-02', 'humidity', 3, '/api/v1/telemetry', 64.2),
    generateTelemetrySample('gh-02', 'light', 4, '/api/v1/telemetry', 610),
    generateTelemetrySample('gh-01', 'light', 5, '/api/v1/telemetry', 145),
    generateTelemetrySample('gh-02', 'temperature', 6, '/api/v1/telemetry', 28.9),
  ]);
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [sensorFilter, setSensorFilter] = useState<'all' | CloudTelemetryRecord['sensorType']>('all');
  const [minVal, setMinVal] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const rows = useMemo(
    () =>
      queryTimeSeriesDb(seed, {
        deviceId: deviceFilter,
        sensorType: sensorFilter,
        minVal: minVal === '' ? undefined : Number(minVal),
        sortDir,
      }),
    [seed, deviceFilter, sensorFilter, minVal, sortDir]
  );

  const avg = rows.length ? (rows.reduce((s, r) => s + r.value, 0) / rows.length).toFixed(1) : '--';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={deviceFilter}
          onChange={(e) => { onInteracted(); setDeviceFilter(e.target.value); }}
          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="all">All Devices</option>
          <option value="gh-01">gh-01</option>
          <option value="gh-02">gh-02</option>
        </select>
        <select
          value={sensorFilter}
          onChange={(e) => { onInteracted(); setSensorFilter(e.target.value as typeof sensorFilter); }}
          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="all">All Metrics</option>
          <option value="temperature">Temperature</option>
          <option value="humidity">Humidity</option>
          <option value="light">Light</option>
        </select>
        <input
          value={minVal}
          onChange={(e) => { onInteracted(); setMinVal(e.target.value); }}
          placeholder="Min value"
          type="number"
          className="w-24 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
        />
        <button
          type="button"
          onClick={() => { onInteracted(); setSortDir((d) => (d === 'desc' ? 'asc' : 'desc')); }}
          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
        >
          Sort: {sortDir.toUpperCase()}
        </button>
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-neutral-600">
          <Database className="h-3.5 w-3.5" /> {rows.length} rows · avg {avg}
        </span>
      </div>

      <div className="overflow-auto rounded-xl border border-neutral-200 bg-white text-xs">
        <table className="w-full text-left font-mono">
          <thead className="bg-neutral-50 text-[11px] text-neutral-500">
            <tr>
              <th className="px-3 py-1.5">Device</th>
              <th className="px-3 py-1.5">Metric</th>
              <th className="px-3 py-1.5 text-right">Value</th>
              <th className="px-3 py-1.5">Endpoint</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-neutral-100">
                <td className="px-3 py-1.5 font-semibold">{r.deviceId}</td>
                <td className="px-3 py-1.5">{r.sensorType}</td>
                <td className="px-3 py-1.5 text-right">{r.value} {r.unit}</td>
                <td className="px-3 py-1.5 text-neutral-500">{r.endpoint}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* 5. Live Dashboard Builder Lab (m9-l5) */
export function M9LiveDashboardsLab({ onInteracted }: LabProps) {
  const [widgets, setWidgets] = useState({ kpi: true, trend: true, lightGauge: true, healthTable: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1500);
    return () => window.clearInterval(id);
  }, []);

  const temp = (24.5 + Math.sin(tick * 0.5) * 2.8).toFixed(1);
  const hum = Math.round(52 + Math.cos(tick * 0.4) * 9);
  const lux = Math.round(450 + Math.sin(tick * 0.35) * 160);

  const toggle = (k: keyof typeof widgets) => {
    onInteracted();
    setWidgets((w) => ({ ...w, [k]: !w[k] }));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-600">
          <LayoutDashboard className="h-3.5 w-3.5" /> Widgets:
        </span>
        {(
          [
            ['kpi', 'KPI Cards'],
            ['trend', 'Trend Chart'],
            ['lightGauge', 'Light Gauge'],
            ['healthTable', 'Device Health'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => toggle(k)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              widgets[k] ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {widgets.kpi && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Climate KPIs</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-neutral-50 p-2"><div className="text-[10px] text-neutral-500">Temp</div><div className="font-mono text-xl font-bold">{temp}°C</div></div>
              <div className="rounded-lg bg-neutral-50 p-2"><div className="text-[10px] text-neutral-500">Humidity</div><div className="font-mono text-xl font-bold">{hum}%</div></div>
            </div>
          </div>
        )}
        {widgets.lightGauge && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Ambient Illuminance</div>
            <div className="mt-2 font-mono text-xl font-bold text-neutral-900">{lux} lx</div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${Math.min(100, (lux / 800) * 100)}%` }} />
            </div>
          </div>
        )}
        {widgets.trend && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3">
            <div className="text-[10px] font-semibold uppercase text-neutral-500">Telemetry Sparkline</div>
            <svg viewBox="0 0 240 50" className="mt-2 h-14 w-full">
              <polyline
                fill="none"
                stroke="#171717"
                strokeWidth="2"
                points={Array.from({ length: 12 }, (_, i) => `${i * 21 + 4},${26 + Math.sin((tick + i) * 0.5) * 16}`).join(' ')}
              />
            </svg>
          </div>
        )}
        {widgets.healthTable && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3 text-xs">
            <div className="mb-1 text-[10px] font-semibold uppercase text-neutral-500">Connected Fleet</div>
            <div className="flex items-center justify-between py-1"><span>gh-01 (ESP32)</span><span className="font-semibold text-emerald-700">ONLINE</span></div>
            <div className="flex items-center justify-between border-t border-neutral-100 py-1"><span>gh-02 (ESP32)</span><span className="font-semibold text-emerald-700">ONLINE</span></div>
          </div>
        )}
      </div>
    </div>
  );
}

/* 6. Automated Notifications Lab (m9-l6) */
export function M9AutoNotificationsLab({ onInteracted }: LabProps) {
  const [threshold, setThreshold] = useState(31);
  const [severity, setSeverity] = useState<AlertRule['severity']>('CRITICAL');
  const [alerts, setAlerts] = useState<TriggeredAlert[]>([]);

  const rules: AlertRule[] = [
    { id: 'r1', deviceId: '*', metric: 'temperature', operator: '>', threshold, severity, channel: 'Dashboard', enabled: true },
  ];

  const injectReading = (val: number) => {
    onInteracted();
    const sample = generateTelemetrySample('gh-01', 'temperature', 1, '/api/v1/telemetry', val);
    const hits = evaluateAlertRules(sample, rules);
    if (hits.length) setAlerts((prev) => [...hits, ...prev].slice(0, 6));
  };

  const ack = (id: string) => {
    onInteracted();
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true, active: false } : a)));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs">
        <Bell className="h-4 w-4 text-neutral-700" />
        <span className="font-semibold">Rule:</span>
        <span>IF temperature &gt;</span>
        <input
          type="number"
          value={threshold}
          onChange={(e) => { onInteracted(); setThreshold(Number(e.target.value)); }}
          className="w-16 rounded border border-neutral-300 bg-white px-2 py-1 font-mono"
        />
        <span>°C THEN</span>
        <select
          value={severity}
          onChange={(e) => { onInteracted(); setSeverity(e.target.value as AlertRule['severity']); }}
          className="rounded border border-neutral-300 bg-white px-2 py-1 font-semibold"
        >
          <option value="INFO">INFO</option>
          <option value="WARNING">WARNING</option>
          <option value="CRITICAL">CRITICAL</option>
        </select>
        <div className="ml-auto flex gap-1.5">
          <button type="button" onClick={() => injectReading(26)} className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 font-semibold">
            Test 26°C
          </button>
          <button type="button" onClick={() => injectReading(35.2)} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1 font-semibold text-white">
            <Plus className="h-3 w-3" /> Inject 35.2°C
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {alerts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-500">
            No triggered alerts yet. Inject a reading above {threshold}°C to fire your rule.
          </div>
        ) : (
          alerts.map((a) => (
            <div key={a.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${a.acknowledged ? 'border-neutral-200 bg-neutral-50 text-neutral-500' : 'border-amber-300 bg-amber-50 text-neutral-900'}`}>
              <div className="flex items-center gap-2">
                {a.acknowledged ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-700" />}
                <div>
                  <span className="font-bold">[{a.severity}]</span> {a.message}
                  <span className="ml-2 text-[10px] text-neutral-500">{a.timestamp}</span>
                </div>
              </div>
              {!a.acknowledged && (
                <button type="button" onClick={() => ack(a.id)} className="inline-flex items-center gap-1 rounded bg-neutral-900 px-2 py-1 text-[10px] font-semibold text-white">
                  <RefreshCw className="h-3 w-3" /> Ack
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
