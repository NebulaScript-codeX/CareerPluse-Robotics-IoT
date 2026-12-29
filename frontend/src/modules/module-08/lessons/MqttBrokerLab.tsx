import { useState } from 'react';
import { Power, Plus, Send, Trash2 } from 'lucide-react';
import {
  computeQosHandshake,
  matchMqttTopic,
  type MqttMessage,
  type MqttSubscriber,
} from '../../../platform/engine/iotSimulationEngine';

interface MqttBrokerLabProps {
  onInteracted: () => void;
}

const INITIAL_SUBSCRIBERS: MqttSubscriber[] = [
  { id: 'sub-temp', name: 'Climate Dashboard', filter: 'factory/+/temp', qos: 1, connected: true, receivedCount: 0 },
  { id: 'sub-all', name: 'Audit Logger', filter: 'factory/#', qos: 0, connected: true, receivedCount: 0 },
  { id: 'sub-status', name: 'LWT Watchdog', filter: 'factory/node-01/status', qos: 2, connected: true, receivedCount: 0 },
];

export function MqttBrokerLab({ onInteracted }: MqttBrokerLabProps) {
  const [topic, setTopic] = useState('factory/bay-1/temp');
  const [payload, setPayload] = useState('{"tempC":26.4,"unit":"C"}');
  const [qos, setQos] = useState<0 | 1 | 2>(1);
  const [retain, setRetain] = useState(true);
  const [retainedMap, setRetainedMap] = useState<Record<string, MqttMessage>>({});
  const [subscribers, setSubscribers] = useState<MqttSubscriber[]>(INITIAL_SUBSCRIBERS);
  const [newSubFilter, setNewSubFilter] = useState('factory/bay-1/#');
  const [messages, setMessages] = useState<MqttMessage[]>([]);
  const [pubConnected, setPubConnected] = useState(true);

  const publish = (customTopic?: string, customPayload?: string, isLwt = false) => {
    onInteracted();
    const pubTopic = (customTopic ?? topic).trim() || 'factory/bay-1/temp';
    const pubPayload = customPayload ?? payload;

    const matchedIds: string[] = [];
    setSubscribers((prev) =>
      prev.map((s) => {
        if (s.connected && matchMqttTopic(s.filter, pubTopic)) {
          matchedIds.push(s.id);
          return { ...s, receivedCount: s.receivedCount + 1 };
        }
        return s;
      })
    );

    const msg: MqttMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      topic: pubTopic,
      payload: pubPayload,
      qos,
      retain: isLwt ? true : retain,
      timestamp: new Date().toLocaleTimeString(),
      publisherId: 'esp32-node-01',
      deliveredTo: matchedIds,
      isLwt,
    };

    setMessages((prev) => [msg, ...prev].slice(0, 24));
    if (msg.retain) {
      setRetainedMap((prev) => ({ ...prev, [pubTopic]: msg }));
    }
  };

  const togglePublisher = () => {
    onInteracted();
    if (pubConnected) {
      setPubConnected(false);
      publish('factory/node-01/status', '{"online":false,"reason":"LWT_unexpected_disconnect"}', true);
    } else {
      setPubConnected(true);
      publish('factory/node-01/status', '{"online":true}', false);
    }
  };

  const addSubscriber = () => {
    const clean = newSubFilter.trim();
    if (!clean) return;
    onInteracted();
    const newId = `sub-${Date.now().toString(36).slice(-4)}`;
    let retainedHits = 0;
    const retainedDeliveries: MqttMessage[] = [];
    Object.values(retainedMap).forEach((rm) => {
      if (matchMqttTopic(clean, rm.topic)) {
        retainedHits += 1;
        retainedDeliveries.push({ ...rm, deliveredTo: [newId] });
      }
    });
    setSubscribers((prev) => [
      ...prev,
      { id: newId, name: `Client ${prev.length + 1}`, filter: clean, qos: 1, connected: true, receivedCount: retainedHits },
    ]);
    if (retainedDeliveries.length > 0) {
      setMessages((prev) => [...retainedDeliveries, ...prev].slice(0, 24));
    }
    setNewSubFilter('');
  };

  const handshake = computeQosHandshake(qos);
  const topicList = Array.from(new Set([...Object.keys(retainedMap), ...messages.map((m) => m.topic)]));

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · EMQX / HiveMQ-Style Local Broker
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">MQTT Pub/Sub Broker &amp; Topic Explorer</h4>
        </div>
        <button
          onClick={togglePublisher}
          className={`flex items-center gap-1.5 border px-3 py-1 text-[11px] font-medium ${
            pubConnected ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          <Power className="h-3.5 w-3.5" />
          {pubConnected ? 'Simulate Drop (Trigger LWT)' : 'Reconnect Publisher'}
        </button>
      </div>

      {/* Publisher Controls */}
      <div className="grid grid-cols-1 gap-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 lg:grid-cols-12">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic (e.g. factory/bay-1/temp)"
          className="lg:col-span-4 border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11.5px]"
        />
        <select
          value={qos}
          onChange={(e) => setQos(Number(e.target.value) as 0 | 1 | 2)}
          className="lg:col-span-2 border border-[#DCDCD6] bg-white px-2 py-1.5 font-mono text-[11px]"
        >
          <option value={0}>QoS 0 · At most once</option>
          <option value={1}>QoS 1 · At least once</option>
          <option value={2}>QoS 2 · Exactly once</option>
        </select>
        <label className="lg:col-span-2 flex items-center justify-center gap-1.5 border border-[#DCDCD6] bg-white px-2 py-1.5 text-[11px]">
          <input type="checkbox" checked={retain} onChange={(e) => setRetain(e.target.checked)} />
          Retained
        </label>
        <button
          onClick={() => publish()}
          disabled={!pubConnected}
          className="lg:col-span-4 flex items-center justify-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" /> Publish Message
        </button>
        <textarea
          value={payload}
          onChange={(e) => setPayload(e.target.value)}
          rows={2}
          className="lg:col-span-12 w-full border border-[#DCDCD6] bg-[#17191E] px-3 py-2 font-mono text-[11.5px] text-[#E5E7EB]"
        />
        <div className="lg:col-span-12 font-mono text-[10px] text-[#5C5C58]">
          QoS {qos} Handshake: <span className="text-[#0284C7]">{handshake.join(' → ')}</span>
        </div>
      </div>

      {/* 3-Column Broker Console */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Topic Tree */}
        <div className="lg:col-span-3 border border-[#DCDCD6]">
          <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            Topic Tree ({topicList.length})
          </div>
          <div className="cp-scroll max-h-52 divide-y divide-[#EEEEEB] overflow-y-auto p-1 text-[10.5px] font-mono">
            {topicList.length === 0 ? (
              <div className="px-2 py-4 text-center text-[#8E8E88]">Publish to populate tree</div>
            ) : (
              topicList.map((t) => (
                <button
                  key={t}
                  onClick={() => setTopic(t)}
                  className="flex w-full items-center justify-between px-2 py-1.5 text-left hover:bg-[#F6F6F4]"
                >
                  <span className="truncate text-[#141414]">{t}</span>
                  {retainedMap[t] && <span className="ml-1 shrink-0 text-[9px] text-[#855B14]">RET</span>}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Subscribers */}
        <div className="lg:col-span-4 border border-[#DCDCD6] flex flex-col">
          <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            Topic Subscriptions (+ / #)
          </div>
          <div className="cp-scroll max-h-40 flex-1 divide-y divide-[#EEEEEB] overflow-y-auto">
            {subscribers.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#141414]">{s.name}</div>
                  <div className="truncate font-mono text-[10px] text-[#0284C7]">{s.filter}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10.5px] tabular-nums font-semibold text-[#1D6E48]">{s.receivedCount}</span>
                  <button
                    onClick={() => {
                      onInteracted();
                      setSubscribers((prev) => prev.map((x) => (x.id === s.id ? { ...x, connected: !x.connected } : x)));
                    }}
                    className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                      s.connected ? 'border-[#B6E2CA] text-[#1D6E48]' : 'border-[#F3C6C3] text-[#B42318]'
                    }`}
                    title={s.connected ? 'Disconnect subscriber' : 'Reconnect subscriber'}
                  >
                    {s.connected ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={() => setSubscribers((prev) => prev.filter((x) => x.id !== s.id))}
                    className="text-[#8E8E88] hover:text-[#B42318]"
                    aria-label={`Remove ${s.name}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex border-t border-[#DCDCD6] p-1.5 gap-1">
            <input
              value={newSubFilter}
              onChange={(e) => setNewSubFilter(e.target.value)}
              placeholder="e.g. factory/+/temp"
              className="flex-1 min-w-0 border border-[#DCDCD6] px-2 py-1 font-mono text-[10.5px]"
            />
            <button onClick={addSubscriber} className="flex items-center gap-1 bg-[#141414] px-2 py-1 text-[10.5px] text-white">
              <Plus className="h-3 w-3" /> Sub
            </button>
          </div>
        </div>

        {/* Live Message Stream */}
        <div className="lg:col-span-5 border border-[#DCDCD6]">
          <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            <span>Broker Message Log</span>
            <span>{messages.length} msgs</span>
          </div>
          <div className="cp-scroll max-h-52 divide-y divide-[#EEEEEB] overflow-y-auto">
            {messages.length === 0 ? (
              <div className="px-3 py-6 text-center text-[11px] text-[#8E8E88]">
                Publish a message or simulate an unexpected disconnect to inspect wildcard fan-out and LWT.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`px-3 py-2 text-[10.5px] ${m.isLwt ? 'bg-[#FEF3F2]' : 'bg-white'}`}>
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="truncate font-semibold text-[#141414]">
                      {m.isLwt ? '[LWT] ' : ''}{m.topic}
                    </span>
                    <span className="shrink-0 text-[9.5px] text-[#8E8E88]">
                      QoS {m.qos} {m.retain ? '· RET' : ''} · {m.timestamp}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[#0284C7]">{m.payload}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="text-[10px] text-[#8E8E88]">
        Local simulated MQTT broker: Evaluates real `+` and `#` wildcard matching, retained-message replay for new subscribers, QoS handshakes, and LWT triggers in-memory.
      </div>
    </div>
  );
}
