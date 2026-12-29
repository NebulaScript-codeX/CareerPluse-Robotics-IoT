import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { terminalKey } from './circuitSolver';
import type { CircuitSimulationResult, PlacedComponent, WireConnection } from '../types/platform';

export type WireFlowKind = 'off' | 'power' | 'signal' | 'ground' | 'ac' | 'short';

export interface WireFlowState {
  active: boolean;
  kind: WireFlowKind;
  /** +1 = from -> to, -1 = to -> from */
  direction: 1 | -1;
  /** Cycles per second along wire length */
  speed: number;
  voltage: number;
  colorHex: number;
  colorCss: string;
  label: string;
  oscillate: boolean;
}

const OFF_STATE: WireFlowState = {
  active: false,
  kind: 'off',
  direction: 1,
  speed: 0,
  voltage: 0,
  colorHex: 0x000000,
  colorCss: '#8E8E88',
  label: 'No active flow',
  oscillate: false,
};

const SOURCE_ROLES = new Set(['power']);
const SINK_ROLES = new Set(['ground']);
const OUTPUT_HINT_RE = /\b(tx|out|trig|echo|pwm|dac|scl|sda|mosi|sck|sig|data|d\d+|gpio\d*|io\d+|q\d+)\b/i;

function isPowerRole(role: string | undefined, termId: string): boolean {
  if (role && SOURCE_ROLES.has(role)) return true;
  return /^(pos|vcc|vin|5v|3v3|3\.3v|l_in|l_out|line|live)$/i.test(termId);
}

function isGroundRole(role: string | undefined, termId: string): boolean {
  if (role && SINK_ROLES.has(role)) return true;
  return /^(neg|gnd|gnd2|n_in|n_out|neutral)$/i.test(termId);
}

function getEndpointRole(comp: PlacedComponent | undefined, terminalId: string) {
  if (!comp) return { role: undefined as string | undefined, termLabel: terminalId };
  const spec = COMPONENT_CATALOG[comp.typeId];
  const term = spec?.terminals.find((t) => t.id === terminalId);
  return { role: term?.role, termLabel: term?.label ?? terminalId };
}

/**
 * Computes live voltage/signal pulse state and flow direction for a wire
 * directly from the circuit solver result.
 */
export function classifyWireFlow(
  wire: WireConnection,
  components: PlacedComponent[],
  sim: CircuitSimulationResult
): WireFlowState {
  if (!sim.running || wire.broken) return OFF_STATE;

  const fromComp = components.find((c) => c.instanceId === wire.fromInstanceId);
  const toComp = components.find((c) => c.instanceId === wire.toInstanceId);
  const fromKey = terminalKey(wire.fromInstanceId, wire.fromTerminalId);
  const toKey = terminalKey(wire.toInstanceId, wire.toTerminalId);

  const vA = sim.nodeVoltages[fromKey] ?? 0;
  const vB = sim.nodeVoltages[toKey] ?? 0;
  const voltage = Math.max(Math.abs(vA), Math.abs(vB));

  const fromInfo = getEndpointRole(fromComp, wire.fromTerminalId);
  const toInfo = getEndpointRole(toComp, wire.toTerminalId);
  const fromIsPower = isPowerRole(fromInfo.role, wire.fromTerminalId);
  const toIsPower = isPowerRole(toInfo.role, wire.toTerminalId);
  const fromIsGround = isGroundRole(fromInfo.role, wire.fromTerminalId);
  const toIsGround = isGroundRole(toInfo.role, wire.toTerminalId);

  const fromMa = Math.abs(sim.branchCurrentsMa[wire.fromInstanceId] ?? 0);
  const toMa = Math.abs(sim.branchCurrentsMa[wire.toInstanceId] ?? 0);
  const wireMa = wire.currentMa ?? Math.max(fromMa, toMa);
  const hasLoopCurrent = sim.totalCurrentMa > 0.2 || wireMa > 0.15;

  // Direction: prefer real voltage gradient; fall back to engineering role convention
  let direction: 1 | -1 = 1;
  if (Math.abs(vA - vB) > 0.06) {
    direction = vA >= vB ? 1 : -1;
  } else if (fromIsPower && !toIsPower) {
    direction = 1;
  } else if (toIsPower && !fromIsPower) {
    direction = -1;
  } else if (toIsGround && !fromIsGround) {
    direction = 1;
  } else if (fromIsGround && !toIsGround) {
    direction = -1;
  } else if (OUTPUT_HINT_RE.test(wire.fromTerminalId) && !OUTPUT_HINT_RE.test(wire.toTerminalId)) {
    direction = 1;
  } else if (OUTPUT_HINT_RE.test(wire.toTerminalId) && !OUTPUT_HINT_RE.test(wire.fromTerminalId)) {
    direction = -1;
  }

  // Short-circuit warning flow takes highest visual priority
  if (sim.shortCircuitDetected && voltage > 0.1) {
    return {
      active: true,
      kind: 'short',
      direction,
      speed: 1.9,
      voltage,
      colorHex: 0xdc2626,
      colorCss: '#DC2626',
      label: `Short Fault · ${voltage.toFixed(1)} V`,
      oscillate: false,
    };
  }

  // AC mains live path (>= 50 V)
  if (voltage >= 50) {
    return {
      active: true,
      kind: 'ac',
      direction,
      speed: 0.72 + Math.min(0.6, (wireMa / 1000) * 0.15),
      voltage,
      colorHex: 0xea580c,
      colorCss: '#EA580C',
      label: `AC Live · ${voltage.toFixed(0)} V`,
      oscillate: true,
    };
  }

  // Compute smooth DC pulse speed scaled by current activity
  const speedBase = Math.min(1.45, Math.max(0.42, 0.44 + Math.min(wireMa, 40) * 0.018));

  // Ground return path with active closed-loop current
  if (voltage < 0.45 && (fromIsGround || toIsGround) && hasLoopCurrent) {
    return {
      active: true,
      kind: 'ground',
      direction,
      speed: speedBase * 0.85,
      voltage,
      colorHex: 0x10b981,
      colorCss: '#10B981',
      label: `GND Return · ${wireMa > 0.1 ? `${wireMa.toFixed(1)} mA` : `${sim.totalCurrentMa.toFixed(1)} mA`}`,
      oscillate: false,
    };
  }

  // Energized power rail / supply conductor
  if (voltage >= 2.0 && (fromIsPower || toIsPower)) {
    return {
      active: true,
      kind: 'power',
      direction,
      speed: speedBase,
      voltage,
      colorHex: 0xf59e0b,
      colorCss: '#F59E0B',
      label: `Power · ${voltage.toFixed(1)} V`,
      oscillate: false,
    };
  }

  // Active logic / PWM / sensor / branch voltage
  if (voltage >= 0.45) {
    return {
      active: true,
      kind: 'signal',
      direction,
      speed: speedBase * 1.05,
      voltage,
      colorHex: 0x0ea5e9,
      colorCss: '#0EA5E9',
      label: `Signal · ${voltage.toFixed(1)} V`,
      oscillate: false,
    };
  }

  // Low-voltage closed branch with real current even near 0V node
  if (wireMa > 0.25 && (fromInfo.role === 'passive' || toInfo.role === 'passive' || fromInfo.role === 'cathode' || toInfo.role === 'cathode')) {
    return {
      active: true,
      kind: 'ground',
      direction,
      speed: speedBase * 0.82,
      voltage,
      colorHex: 0x10b981,
      colorCss: '#10B981',
      label: `Current · ${wireMa.toFixed(1)} mA`,
      oscillate: false,
    };
  }

  return OFF_STATE;
}
