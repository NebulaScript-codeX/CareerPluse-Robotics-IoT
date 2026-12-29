import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileKey2, ShieldCheck, ShieldOff, X } from 'lucide-react';
import {
  computeIntegrityDigest,
  verifyDeviceAuth,
  verifyFirmwarePackage,
  type SecureDevice,
  type SecurityAlert,
} from '../../engine/cyberSecurityEngine';

interface SecurityOpsConsoleProps {
  labId: string;
  onClose?: () => void;
}

export function SecurityOpsConsole({ labId, onClose }: SecurityOpsConsoleProps) {
  const [tab, setTab] = useState<'auth' | 'ota' | 'siem'>(
    labId === 'm12-lab-02' ? 'ota' : labId === 'm12-lab-03' ? 'siem' : 'auth'
  );
  const [requireTls, setRequireTls] = useState(true);
  const [devices, setDevices] = useState<SecureDevice[]>([
    { id: 'esp-01', name: 'Bay Sensor 01', certFingerprint: 'CA:4A:91:E2', tokenValid: true, authorized: true, status: 'CONNECTED', firmwareVersion: '2.0.4', role: 'sensor', tlsEnabled: true },
    { id: 'rogue-99', name: 'Unauthorized Node', certFingerprint: 'UNTRUSTED', tokenValid: false, authorized: false, status: 'REJECTED', firmwareVersion: '0.8.0', role: 'sensor', tlsEnabled: false },
  ]);
  const [tampered, setTampered] = useState(false);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([
    { id: 'sa-1', time: '10:02:14', deviceId: 'rogue-99', category: 'UNAUTHORIZED_DEVICE', severity: 'HIGH', summary: 'Unenrolled node rejected by TLS gateway.', resolved: false },
    { id: 'sa-2', time: '10:05:19', deviceId: 'ota-pkg', category: 'FIRMWARE_TAMPER', severity: 'CRITICAL', summary: 'Modified test digest detected in sandbox.', resolved: false },
  ]);
  const [authLog, setAuthLog] = useState('Click "Test" on any device to evaluate policy.');

  const basePayload = 'CareerPluse-ESP32-v2.1.0-signed';
  const digest = computeIntegrityDigest(`2.1.0|CareerPluse Team|${basePayload}`);
  const pkgCheck = verifyFirmwarePackage({
    id: 'ota-210',
    version: '2.1.0',
    author: 'CareerPluse Team',
    payloadSummary: basePayload,
    expectedDigest: digest,
    signedBy: 'CareerPluse CA Root',
    tampered,
  });

  return (
    <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-neutral-900" />
          <span className="text-xs font-bold text-neutral-900">Security Ops Console (Isolated Sandbox)</span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600">{labId}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Close console">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-100 px-4 py-2 text-xs">
        {(['auth', 'ota', 'siem'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-lg px-2.5 py-1 font-semibold uppercase ${tab === k ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            {k}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-4 text-xs">
        {tab === 'auth' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
              <span className="font-semibold">Require TLS 1.3 + Enrolled Cert</span>
              <button type="button" onClick={() => setRequireTls((r) => !r)} className="rounded bg-neutral-900 px-2 py-0.5 text-[10px] font-bold text-white">{requireTls ? 'ON' : 'OFF'}</button>
            </div>
            {devices.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2">
                <div>
                  <div className="font-bold">{d.name} ({d.id})</div>
                  <div className="font-mono text-[10px] text-neutral-500">{d.status} · {d.certFingerprint}</div>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => { const res = verifyDeviceAuth(d, requireTls); setAuthLog(`${d.id}: ${res.allowed ? 'ALLOWED' : 'REJECTED'} — ${res.reason}`); }} className="rounded bg-neutral-900 px-2 py-1 text-[10px] font-semibold text-white">Test</button>
                  {d.authorized && d.status !== 'REVOKED' && (
                    <button type="button" onClick={() => setDevices((p) => p.map((x) => (x.id === d.id ? { ...x, status: 'REVOKED' } : x)))} className="rounded border border-red-300 bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-900">Revoke</button>
                  )}
                </div>
              </div>
            ))}
            <div className="rounded-lg bg-neutral-950 p-2.5 font-mono text-[11px] text-neutral-200">{authLog}</div>
          </div>
        )}

        {tab === 'ota' && (
          <div className="space-y-3">
            <button type="button" onClick={() => setTampered((t) => !t)} className={`rounded-lg border px-3 py-1.5 font-semibold ${tampered ? 'border-red-300 bg-red-50 text-red-900' : 'border-neutral-300 bg-white'}`}>
              {tampered ? 'Tamper Simulation: ON' : 'Simulate Payload Tamper'}
            </button>
            <div className={`rounded-xl border p-3 ${pkgCheck.valid ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'}`}>
              <div className="flex items-center gap-1.5 font-bold"><FileKey2 className="h-4 w-4" /> {pkgCheck.valid ? 'SIGNATURE VALID' : 'REJECTED — TAMPERED'}</div>
              <div className="mt-1 font-mono text-[10px]">Expected: {digest}</div>
              <div className="font-mono text-[10px]">Computed: {pkgCheck.computedDigest}</div>
              <div className="mt-1">{pkgCheck.reason}</div>
            </div>
          </div>
        )}

        {tab === 'siem' && (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div key={a.id} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${a.resolved ? 'border-emerald-200 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
                <div className="flex items-center gap-2">
                  {a.resolved ? <CheckCircle2 className="h-4 w-4 text-emerald-700" /> : <AlertTriangle className="h-4 w-4 text-amber-700" />}
                  <div>
                    <div className="font-bold">[{a.severity}] {a.category}</div>
                    <div className="text-[10px] text-neutral-600">{a.resolved ? a.actionTaken : a.summary}</div>
                  </div>
                </div>
                {!a.resolved && (
                  <button type="button" onClick={() => setAlerts((p) => p.map((x) => (x.id === a.id ? { ...x, resolved: true, actionTaken: 'Contained & logged' } : x)))} className="inline-flex items-center gap-1 rounded bg-neutral-900 px-2 py-1 text-[10px] font-semibold text-white">
                    <ShieldOff className="h-3 w-3" /> Contain
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
