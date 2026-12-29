import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileKey2,
  Lock,
  ShieldCheck,
  ShieldOff,
  Unlock,
} from 'lucide-react';
import {
  computeIntegrityDigest,
  verifyDeviceAuth,
  verifyFirmwarePackage,
  type FirmwarePackage,
  type SecureDevice,
  type SecurityAlert,
} from '../../../platform/engine/cyberSecurityEngine';

interface LabProps {
  onInteracted: () => void;
}

/* 1. Device Authentication Lab (m12-l1) */
export function M12DeviceAuthLab({ onInteracted }: LabProps) {
  const [requireTls, setRequireTls] = useState(true);
  const [devices, setDevices] = useState<SecureDevice[]>([
    { id: 'esp-01', name: 'Bay Sensor 01', certFingerprint: 'CA:4A:91:E2', tokenValid: true, authorized: true, status: 'CONNECTED', firmwareVersion: '2.0.4', role: 'sensor', tlsEnabled: true },
    { id: 'rogue-99', name: 'Unknown Node', certFingerprint: 'UNTRUSTED', tokenValid: false, authorized: false, status: 'REJECTED', firmwareVersion: '0.9.1', role: 'sensor', tlsEnabled: false },
  ]);
  const [resultMsg, setResultMsg] = useState('Click "Test Auth" on any device to evaluate CA policy.');

  const testAuth = (d: SecureDevice) => {
    onInteracted();
    const res = verifyDeviceAuth(d, requireTls);
    setResultMsg(`${d.id}: ${res.allowed ? 'ALLOWED' : 'REJECTED'} — ${res.reason}`);
  };

  const revoke = (id: string) => {
    onInteracted();
    setDevices((p) => p.map((d) => (d.id === id ? { ...d, status: 'REVOKED' } : d)));
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
        <span className="font-semibold">Gateway Policy: Require TLS 1.3 + Enrolled Certificate</span>
        <button type="button" onClick={() => { onInteracted(); setRequireTls((r) => !r); }} className={`rounded px-2.5 py-1 text-[10px] font-bold ${requireTls ? 'bg-neutral-900 text-white' : 'bg-amber-200 text-amber-950'}`}>
          {requireTls ? 'ENFORCED' : 'PERMISSIVE'}
        </button>
      </div>
      <div className="space-y-2">
        {devices.map((d) => (
          <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2">
            <div>
              <div className="font-bold">{d.name} ({d.id})</div>
              <div className="font-mono text-[10px] text-neutral-500">Cert: {d.certFingerprint} · Status: {d.status}</div>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => testAuth(d)} className="rounded bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold text-white">Test Auth</button>
              {d.status !== 'REVOKED' && d.authorized && (
                <button type="button" onClick={() => revoke(d.id)} className="rounded border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-900">Revoke</button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-neutral-950 p-2.5 font-mono text-[11px] text-neutral-200">{resultMsg}</div>
    </div>
  );
}

/* 2. Secure Communication Lab (m12-l2) */
export function M12SecureCommLab({ onInteracted }: LabProps) {
  const [tlsOn, setTlsOn] = useState(false);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Simulated Channel Encryption Mode</span>
        <button
          type="button"
          onClick={() => { onInteracted(); setTlsOn((t) => !t); }}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${tlsOn ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-neutral-950'}`}
        >
          {tlsOn ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          {tlsOn ? 'TLS 1.3 Encrypted (Port 8883)' : 'Plaintext MQTT (Port 1883)'}
        </button>
      </div>
      <div className="rounded-xl border border-neutral-200 bg-neutral-950 p-3 font-mono text-[11px] text-neutral-200">
        {tlsOn
          ? 'WIRE FRAME [TLSv1.3 AES-256-GCM]: 17 03 03 00 4a 8f c1 09 3e b4 7a 12 9d ... (payload protected)'
          : 'WIRE FRAME [PLAINTEXT]: PUBLISH sensors/room1 {"deviceId":"esp-01","token":"secret123","tempC":24.6}'}
      </div>
    </div>
  );
}

/* 3. Firmware Security Lab (m12-l3) */
export function M12FirmwareSecurityLab({ onInteracted }: LabProps) {
  const basePayload = 'CareerPluse-ESP32-v2.1.0-telemetry';
  const expected = computeIntegrityDigest(`2.1.0|CareerPluse Team|${basePayload}`);
  const [tampered, setTampered] = useState(false);
  const [trustedSigner, setTrustedSigner] = useState(true);

  const pkg: FirmwarePackage = {
    id: 'pkg-210',
    version: '2.1.0',
    author: 'CareerPluse Team',
    payloadSummary: basePayload,
    expectedDigest: expected,
    signedBy: trustedSigner ? 'CareerPluse CA Root' : 'Unknown Self-Signed',
    tampered,
  };
  const check = verifyFirmwarePackage(pkg);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { onInteracted(); setTampered((t) => !t); }} className={`rounded-lg border px-3 py-1.5 font-semibold ${tampered ? 'border-red-300 bg-red-50 text-red-900' : 'border-neutral-300 bg-white'}`}>
          {tampered ? 'Tamper Simulated (ON)' : 'Simulate Payload Tamper'}
        </button>
        <button type="button" onClick={() => { onInteracted(); setTrustedSigner((s) => !s); }} className={`rounded-lg border px-3 py-1.5 font-semibold ${trustedSigner ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
          Signer: {pkg.signedBy}
        </button>
      </div>
      <div className={`rounded-xl border p-3 ${check.valid ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'}`}>
        <div className="flex items-center gap-2 font-bold">
          <FileKey2 className="h-4 w-4" />
          {check.valid ? 'SIGNATURE VERIFIED — SAFE TO STAGE' : 'VERIFICATION FAILED — REJECTED'}
        </div>
        <div className="mt-1 font-mono text-[10px]">Expected: {pkg.expectedDigest}</div>
        <div className="font-mono text-[10px]">Computed: {check.computedDigest}</div>
        <div className="mt-1">{check.reason}</div>
      </div>
    </div>
  );
}

/* 4. RBAC Access Control Lab (m12-l4) */
export function M12AccessControlLab({ onInteracted }: LabProps) {
  const [matrix, setMatrix] = useState([
    { role: 'sensor', publish: true, config: false, ota: false, revoke: false },
    { role: 'gateway', publish: true, config: true, ota: false, revoke: false },
    { role: 'operator', publish: false, config: true, ota: true, revoke: false },
    { role: 'admin', publish: true, config: true, ota: true, revoke: true },
  ]);

  const toggle = (role: string, key: 'publish' | 'config' | 'ota' | 'revoke') => {
    onInteracted();
    setMatrix((p) => p.map((r) => (r.role === role ? { ...r, [key]: !r[key] } : r)));
  };

  return (
    <div className="overflow-auto rounded-xl border border-neutral-200 bg-white text-xs">
      <table className="w-full text-center">
        <thead className="bg-neutral-50 text-[11px] uppercase text-neutral-500">
          <tr>
            <th className="px-3 py-2 text-left">Role</th>
            <th className="px-2 py-2">Publish</th>
            <th className="px-2 py-2">Config</th>
            <th className="px-2 py-2">OTA Push</th>
            <th className="px-2 py-2">Revoke Keys</th>
          </tr>
        </thead>
        <tbody>
          {matrix.map((r) => (
            <tr key={r.role} className="border-t border-neutral-100">
              <td className="px-3 py-2 text-left font-bold capitalize">{r.role}</td>
              {(['publish', 'config', 'ota', 'revoke'] as const).map((k) => (
                <td key={k} className="px-2 py-2">
                  <button
                    type="button"
                    onClick={() => toggle(r.role, k)}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${r[k] ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-100 text-neutral-400'}`}
                  >
                    {r[k] ? 'ALLOW' : 'DENY'}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* 5. Secure OTA Update Lab (m12-l5) */
export function M12OtaSecurityLab({ onInteracted }: LabProps) {
  const [slotA, setSlotA] = useState('v2.0.4 (Verified Active)');
  const [slotB, setSlotB] = useState('Empty');
  const [status, setStatus] = useState('Ready to stage signed OTA v2.1.0 to Slot B.');

  const stage = (failHealthCheck: boolean) => {
    onInteracted();
    if (failHealthCheck) {
      setSlotB('v2.1.0 (Health check FAILED)');
      setSlotA('v2.0.4 (Auto-Rollback Active)');
      setStatus('Canary health check failed -> Automatically rolled back to Slot A v2.0.4!');
    } else {
      setSlotB('v2.1.0 (Promoted Active)');
      setSlotA('v2.0.4 (Fallback Ready)');
      setStatus('Signature verified & health check passed -> Promoted v2.1.0 cleanly!');
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-3"><div className="text-[10px] uppercase text-neutral-500">Flash Slot A</div><div className="mt-1 font-mono font-bold">{slotA}</div></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-3"><div className="text-[10px] uppercase text-neutral-500">Flash Slot B</div><div className="mt-1 font-mono font-bold">{slotB}</div></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => stage(false)} className="rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">Deploy Healthy v2.1.0</button>
        <button type="button" onClick={() => stage(true)} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">Simulate Failed Boot (Rollback)</button>
      </div>
      <div className="rounded-xl bg-neutral-50 p-2.5 text-neutral-700">{status}</div>
    </div>
  );
}

/* 6. Defensive SOC Alert Triage Lab (m12-l6) */
export function M12ThreatDefenseLab({ onInteracted }: LabProps) {
  const [alerts, setAlerts] = useState<SecurityAlert[]>([
    { id: 'sa-1', time: '10:02:14', deviceId: 'rogue-99', category: 'UNAUTHORIZED_DEVICE', severity: 'HIGH', summary: 'Unenrolled device attempted gateway connect.', resolved: false },
    { id: 'sa-2', time: '10:04:41', deviceId: 'node-04', category: 'PLAINTEXT_TRAFFIC', severity: 'MEDIUM', summary: 'Plaintext MQTT frame detected on segment B.', resolved: false },
  ]);

  const resolve = (id: string, action: string) => {
    onInteracted();
    setAlerts((p) => p.map((a) => (a.id === id ? { ...a, resolved: true, actionTaken: action } : a)));
  };

  return (
    <div className="space-y-2 text-xs">
      {alerts.map((a) => (
        <div key={a.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${a.resolved ? 'border-emerald-200 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
          <div className="flex items-start gap-2">
            {a.resolved ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700" /> : <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-700" />}
            <div>
              <div className="font-bold">[{a.severity}] {a.category} — {a.deviceId}</div>
              <div className="text-[11px] text-neutral-600">{a.resolved ? `Resolved: ${a.actionTaken}` : a.summary}</div>
            </div>
          </div>
          {!a.resolved && (
            <div className="flex gap-1.5">
              <button type="button" onClick={() => resolve(a.id, 'Isolated Device')} className="inline-flex items-center gap-1 rounded bg-neutral-900 px-2 py-1 text-[10px] font-semibold text-white"><ShieldOff className="h-3 w-3" /> Isolate</button>
              <button type="button" onClick={() => resolve(a.id, 'Blocked & Logged')} className="inline-flex items-center gap-1 rounded border border-neutral-300 bg-white px-2 py-1 text-[10px] font-semibold"><ShieldCheck className="h-3 w-3" /> Block</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
