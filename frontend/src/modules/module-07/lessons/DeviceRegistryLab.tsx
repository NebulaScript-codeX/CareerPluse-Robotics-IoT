import { useState } from 'react';
import { Plus, Power, Trash2 } from 'lucide-react';
import {
  registerVirtualDevice,
  type IotDeviceCategory,
  type VirtualIotDevice,
} from '../../../platform/engine/iotSimulationEngine';

interface DeviceRegistryLabProps {
  onInteracted: () => void;
}

const INITIAL_DEVICES: VirtualIotDevice[] = [
  {
    id: 'gw-lab-01',
    name: 'Bench Edge Gateway',
    category: 'gateway',
    model: 'CP-GW-200',
    protocol: 'mqtt',
    location: 'Lab Rack A',
    firmware: 'v2.4.1',
    status: 'active',
    registeredAt: '2026-12-25T08:00:00.000Z',
    lastSeenAt: '2026-12-25T09:15:00.000Z',
    ipAddress: '192.168.1.42',
    metadata: { owner: 'Robotics Lab' },
  },
  {
    id: 'esp32-node-01',
    name: 'Greenhouse Climate Node',
    category: 'mcu',
    model: 'ESP32-WROOM-32',
    protocol: 'wifi',
    location: 'Bay 2 North',
    firmware: 'v1.8.0',
    status: 'active',
    registeredAt: '2026-12-25T08:12:00.000Z',
    lastSeenAt: '2026-12-25T09:14:00.000Z',
    ipAddress: '192.168.1.108',
    metadata: { sensor: 'DHT22' },
    batteryPct: 86,
  },
];

export function DeviceRegistryLab({ onInteracted }: DeviceRegistryLabProps) {
  const [devices, setDevices] = useState<VirtualIotDevice[]>(INITIAL_DEVICES);
  const [id, setId] = useState('lora-field-04');
  const [name, setName] = useState('Soil Moisture Node');
  const [category, setCategory] = useState<IotDeviceCategory>('sensor');
  const [model, setModel] = useState('SX1278 LoRa');
  const [protocol, setProtocol] = useState<VirtualIotDevice['protocol']>('lorawan');
  const [location, setLocation] = useState('Sector C');
  const [firmware, setFirmware] = useState('v1.2.0');
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    onInteracted();
    const res = registerVirtualDevice(devices, {
      id,
      name,
      category,
      model,
      protocol,
      location,
      firmware,
      metadata: { scope: 'local-sim' },
    });
    if (!res.ok) {
      setErrors(res.errors);
      setNotice(null);
      return;
    }
    setErrors([]);
    setDevices(res.list);
    setNotice(`Registered ${res.device!.id} with simulated IP ${res.device!.ipAddress}.`);
    setId(`node-${res.list.length + 10}`);
  };

  const toggleStatus = (deviceId: string) => {
    onInteracted();
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: d.status === 'active' ? 'deactivated' : 'active',
              lastSeenAt: new Date().toISOString(),
            }
          : d
      )
    );
  };

  const removeDevice = (deviceId: string) => {
    onInteracted();
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    setNotice(`Removed ${deviceId} from local registry.`);
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · Virtual Provisioning &amp; Identity
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Local IoT Device Registry Console</h4>
        </div>
        <div className="font-mono text-[11px] tabular-nums text-[#5C5C58]">
          {devices.filter((d) => d.status === 'active').length} active / {devices.length} total
        </div>
      </div>

      {/* Registration Form */}
      <form onSubmit={handleRegister} className="grid grid-cols-1 gap-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="Unique ID (e.g. sensor-01)"
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11.5px] focus:border-[#141414] focus:outline-none"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Device name"
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px] focus:border-[#141414] focus:outline-none"
        />
        <input
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Hardware model"
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px] focus:border-[#141414] focus:outline-none"
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px] focus:border-[#141414] focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as IotDeviceCategory)}
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px]"
        >
          <option value="sensor">Sensor</option>
          <option value="mcu">Microcontroller</option>
          <option value="gateway">Gateway</option>
          <option value="actuator">Actuator</option>
          <option value="router">Router</option>
          <option value="wearable">Wearable</option>
        </select>
        <select
          value={protocol}
          onChange={(e) => setProtocol(e.target.value as VirtualIotDevice['protocol'])}
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11.5px]"
        >
          <option value="wifi">Wi-Fi</option>
          <option value="mqtt">MQTT</option>
          <option value="lorawan">LoRaWAN</option>
          <option value="zigbee">Zigbee</option>
          <option value="ble">BLE</option>
          <option value="http">HTTP</option>
          <option value="ethernet">Ethernet</option>
        </select>
        <input
          value={firmware}
          onChange={(e) => setFirmware(e.target.value)}
          placeholder="Firmware (e.g. v1.0.0)"
          className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 font-mono text-[11.5px]"
        />
        <button
          type="submit"
          className="flex items-center justify-center gap-1 bg-[#141414] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
        >
          <Plus className="h-3.5 w-3.5" /> Register Device
        </button>
      </form>

      {errors.length > 0 && (
        <div className="border border-[#F3C6C3] bg-[#FEF3F2] px-3 py-2 text-[11.5px] text-[#B42318]">
          {errors.join(' ')}
        </div>
      )}
      {notice && (
        <div className="border border-[#B6E2CA] bg-[#EFFAF4] px-3 py-1.5 text-[11.5px] text-[#1D6E48]">{notice}</div>
      )}

      {/* Registry Table */}
      <div className="overflow-x-auto border border-[#DCDCD6]">
        <table className="w-full min-w-[600px] border-collapse text-left text-[11.5px]">
          <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[10px] uppercase text-[#5C5C58]">
            <tr>
              <th className="px-3 py-2">Device ID</th>
              <th className="px-3 py-2">Model / Protocol</th>
              <th className="px-3 py-2">Location</th>
              <th className="px-3 py-2">Sim IP</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEEEEB]">
            {devices.map((d) => (
              <tr key={d.id} className="hover:bg-[#FAFAF8]">
                <td className="px-3 py-2">
                  <div className="font-mono font-semibold text-[#141414]">{d.id}</div>
                  <div className="text-[10.5px] text-[#5C5C58]">{d.name}</div>
                </td>
                <td className="px-3 py-2">
                  <div>{d.model}</div>
                  <div className="font-mono text-[10px] uppercase text-[#0284C7]">{d.protocol} · {d.firmware}</div>
                </td>
                <td className="px-3 py-2 text-[#5C5C58]">{d.location}</td>
                <td className="px-3 py-2 font-mono tabular-nums text-[#141414]">{d.ipAddress}</td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-block border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      d.status === 'active'
                        ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                        : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#8E8E88]'
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => toggleStatus(d.id)}
                      title={d.status === 'active' ? 'Deactivate device' : 'Reactivate device'}
                      className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeDevice(d.id)}
                      title="Remove device"
                      className="border border-[#DCDCD6] p-1 text-[#8E8E88] hover:border-[#B42318] hover:text-[#B42318]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-[#8E8E88]">
        Simulator scope: Devices, IDs, and local 192.168.1.x addresses are validated in-memory for learning — no external cloud IoT fleet is provisioned.
      </div>
    </div>
  );
}
