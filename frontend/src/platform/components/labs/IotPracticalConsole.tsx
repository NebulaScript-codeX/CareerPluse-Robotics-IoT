import { useEffect, useMemo, useRef, useState } from 'react';
import type { SimulatedMqttEvent } from '../../types/platform';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  Database,
  Globe,
  HardDrive,
  Network,
  Play,
  Plus,
  Power,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  createGatewayState,
  executeSimulatedHttp,
  flushGatewayBufferOnReconnect,
  matchMqttTopic,
  PROTOCOL_COMPARISON_MATRIX,
  registerVirtualDevice,
  routeTelemetryThroughGateway,
  type GatewayState,
  type HttpSimResponse,
  type MqttMessage,
  type MqttSubscriber,
  type VirtualIotDevice,
  computeQosHandshake,
} from '../../engine/iotSimulationEngine';

export type IotConsoleMode =
  | 'registry'
  | 'gateway'
  | 'offline_recovery'
  | 'mqtt'
  | 'http'
  | 'compare';

export interface IotConsolePersistedState {
  devices?: VirtualIotDevice[];
  gateway?: GatewayState;
  mqttSubscribers?: MqttSubscriber[];
  mqttMessages?: MqttMessage[];
  mqttRetained?: Record<string, MqttMessage>;
  httpStore?: Record<string, Record<string, unknown>>;
  httpHistory?: Array<{ id: string; method: string; endpoint: string; status: number; latencyMs: number; time: string }>;
  selectedScenario?: string;
  connectionLog?: Array<{ id: string; time: string; actor: string; status: 'connected' | 'disconnected' | 'error' | 'info'; detail: string }>;
}

interface IotPracticalConsoleProps {
  labId: string;
  mode: IotConsoleMode;
  allowAllTabs?: boolean;
  initialState?: IotConsolePersistedState;
  onStateChange?: (state: IotConsolePersistedState) => void;
  onClose?: () => void;
  /** Live MQTT connect/subscribe/publish events emitted by running MCU firmware. */
  externalMqttEvents?: SimulatedMqttEvent[];
}

const DEFAULT_DEVICES: VirtualIotDevice[] = [
  {
    id: 'cp-esp32-01',
    name: 'Bay 1 Climate Node',
    model: 'esp32_devkit',
    category: 'mcu',
    location: 'Lab Bench A',
    firmware: '1.2.0',
    protocol: 'mqtt',
    status: 'active',
    registeredAt: '2026-12-26T09:00:00.000Z',
    lastSeenAt: '2026-12-26T09:05:00.000Z',
    ipAddress: '192.168.1.41',
    metadata: { zone: 'bay-1' },
  },
  {
    id: 'cp-gw-edge-01',
    name: 'DIN-Rail Edge Gateway',
    model: 'iot_gateway',
    category: 'gateway',
    location: 'Control Rack',
    firmware: '2.0.4',
    protocol: 'http',
    status: 'active',
    registeredAt: '2026-12-26T09:01:00.000Z',
    lastSeenAt: '2026-12-26T09:05:00.000Z',
    ipAddress: '192.168.1.10',
    metadata: { role: 'edge-buffer' },
  },
];

const DEFAULT_SUBSCRIBERS: MqttSubscriber[] = [
  { id: 'sub-temp', name: 'Climate Dashboard', filter: 'factory/+/temp', qos: 1, connected: true, receivedCount: 0 },
  { id: 'sub-audit', name: 'Audit Historian', filter: 'factory/#', qos: 0, connected: true, receivedCount: 0 },
  { id: 'sub-lwt', name: 'LWT Watchdog', filter: 'factory/node-01/status', qos: 2, connected: true, receivedCount: 0 },
];

const SCENARIOS = [
  {
    id: 'farm',
    title: 'Remote Farm Soil Monitoring',
    summary: '40 battery sensors over 4 km sending 12 B every 15 min.',
    recommended: 'LoRaWAN',
    why: 'Long multi-kilometer reach and ultra-low duty-cycled power outweigh high airtime latency.',
  },
  {
    id: 'home',
    title: 'Smart Home Lighting Mesh',
    summary: '25 mains-powered bulbs and switches across 3 floors.',
    recommended: 'Zigbee',
    why: 'Self-healing mesh extends indoor coverage automatically without burdening the Wi-Fi router.',
  },
  {
    id: 'factory',
    title: 'Factory Telemetry Fan-Out',
    summary: 'Hundreds of sensors streaming to dashboards, alerts, and logs.',
    recommended: 'MQTT',
    why: 'Wildcard topic subscriptions (`+`/`#`), QoS levels, and LWT decouple publishers from consumers cleanly.',
  },
  {
    id: 'teleop',
    title: 'Live Robotics Teleoperation',
    summary: 'Continuous bidirectional velocity commands and sensor streams.',
    recommended: 'WebSockets',
    why: 'Persistent full-duplex TCP avoids per-request HTTP header overhead and polling lag.',
  },
  {
    id: 'wearable',
    title: 'Battery Health Wearable',
    summary: 'Compact sensor pushing periodic heart-rate notifications to a phone.',
    recommended: 'BLE',
    why: 'GATT notifications eliminate polling overhead to preserve coin-cell battery life.',
  },
];

const PROTOCOL_BAR_DATA = [
  { name: 'BLE', rangeScore: 15, latencyMs: 15, powerScore: 92, rangeLabel: '10–30 m' },
  { name: 'Wi-Fi', rangeScore: 30, latencyMs: 18, powerScore: 25, rangeLabel: '30–100 m' },
  { name: 'Zigbee', rangeScore: 42, latencyMs: 32, powerScore: 84, rangeLabel: '100 m+ mesh' },
  { name: 'MQTT', rangeScore: 68, latencyMs: 25, powerScore: 62, rangeLabel: 'LAN/WAN' },
  { name: 'HTTP', rangeScore: 70, latencyMs: 65, powerScore: 35, rangeLabel: 'LAN/WAN' },
  { name: 'WS', rangeScore: 70, latencyMs: 20, powerScore: 45, rangeLabel: 'LAN/WAN' },
  { name: 'LoRaWAN', rangeScore: 100, latencyMs: 650, powerScore: 95, rangeLabel: '2–10+ km' },
];

export function resolveIotConsoleMode(labOrProjectId?: string): { mode: IotConsoleMode; allowAllTabs: boolean } | null {
  if (!labOrProjectId) return null;
  if (labOrProjectId === 'm7-lab-01') return { mode: 'registry', allowAllTabs: false };
  if (labOrProjectId === 'm7-lab-02') return { mode: 'gateway', allowAllTabs: false };
  if (labOrProjectId === 'm7-lab-03') return { mode: 'offline_recovery', allowAllTabs: false };
  if (labOrProjectId === 'm8-lab-01') return { mode: 'mqtt', allowAllTabs: false };
  if (labOrProjectId === 'm8-lab-02') return { mode: 'http', allowAllTabs: false };
  if (labOrProjectId === 'm8-lab-03') return { mode: 'compare', allowAllTabs: false };
  if (labOrProjectId === 'm7-project') return { mode: 'gateway', allowAllTabs: true };
  if (labOrProjectId === 'm8-project') return { mode: 'mqtt', allowAllTabs: true };
  return null;
}

export function IotPracticalConsole({
  labId,
  mode,
  allowAllTabs = false,
  initialState,
  onStateChange,
  onClose,
  externalMqttEvents,
}: IotPracticalConsoleProps) {
  const [activeTab, setActiveTab] = useState<IotConsoleMode>(mode);
  const seenExternalMqttIdsRef = useRef<Set<string>>(new Set());

  // Shared event log (Adafruit IO monitor style)
  const [connectionLog, setConnectionLog] = useState<NonNullable<IotConsolePersistedState['connectionLog']>>(
    initialState?.connectionLog ?? [
      { id: 'init-1', time: new Date().toLocaleTimeString(), actor: labId, status: 'info', detail: 'Local deterministic IoT simulator ready.' },
    ]
  );

  const pushLog = (actor: string, status: 'connected' | 'disconnected' | 'error' | 'info', detail: string) => {
    setConnectionLog((prev) =>
      [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, time: new Date().toLocaleTimeString(), actor, status, detail }, ...prev].slice(0, 30)
    );
  };

  // ── 1. Device Registry State (m7-lab-01) ──────────────────────────────────
  const [devices, setDevices] = useState<VirtualIotDevice[]>(initialState?.devices ?? DEFAULT_DEVICES);
  const [regId, setRegId] = useState('cp-soil-02');
  const [regName, setRegName] = useState('Greenhouse Soil Probe');
  const [regType, setRegType] = useState<'esp32_devkit' | 'dht22_sensor' | 'soil_moisture_sensor' | 'gas_mq2_sensor' | 'iot_gateway'>('soil_moisture_sensor');
  const [regCategory, setRegCategory] = useState<VirtualIotDevice['category']>('sensor');
  const [regLocation, setRegLocation] = useState('Zone B · Bed 3');
  const [regProtocol, setRegProtocol] = useState<VirtualIotDevice['protocol']>('mqtt');
  const [regFirmware, setRegFirmware] = useState('1.0.0');
  const [regError, setRegError] = useState<string | null>(null);

  const handleRegister = () => {
    const res = registerVirtualDevice(devices, {
      id: regId.trim(),
      name: regName.trim(),
      model: regType,
      category: regCategory,
      location: regLocation.trim() || 'Bench',
      firmware: regFirmware.trim() || '1.0.0',
      protocol: regProtocol,
      metadata: { source: labId },
    });
    if (!res.ok || !res.device) {
      const msg = res.errors.join(' ') || 'Device registration failed.';
      setRegError(msg);
      pushLog(regId.trim() || 'registry', 'error', msg);
      return;
    }
    setRegError(null);
    setDevices(res.list);
    pushLog(res.device.id, 'connected', `Registered ${res.device.model} (${res.device.protocol.toUpperCase()}) -> ${res.device.ipAddress}`);
  };

  const toggleDeviceStatus = (id: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextStatus: VirtualIotDevice['status'] = d.status === 'active' ? 'deactivated' : 'active';
        pushLog(id, nextStatus === 'active' ? 'connected' : 'disconnected', `Lifecycle changed -> ${nextStatus.toUpperCase()}`);
        return { ...d, status: nextStatus };
      })
    );
  };

  // ── 2 & 3. Gateway & Offline Buffer State (m7-lab-02, m7-lab-03) ──────────
  const [gateway, setGateway] = useState<GatewayState>(initialState?.gateway ?? createGatewayState('gw-edge-01', 8));
  const [sensorOnlineMap, setSensorOnlineMap] = useState<Record<string, boolean>>({
    'dht22-01': true,
    'soil-02': true,
    'gas-03': true,
  });
  const [txPulse, setTxPulse] = useState<string | null>(null);

  const sendFromSensor = (sensorId: string) => {
    if (!sensorOnlineMap[sensorId]) {
      pushLog(sensorId, 'error', `Transmission blocked: ${sensorId} is OFFLINE and cannot send telemetry.`);
      setTxPulse(`BLOCKED: ${sensorId} offline`);
      return;
    }
    const isTemp = sensorId.startsWith('dht');
    const isSoil = sensorId.startsWith('soil');
    const payload: Record<string, unknown> = isTemp
      ? { tempC: Number((22.5 + (gateway.seq % 8) * 0.4).toFixed(1)), humidityPct: 54 + (gateway.seq % 9) }
      : isSoil
        ? { moisturePct: 38 + (gateway.seq % 14) }
        : { ppm: 210 + (gateway.seq % 12) * 18 };
    const topic = isTemp ? 'greenhouse/climate/temp' : isSoil ? 'greenhouse/soil/moisture' : 'greenhouse/air/gas';
    const res = routeTelemetryThroughGateway(gateway, { id: sensorId, name: sensorId }, topic, payload);
    setGateway(res.next);
    if (res.packet.status === 'delivered') {
      setTxPulse(`FORWARDED ${res.packet.id}: ${sensorId} → gw-edge-01 → Cloud`);
      pushLog(sensorId, 'connected', `${res.packet.id} validated & forwarded to Cloud.`);
    } else if (res.packet.status === 'queued') {
      setTxPulse(`BUFFERED ${res.packet.id}: Uplink down — queued FIFO (${res.next.buffer.length}/${res.next.bufferLimit})`);
      pushLog(gateway.gatewayId, 'info', `${res.packet.id} queued locally (${res.next.buffer.length}/${res.next.bufferLimit}).`);
    } else {
      setTxPulse(`DROPPED ${res.packet.id}: Gateway FIFO buffer FULL!`);
      pushLog(gateway.gatewayId, 'error', `Overflow! ${res.packet.id} dropped (limit ${res.next.bufferLimit}).`);
    }
  };

  const toggleGatewayUplink = () => {
    setGateway((prev) => {
      const nextOnline = !prev.online;
      pushLog(prev.gatewayId, nextOnline ? 'connected' : 'disconnected', nextOnline ? 'WAN uplink RESTORED.' : 'WAN uplink LOST — entering store-and-forward mode.');
      return { ...prev, online: nextOnline };
    });
  };

  const handleFlushQueue = () => {
    const res = flushGatewayBufferOnReconnect(gateway);
    setGateway(res.next);
    if (res.flushedCount > 0) {
      pushLog(gateway.gatewayId, 'connected', `Recovered & flushed ${res.flushedCount} buffered packet(s) in FIFO order.`);
      setTxPulse(`FLUSHED ${res.flushedCount} queued packet(s) → Cloud OK`);
    } else {
      pushLog(gateway.gatewayId, 'info', 'Queue empty — no packets pending flush.');
    }
  };

  // ── 4. MQTT Pub/Sub Console (m8-lab-01) ───────────────────────────────────
  const [mqttTopic, setMqttTopic] = useState('factory/bay-1/temp');
  const [mqttPayload, setMqttPayload] = useState('{"tempC":24.6,"unit":"C","node":"esp32-01"}');
  const [mqttQos, setMqttQos] = useState<0 | 1 | 2>(1);
  const [mqttRetain, setMqttRetain] = useState(true);
  const [mqttPubConnected, setMqttPubConnected] = useState(true);
  const [mqttSubscribers, setMqttSubscribers] = useState<MqttSubscriber[]>(initialState?.mqttSubscribers ?? DEFAULT_SUBSCRIBERS);
  const [mqttMessages, setMqttMessages] = useState<MqttMessage[]>(initialState?.mqttMessages ?? []);
  const [mqttRetained, setMqttRetained] = useState<Record<string, MqttMessage>>(initialState?.mqttRetained ?? {});
  const [newSubFilter, setNewSubFilter] = useState('factory/bay-1/#');
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);

  const publishMqtt = (customTopic?: string, customPayload?: string, isLwt = false) => {
    const cleanTopic = (customTopic ?? mqttTopic).trim() || 'factory/bay-1/temp';
    const cleanPayload = customPayload ?? mqttPayload;
    const deliveredTo: string[] = [];
    setMqttSubscribers((prev) =>
      prev.map((s) => {
        if (s.connected && matchMqttTopic(s.filter, cleanTopic)) {
          deliveredTo.push(s.name);
          return { ...s, receivedCount: s.receivedCount + 1 };
        }
        return s;
      })
    );
    const msg: MqttMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      topic: cleanTopic,
      payload: cleanPayload,
      qos: mqttQos,
      retain: isLwt ? true : mqttRetain,
      timestamp: new Date().toLocaleTimeString(),
      publisherId: 'esp32-node-01',
      deliveredTo,
      isLwt,
    };
    setMqttMessages((prev) => [msg, ...prev].slice(0, 40));
    setSelectedMsgId(msg.id);
    if (msg.retain) {
      setMqttRetained((prev) => ({ ...prev, [cleanTopic]: msg }));
    }
    pushLog('mqtt-broker', isLwt ? 'error' : 'info', `${isLwt ? '[LWT] ' : ''}PUB ${cleanTopic} (QoS ${mqttQos}) → ${deliveredTo.length} active sub(s)`);
  };

  const toggleMqttPublisher = () => {
    if (mqttPubConnected) {
      setMqttPubConnected(false);
      publishMqtt('factory/node-01/status', '{"online":false,"reason":"LWT_unexpected_disconnect"}', true);
    } else {
      setMqttPubConnected(true);
      publishMqtt('factory/node-01/status', '{"online":true,"reconnected":true}', false);
    }
  };

  const toggleSubscriberConn = (id: string) => {
    setMqttSubscribers((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextConn = !s.connected;
        pushLog(s.name, nextConn ? 'connected' : 'disconnected', `${s.filter} ${nextConn ? 'reconnected' : 'disconnected (will miss new messages)'}`);
        return { ...s, connected: nextConn };
      })
    );
  };

  const addSubscriber = () => {
    const clean = newSubFilter.trim();
    if (!clean) return;
    const id = `sub-${Date.now().toString(36).slice(-4)}`;
    let retainedHits = 0;
    const hits: MqttMessage[] = [];
    Object.values(mqttRetained).forEach((rm) => {
      if (matchMqttTopic(clean, rm.topic)) {
        retainedHits += 1;
        hits.push({ ...rm, id: `${rm.id}-ret-${id}`, deliveredTo: [clean] });
      }
    });
    setMqttSubscribers((prev) => [...prev, { id, name: `Client ${prev.length + 1}`, filter: clean, qos: 1, connected: true, receivedCount: retainedHits }]);
    if (hits.length > 0) setMqttMessages((prev) => [...hits, ...prev].slice(0, 40));
    pushLog(clean, 'connected', `Subscribed${retainedHits ? ` (${retainedHits} retained delivered)` : ''}`);
    setNewSubFilter('');
  };

  const topicTree = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of mqttMessages) {
      counts.set(m.topic, (counts.get(m.topic) ?? 0) + 1);
    }
    for (const t of Object.keys(mqttRetained)) {
      if (!counts.has(t)) counts.set(t, 0);
    }
    return Array.from(counts.entries());
  }, [mqttMessages, mqttRetained]);

  const selectedMessage = useMemo(
    () => mqttMessages.find((m) => m.id === selectedMsgId) ?? mqttMessages[0] ?? null,
    [mqttMessages, selectedMsgId]
  );

  // Merge live MQTT events emitted by MCU firmware (Arduino/ESP32 PubSubClient or Serial frames, JS IoT)
  useEffect(() => {
    if (!externalMqttEvents || externalMqttEvents.length === 0) return;
    const fresh = externalMqttEvents.filter((ev) => !seenExternalMqttIdsRef.current.has(ev.id));
    if (fresh.length === 0) return;

    fresh.forEach((ev) => seenExternalMqttIdsRef.current.add(ev.id));

    const newMessages: MqttMessage[] = [];
    const retainedUpdates: Record<string, MqttMessage> = {};
    const newLogs: NonNullable<IotConsolePersistedState['connectionLog']> = [];
    const subHitCounts = new Map<string, number>();

    for (const ev of fresh) {
      if (ev.kind === 'connect') {
        newLogs.push({
          id: `fw-${ev.id}`,
          time: ev.time,
          actor: ev.clientId ?? 'mcu-firmware',
          status: 'connected',
          detail: `Firmware connected to ${ev.broker ?? 'local:1883'}`,
        });
      } else if (ev.kind === 'disconnect') {
        newLogs.push({
          id: `fw-${ev.id}`,
          time: ev.time,
          actor: ev.clientId ?? 'mcu-firmware',
          status: 'disconnected',
          detail: 'Firmware disconnected from MQTT broker',
        });
      } else if (ev.kind === 'subscribe' && ev.topic) {
        newLogs.push({
          id: `fw-${ev.id}`,
          time: ev.time,
          actor: 'mcu-firmware',
          status: 'info',
          detail: `SUB ${ev.topic}`,
        });
      } else if (ev.kind === 'publish' && ev.topic) {
        const deliveredTo: string[] = [];
        mqttSubscribers.forEach((s) => {
          if (s.connected && matchMqttTopic(s.filter, ev.topic!)) {
            deliveredTo.push(s.name);
            subHitCounts.set(s.id, (subHitCounts.get(s.id) ?? 0) + 1);
          }
        });
        const msg: MqttMessage = {
          id: `fw-${ev.id}`,
          topic: ev.topic,
          payload: ev.payload ?? '',
          qos: ev.qos ?? 0,
          retain: false,
          timestamp: ev.time,
          publisherId: ev.clientId ?? 'mcu-firmware',
          deliveredTo,
          isLwt: false,
        };
        newMessages.push(msg);
        retainedUpdates[ev.topic] = msg;
        newLogs.push({
          id: `fw-log-${ev.id}`,
          time: ev.time,
          actor: 'mcu-firmware',
          status: 'info',
          detail: `PUB ${ev.topic} [QoS${ev.qos ?? 0}] → ${deliveredTo.length} sub(s)`,
        });
      }
    }

    if (newMessages.length > 0) {
      setMqttMessages((prev) => [...newMessages.reverse(), ...prev].slice(0, 40));
      setMqttRetained((prev) => ({ ...prev, ...retainedUpdates }));
    }
    if (subHitCounts.size > 0) {
      setMqttSubscribers((prev) =>
        prev.map((s) => (subHitCounts.has(s.id) ? { ...s, receivedCount: s.receivedCount + (subHitCounts.get(s.id) ?? 0) } : s))
      );
    }
    if (newLogs.length > 0) {
      setConnectionLog((prev) => [...newLogs.reverse(), ...prev].slice(0, 30));
    }
  }, [externalMqttEvents, mqttSubscribers]);

  // ── 5. HTTP REST & WebSocket Console (m8-lab-02) ──────────────────────────
  const [httpSubMode, setHttpSubMode] = useState<'http' | 'ws'>('http');
  const [httpMethod, setHttpMethod] = useState<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('POST');
  const [httpEndpoint, setHttpEndpoint] = useState('/api/v1/telemetry/bay-1');
  const [httpHeaders, setHttpHeaders] = useState('Content-Type: application/json\nX-Device-ID: cp-esp32-01\nAuthorization: Bearer sim-demo-token');
  const [httpBody, setHttpBody] = useState('{"deviceId":"cp-esp32-01","tempC":24.8,"humidityPct":56}');
  const [httpStore, setHttpStore] = useState<Record<string, Record<string, unknown>>>(
    initialState?.httpStore ?? { '/api/v1/telemetry/bay-0': { deviceId: 'cp-esp32-00', tempC: 21.6, humidityPct: 48 } }
  );
  const [httpHistory, setHttpHistory] = useState<NonNullable<IotConsolePersistedState['httpHistory']>>(initialState?.httpHistory ?? []);
  const [httpResponse, setHttpResponse] = useState<HttpSimResponse | null>(null);
  const [wsOpen, setWsOpen] = useState(false);
  const [wsInput, setWsInput] = useState('{"cmd":"subscribe_stream","hz":1}');
  const [wsLog, setWsLog] = useState<Array<{ dir: 'out' | 'in' | 'sys'; text: string; time: string }>>([]);

  const sendHttpRequest = (override?: { method?: typeof httpMethod; endpoint?: string; body?: string }) => {
    const m = override?.method ?? httpMethod;
    const ep = override?.endpoint ?? httpEndpoint;
    const b = override?.body ?? httpBody;
    const res = executeSimulatedHttp(m, ep, b, httpStore);
    setHttpStore(res.nextStore);
    setHttpResponse(res.response);
    setHttpHistory((prev) =>
      [{ id: `${Date.now()}`, method: m, endpoint: ep, status: res.response.status, latencyMs: res.response.latencyMs, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 12)
    );
    pushLog('http-client', res.response.status >= 400 ? 'error' : 'connected', `${m} ${ep} → ${res.response.status} ${res.response.statusText} (${res.response.latencyMs} ms)`);
  };

  // ── 6. Protocol Comparison (m8-lab-03) ────────────────────────────────────
  const [selectedScenario, setSelectedScenario] = useState(initialState?.selectedScenario ?? 'farm');
  const activeScenario = SCENARIOS.find((s) => s.id === selectedScenario) ?? SCENARIOS[0];

  // Persist changes back to parent (debounced)
  useEffect(() => {
    if (!onStateChange) return;
    const t = window.setTimeout(() => {
      onStateChange({
        devices,
        gateway,
        mqttSubscribers,
        mqttMessages: mqttMessages.slice(0, 20),
        mqttRetained,
        httpStore,
        httpHistory,
        selectedScenario,
        connectionLog: connectionLog.slice(0, 20),
      });
    }, 600);
    return () => window.clearTimeout(t);
  }, [devices, gateway, mqttSubscribers, mqttMessages, mqttRetained, httpStore, httpHistory, selectedScenario, connectionLog, onStateChange]);

  const tabItems: Array<{ id: IotConsoleMode; label: string }> = allowAllTabs
    ? [
        { id: 'registry', label: 'Registry' },
        { id: 'gateway', label: 'Gateway' },
        { id: 'offline_recovery', label: 'Offline FIFO' },
        { id: 'mqtt', label: 'MQTT Broker' },
        { id: 'http', label: 'HTTP / WS' },
        { id: 'compare', label: 'Compare' },
      ]
    : [{ id: mode, label: mode.replace('_', ' ').toUpperCase() }];

  return (
    <div className="flex h-full flex-col bg-white text-[#141414]">
      {/* Console Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DCDCD6] bg-[#FAFAF8] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Network className="h-4 w-4 text-[#0284C7]" />
          <div>
            <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#5C5C58]">
              CareerPluse IoT Engineering Console · Deterministic Local Simulator
            </div>
            <div className="text-[13px] font-semibold text-[#141414]">
              {activeTab === 'registry' && 'Virtual Device Registry & Lifecycle'}
              {activeTab === 'gateway' && 'IoT Gateway Architecture & Multi-Hop Routing'}
              {activeTab === 'offline_recovery' && 'Store-and-Forward FIFO Buffer & Recovery'}
              {activeTab === 'mqtt' && 'MQTT Pub/Sub Broker · Topics Tree & Subscriptions'}
              {activeTab === 'http' && 'HTTP REST Inspector & Full-Duplex WebSockets'}
              {activeTab === 'compare' && 'Network Reach, Latency & Power Benchmark'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allowAllTabs && (
            <div className="flex flex-wrap gap-1">
              {tabItems.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`border px-2.5 py-1 font-mono text-[10px] font-semibold ${
                    activeTab === t.id ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:text-[#141414]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close IoT Console"
              className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
            >
              <X className="h-3.5 w-3.5" /> Close
            </button>
          )}
        </div>
      </div>

      {/* Console Body */}
      <div className="cp-scroll flex-1 overflow-y-auto p-4 space-y-4">
        {/* ═══ TAB 1: DEVICE REGISTRY ═══ */}
        {activeTab === 'registry' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5 border border-[#DCDCD6] bg-[#FAFAF8] p-3.5 space-y-2.5">
              <div className="font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">Register Virtual Device</div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Unique Device ID</span>
                  <input value={regId} onChange={(e) => setRegId(e.target.value)} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 font-mono text-[11px]" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Display Name</span>
                  <input value={regName} onChange={(e) => setRegName(e.target.value)} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Hardware Type</span>
                  <select value={regType} onChange={(e) => setRegType(e.target.value as typeof regType)} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]">
                    <option value="esp32_devkit">ESP32 DevKit</option>
                    <option value="dht22_sensor">DHT22 Sensor</option>
                    <option value="soil_moisture_sensor">Soil Moisture Sensor</option>
                    <option value="gas_mq2_sensor">MQ-2 Gas Sensor</option>
                    <option value="iot_gateway">IoT Gateway</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Category</span>
                  <select value={regCategory} onChange={(e) => setRegCategory(e.target.value as VirtualIotDevice['category'])} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]">
                    <option value="mcu">Controller (MCU)</option>
                    <option value="sensor">Sensor</option>
                    <option value="actuator">Actuator</option>
                    <option value="gateway">Gateway</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Protocol</span>
                  <select value={regProtocol} onChange={(e) => setRegProtocol(e.target.value as VirtualIotDevice['protocol'])} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]">
                    <option value="mqtt">MQTT</option>
                    <option value="http">HTTP</option>
                    <option value="wifi">Wi-Fi</option>
                    <option value="ble">BLE</option>
                    <option value="zigbee">Zigbee</option>
                    <option value="lorawan">LoRaWAN</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#5C5C58]">Firmware</span>
                  <input value={regFirmware} onChange={(e) => setRegFirmware(e.target.value)} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 font-mono text-[11px]" />
                </label>
              </div>
              <label className="block space-y-1 text-[11px]">
                <span className="text-[#5C5C58]">Location / Zone</span>
                <input value={regLocation} onChange={(e) => setRegLocation(e.target.value)} className="w-full border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]" />
              </label>
              {regError && (
                <div className="flex items-center gap-1.5 border border-[#F3C6C3] bg-[#FEF3F2] px-2.5 py-1.5 text-[11px] text-[#B42318]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {regError}
                </div>
              )}
              <button onClick={handleRegister} className="flex w-full items-center justify-center gap-1.5 bg-[#141414] px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]">
                <Plus className="h-3.5 w-3.5" /> Validate &amp; Register Device
              </button>
            </div>

            <div className="lg:col-span-7 border border-[#DCDCD6]">
              <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2 font-mono text-[10px] uppercase text-[#5C5C58]">
                <span>Registered Fleet ({devices.length})</span>
                <span>Enforces Unique IDs</span>
              </div>
              <div className="divide-y divide-[#EEEEEB]">
                {devices.map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[11px]">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#141414]">{d.id}</span>
                        <span className={`font-mono text-[9.5px] font-semibold uppercase ${d.status === 'active' ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                          {d.status}
                        </span>
                      </div>
                      <div className="text-[#5C5C58]">
                        {d.name} · {d.model} · {d.protocol.toUpperCase()} · fw {d.firmware} · <span className="font-mono text-[#0284C7]">{d.ipAddress}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleDeviceStatus(d.id)}
                        className="border border-[#DCDCD6] bg-white px-2 py-1 text-[10.5px] font-medium hover:bg-[#F2F2EE]"
                      >
                        {d.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => {
                          setDevices((prev) => prev.filter((x) => x.id !== d.id));
                          pushLog(d.id, 'disconnected', 'Device decommissioned from local registry.');
                        }}
                        aria-label={`Remove ${d.id}`}
                        className="border border-[#DCDCD6] p-1 text-[#8E8E88] hover:border-[#B42318] hover:text-[#B42318]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══ TAB 2 & 3: GATEWAY ROUTING & OFFLINE FIFO RECOVERY ═══ */}
        {(activeTab === 'gateway' || activeTab === 'offline_recovery') && (
          <div className="space-y-4">
            {/* Architecture Flow Diagram (inspired by Inside an IoT Gateway reference) */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-stretch">
              {/* Field Sensors */}
              <div className="lg:col-span-3 border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
                <div className="font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">1. Field Sensors</div>
                {(['dht22-01', 'soil-02', 'gas-03'] as const).map((sid) => {
                  const online = sensorOnlineMap[sid];
                  return (
                    <div key={sid} className="border border-[#DCDCD6] bg-white p-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono font-bold">{sid}</span>
                        <button
                          onClick={() => {
                            setSensorOnlineMap((p) => ({ ...p, [sid]: !p[sid] }));
                            pushLog(sid, !online ? 'connected' : 'disconnected', !online ? 'Sensor restored online.' : 'Sensor taken offline.');
                          }}
                          className={`font-mono text-[9.5px] font-semibold uppercase ${online ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}
                        >
                          {online ? 'ONLINE' : 'OFFLINE'}
                        </button>
                      </div>
                      <button
                        onClick={() => sendFromSensor(sid)}
                        className="flex w-full items-center justify-center gap-1 bg-[#141414] px-2 py-1 text-[10.5px] font-medium text-white hover:bg-[#2E2E2E]"
                      >
                        <Send className="h-3 w-3" /> Transmit Telemetry
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Inside the IoT Gateway */}
              <div className="lg:col-span-6 border-2 border-[#141414] bg-white p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#0284C7]" />
                    <span className="font-mono text-[11px] font-bold uppercase">2. Inside IoT Gateway ({gateway.gatewayId})</span>
                  </div>
                  <button
                    onClick={toggleGatewayUplink}
                    className={`flex items-center gap-1.5 border px-2.5 py-1 text-[10.5px] font-semibold ${
                      gateway.online ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                    }`}
                  >
                    {gateway.online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                    {gateway.online ? 'WAN Uplink ONLINE' : 'WAN Outage (Buffering)'}
                  </button>
                </div>

                {/* Internal Pipeline Stages */}
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] py-2">
                    <div className="font-bold text-[#141414]">Validate &amp; Sort</div>
                    <div className="text-[#5C5C58]">Schema + Bounds</div>
                  </div>
                  <div className="border border-[#C7A42E] bg-[#FBF7EB] py-2">
                    <div className="font-bold text-[#855B14]">Store (FIFO Queue)</div>
                    <div className="tabular-nums text-[#855B14]">{gateway.buffer.length} / {gateway.bufferLimit} slots</div>
                  </div>
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] py-2">
                    <div className="font-bold text-[#141414]">Encrypt &amp; Route</div>
                    <div className="text-[#5C5C58]">TLS Sim · Diagnostics</div>
                  </div>
                </div>

                {/* Visual FIFO Buffer Slots */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-medium text-[#5C5C58]">
                      <HardDrive className="h-3.5 w-3.5" /> Offline Buffer Queue
                    </span>
                    <button
                      onClick={handleFlushQueue}
                      disabled={!gateway.online || gateway.buffer.length === 0}
                      className="flex items-center gap-1 bg-[#0284C7] px-2.5 py-1 text-[10.5px] font-semibold text-white disabled:opacity-40"
                    >
                      <RefreshCw className="h-3 w-3" /> Flush FIFO ({gateway.buffer.length})
                    </button>
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {Array.from({ length: gateway.bufferLimit }).map((_, idx) => {
                      const pkt = gateway.buffer[idx];
                      return (
                        <div
                          key={idx}
                          title={pkt ? `${pkt.id} from ${pkt.deviceId}` : 'Empty buffer slot'}
                          className={`flex h-9 items-center justify-center border font-mono text-[9px] tabular-nums ${
                            pkt ? 'border-[#C7A42E] bg-[#FBF7EB] font-bold text-[#855B14]' : 'border-[#E5E5DF] bg-[#FAFAF8] text-[#B0B0A8]'
                          }`}
                        >
                          {pkt ? `#${pkt.seq}` : idx + 1}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {txPulse && (
                  <div className="border border-[#DCDCD6] bg-[#17191E] px-3 py-1.5 font-mono text-[11px] text-[#BAE6FD]">
                    &gt; {txPulse}
                  </div>
                )}
              </div>

              {/* Cloud Server Stats */}
              <div className="lg:col-span-3 border border-[#DCDCD6] bg-[#FAFAF8] p-3 flex flex-col justify-between space-y-2">
                <div className="font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">3. Cloud Endpoint</div>
                <div className="grid grid-cols-1 gap-2 font-mono tabular-nums">
                  <div className="border border-[#DCDCD6] bg-white p-2.5">
                    <div className="text-[9.5px] uppercase text-[#8E8E88]">Delivered</div>
                    <div className="text-[20px] font-bold text-[#1D6E48]">{gateway.delivered.length}</div>
                  </div>
                  <div className="border border-[#DCDCD6] bg-white p-2.5">
                    <div className="text-[9.5px] uppercase text-[#8E8E88]">Queued Offline</div>
                    <div className="text-[20px] font-bold text-[#855B14]">{gateway.buffer.length}</div>
                  </div>
                  <div className="border border-[#DCDCD6] bg-white p-2.5">
                    <div className="text-[9.5px] uppercase text-[#8E8E88]">Dropped Overflow</div>
                    <div className="text-[20px] font-bold text-[#B42318]">{gateway.droppedCount}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ TAB 4: MQTT BROKER CONSOLE (EMQX / HiveMQ / Explorer style) ═══ */}
        {activeTab === 'mqtt' && (
          <div className="space-y-3">
            {/* Publisher Bar */}
            <div className="grid grid-cols-1 gap-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 lg:grid-cols-12">
              <input value={mqttTopic} onChange={(e) => setMqttTopic(e.target.value)} className="lg:col-span-4 border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11px]" placeholder="Topic (e.g. factory/bay-1/temp)" />
              <select value={mqttQos} onChange={(e) => setMqttQos(Number(e.target.value) as 0 | 1 | 2)} className="lg:col-span-2 border border-[#DCDCD6] bg-white px-2 py-1.5 font-mono text-[11px]">
                <option value={0}>QoS 0 · At most once</option>
                <option value={1}>QoS 1 · At least once</option>
                <option value={2}>QoS 2 · Exactly once</option>
              </select>
              <label className="lg:col-span-1 flex items-center justify-center gap-1 border border-[#DCDCD6] bg-white px-2 text-[10.5px]">
                <input type="checkbox" checked={mqttRetain} onChange={(e) => setMqttRetain(e.target.checked)} />
                Retain
              </label>
              <button onClick={() => publishMqtt()} disabled={!mqttPubConnected} className="lg:col-span-2 flex items-center justify-center gap-1 bg-[#141414] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40">
                <Send className="h-3.5 w-3.5" /> Publish
              </button>
              <button onClick={toggleMqttPublisher} className={`lg:col-span-3 flex items-center justify-center gap-1 border px-2.5 py-1.5 text-[11px] font-semibold ${mqttPubConnected ? 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]' : 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'}`}>
                <Power className="h-3.5 w-3.5" />
                {mqttPubConnected ? 'Drop Pub (Trigger LWT)' : 'Reconnect Publisher'}
              </button>
              <textarea value={mqttPayload} onChange={(e) => setMqttPayload(e.target.value)} rows={2} className="lg:col-span-12 border border-[#DCDCD6] bg-[#17191E] px-3 py-1.5 font-mono text-[11px] text-[#E5E7EB]" />
              <div className="lg:col-span-12 font-mono text-[10px] text-[#5C5C58]">
                QoS {mqttQos} Handshake: <span className="text-[#0284C7]">{computeQosHandshake(mqttQos).join(' → ')}</span>
              </div>
            </div>

            {/* 3-Pane Broker Explorer */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              {/* EMQX-style Topic Tree */}
              <div className="lg:col-span-3 border border-[#DCDCD6]">
                <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  Topics Tree ({topicTree.length})
                </div>
                <div className="cp-scroll max-h-56 divide-y divide-[#EEEEEB] overflow-y-auto font-mono text-[10.5px]">
                  {topicTree.length === 0 ? (
                    <div className="p-4 text-center text-[#8E8E88]">Publish to build tree</div>
                  ) : (
                    topicTree.map(([t, count]) => (
                      <button key={t} onClick={() => setMqttTopic(t)} className="flex w-full items-center justify-between gap-1 px-2.5 py-1.5 text-left hover:bg-[#F6F6F4]">
                        <span className="truncate text-[#141414]">{t}</span>
                        <span className="flex items-center gap-1 shrink-0 text-[9px] text-[#8E8E88]">
                          {mqttRetained[t] && <span className="text-[#855B14] font-bold">RET</span>}
                          {count}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* HiveMQ-style Subscriptions */}
              <div className="lg:col-span-4 border border-[#DCDCD6] flex flex-col">
                <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  Topic Subscriptions (+ / #)
                </div>
                <div className="cp-scroll max-h-44 flex-1 divide-y divide-[#EEEEEB] overflow-y-auto">
                  {mqttSubscribers.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-2 px-2.5 py-2 text-[10.5px]">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#141414]">{s.name}</div>
                        <div className="truncate font-mono text-[#0284C7]">{s.filter}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono font-bold tabular-nums text-[#1D6E48]">{s.receivedCount}</span>
                        <button
                          onClick={() => toggleSubscriberConn(s.id)}
                          className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                            s.connected ? 'border-[#B6E2CA] text-[#1D6E48]' : 'border-[#F3C6C3] text-[#B42318]'
                          }`}
                        >
                          {s.connected ? 'ON' : 'OFF'}
                        </button>
                        <button onClick={() => setMqttSubscribers((p) => p.filter((x) => x.id !== s.id))} className="text-[#8E8E88] hover:text-[#B42318]">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1 border-t border-[#DCDCD6] p-1.5">
                  <input value={newSubFilter} onChange={(e) => setNewSubFilter(e.target.value)} placeholder="factory/+/temp" className="min-w-0 flex-1 border border-[#DCDCD6] px-2 py-1 font-mono text-[10.5px]" />
                  <button onClick={addSubscriber} className="bg-[#141414] px-2.5 py-1 text-[10.5px] font-semibold text-white">Sub</button>
                </div>
              </div>

              {/* ThingsBoard-style Messages + Inspector */}
              <div className="lg:col-span-5 border border-[#DCDCD6] flex flex-col">
                <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  <span>Messages ({mqttMessages.length})</span>
                  <button onClick={() => setMqttMessages([])} className="text-[#8E8E88] hover:text-[#141414]">Clear</button>
                </div>
                <div className="cp-scroll max-h-36 divide-y divide-[#EEEEEB] overflow-y-auto">
                  {mqttMessages.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-[#8E8E88]">No frames published yet.</div>
                  ) : (
                    mqttMessages.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setSelectedMsgId(m.id)}
                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left font-mono text-[10px] ${
                          m.isLwt ? 'bg-[#FEF3F2]' : selectedMessage?.id === m.id ? 'bg-[#F0FAFF]' : 'bg-white hover:bg-[#FAFAF8]'
                        }`}
                      >
                        <span className="truncate font-semibold text-[#141414]">{m.isLwt ? '[LWT] ' : ''}{m.topic}</span>
                        <span className="shrink-0 text-[#8E8E88]">Q{m.qos}{m.retain ? '·R' : ''} · {m.timestamp}</span>
                      </button>
                    ))
                  )}
                </div>
                {selectedMessage && (
                  <div className="border-t border-[#DCDCD6] bg-[#17191E] p-2.5 font-mono text-[10.5px] text-[#BAE6FD]">
                    <div className="mb-1 flex justify-between text-[9.5px] text-[#9CA3AF]">
                      <span>{selectedMessage.topic}</span>
                      <span>Delivered to {selectedMessage.deliveredTo.length} sub(s)</span>
                    </div>
                    <pre className="whitespace-pre-wrap break-all">{selectedMessage.payload}</pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ═══ TAB 5: HTTP REST & WEBSOCKETS ═══ */}
        {activeTab === 'http' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1">
                <button onClick={() => setHttpSubMode('http')} className={`border px-3 py-1 text-[11px] font-semibold ${httpSubMode === 'http' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#5C5C58]'}`}>
                  HTTP REST Client
                </button>
                <button onClick={() => setHttpSubMode('ws')} className={`border px-3 py-1 text-[11px] font-semibold ${httpSubMode === 'ws' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#5C5C58]'}`}>
                  WebSocket Duplex
                </button>
              </div>
              {httpSubMode === 'http' && (
                <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                  <button onClick={() => { setHttpMethod('POST'); setHttpEndpoint('/api/v1/telemetry/bay-1'); setHttpBody('{"deviceId":"cp-esp32-01","tempC":24.8}'); }} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-0.5 hover:border-[#141414]">Valid 201</button>
                  <button onClick={() => { setHttpMethod('POST'); setHttpEndpoint('/api/v1/telemetry/bay-1'); setHttpBody('{"tempC":24.8,}'); sendHttpRequest({ method: 'POST', endpoint: '/api/v1/telemetry/bay-1', body: '{"tempC":24.8,}' }); }} className="border border-[#F3C6C3] bg-[#FEF3F2] px-2 py-0.5 text-[#B42318]">Test 400 Bad JSON</button>
                  <button onClick={() => { setHttpMethod('GET'); setHttpEndpoint('/api/v1/telemetry/missing'); sendHttpRequest({ method: 'GET', endpoint: '/api/v1/telemetry/missing' }); }} className="border border-[#E5D6B2] bg-[#FBF7EB] px-2 py-0.5 text-[#855B14]">Test 404 Not Found</button>
                </div>
              )}
            </div>

            {httpSubMode === 'http' ? (
              <div className="space-y-2.5">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select value={httpMethod} onChange={(e) => setHttpMethod(e.target.value as typeof httpMethod)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5 font-mono text-[11.5px] font-bold">
                    {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <input value={httpEndpoint} onChange={(e) => setHttpEndpoint(e.target.value)} className="flex-1 border border-[#DCDCD6] px-2.5 py-1.5 font-mono text-[11.5px]" />
                  <button onClick={() => sendHttpRequest()} className="flex items-center justify-center gap-1.5 bg-[#141414] px-4 py-1.5 text-[11.5px] font-semibold text-white">
                    <Globe className="h-3.5 w-3.5" /> Send
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                  <label className="space-y-1 text-[10.5px]">
                    <span className="font-mono uppercase text-[#5C5C58]">Request Headers</span>
                    <textarea value={httpHeaders} onChange={(e) => setHttpHeaders(e.target.value)} rows={3} className="w-full border border-[#DCDCD6] bg-[#FAFAF8] p-2 font-mono text-[11px]" />
                  </label>
                  <label className="space-y-1 text-[10.5px]">
                    <span className="font-mono uppercase text-[#5C5C58]">JSON Body</span>
                    <textarea value={httpBody} onChange={(e) => setHttpBody(e.target.value)} rows={3} disabled={httpMethod === 'GET' || httpMethod === 'DELETE'} className="w-full border border-[#DCDCD6] bg-[#17191E] p-2 font-mono text-[11px] text-[#E5E7EB] disabled:opacity-40" />
                  </label>
                </div>
                {httpResponse && (
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-1.5">
                    <div className="flex justify-between font-mono text-[11px]">
                      <span className={`font-bold ${httpResponse.status >= 400 ? 'text-[#B42318]' : 'text-[#1D6E48]'}`}>
                        HTTP {httpResponse.status} {httpResponse.statusText}
                      </span>
                      <span className="text-[#5C5C58] tabular-nums">{httpResponse.latencyMs} ms</span>
                    </div>
                    <pre className="cp-scroll max-h-36 overflow-auto border border-[#DCDCD6] bg-[#17191E] p-2.5 font-mono text-[11px] text-[#BAE6FD]">
                      {httpResponse.body}
                    </pre>
                  </div>
                )}
                {httpHistory.length > 0 && (
                  <div className="border border-[#DCDCD6]">
                    <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1 font-mono text-[9.5px] uppercase text-[#5C5C58]">Request History</div>
                    <div className="divide-y divide-[#EEEEEB] font-mono text-[10px]">
                      {httpHistory.slice(0, 6).map((h) => (
                        <div key={h.id} className="flex justify-between px-3 py-1">
                          <span><strong>{h.method}</strong> {h.endpoint}</span>
                          <span className={h.status >= 400 ? 'text-[#B42318]' : 'text-[#1D6E48]'}>{h.status} · {h.latencyMs} ms · {h.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2">
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <ArrowLeftRight className={`h-4 w-4 ${wsOpen ? 'text-[#1D6E48]' : 'text-[#8E8E88]'}`} />
                    <span>wss://local-sim.careerpluse/telemetry</span>
                    <span className={`font-bold ${wsOpen ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>{wsOpen ? 'OPEN' : 'CLOSED'}</span>
                  </div>
                  <button
                    onClick={() => {
                      const next = !wsOpen;
                      setWsOpen(next);
                      setWsLog((p) => [{ dir: 'sys' as const, text: next ? '101 Switching Protocols — Socket open' : '1000 Normal Closure', time: new Date().toLocaleTimeString() }, ...p].slice(0, 16));
                      pushLog('websocket', next ? 'connected' : 'disconnected', next ? 'Persistent duplex socket OPEN.' : 'Socket closed.');
                    }}
                    className={`border px-3 py-1 text-[11px] font-semibold ${wsOpen ? 'border-[#B42318] text-[#B42318]' : 'border-[#141414] bg-[#141414] text-white'}`}
                  >
                    {wsOpen ? 'Close Socket' : 'Open WebSocket'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input value={wsInput} onChange={(e) => setWsInput(e.target.value)} className="flex-1 border border-[#DCDCD6] bg-[#17191E] px-3 py-1.5 font-mono text-[11px] text-[#E5E7EB]" />
                  <button
                    onClick={() => {
                      if (!wsOpen) {
                        setWsLog((p) => [{ dir: 'sys' as const, text: 'Open the socket first.', time: new Date().toLocaleTimeString() }, ...p]);
                        return;
                      }
                      const now = new Date().toLocaleTimeString();
                      setWsLog((p) => [
                        { dir: 'in' as const, text: `{"serverAck":true,"tempC":${(23 + (Date.now() % 40) * 0.1).toFixed(1)}}`, time: now },
                        { dir: 'out' as const, text: wsInput, time: now },
                        ...p,
                      ].slice(0, 16));
                    }}
                    className="flex items-center gap-1 bg-[#0284C7] px-3.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <Play className="h-3.5 w-3.5" /> Send Frame
                  </button>
                </div>
                <div className="cp-scroll max-h-40 divide-y divide-[#2A2D34] overflow-y-auto border border-[#DCDCD6] bg-[#17191E] p-2 font-mono text-[10.5px]">
                  {wsLog.length === 0 ? (
                    <div className="py-4 text-center text-[#6B7280]">No WebSocket frames exchanged yet.</div>
                  ) : (
                    wsLog.map((item, i) => (
                      <div key={i} className="flex justify-between gap-2 py-1">
                        <span className={item.dir === 'out' ? 'text-[#FDE68A]' : item.dir === 'in' ? 'text-[#86EFAC]' : 'text-[#93C5FD]'}>
                          {item.dir === 'out' ? 'TX → ' : item.dir === 'in' ? 'RX ← ' : 'SYS: '}{item.text}
                        </span>
                        <span className="text-[#6B7280]">{item.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ TAB 6: PROTOCOL BENCHMARK & SVG CHARTS (m8-lab-03) ═══ */}
        {activeTab === 'compare' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3">
              <div>
                <div className="font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">Engineering Scenario Selector</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => {
                        setSelectedScenario(sc.id);
                        pushLog('benchmark', 'info', `Scenario selected: ${sc.title} → Recommended: ${sc.recommended}`);
                      }}
                      className={`border px-2.5 py-1 text-[11px] font-medium ${
                        selectedScenario === sc.id ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                      }`}
                    >
                      {sc.title}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-w-md border border-[#C7A42E] bg-[#FBF7EB] px-3 py-2 text-[11px] text-[#141414]">
                <span className="font-mono text-[10px] font-bold uppercase text-[#855B14]">Recommended: {activeScenario.recommended}</span>
                <p className="mt-0.5 text-[#3F3F3B]">{activeScenario.why}</p>
              </div>
            </div>

            {/* SVG Bar Charts */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <div className="border border-[#DCDCD6] bg-white p-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#0284C7]" /> Simulated Range Score
                </div>
                <svg viewBox="0 0 260 150" className="w-full">
                  {PROTOCOL_BAR_DATA.map((d, i) => {
                    const y = 8 + i * 20;
                    const w = (d.rangeScore / 100) * 145;
                    return (
                      <g key={d.name}>
                        <text x={0} y={y + 11} fontSize="9.5" fontFamily="monospace" fill="#141414">{d.name}</text>
                        <rect x={54} y={y + 2} width={w} height={11} fill="#0284C7" />
                        <text x={58 + w} y={y + 11} fontSize="8.5" fontFamily="monospace" fill="#5C5C58">{d.rangeLabel}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="border border-[#DCDCD6] bg-white p-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  <Activity className="h-3.5 w-3.5 text-[#C7A42E]" /> Typical Latency (ms)
                </div>
                <svg viewBox="0 0 260 150" className="w-full">
                  {PROTOCOL_BAR_DATA.map((d, i) => {
                    const y = 8 + i * 20;
                    const w = Math.max(4, Math.min(155, (Math.log10(d.latencyMs + 1) / Math.log10(700)) * 155));
                    return (
                      <g key={d.name}>
                        <text x={0} y={y + 11} fontSize="9.5" fontFamily="monospace" fill="#141414">{d.name}</text>
                        <rect x={54} y={y + 2} width={w} height={11} fill={d.latencyMs > 200 ? '#C7A42E' : '#141414'} />
                        <text x={58 + w} y={y + 11} fontSize="8.5" fontFamily="monospace" fill="#5C5C58">{d.latencyMs} ms</text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="border border-[#DCDCD6] bg-white p-3">
                <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">
                  <Database className="h-3.5 w-3.5 text-[#1D6E48]" /> Battery Efficiency Score
                </div>
                <svg viewBox="0 0 260 150" className="w-full">
                  {PROTOCOL_BAR_DATA.map((d, i) => {
                    const y = 8 + i * 20;
                    const w = (d.powerScore / 100) * 155;
                    return (
                      <g key={d.name}>
                        <text x={0} y={y + 11} fontSize="9.5" fontFamily="monospace" fill="#141414">{d.name}</text>
                        <rect x={54} y={y + 2} width={w} height={11} fill="#1D6E48" />
                        <text x={58 + w} y={y + 11} fontSize="8.5" fontFamily="monospace" fill="#5C5C58">{d.powerScore}/100</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#DCDCD6]">
              <table className="w-full min-w-[600px] border-collapse text-left text-[11px]">
                <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[9.5px] uppercase text-[#5C5C58]">
                  <tr>
                    <th className="px-3 py-1.5">Protocol</th>
                    <th className="px-3 py-1.5">Range</th>
                    <th className="px-3 py-1.5">Latency</th>
                    <th className="px-3 py-1.5">Power</th>
                    <th className="px-3 py-1.5">Topology</th>
                    <th className="px-3 py-1.5">Best Use</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEB]">
                  {PROTOCOL_COMPARISON_MATRIX.map((r) => (
                    <tr key={r.protocol}>
                      <td className="px-3 py-1.5 font-semibold">{r.protocol}</td>
                      <td className="px-3 py-1.5 font-mono text-[#5C5C58]">{r.rangeLabel}</td>
                      <td className="px-3 py-1.5 font-mono text-[#5C5C58]">{r.typicalLatencyMs} ms</td>
                      <td className="px-3 py-1.5">{r.powerProfile}</td>
                      <td className="px-3 py-1.5">{r.topology}</td>
                      <td className="px-3 py-1.5 text-[#5C5C58]">{r.bestUse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-[10px] text-[#8E8E88]">
              Transparent simulation assumptions: Latency uses log scale bars; values represent typical educational ranges (not guaranteed site-survey RF performance).
            </div>
          </div>
        )}

        {/* Adafruit IO-style Connections & Event Log */}
        <div className="border border-[#DCDCD6] bg-[#161719] text-[#E5E7EB]">
          <div className="flex items-center justify-between border-b border-[#2A2D34] px-3 py-1.5 font-mono text-[9.5px] uppercase text-[#9CA3AF]">
            <span>Live Connections &amp; Event Log</span>
            <span>{connectionLog.length} events</span>
          </div>
          <div className="cp-scroll max-h-28 overflow-y-auto px-3 py-1.5 font-mono text-[10px] space-y-0.5">
            {connectionLog.slice(0, 12).map((ev) => (
              <div key={ev.id} className="flex gap-2">
                <span className="shrink-0 text-[#6B7280]">{ev.time}</span>
                <span className={`shrink-0 font-bold ${ev.status === 'connected' ? 'text-[#86EFAC]' : ev.status === 'error' ? 'text-[#FCA5A5]' : ev.status === 'disconnected' ? 'text-[#FDE68A]' : 'text-[#93C5FD]'}`}>
                  [{ev.actor}]
                </span>
                <span className="truncate text-[#E5E7EB]">{ev.detail}</span>
                {ev.status === 'connected' && <CheckCircle2 className="ml-auto h-3 w-3 shrink-0 text-[#86EFAC]" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
