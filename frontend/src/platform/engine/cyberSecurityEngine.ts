/**
 * Module 12 — Defensive IoT Cybersecurity Simulation Engine.
 * Strictly synthetic & isolated (no offensive tooling): device auth registry,
 * deterministic firmware digest verification, RBAC permissions, OTA rollback & SOC triage.
 */

export interface SecureDevice {
  id: string;
  name: string;
  certFingerprint: string;
  tokenValid: boolean;
  authorized: boolean;
  status: 'CONNECTED' | 'REJECTED' | 'ISOLATED' | 'REVOKED';
  firmwareVersion: string;
  role: 'sensor' | 'gateway' | 'operator' | 'admin';
  tlsEnabled: boolean;
}

export interface FirmwarePackage {
  id: string;
  version: string;
  author: string;
  payloadSummary: string;
  expectedDigest: string;
  signedBy: string;
  tampered: boolean;
}

export interface SecurityAlert {
  id: string;
  time: string;
  deviceId: string;
  category: 'UNAUTHORIZED_DEVICE' | 'FIRMWARE_TAMPER' | 'CREDENTIAL_ABUSE' | 'PLAINTEXT_TRAFFIC';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  summary: string;
  resolved: boolean;
  actionTaken?: string;
}

export function computeIntegrityDigest(input: string): string {
  // Deterministic 64-bit-style hex fingerprint (educational FNV-1a double lane, zero external crypto deps)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (ch + i * 17) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `sim-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function verifyDeviceAuth(
  device: SecureDevice,
  requireCertAndTls: boolean
): { allowed: boolean; reason: string } {
  if (device.status === 'REVOKED') {
    return { allowed: false, reason: 'Credential revoked in CA CRL list.' };
  }
  if (!device.authorized) {
    return { allowed: false, reason: 'Device ID not enrolled in trusted registry.' };
  }
  if (!device.tokenValid) {
    return { allowed: false, reason: 'Missing or expired authentication token.' };
  }
  if (requireCertAndTls && !device.tlsEnabled) {
    return { allowed: false, reason: 'Policy requires TLS 1.3 mutual authentication; plaintext session blocked.' };
  }
  return { allowed: true, reason: `Authenticated via ${device.certFingerprint} (TLS ${device.tlsEnabled ? 'ON' : 'OFF'}).` };
}

export function verifyFirmwarePackage(pkg: FirmwarePackage): {
  valid: boolean;
  computedDigest: string;
  reason: string;
} {
  const effectivePayload = pkg.tampered ? `${pkg.payloadSummary}::MODIFIED_BYTES` : pkg.payloadSummary;
  const computedDigest = computeIntegrityDigest(`${pkg.version}|${pkg.author}|${effectivePayload}`);
  if (computedDigest !== pkg.expectedDigest) {
    return {
      valid: false,
      computedDigest,
      reason: 'Integrity mismatch: computed digest differs from signed manifest. Update REJECTED.',
    };
  }
  if (!pkg.signedBy.includes('CareerPluse CA')) {
    return {
      valid: false,
      computedDigest,
      reason: 'Untrusted signer certificate. Update REJECTED.',
    };
  }
  return {
    valid: true,
    computedDigest,
    reason: `Signature verified by ${pkg.signedBy}. Safe to stage OTA update.`,
  };
}
