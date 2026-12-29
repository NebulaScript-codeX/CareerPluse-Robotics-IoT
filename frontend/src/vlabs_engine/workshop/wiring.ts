import type { PinKind, PinRole, TerminalPin, WireConnection } from './types';

export interface WireCheckResult {
  valid: boolean;
  severity: 'ok' | 'warning' | 'error';
  faultTitle?: string;
  faultReason?: string;
  colorHex: number;
  cssColor: string;
}

const isPower = (k: PinKind) => k === 'vcc_12v' || k === 'vcc_5v' || k === 'vcc_bat';

export function getPinRole(kind: PinKind): PinRole {
  if (isPower(kind)) return 'POWER';
  if (kind === 'gnd') return 'GROUND';
  if (kind === 'digital_in' || kind === 'echo' || kind === 'analog') return 'INPUT';
  if (kind === 'digital_out' || kind === 'pwm' || kind === 'trig' || kind === 'motor_pos' || kind === 'motor_neg') {
    return 'OUTPUT';
  }
  return 'SIGNAL';
}

export function getRoleBadgeColor(role: PinRole): string {
  switch (role) {
    case 'POWER':
      return '#ef4444';
    case 'GROUND':
      return '#3b82f6';
    case 'INPUT':
      return '#22c55e';
    case 'OUTPUT':
      return '#f2b705';
    default:
      return '#38bdf8';
  }
}

export function validateWirePair(a: TerminalPin, b: TerminalPin): WireCheckResult {
  if (a.id === b.id) {
    return {
      valid: false,
      severity: 'error',
      faultTitle: 'Same Terminal',
      faultReason: 'Select two different terminals to create a connection.',
      colorHex: 0xef4444,
      cssColor: '#ef4444',
    };
  }

  // 1. Direct Power-to-Ground Short Circuit
  if ((isPower(a.kind) && b.kind === 'gnd') || (isPower(b.kind) && a.kind === 'gnd')) {
    return {
      valid: false,
      severity: 'error',
      faultTitle: 'Short Circuit (VCC → GND)',
      faultReason: `${a.label} connected directly to ${b.label} creates a zero-resistance short circuit! Remove this wire.`,
      colorHex: 0xef4444,
      cssColor: '#ef4444',
    };
  }

  // 2. Logic Overvoltage (12V rail into 5V logic/sensor/MCU signal pin)
  const highV = a.kind === 'vcc_12v' || b.kind === 'vcc_12v';
  const lowLogic =
    a.kind === 'vcc_5v' ||
    b.kind === 'vcc_5v' ||
    a.kind === 'pwm' ||
    b.kind === 'pwm' ||
    a.kind === 'digital_in' ||
    b.kind === 'digital_in' ||
    a.kind === 'digital_out' ||
    b.kind === 'digital_out' ||
    a.kind === 'trig' ||
    b.kind === 'trig' ||
    a.kind === 'echo' ||
    b.kind === 'echo' ||
    a.kind === 'analog' ||
    b.kind === 'analog';
  if (highV && lowLogic) {
    return {
      valid: false,
      severity: 'error',
      faultTitle: 'Overvoltage Damage Risk',
      faultReason: `Connecting a 12V supply rail (${a.label}) to a 5V logic pin (${b.label}) exceeds safe pin limits (5.5V).`,
      colorHex: 0xef4444,
      cssColor: '#ef4444',
    };
  }

  // 3. Network link incompatible with electrical power/ground
  if ((a.kind === 'net_link' && b.kind !== 'net_link') || (b.kind === 'net_link' && a.kind !== 'net_link')) {
    return {
      valid: false,
      severity: 'error',
      faultTitle: 'Incompatible Signal Class',
      faultReason: `Cannot connect a network data link directly to ${a.kind === 'net_link' ? b.label : a.label}.`,
      colorHex: 0xef4444,
      cssColor: '#ef4444',
    };
  }

  // 4. Reversed Motor Polarity (mechanically valid, spins opposite)
  if (
    (a.kind === 'motor_pos' && b.kind === 'motor_neg') ||
    (a.kind === 'motor_neg' && b.kind === 'motor_pos')
  ) {
    return {
      valid: true,
      severity: 'warning',
      faultTitle: 'Reversed Polarity',
      faultReason: `${a.label} → ${b.label} swaps motor polarity; shaft spins opposite to commanded direction.`,
      colorHex: 0xf59e0b,
      cssColor: '#f59e0b',
    };
  }

  // Valid nominal colors by signal class
  if (a.kind === 'net_link' && b.kind === 'net_link') {
    return { valid: true, severity: 'ok', colorHex: 0x38bdf8, cssColor: '#38bdf8' };
  }
  if (isPower(a.kind) || isPower(b.kind)) {
    return { valid: true, severity: 'ok', colorHex: 0xef4444, cssColor: '#ef4444' };
  }
  if (a.kind === 'gnd' && b.kind === 'gnd') {
    return { valid: true, severity: 'ok', colorHex: 0x3b82f6, cssColor: '#3b82f6' };
  }
  if (a.kind === 'motor_pos' || b.kind === 'motor_pos' || a.kind === 'motor_neg' || b.kind === 'motor_neg') {
    return { valid: true, severity: 'ok', colorHex: 0xf2b705, cssColor: '#f2b705' };
  }
  return { valid: true, severity: 'ok', colorHex: 0x22c55e, cssColor: '#22c55e' };
}

export function createWireConnection(
  pins: TerminalPin[],
  fromId: string,
  toId: string
): { wire?: WireConnection; error?: string } {
  const a = pins.find((p) => p.id === fromId);
  const b = pins.find((p) => p.id === toId);
  if (!a || !b) return { error: 'One or both terminals could not be found.' };
  const check = validateWirePair(a, b);
  return {
    wire: {
      id: [fromId, toId].sort().join('__'),
      fromPinId: fromId,
      toPinId: toId,
      color: check.colorHex,
      cssColor: check.cssColor,
      valid: check.valid,
      faultTitle: check.faultTitle,
      faultReason: check.faultReason,
    },
  };
}

export function hasWire(wires: WireConnection[], pinA: string, pinB: string): boolean {
  const key = [pinA, pinB].sort().join('__');
  return wires.some((w) => w.id === key);
}

export function hasValidWire(wires: WireConnection[], pinA: string, pinB: string): boolean {
  const key = [pinA, pinB].sort().join('__');
  return wires.some((w) => w.id === key && w.valid);
}
