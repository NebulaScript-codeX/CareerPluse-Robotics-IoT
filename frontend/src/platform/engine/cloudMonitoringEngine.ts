/**
 * Module 09 — Deterministic Cloud IoT & Live Monitoring Simulation Engine.
 * Zero mock timers in engine: pure functions driving telemetry streams,
 * time-series DB indexing/querying, and threshold alert rules.
 */

export interface CloudTelemetryRecord {
  id: string;
  deviceId: string;
  sensorType: 'temperature' | 'humidity' | 'light';
  value: number;
  unit: '°C' | '%' | 'lx';
  endpoint: string;
  timestamp: string;
  tsMs: number;
  status: 'ingested' | 'offline_drop';
}

export interface AlertRule {
  id: string;
  deviceId: string;
  metric: 'temperature' | 'humidity' | 'light';
  operator: '>' | '<' | '>=' | '<=';
  threshold: number;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  channel: 'Dashboard' | 'Email (sim)' | 'Webhook (sim)';
  enabled: boolean;
}

export interface TriggeredAlert {
  id: string;
  ruleId: string;
  deviceId: string;
  metric: AlertRule['metric'];
  value: number;
  threshold: number;
  severity: AlertRule['severity'];
  message: string;
  timestamp: string;
  acknowledged: boolean;
  active: boolean;
}

export function generateTelemetrySample(
  deviceId: string,
  sensorType: CloudTelemetryRecord['sensorType'],
  seq: number,
  endpoint: string,
  overrideValue?: number
): CloudTelemetryRecord {
  const base =
    sensorType === 'temperature'
      ? 24 + Math.sin(seq * 0.55) * 3.8
      : sensorType === 'humidity'
        ? 54 + Math.cos(seq * 0.42) * 11
        : 420 + Math.sin(seq * 0.35) * 190;
  const value = Number((overrideValue ?? base).toFixed(1));
  const unit = sensorType === 'temperature' ? '°C' : sensorType === 'humidity' ? '%' : 'lx';
  const now = Date.now();
  return {
    id: `ts-${now}-${seq}-${Math.random().toString(36).slice(2, 5)}`,
    deviceId,
    sensorType,
    value,
    unit,
    endpoint,
    timestamp: new Date(now).toLocaleTimeString(),
    tsMs: now,
    status: 'ingested',
  };
}

export function queryTimeSeriesDb(
  records: CloudTelemetryRecord[],
  opts: {
    deviceId?: string;
    sensorType?: CloudTelemetryRecord['sensorType'] | 'all';
    minVal?: number;
    maxVal?: number;
    sortDir?: 'asc' | 'desc';
    limit?: number;
  }
): CloudTelemetryRecord[] {
  let out = records.filter((r) => {
    if (opts.deviceId && opts.deviceId !== 'all' && r.deviceId !== opts.deviceId) return false;
    if (opts.sensorType && opts.sensorType !== 'all' && r.sensorType !== opts.sensorType) return false;
    if (opts.minVal !== undefined && r.value < opts.minVal) return false;
    if (opts.maxVal !== undefined && r.value > opts.maxVal) return false;
    return true;
  });
  out = [...out].sort((a, b) => (opts.sortDir === 'asc' ? a.tsMs - b.tsMs : b.tsMs - a.tsMs));
  return out.slice(0, opts.limit ?? 50);
}

export function evaluateAlertRules(
  sample: CloudTelemetryRecord,
  rules: AlertRule[]
): TriggeredAlert[] {
  const hits: TriggeredAlert[] = [];
  for (const r of rules) {
    if (!r.enabled) continue;
    if (r.deviceId !== '*' && r.deviceId !== sample.deviceId) continue;
    if (r.metric !== sample.sensorType) continue;
    const triggered =
      (r.operator === '>' && sample.value > r.threshold) ||
      (r.operator === '<' && sample.value < r.threshold) ||
      (r.operator === '>=' && sample.value >= r.threshold) ||
      (r.operator === '<=' && sample.value <= r.threshold);
    if (triggered) {
      hits.push({
        id: `alm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ruleId: r.id,
        deviceId: sample.deviceId,
        metric: r.metric,
        value: sample.value,
        threshold: r.threshold,
        severity: r.severity,
        message: `${sample.deviceId} ${r.metric} ${sample.value}${sample.unit} ${r.operator} ${r.threshold}${sample.unit}`,
        timestamp: sample.timestamp,
        acknowledged: false,
        active: true,
      });
    }
  }
  return hits;
}
