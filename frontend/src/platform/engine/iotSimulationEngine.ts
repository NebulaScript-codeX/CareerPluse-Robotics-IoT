/**
 * Shared Deterministic IoT Architecture & Network Protocol Simulation Engine.
 *
 * All simulation calculations are transparent, deterministic, and clearly scoped
 * as educational local simulations (not live cloud provisioning or real RF prediction).
 */

export type IotLayerId = 'perception' | 'network' | 'processing' | 'application';

export type IotDeviceCategory =
  | 'mcu'
  | 'sensor'
  | 'actuator'
  | 'gateway'
  | 'router'
  | 'server'
  | 'wearable';

export interface VirtualIotDevice {
  id: string;
  name: string;
  category: IotDeviceCategory;
  model: string;
  protocol: 'wifi' | 'ble' | 'mqtt' | 'http' | 'zigbee' | 'lorawan' | 'ethernet';
  location: string;
  firmware: string;
  status: 'registered' | 'active' | 'deactivated' | 'offline';
  registeredAt: string;
  lastSeenAt: string;
  ipAddress: string;
  metadata: Record<string, string>;
  batteryPct?: number;
}

export interface TelemetryPacket {
  id: string;
  seq: number;
  deviceId: string;
  deviceName: string;
  topic: string;
  timestamp: string;
  payload: Record<string, unknown>;
  sizeBytes: number;
  valid: boolean;
  validationErrors: string[];
  duplicate: boolean;
  status: 'queued' | 'delivered' | 'dropped' | 'failed';
  routePath: string[];
  latencyMs: number;
}

// ---------------------------------------------------------------------------
// 1. Device Identity & Local Virtual Device Registry
// ---------------------------------------------------------------------------

export function generateIpFromId(id: string, subnet = '192.168.1'): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 210;
  }
  return `${subnet}.${20 + hash}`;
}

export function validateDeviceRegistration(
  existing: VirtualIotDevice[],
  candidate: { id: string; name: string; model: string; location: string }
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const trimmedId = candidate.id.trim();
  if (!trimmedId) errors.push('Device ID is required.');
  else if (!/^[a-zA-Z0-9_-]{3,32}$/.test(trimmedId)) {
    errors.push('Device ID must be 3–32 characters (letters, numbers, hyphen, underscore).');
  } else if (existing.some((d) => d.id.toLowerCase() === trimmedId.toLowerCase())) {
    errors.push(`Device ID "${trimmedId}" is already registered.`);
  }
  if (!candidate.name.trim()) errors.push('Device name is required.');
  if (!candidate.model.trim()) errors.push('Hardware model is required.');
  if (!candidate.location.trim()) errors.push('Deployment location is required.');
  return { ok: errors.length === 0, errors };
}

export function registerVirtualDevice(
  existing: VirtualIotDevice[],
  input: Omit<VirtualIotDevice, 'registeredAt' | 'lastSeenAt' | 'ipAddress' | 'status'>
): { ok: boolean; errors: string[]; device?: VirtualIotDevice; list: VirtualIotDevice[] } {
  const check = validateDeviceRegistration(existing, input);
  if (!check.ok) return { ok: false, errors: check.errors, list: existing };
  const now = new Date().toISOString();
  const device: VirtualIotDevice = {
    ...input,
    id: input.id.trim(),
    name: input.name.trim(),
    status: 'active',
    registeredAt: now,
    lastSeenAt: now,
    ipAddress: generateIpFromId(input.id.trim()),
  };
  return { ok: true, errors: [], device, list: [device, ...existing] };
}

// ---------------------------------------------------------------------------
// 2. Edge vs Cloud Architecture Simulation (Transparent Formulas)
// ---------------------------------------------------------------------------

export interface EdgeCloudParams {
  mode: 'edge' | 'cloud';
  sensorCount: number;
  intervalSec: number;
  payloadBytes: number;
  networkLatencyMs: number;
  online: boolean;
  edgeFilterRatio: number; // 0..0.95 fraction dropped/aggregated locally in edge mode
}

export interface EdgeCloudMetrics {
  rawMessagesPerMin: number;
  transmittedMessagesPerMin: number;
  rawBandwidthKbps: number;
  cloudBandwidthKbps: number;
  processingTimeMs: number;
  totalDecisionLatencyMs: number;
  dailyStorageMb: number;
  canActLocally: boolean;
  assumptions: string[];
}

export function computeEdgeCloudMetrics(p: EdgeCloudParams): EdgeCloudMetrics {
  const safeInterval = Math.max(0.5, p.intervalSec);
  const rawMsgsPerMin = (60 / safeInterval) * Math.max(1, p.sensorCount);
  const rawBytesPerMin = rawMsgsPerMin * (p.payloadBytes + 42); // +42B framing/header overhead estimate
  const keepRatio = p.mode === 'edge' ? Math.max(0.05, 1 - p.edgeFilterRatio) : 1;
  const txMsgsPerMin = rawMsgsPerMin * keepRatio;
  const txBytesPerMin = txMsgsPerMin * (p.payloadBytes + 42);

  // Local microcontroller/edge compute ~12ms; cloud round-trip includes 2x network latency + 18ms ingest
  const processingTimeMs = p.mode === 'edge' ? 12 + Math.round(p.sensorCount * 1.4) : 18 + Math.round(p.sensorCount * 0.9);
  const totalDecisionLatencyMs =
    p.mode === 'edge'
      ? processingTimeMs
      : p.online
        ? p.networkLatencyMs * 2 + processingTimeMs
        : Number.POSITIVE_INFINITY;

  const dailyStorageMb = (txBytesPerMin * 60 * 24) / (1024 * 1024);

  return {
    rawMessagesPerMin: Math.round(rawMsgsPerMin * 10) / 10,
    transmittedMessagesPerMin: Math.round(txMsgsPerMin * 10) / 10,
    rawBandwidthKbps: Math.round(((rawBytesPerMin * 8) / 60 / 1000) * 100) / 100,
    cloudBandwidthKbps: p.online ? Math.round(((txBytesPerMin * 8) / 60 / 1000) * 100) / 100 : 0,
    processingTimeMs,
    totalDecisionLatencyMs,
    dailyStorageMb: Math.round(dailyStorageMb * 100) / 100,
    canActLocally: p.mode === 'edge',
    assumptions: [
      '42-byte protocol header overhead per message (simplified TCP/MQTT framing).',
      'Cloud decision latency = 2 × one-way simulated latency + server ingest time.',
      `Edge filtering retains ${Math.round(keepRatio * 100)}% of packets for cloud sync.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// 3. Gateway Router & Deterministic Offline Buffering / Recovery
// ---------------------------------------------------------------------------

export interface GatewayState {
  gatewayId: string;
  online: boolean;
  bufferLimit: number;
  buffer: TelemetryPacket[];
  delivered: TelemetryPacket[];
  droppedCount: number;
  seq: number;
}

export function createGatewayState(gatewayId = 'gw-edge-01', bufferLimit = 12): GatewayState {
  return {
    gatewayId,
    online: true,
    bufferLimit,
    buffer: [],
    delivered: [],
    droppedCount: 0,
    seq: 1,
  };
}

export function routeTelemetryThroughGateway(
  gw: GatewayState,
  device: { id: string; name: string },
  topic: string,
  payload: Record<string, unknown>,
  latencyMs = 28
): { next: GatewayState; packet: TelemetryPacket } {
  const serialized = JSON.stringify(payload);
  const pkt: TelemetryPacket = {
    id: `pkt-${gw.seq}-${device.id}`,
    seq: gw.seq,
    deviceId: device.id,
    deviceName: device.name,
    topic,
    timestamp: new Date().toISOString(),
    payload,
    sizeBytes: serialized.length + 42,
    valid: true,
    validationErrors: [],
    duplicate: false,
    status: gw.online ? 'delivered' : 'queued',
    routePath: gw.online ? [device.id, gw.gatewayId, 'cloud-broker'] : [device.id, gw.gatewayId, 'local-buffer'],
    latencyMs: gw.online ? latencyMs : 0,
  };

  if (gw.online) {
    return {
      packet: pkt,
      next: {
        ...gw,
        seq: gw.seq + 1,
        delivered: [pkt, ...gw.delivered].slice(0, 60),
      },
    };
  }

  // Gateway offline -> buffer FIFO up to bufferLimit
  if (gw.buffer.length >= gw.bufferLimit) {
    const dropped = { ...pkt, status: 'dropped' as const };
    return {
      packet: dropped,
      next: {
        ...gw,
        seq: gw.seq + 1,
        droppedCount: gw.droppedCount + 1,
      },
    };
  }

  return {
    packet: pkt,
    next: {
      ...gw,
      seq: gw.seq + 1,
      buffer: [...gw.buffer, pkt],
    },
  };
}

export function flushGatewayBufferOnReconnect(
  gw: GatewayState,
  recoveryLatencyMs = 45
): { next: GatewayState; flushedCount: number } {
  const flushed: TelemetryPacket[] = gw.buffer.map((p, idx) => ({
    ...p,
    status: 'delivered',
    routePath: [p.deviceId, gw.gatewayId, 'recovery-flush', 'cloud-broker'],
    latencyMs: recoveryLatencyMs + idx * 8,
  }));
  return {
    flushedCount: flushed.length,
    next: {
      ...gw,
      online: true,
      buffer: [],
      delivered: [...flushed.reverse(), ...gw.delivered].slice(0, 60),
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Data Lifecycle Validation & Deduplication
// ---------------------------------------------------------------------------

export function validateTelemetryPayload(
  rawJson: string,
  seenIds: Set<string>
): {
  valid: boolean;
  duplicate: boolean;
  parsed: Record<string, unknown> | null;
  errors: string[];
  processed: Record<string, unknown> | null;
} {
  const errors: string[] = [];
  let parsed: Record<string, unknown>;
  try {
    const obj = JSON.parse(rawJson);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { valid: false, duplicate: false, parsed: null, errors: ['Payload must be a JSON object.'], processed: null };
    }
    parsed = obj as Record<string, unknown>;
  } catch (e) {
    return {
      valid: false,
      duplicate: false,
      parsed: null,
      errors: [`Invalid JSON syntax: ${e instanceof Error ? e.message : 'parse error'}`],
      processed: null,
    };
  }

  if (typeof parsed.deviceId !== 'string' || !parsed.deviceId.trim()) {
    errors.push('Missing string field "deviceId".');
  }
  if (typeof parsed.temperatureC === 'number') {
    if (parsed.temperatureC < -40 || parsed.temperatureC > 125) {
      errors.push(`temperatureC (${parsed.temperatureC}) outside sensor range -40..125°C.`);
    }
  } else if (parsed.temperatureC !== undefined) {
    errors.push('"temperatureC" must be a numeric value.');
  }
  if (typeof parsed.humidityPct === 'number') {
    if (parsed.humidityPct < 0 || parsed.humidityPct > 100) {
      errors.push(`humidityPct (${parsed.humidityPct}) outside range 0..100%.`);
    }
  }
  const msgId = typeof parsed.msgId === 'string' ? parsed.msgId : '';
  const duplicate = Boolean(msgId && seenIds.has(msgId));
  if (duplicate) errors.push(`Duplicate msgId "${msgId}" detected and suppressed.`);

  const processed =
    errors.length === 0
      ? {
          ...parsed,
          ingestedAt: new Date().toISOString(),
          quality: 'verified',
          ...(typeof parsed.temperatureC === 'number'
            ? { temperatureF: Math.round((parsed.temperatureC * 9) / 5 + 32) }
            : {}),
        }
      : null;

  return { valid: errors.length === 0, duplicate, parsed, errors, processed };
}

// ---------------------------------------------------------------------------
// 5. MQTT Topic Matching & Broker Routing (Deterministic Local Simulator)
// ---------------------------------------------------------------------------

export interface MqttMessage {
  id: string;
  topic: string;
  payload: string;
  qos: 0 | 1 | 2;
  retain: boolean;
  timestamp: string;
  publisherId: string;
  deliveredTo: string[];
  isLwt?: boolean;
}

export interface MqttSubscriber {
  id: string;
  name: string;
  filter: string;
  qos: 0 | 1 | 2;
  connected: boolean;
  receivedCount: number;
}

export function matchMqttTopic(filter: string, topic: string): boolean {
  const fParts = filter.split('/');
  const tParts = topic.split('/');
  for (let i = 0; i < fParts.length; i++) {
    const f = fParts[i];
    if (f === '#') return true;
    if (i >= tParts.length) return false;
    if (f !== '+' && f !== tParts[i]) return false;
  }
  return fParts.length === tParts.length;
}

export function computeQosHandshake(qos: 0 | 1 | 2): string[] {
  if (qos === 0) return ['PUBLISH (fire & forget)'];
  if (qos === 1) return ['PUBLISH', 'PUBACK (at least once)'];
  return ['PUBLISH', 'PUBREC', 'PUBREL', 'PUBCOMP (exactly once)'];
}

// ---------------------------------------------------------------------------
// 6. HTTP REST Request Simulator
// ---------------------------------------------------------------------------

export interface HttpSimResponse {
  status: number;
  statusText: string;
  latencyMs: number;
  headers: Record<string, string>;
  body: string;
}

export function executeSimulatedHttp(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  payloadText: string,
  store: Record<string, Record<string, unknown>>
): { response: HttpSimResponse; nextStore: Record<string, Record<string, unknown>> } {
  const cleanEp = endpoint.trim() || '/api/v1/telemetry';
  const nextStore = { ...store };
  const baseHeaders = {
    'Content-Type': 'application/json',
    'X-Simulator': 'CareerPluse-Local-HTTP',
  };

  if (!cleanEp.startsWith('/')) {
    return {
      nextStore,
      response: {
        status: 400,
        statusText: 'Bad Request',
        latencyMs: 14,
        headers: baseHeaders,
        body: JSON.stringify({ error: 'Endpoint path must start with "/".' }, null, 2),
      },
    };
  }

  if (method === 'GET') {
    const data = nextStore[cleanEp];
    if (!data) {
      const isCollection = /^\/api\/v1\/(telemetry|sensors|devices)\/?$/.test(cleanEp);
      if (isCollection) {
        return {
          nextStore,
          response: {
            status: 200,
            statusText: 'OK',
            latencyMs: 32,
            headers: baseHeaders,
            body: JSON.stringify({ endpoint: cleanEp, records: Object.values(nextStore), note: 'Simulated collection GET response' }, null, 2),
          },
        };
      }
      return {
        nextStore,
        response: {
          status: 404,
          statusText: 'Not Found',
          latencyMs: 24,
          headers: baseHeaders,
          body: JSON.stringify({ error: `Resource "${cleanEp}" not found in simulated store.` }, null, 2),
        },
      };
    }
    return {
      nextStore,
      response: {
        status: 200,
        statusText: 'OK',
        latencyMs: 26,
        headers: baseHeaders,
        body: JSON.stringify(data, null, 2),
      },
    };
  }

  if (method === 'DELETE') {
    const existed = Boolean(nextStore[cleanEp]);
    if (existed) delete nextStore[cleanEp];
    return {
      nextStore,
      response: {
        status: existed ? 200 : 404,
        statusText: existed ? 'OK' : 'Not Found',
        latencyMs: 22,
        headers: baseHeaders,
        body: JSON.stringify({ deleted: existed, endpoint: cleanEp }, null, 2),
      },
    };
  }

  // POST, PUT, PATCH require valid JSON object body
  try {
    const parsed = JSON.parse(payloadText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Body must be a JSON object.');
    }
    const existing = nextStore[cleanEp] ?? {};
    const merged = method === 'PATCH' ? { ...existing, ...parsed } : { ...parsed };
    nextStore[cleanEp] = { ...merged, _updatedAt: new Date().toISOString() };
    return {
      nextStore,
      response: {
        status: method === 'POST' ? 201 : 200,
        statusText: method === 'POST' ? 'Created' : 'OK',
        latencyMs: 41 + Math.round((payloadText.length / 80) * 6),
        headers: baseHeaders,
        body: JSON.stringify({ ok: true, endpoint: cleanEp, stored: nextStore[cleanEp] }, null, 2),
      },
    };
  } catch (e) {
    return {
      nextStore,
      response: {
        status: 400,
        statusText: 'Bad Request',
        latencyMs: 12,
        headers: baseHeaders,
        body: JSON.stringify({ error: `Invalid JSON body: ${e instanceof Error ? e.message : 'parse error'}` }, null, 2),
      },
    };
  }
}

// ---------------------------------------------------------------------------
// 7. Wi-Fi Link Attenuation Model (Simplified Educational Curve)
// ---------------------------------------------------------------------------

export function computeWifiLinkMetrics(rssiDbm: number, interferencePct: number, bandGhz: 2.4 | 5) {
  const effectiveRssi = rssiDbm - interferencePct * 0.25;
  const qualityPct = Math.max(0, Math.min(100, Math.round((effectiveRssi + 95) * 1.85)));
  const maxMbps = bandGhz === 5 ? 150 : 72;
  const throughputMbps = Math.round(maxMbps * (qualityPct / 100) * 10) / 10;
  const latencyMs = qualityPct > 5 ? Math.round(8 + ((100 - qualityPct) ** 1.45) * 0.35) : 999;
  const packetLossPct = qualityPct > 70 ? 0 : qualityPct > 45 ? Math.round((70 - qualityPct) * 0.6) : Math.min(95, Math.round(15 + (45 - qualityPct) * 1.8));
  return {
    effectiveRssiDbm: Math.round(effectiveRssi),
    qualityPct,
    throughputMbps,
    latencyMs,
    packetLossPct,
    connected: qualityPct > 12,
  };
}

// ---------------------------------------------------------------------------
// 8. Zigbee Self-Healing Mesh Router (BFS Shortest Path)
// ---------------------------------------------------------------------------

export interface ZigbeeNode {
  id: string;
  label: string;
  role: 'coordinator' | 'router' | 'end_device';
  online: boolean;
  neighbors: string[];
  x: number;
  y: number;
}

export function computeZigbeeRoute(nodes: ZigbeeNode[], sourceId: string): { path: string[]; reachable: boolean; hops: number } {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const start = byId.get(sourceId);
  if (!start || !start.online) return { path: [], reachable: false, hops: -1 };

  const queue: string[][] = [[sourceId]];
  const visited = new Set<string>([sourceId]);
  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = byId.get(path[path.length - 1]);
    if (!current || !current.online) continue;
    if (current.role === 'coordinator') {
      return { path, reachable: true, hops: path.length - 1 };
    }
    for (const nextId of current.neighbors) {
      if (visited.has(nextId)) continue;
      const nb = byId.get(nextId);
      if (!nb || !nb.online) continue;
      // End devices do not forward traffic for other nodes
      if (nb.role === 'end_device') continue;
      visited.add(nextId);
      queue.push([...path, nextId]);
    }
  }
  return { path: [], reachable: false, hops: -1 };
}

// ---------------------------------------------------------------------------
// 9. LoRaWAN Airtime & Duty-Cycle Estimator (Simplified Semtech-style Formula)
// ---------------------------------------------------------------------------

export function computeLoRaAirtimeMetrics(sf: 7 | 8 | 9 | 10 | 11 | 12, bwKhz: 125 | 250 | 500, payloadBytes: number) {
  const bwHz = bwKhz * 1000;
  const cr = 1; // 4/5 coding rate
  const preambleSymbols = 8;
  const tSymMs = ((2 ** sf) / bwHz) * 1000;
  const de = sf >= 11 && bwKhz === 125 ? 1 : 0; // Low Data Rate Optimization
  const payloadSymbNb =
    8 +
    Math.max(
      Math.ceil(((8 * payloadBytes - 4 * sf + 28 + 16) / (4 * (sf - 2 * de)))) * (cr + 4),
      0
    );
  const tPreambleMs = (preambleSymbols + 4.25) * tSymMs;
  const tPayloadMs = payloadSymbNb * tSymMs;
  const airtimeMs = Math.round((tPreambleMs + tPayloadMs) * 10) / 10;
  const dataRateBps = Math.round((sf * (4 / 5) * (bwHz / (2 ** sf))));
  // 1% regional duty-cycle minimum interval between uplinks
  const minIntervalSec = Math.round((airtimeMs / 1000) * 99 * 10) / 10;
  // Simplified educational range estimate (LOS vs urban assumptions)
  const approxRangeKm = Math.round((1.4 + (sf - 7) * 1.65) * (125 / bwKhz) ** 0.35 * 10) / 10;

  return {
    airtimeMs,
    dataRateBps,
    minIntervalSec,
    approxRangeKm,
    tSymMs: Math.round(tSymMs * 100) / 100,
    batteryScore: Math.max(18, Math.round(100 - (sf - 7) * 14 - (payloadBytes > 32 ? 12 : 0))),
  };
}

// ---------------------------------------------------------------------------
// 10. Protocol Comparison Dataset (Educational Reference Assumptions)
// ---------------------------------------------------------------------------

export interface ProtocolComparisonRow {
  protocol: string;
  rangeLabel: string;
  rangeKm: number;
  typicalLatencyMs: number;
  powerProfile: 'Very Low' | 'Low' | 'Medium' | 'High';
  dataRateLabel: string;
  topology: string;
  bestUse: string;
}

export const PROTOCOL_COMPARISON_MATRIX: ProtocolComparisonRow[] = [
  { protocol: 'Wi-Fi (802.11)', rangeLabel: '30–100 m', rangeKm: 0.08, typicalLatencyMs: 18, powerProfile: 'High', dataRateLabel: '10–150 Mbps', topology: 'Star', bestUse: 'Video, rich telemetry, mains-powered devices' },
  { protocol: 'BLE 5.x', rangeLabel: '10–40 m', rangeKm: 0.03, typicalLatencyMs: 15, powerProfile: 'Very Low', dataRateLabel: '1–2 Mbps', topology: 'Point-to-Point / Star', bestUse: 'Wearables, beacons, phone provisioning' },
  { protocol: 'MQTT (over TCP)', rangeLabel: 'Depends on link', rangeKm: 0.1, typicalLatencyMs: 28, powerProfile: 'Medium', dataRateLabel: 'Lightweight Pub/Sub', topology: 'Broker Star', bestUse: 'Reliable cloud telemetry & fan-out control' },
  { protocol: 'HTTP / REST', rangeLabel: 'Depends on link', rangeKm: 0.1, typicalLatencyMs: 65, powerProfile: 'High', dataRateLabel: 'Request / Response', topology: 'Client-Server', bestUse: 'Webhooks, config APIs, cloud integrations' },
  { protocol: 'WebSockets', rangeLabel: 'Depends on link', rangeKm: 0.1, typicalLatencyMs: 12, powerProfile: 'Medium', dataRateLabel: 'Full-Duplex Stream', topology: 'Persistent Socket', bestUse: 'Live dashboards & real-time remote control' },
  { protocol: 'Zigbee (802.15.4)', rangeLabel: '10–100 m / hop', rangeKm: 0.12, typicalLatencyMs: 32, powerProfile: 'Low', dataRateLabel: '250 kbps', topology: 'Self-Healing Mesh', bestUse: 'Smart lighting, building switches, home meshes' },
  { protocol: 'LoRaWAN', rangeLabel: '2–12 km', rangeKm: 8.0, typicalLatencyMs: 650, powerProfile: 'Very Low', dataRateLabel: '0.3–27 kbps', topology: 'Star-of-Stars', bestUse: 'Agriculture, metering, remote battery sensors' },
];
