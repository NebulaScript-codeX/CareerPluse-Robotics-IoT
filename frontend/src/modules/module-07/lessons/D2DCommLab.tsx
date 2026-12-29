import { useState } from 'react';
import { ArrowRight, CheckCircle2, Send, Wifi, WifiOff, XCircle } from 'lucide-react';

interface D2DCommLabProps {
  onInteracted: () => void;
}

interface CommLog {
  id: number;
  time: string;
  mode: 'p2p' | 'gateway';
  from: string;
  to: string;
  payload: string;
  delivered: boolean;
  hops: string[];
  reason: string;
}

const DEVICES = [
  { id: 'esp32-a', name: 'ESP32 Node A (Temp)', subnet: 'LAN-A' },
  { id: 'uno-b', name: 'Arduino UNO B (Valve)', subnet: 'LAN-A' },
  { id: 'relay-c', name: 'Smart Relay C (Pump)', subnet: 'LAN-B' },
  { id: 'wear-d', name: 'Wearable Sensor D', subnet: 'BLE-P2P' },
];

export function D2DCommLab({ onInteracted }: D2DCommLabProps) {
  const [mode, setMode] = useState<'p2p' | 'gateway'>('p2p');
  const [sender, setSender] = useState('esp32-a');
  const [receiver, setReceiver] = useState('relay-c');
  const [receiverOnline, setReceiverOnline] = useState(true);
  const [gatewayOnline, setGatewayOnline] = useState(true);
  const [inDirectRange, setInDirectRange] = useState(false);
  const [payload, setPayload] = useState('{"cmd":"set_valve","open":true}');
  const [logs, setLogs] = useState<CommLog[]>([]);

  const senderDev = DEVICES.find((d) => d.id === sender)!;
  const receiverDev = DEVICES.find((d) => d.id === receiver)!;

  const sendPacket = () => {
    onInteracted();
    let validJson = true;
    try {
      JSON.parse(payload);
    } catch {
      validJson = false;
    }

    let delivered = false;
    let hops: string[] = [];
    let reason = '';

    if (sender === receiver) {
      reason = 'Loopback blocked: choose two distinct devices.';
    } else if (!validJson) {
      reason = 'Invalid JSON payload rejected before transmission.';
    } else if (mode === 'p2p') {
      if (!inDirectRange) {
        hops = [sender, 'RF Timeout'];
        reason = 'Out of direct peer-to-peer radio range — switch to Gateway mode or bring nodes in range.';
      } else if (!receiverOnline) {
        hops = [sender, receiver, 'No ACK'];
        reason = `Receiver ${receiverDev.name} is offline — transmission failed (no ACK received).`;
      } else {
        delivered = true;
        hops = [sender, receiver];
        reason = 'Direct peer-to-peer frame delivered with single-hop ACK.';
      }
    } else {
      if (!gatewayOnline) {
        hops = [sender, 'iot-gateway (OFFLINE)'];
        reason = 'Gateway is offline — cross-subnet route unavailable.';
      } else if (!receiverOnline) {
        hops = [sender, 'iot-gateway', receiver, 'No ACK'];
        reason = `Gateway reached ${receiverDev.id}, but target device is offline.`;
      } else {
        delivered = true;
        hops = [sender, 'iot-gateway', receiver];
        reason = `Gateway bridged ${senderDev.subnet} → ${receiverDev.subnet} cleanly.`;
      }
    }

    const entry: CommLog = {
      id: Date.now(),
      time: new Date().toLocaleTimeString(),
      mode,
      from: senderDev.id,
      to: receiverDev.id,
      payload,
      delivered,
      hops,
      reason,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 12));
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · Peer-to-Peer vs Gateway Routing
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Device-to-Device (D2D) Message Lab</h4>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setMode('p2p');
              onInteracted();
            }}
            className={`border px-2.5 py-1 text-[11px] font-medium ${
              mode === 'p2p' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
            }`}
          >
            Direct P2P
          </button>
          <button
            onClick={() => {
              setMode('gateway');
              onInteracted();
            }}
            className={`border px-2.5 py-1 text-[11px] font-medium ${
              mode === 'gateway' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
            }`}
          >
            Via Gateway
          </button>
        </div>
      </div>

      {/* Topology Diagram */}
      <div className="grid grid-cols-1 gap-3 border border-[#DCDCD6] bg-[#FAFAF8] p-3 md:grid-cols-3">
        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="font-mono text-[9.5px] uppercase text-[#8E8E88]">Sender</div>
          <select
            value={sender}
            onChange={(e) => {
              setSender(e.target.value);
              onInteracted();
            }}
            className="mt-1 w-full border border-[#DCDCD6] bg-white px-2 py-1 text-[11.5px] font-medium text-[#141414]"
          >
            {DEVICES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.subnet})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col items-center justify-center border border-[#DCDCD6] bg-white p-2.5 text-center">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#141414]">
            <ArrowRight className="h-3.5 w-3.5 text-[#0284C7]" />
            {mode === 'p2p' ? 'Direct Radio Link' : 'IoT Gateway Bridge'}
          </div>
          {mode === 'p2p' ? (
            <button
              onClick={() => {
                setInDirectRange((v) => !v);
                onInteracted();
              }}
              className={`mt-1.5 border px-2.5 py-0.5 font-mono text-[10px] ${
                inDirectRange ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {inDirectRange ? 'In Range (<15m)' : 'Out of Range'}
            </button>
          ) : (
            <button
              onClick={() => {
                setGatewayOnline((v) => !v);
                onInteracted();
              }}
              className={`mt-1.5 flex items-center gap-1 border px-2.5 py-0.5 font-mono text-[10px] ${
                gatewayOnline ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {gatewayOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {gatewayOnline ? 'Gateway Online' : 'Gateway Offline'}
            </button>
          )}
        </div>

        <div className="border border-[#DCDCD6] bg-white p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9.5px] uppercase text-[#8E8E88]">Receiver</span>
            <button
              onClick={() => {
                setReceiverOnline((v) => !v);
                onInteracted();
              }}
              className={`border px-1.5 py-0.5 font-mono text-[9.5px] ${
                receiverOnline ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {receiverOnline ? 'ONLINE' : 'OFFLINE'}
            </button>
          </div>
          <select
            value={receiver}
            onChange={(e) => {
              setReceiver(e.target.value);
              onInteracted();
            }}
            className="mt-1 w-full border border-[#DCDCD6] bg-white px-2 py-1 text-[11.5px] font-medium text-[#141414]"
          >
            {DEVICES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.subnet})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Payload + Send */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={payload}
          onChange={(e) => {
            setPayload(e.target.value);
            onInteracted();
          }}
          className="flex-1 border border-[#DCDCD6] bg-[#17191E] px-3 py-2 font-mono text-[11.5px] text-[#E5E7EB] focus:border-[#0284C7] focus:outline-none"
          aria-label="JSON message payload"
        />
        <button
          onClick={sendPacket}
          className="flex items-center justify-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E]"
        >
          <Send className="h-3.5 w-3.5" /> Transmit Frame
        </button>
      </div>

      {/* Delivery Log */}
      <div className="border border-[#DCDCD6] bg-[#FAFAF8]">
        <div className="flex items-center justify-between border-b border-[#DCDCD6] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5C5C58]">
          <span>Transmission Log</span>
          <span className="tabular-nums">{logs.length} frames</span>
        </div>
        <div className="cp-scroll max-h-48 divide-y divide-[#EEEEEB] overflow-y-auto bg-white">
          {logs.length === 0 ? (
            <div className="px-3 py-5 text-center text-[11.5px] text-[#8E8E88]">
              Send a message above. Try disconnecting the receiver or switching between Direct P2P and Gateway modes to inspect real failures.
            </div>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="flex flex-col gap-1 px-3 py-2 text-[11px] sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  {entry.delivered ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                  )}
                  <div>
                    <div className="font-mono font-semibold text-[#141414]">
                      {entry.hops.join(' → ')}
                    </div>
                    <div className={entry.delivered ? 'text-[#5C5C58]' : 'text-[#B42318]'}>{entry.reason}</div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8E8E88]">{entry.time}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="text-[10px] text-[#8E8E88]">
        Local D2D simulator: Delivery succeeds only when the route is valid, JSON parses cleanly, and both endpoints are reachable.
      </div>
    </div>
  );
}
