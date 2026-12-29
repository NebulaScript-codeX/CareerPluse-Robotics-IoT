import { useState } from 'react';
import { ArrowLeftRight, Globe, Send } from 'lucide-react';
import { executeSimulatedHttp, type HttpSimResponse } from '../../../platform/engine/iotSimulationEngine';

interface HttpWebSocketLabProps {
  onInteracted: () => void;
}

export function HttpWebSocketLab({ onInteracted }: HttpWebSocketLabProps) {
  const [tab, setTab] = useState<'http' | 'ws' | 'compare'>('http');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('POST');
  const [endpoint, setEndpoint] = useState('/api/v1/sensors/bay-1');
  const [headers, setHeaders] = useState('Content-Type: application/json\nX-Device-ID: cp-esp32-01\nAuthorization: Bearer sim-demo-token');
  const [body, setBody] = useState('{"tempC":23.8,"humidityPct":55}');
  const [store, setStore] = useState<Record<string, Record<string, unknown>>>({
    '/api/v1/sensors/bay-0': { tempC: 21.4, humidityPct: 48, _updatedAt: '2026-12-25T09:00:00.000Z' },
  });
  const [response, setResponse] = useState<HttpSimResponse | null>(null);

  const [wsOpen, setWsOpen] = useState(false);
  const [wsInput, setWsInput] = useState('{"cmd":"stream_temp","hz":1}');
  const [wsLog, setWsLog] = useState<Array<{ dir: 'out' | 'in' | 'sys'; text: string; time: string }>>([]);

  const sendHttp = (override?: { method?: typeof method; endpoint?: string; body?: string }) => {
    onInteracted();
    const res = executeSimulatedHttp(override?.method ?? method, override?.endpoint ?? endpoint, override?.body ?? body, store);
    setStore(res.nextStore);
    setResponse(res.response);
  };

  const toggleWs = () => {
    onInteracted();
    const next = !wsOpen;
    setWsOpen(next);
    setWsLog((p) => [
      { dir: 'sys' as const, text: next ? 'HTTP 101 Switching Protocols — Full-duplex socket OPEN' : 'Socket closed (code 1000 Normal Closure)', time: new Date().toLocaleTimeString() },
      ...p,
    ].slice(0, 14));
  };

  const sendWs = () => {
    onInteracted();
    if (!wsOpen) {
      setWsLog((p) => [{ dir: 'sys' as const, text: 'Cannot send — WebSocket is closed. Open connection first.', time: new Date().toLocaleTimeString() }, ...p].slice(0, 14));
      return;
    }
    const now = new Date().toLocaleTimeString();
    setWsLog((p) => [
      { dir: 'in' as const, text: `{"echo":true,"serverAck":"ok","readingC":${(22 + (Date.now() % 60) * 0.1).toFixed(1)}}`, time: now },
      { dir: 'out' as const, text: wsInput, time: now },
      ...p,
    ].slice(0, 14));
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · Request/Response vs Full-Duplex Stream
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">HTTP REST &amp; WebSocket Console</h4>
        </div>
        <div className="flex gap-1">
          {([
            ['http', 'HTTP REST Client'],
            ['ws', 'WebSocket Stream'],
            ['compare', 'Compare'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setTab(id);
                onInteracted();
              }}
              className={`border px-2.5 py-1 text-[11px] font-medium ${
                tab === id ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'http' && (
        <div className="space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as typeof method)}
              className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5 font-mono text-[11.5px] font-semibold"
            >
              {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              className="flex-1 border border-[#DCDCD6] px-2.5 py-1.5 font-mono text-[11.5px]"
              placeholder="/api/v1/sensors/bay-1"
            />
            <button
              onClick={() => sendHttp()}
              className="flex items-center justify-center gap-1.5 bg-[#141414] px-4 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
            >
              <Globe className="h-3.5 w-3.5" /> Send Request
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
            <button onClick={() => { setMethod('POST'); setEndpoint('/api/v1/sensors/bay-1'); setBody('{"tempC":23.8,"humidityPct":55}'); }} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-0.5 hover:border-[#141414]">Preset: Valid 201</button>
            <button onClick={() => { setMethod('POST'); setEndpoint('/api/v1/sensors/bay-1'); setBody('{"tempC":23.8,}'); sendHttp({ method: 'POST', endpoint: '/api/v1/sensors/bay-1', body: '{"tempC":23.8,}' }); }} className="border border-[#F3C6C3] bg-[#FEF3F2] px-2 py-0.5 text-[#B42318]">Test: 400 Bad JSON</button>
            <button onClick={() => { setMethod('GET'); setEndpoint('/api/v1/sensors/unknown'); sendHttp({ method: 'GET', endpoint: '/api/v1/sensors/unknown' }); }} className="border border-[#E5D6B2] bg-[#FBF7EB] px-2 py-0.5 text-[#855B14]">Test: 404 Missing</button>
          </div>

          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            <label className="space-y-1 text-[10.5px]">
              <span className="font-mono uppercase text-[#5C5C58]">HTTP Headers</span>
              <textarea
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                rows={3}
                className="w-full border border-[#DCDCD6] bg-[#FAFAF8] p-2 font-mono text-[11px]"
              />
            </label>
            <label className="space-y-1 text-[10.5px]">
              <span className="font-mono uppercase text-[#5C5C58]">JSON Body</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                disabled={method === 'GET' || method === 'DELETE'}
                className="w-full border border-[#DCDCD6] bg-[#17191E] p-2 font-mono text-[11px] text-[#E5E7EB] disabled:opacity-40"
              />
            </label>
          </div>

          {response && (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className={`font-bold ${response.status >= 400 ? 'text-[#B42318]' : 'text-[#1D6E48]'}`}>
                  HTTP {response.status} {response.statusText}
                </span>
                <span className="text-[#5C5C58] tabular-nums">{response.latencyMs} ms</span>
              </div>
              <pre className="cp-scroll max-h-40 overflow-auto border border-[#DCDCD6] bg-[#17191E] p-2.5 font-mono text-[11px] text-[#BAE6FD]">
                {response.body}
              </pre>
            </div>
          )}
        </div>
      )}

      {tab === 'ws' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DCDCD6] bg-[#FAFAF8] p-2.5">
            <div className="flex items-center gap-2 font-mono text-[11.5px]">
              <ArrowLeftRight className={`h-4 w-4 ${wsOpen ? 'text-[#1D6E48]' : 'text-[#8E8E88]'}`} />
              <span>wss://local-sim.careerpluse/telemetry</span>
              <span className={`font-semibold ${wsOpen ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                {wsOpen ? 'CONNECTED' : 'CLOSED'}
              </span>
            </div>
            <button
              onClick={toggleWs}
              className={`border px-3 py-1 text-[11px] font-medium ${
                wsOpen ? 'border-[#B42318] bg-white text-[#B42318]' : 'border-[#141414] bg-[#141414] text-white'
              }`}
            >
              {wsOpen ? 'Close Socket' : 'Open WebSocket'}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={wsInput}
              onChange={(e) => setWsInput(e.target.value)}
              className="flex-1 border border-[#DCDCD6] bg-[#17191E] px-3 py-1.5 font-mono text-[11.5px] text-[#E5E7EB]"
            />
            <button
              onClick={sendWs}
              className="flex items-center gap-1 bg-[#0284C7] px-3.5 py-1.5 text-[11.5px] font-medium text-white"
            >
              <Send className="h-3.5 w-3.5" /> Send Frame
            </button>
          </div>
          <div className="cp-scroll max-h-48 divide-y divide-[#2A2D34] overflow-y-auto border border-[#DCDCD6] bg-[#17191E] p-2 font-mono text-[10.5px]">
            {wsLog.length === 0 ? (
              <div className="py-4 text-center text-[#6B7280]">Open the WebSocket to exchange bidirectional frames.</div>
            ) : (
              wsLog.map((item, i) => (
                <div key={i} className="flex justify-between gap-2 py-1">
                  <span className={item.dir === 'out' ? 'text-[#FDE68A]' : item.dir === 'in' ? 'text-[#86EFAC]' : 'text-[#93C5FD]'}>
                    {item.dir === 'out' ? 'TX → ' : item.dir === 'in' ? 'RX ← ' : 'SYS: '}
                    {item.text}
                  </span>
                  <span className="shrink-0 text-[#6B7280]">{item.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'compare' && (
        <div className="overflow-x-auto border border-[#DCDCD6]">
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[10px] uppercase text-[#5C5C58]">
              <tr>
                <th className="px-3 py-2">Attribute</th>
                <th className="px-3 py-2">HTTP / REST</th>
                <th className="px-3 py-2">WebSockets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEEEEB]">
              <tr><td className="px-3 py-2 font-medium">Connection</td><td className="px-3 py-2">Stateless per-request</td><td className="px-3 py-2">Persistent TCP socket</td></tr>
              <tr><td className="px-3 py-2 font-medium">Direction</td><td className="px-3 py-2">Client-initiated request/response</td><td className="px-3 py-2">Full-duplex server push + client send</td></tr>
              <tr><td className="px-3 py-2 font-medium">Overhead</td><td className="px-3 py-2">Headers repeated every call</td><td className="px-3 py-2">Single upgrade handshake, tiny frames</td></tr>
              <tr><td className="px-3 py-2 font-medium">Best IoT Use</td><td className="px-3 py-2">Device config APIs, webhooks, CRUD</td><td className="px-3 py-2">Live telemetry dashboards &amp; teleop</td></tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="text-[10px] text-[#8E8E88]">
        Simulated local REST &amp; WebSocket server: Tests real JSON validation and status codes (200/201/400/404) without external network calls.
      </div>
    </div>
  );
}
