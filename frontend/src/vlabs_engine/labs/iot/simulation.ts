import type { LabAlert, TelemetryMetric } from '../../core/types';

export interface IotDevice {
  id: string;
  name: string;
  topic: string;
  connected: boolean;
  lastValue: string;
}

export interface MqttMessage {
  id: number;
  time: string;
  deviceId: string;
  topic: string;
  payload: string;
  qos: 0 | 1 | 2;
  status: 'ACKED' | 'SENT' | 'DROPPED' | 'QUEUED';
  matchedSub: boolean;
}

export interface IotState {
  brokerOnline: boolean;
  gatewayOnline: boolean;
  latencyMs: number;
  packetLossPct: number;
  qos: 0 | 1 | 2;
  subscription: string;
  publishDeviceId: string;
  publishTopic: string;
  publishPayload: string;
  devices: IotDevice[];
  messages: MqttMessage[];
  latencyHistory: number[];
  totalSent: number;
  totalDelivered: number;
  totalDropped: number;
  retryQueueCount: number;
  matchedAckedCount: number;
  hadFaultEvent: boolean;
  pulseSeq: number;
}

export const INITIAL_IOT_STATE: IotState = {
  brokerOnline: true,
  gatewayOnline: true,
  latencyMs: 38,
  packetLossPct: 0,
  qos: 1,
  subscription: 'factory/+/temp',
  publishDeviceId: 'node-temp-01',
  publishTopic: 'factory/line1/temp',
  publishPayload: '{"tempC":24.6,"rh":48}',
  devices: [
    { id: 'node-temp-01', name: 'Thermal Node A', topic: 'factory/line1/temp', connected: true, lastValue: '24.6 °C' },
    { id: 'node-vib-02', name: 'Vibration Node B', topic: 'factory/line1/vib', connected: true, lastValue: '1.4 mm/s' },
    { id: 'node-pwr-03', name: 'Smart Meter C', topic: 'factory/line2/power', connected: false, lastValue: '—' },
    { id: 'node-prs-04', name: 'Pressure Valve D', topic: 'factory/line2/temp', connected: true, lastValue: '26.1 °C' },
  ],
  messages: [],
  latencyHistory: Array(24).fill(38),
  totalSent: 0,
  totalDelivered: 0,
  totalDropped: 0,
  retryQueueCount: 0,
  matchedAckedCount: 0,
  hadFaultEvent: false,
  pulseSeq: 0,
};

export function topicMatches(pattern: string, topic: string): boolean {
  const p = pattern.trim().split('/');
  const t = topic.trim().split('/');
  for (let i = 0; i < p.length; i++) {
    if (p[i] === '#') return true;
    if (i >= t.length) return false;
    if (p[i] !== '+' && p[i] !== t[i]) return false;
  }
  return p.length === t.length;
}

export function publishEvent(
  prev: IotState,
  opts?: { deviceId?: string; topic?: string; payload?: string; forceDeterministicDrop?: boolean }
): IotState {
  const deviceId = opts?.deviceId ?? prev.publishDeviceId;
  const topic = opts?.topic ?? prev.publishTopic;
  const payload = opts?.payload ?? prev.publishPayload;
  const dev = prev.devices.find((d) => d.id === deviceId);
  const nowStr = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const linkUp = prev.brokerOnline && prev.gatewayOnline && Boolean(dev?.connected);
  const dropHash = ((prev.totalSent * 37 + 19) % 100);
  const lossHit = opts?.forceDeterministicDrop || (prev.packetLossPct > 0 && dropHash < prev.packetLossPct);

  let status: MqttMessage['status'] = 'SENT';
  let totalDelivered = prev.totalDelivered;
  let totalDropped = prev.totalDropped;
  let retryQueueCount = prev.retryQueueCount;
  let matchedAckedCount = prev.matchedAckedCount;
  const matchedSub = topicMatches(prev.subscription, topic);

  if (!linkUp || lossHit) {
    if (prev.qos >= 1) {
      status = 'QUEUED';
      retryQueueCount++;
    } else {
      status = 'DROPPED';
      totalDropped++;
    }
  } else {
    status = prev.qos >= 1 ? 'ACKED' : 'SENT';
    totalDelivered++;
    if (matchedSub && prev.qos >= 1) matchedAckedCount++;
  }

  const msg: MqttMessage = {
    id: prev.totalSent + 1,
    time: nowStr,
    deviceId,
    topic,
    payload,
    qos: prev.qos,
    status,
    matchedSub,
  };

  const jitter = ((prev.totalSent * 13) % 17) - 8;
  const sampleLat = linkUp ? Math.max(8, prev.latencyMs + jitter) : 0;

  return {
    ...prev,
    totalSent: prev.totalSent + 1,
    totalDelivered,
    totalDropped,
    retryQueueCount,
    matchedAckedCount,
    pulseSeq: prev.pulseSeq + (linkUp && !lossHit ? 1 : 0),
    latencyHistory: [...prev.latencyHistory.slice(1), sampleLat],
    messages: [msg, ...prev.messages].slice(0, 24),
    hadFaultEvent: prev.hadFaultEvent || !linkUp || prev.packetLossPct >= 20,
    devices: prev.devices.map((d) =>
      d.id === deviceId && status !== 'DROPPED' && status !== 'QUEUED'
        ? { ...d, lastValue: payload.slice(0, 18) }
        : d
    ),
  };
}

export function flushRetryQueue(prev: IotState): IotState {
  if (!prev.brokerOnline || !prev.gatewayOnline || prev.retryQueueCount === 0) return prev;
  const flushed = prev.retryQueueCount;
  let newlyMatched = 0;
  const updatedMsgs = prev.messages.map((m) => {
    if (m.status === 'QUEUED') {
      if (m.matchedSub && m.qos >= 1) newlyMatched++;
      return { ...m, status: 'ACKED' as const };
    }
    return m;
  });
  return {
    ...prev,
    retryQueueCount: 0,
    totalDelivered: prev.totalDelivered + flushed,
    matchedAckedCount: prev.matchedAckedCount + newlyMatched,
    pulseSeq: prev.pulseSeq + flushed,
    messages: updatedMsgs,
  };
}

export function getIotTelemetry(s: IotState): {
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const connected = s.devices.filter((d) => d.connected).length;
  const rate = s.totalSent > 0 ? (s.totalDelivered / s.totalSent) * 100 : 100;
  const alerts: LabAlert[] = [];

  if (!s.brokerOnline || !s.gatewayOnline) {
    alerts.push({
      id: 'offline',
      severity: 'error',
      title: !s.brokerOnline ? 'Cloud Broker Offline' : 'Edge Gateway Offline',
      detail: 'QoS 0 frames drop immediately; QoS 1/2 frames buffer in retry queue.',
    });
  } else if (s.packetLossPct >= 20) {
    alerts.push({
      id: 'loss',
      severity: 'warning',
      title: 'High Packet Loss',
      detail: `Simulated link loss is ${s.packetLossPct}%. Expect retransmissions.`,
    });
  }

  return {
    telemetry: [
      { label: 'Connected', value: `${connected}/${s.devices.length}`, state: connected >= 3 ? 'nominal' : 'warning' },
      { label: 'Delivered', value: String(s.totalDelivered), state: 'nominal' },
      { label: 'Delivery Rate', value: rate.toFixed(0), unit: '%', state: rate >= 95 ? 'nominal' : rate >= 75 ? 'warning' : 'fault' },
      { label: 'Retry Queue', value: String(s.retryQueueCount), state: s.retryQueueCount > 0 ? 'warning' : 'nominal' },
      { label: 'Latency', value: String(s.latencyMs), unit: 'ms', state: s.latencyMs > 200 ? 'warning' : 'neutral' },
    ],
    alerts,
  };
}

export function validateIotMission(missionIndex: number, s: IotState): { passed: boolean; statusText: string } {
  const connected = s.devices.filter((d) => d.connected).length;
  const rate = s.totalSent > 0 ? (s.totalDelivered / s.totalSent) * 100 : 0;

  if (missionIndex === 0) {
    const ok = connected >= 3 && s.brokerOnline && s.totalDelivered >= 5;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.totalDelivered}/5 Delivered` };
  }
  if (missionIndex === 1) {
    const hasWildcard = s.subscription.includes('+') || s.subscription.includes('#');
    const ok = hasWildcard && s.matchedAckedCount >= 3;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.matchedAckedCount}/3 Sub ACK` };
  }
  const ok =
    s.brokerOnline &&
    s.gatewayOnline &&
    s.packetLossPct <= 5 &&
    s.retryQueueCount === 0 &&
    s.totalDelivered >= 12 &&
    rate >= 95;
  return { passed: ok, statusText: ok ? 'VERIFIED' : `${rate.toFixed(0)}% · ${s.totalDelivered}/12` };
}
