import { useEffect, useState } from 'react';
import { Bell, Bluetooth, Radio, Search } from 'lucide-react';

interface BleGattLabProps {
  onInteracted: () => void;
}

interface BleCharacteristic {
  uuid: string;
  name: string;
  props: Array<'READ' | 'WRITE' | 'NOTIFY'>;
  value: string;
}

interface BlePeripheral {
  id: string;
  name: string;
  rssi: number;
  serviceUuid: string;
  serviceName: string;
  characteristics: BleCharacteristic[];
}

const PERIPHERALS: BlePeripheral[] = [
  {
    id: 'ble-wear-01',
    name: 'CP-Wearable HR',
    rssi: -52,
    serviceUuid: '0x180D',
    serviceName: 'Heart Rate Service',
    characteristics: [
      { uuid: '0x2A37', name: 'Heart Rate Measurement', props: ['READ', 'NOTIFY'], value: '74 bpm' },
      { uuid: '0x2A19', name: 'Battery Level', props: ['READ'], value: '88%' },
    ],
  },
  {
    id: 'ble-beacon-02',
    name: 'AssetBeacon-A4',
    rssi: -68,
    serviceUuid: '0xFEAA',
    serviceName: 'Beacon Telemetry',
    characteristics: [
      { uuid: '0x2A6E', name: 'Ambient Temp', props: ['READ', 'NOTIFY'], value: '22.4 °C' },
      { uuid: '0xFF01', name: 'Adv Interval (ms)', props: ['READ', 'WRITE'], value: '500' },
    ],
  },
  {
    id: 'ble-esp32-03',
    name: 'ESP32-GATT-Node',
    rssi: -46,
    serviceUuid: '0x181A',
    serviceName: 'Environmental Sensing',
    characteristics: [
      { uuid: '0x2A6F', name: 'Humidity', props: ['READ', 'NOTIFY'], value: '54%' },
      { uuid: '0x2A56', name: 'Relay Control', props: ['READ', 'WRITE'], value: 'OFF' },
    ],
  },
];

export function BleGattLab({ onInteracted }: BleGattLabProps) {
  const [advertising, setAdvertising] = useState(true);
  const [scanned, setScanned] = useState(true);
  const [connectedId, setConnectedId] = useState<string | null>(null);
  const [notifyCharUuid, setNotifyCharUuid] = useState<string | null>(null);
  const [writeDraft, setWriteDraft] = useState('ON');
  const [values, setValues] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    PERIPHERALS.forEach((p) => p.characteristics.forEach((c) => { map[`${p.id}:${c.uuid}`] = c.value; }));
    return map;
  });
  const [events, setEvents] = useState<string[]>([]);

  const connectedDevice = PERIPHERALS.find((p) => p.id === connectedId) ?? null;

  useEffect(() => {
    if (!connectedDevice || !notifyCharUuid) return;
    const t = window.setInterval(() => {
      const key = `${connectedDevice.id}:${notifyCharUuid}`;
      const nextVal =
        notifyCharUuid === '0x2A37'
          ? `${70 + Math.floor(Math.random() * 14)} bpm`
          : notifyCharUuid === '0x2A6E'
            ? `${(21.5 + Math.random() * 2.2).toFixed(1)} °C`
            : `${48 + Math.floor(Math.random() * 16)}%`;
      setValues((prev) => ({ ...prev, [key]: nextVal }));
      setEvents((prev) => [`NOTIFY ${notifyCharUuid} → ${nextVal}`, ...prev].slice(0, 10));
    }, 1800);
    return () => window.clearInterval(t);
  }, [connectedDevice, notifyCharUuid]);

  const handleScan = () => {
    onInteracted();
    setScanned(true);
    setEvents((p) => [advertising ? 'Scan complete: 3 BLE peripherals advertising.' : 'Advertising OFF — no active beacons found.', ...p].slice(0, 10));
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · GAP &amp; GATT Profile Explorer
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">BLE Advertising &amp; GATT Service Lab</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setAdvertising((v) => !v);
              if (advertising) {
                setConnectedId(null);
                setNotifyCharUuid(null);
              }
              onInteracted();
            }}
            className={`flex items-center gap-1 border px-2.5 py-1 text-[11px] font-medium ${
              advertising ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#5C5C58]'
            }`}
          >
            <Radio className="h-3 w-3" /> {advertising ? 'Advertising ON' : 'Advertising OFF'}
          </button>
          <button
            onClick={handleScan}
            className="flex items-center gap-1 bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Search className="h-3 w-3" /> Scan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        {/* Nearby Peripherals */}
        <div className="lg:col-span-2 space-y-2">
          <div className="font-mono text-[10px] uppercase text-[#5C5C58]">Nearby BLE Devices (GAP)</div>
          {!advertising || !scanned ? (
            <div className="border border-dashed border-[#DCDCD6] bg-[#FAFAF8] px-3 py-6 text-center text-[11px] text-[#8E8E88]">
              Turn Advertising ON and click Scan to discover nearby peripherals.
            </div>
          ) : (
            PERIPHERALS.map((p) => {
              const isConn = connectedId === p.id;
              return (
                <div key={p.id} className={`border p-2.5 ${isConn ? 'border-[#0284C7] bg-[#F0F9FF]' : 'border-[#DCDCD6] bg-[#FAFAF8]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Bluetooth className={`h-3.5 w-3.5 shrink-0 ${isConn ? 'text-[#0284C7]' : 'text-[#5C5C58]'}`} />
                      <span className="truncate text-[12px] font-semibold text-[#141414]">{p.name}</span>
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">{p.rssi} dBm</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[#5C5C58]">UUID {p.serviceUuid}</span>
                    <button
                      onClick={() => {
                        onInteracted();
                        setConnectedId(isConn ? null : p.id);
                        setNotifyCharUuid(null);
                        setEvents((prev) => [isConn ? `Disconnected from ${p.name}` : `Connected GATT session → ${p.name}`, ...prev].slice(0, 10));
                      }}
                      className={`border px-2 py-0.5 text-[10.5px] font-medium ${
                        isConn ? 'border-[#B42318] bg-white text-[#B42318]' : 'border-[#141414] bg-[#141414] text-white'
                      }`}
                    >
                      {isConn ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* GATT Explorer */}
        <div className="lg:col-span-3 space-y-2">
          <div className="font-mono text-[10px] uppercase text-[#5C5C58]">
            {connectedDevice ? `GATT Service · ${connectedDevice.serviceName} (${connectedDevice.serviceUuid})` : 'GATT Explorer (Select a device)'}
          </div>
          {!connectedDevice ? (
            <div className="border border-dashed border-[#DCDCD6] bg-[#FAFAF8] px-3 py-8 text-center text-[11.5px] text-[#8E8E88]">
              Connect to a BLE peripheral on the left to inspect its Services and Characteristics.
            </div>
          ) : (
            <div className="space-y-2">
              {connectedDevice.characteristics.map((c) => {
                const key = `${connectedDevice.id}:${c.uuid}`;
                const val = values[key] ?? c.value;
                const isNotifying = notifyCharUuid === c.uuid;
                return (
                  <div key={c.uuid} className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[12px] font-semibold text-[#141414]">{c.name}</div>
                        <div className="font-mono text-[10px] text-[#5C5C58]">
                          Characteristic {c.uuid} · {c.props.join(' / ')}
                        </div>
                      </div>
                      <div className="font-mono text-[13px] font-bold text-[#0284C7]">{val}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.props.includes('READ') && (
                        <button
                          onClick={() => {
                            onInteracted();
                            setEvents((p) => [`READ ${c.uuid} → ${val}`, ...p].slice(0, 10));
                          }}
                          className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[10.5px] font-medium hover:border-[#141414]"
                        >
                          Read
                        </button>
                      )}
                      {c.props.includes('NOTIFY') && (
                        <button
                          onClick={() => {
                            onInteracted();
                            setNotifyCharUuid(isNotifying ? null : c.uuid);
                            setEvents((p) => [isNotifying ? `Unsubscribed ${c.uuid}` : `Subscribed NOTIFY ${c.uuid}`, ...p].slice(0, 10));
                          }}
                          className={`flex items-center gap-1 border px-2.5 py-1 text-[10.5px] font-medium ${
                            isNotifying ? 'border-[#1D6E48] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#DCDCD6] bg-white hover:border-[#141414]'
                          }`}
                        >
                          <Bell className="h-3 w-3" /> {isNotifying ? 'Stop Notify' : 'Subscribe'}
                        </button>
                      )}
                      {c.props.includes('WRITE') && (
                        <div className="flex items-center gap-1">
                          <input
                            value={writeDraft}
                            onChange={(e) => setWriteDraft(e.target.value)}
                            className="w-20 border border-[#DCDCD6] bg-white px-2 py-1 font-mono text-[10.5px]"
                          />
                          <button
                            onClick={() => {
                              onInteracted();
                              setValues((prev) => ({ ...prev, [key]: writeDraft }));
                              setEvents((p) => [`WRITE ${c.uuid} ← "${writeDraft}" (ACK)`, ...p].slice(0, 10));
                            }}
                            className="bg-[#141414] px-2.5 py-1 text-[10.5px] font-medium text-white"
                          >
                            Write
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border border-[#DCDCD6] bg-[#17191E] p-2.5 font-mono text-[10.5px] text-[#BAE6FD]">
            <div className="mb-1 text-[9.5px] uppercase text-[#9CA3AF]">BLE Transaction Log</div>
            <div className="cp-scroll max-h-28 space-y-0.5 overflow-y-auto">
              {events.length === 0 ? (
                <div className="text-[#6B7280]">No GATT operations yet.</div>
              ) : (
                events.map((e, i) => <div key={i}>{e}</div>)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
