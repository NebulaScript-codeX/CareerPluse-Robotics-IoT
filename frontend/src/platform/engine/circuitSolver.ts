import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type {
  CircuitSimulationResult,
  McuRuntimeState,
  MultimeterProbeState,
  PlacedComponent,
  WireConnection,
} from '../types/platform';

/**
 * CareerPluse Modified Nodal Analysis (MNA) DC Circuit Simulation Engine.
 *
 * Simulation Assumptions (documented transparently for students):
 * - Quasi-static DC resistive solver with ideal wires (< 0.01Ω).
 * - Voltage sources (5V, 3.3V, 9V) and MCU GPIO output pins are modeled with small
 *   internal source resistance (R_src = 0.5Ω for supplies, 25Ω for MCU pins) so short
 *   circuits remain numerically well-conditioned and clearly detectable.
 * - LEDs and diodes use a piecewise-linear conduction model (forward voltage Vf,
 *   series slope resistance Rs = 12Ω, reverse leakage resistance 100MΩ) solved over
 *   6 Gauss-Seidel / Newton fixed-point iterations.
 * - Electrolytic capacitors are treated as open-circuit at DC steady state.
 * - PWM outputs are represented by their time-averaged DC voltage (D * V_logic).
 */

export const terminalKey = (instanceId: string, terminalId: string) => `${instanceId}::${terminalId}`;

class UnionFind {
  parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = x;
    while (this.parent.get(curr) !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

interface BranchStamp {
  instanceId: string;
  n1: number; // -1 for ground
  n2: number;
  conductance: number;
  sourceCurrent: number; // Norton equivalent injected into n1 from n2
}

/** Simple Gaussian elimination with partial pivoting for small dense MNA systems */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivot = r;
      }
    }
    if (maxAbs < 1e-12) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }
  return M.map((row) => row[n]);
}

export function buildNetlist(
  components: PlacedComponent[],
  wires: WireConnection[]
): { uf: UnionFind; netByTerminal: Record<string, string> } {
  const uf = new UnionFind();

  // Register all terminals & internal breadboard connections
  for (const comp of components) {
    const spec = COMPONENT_CATALOG[comp.typeId];
    if (!spec) continue;
    for (const term of spec.terminals) {
      uf.find(terminalKey(comp.instanceId, term.id));
    }

    if (comp.typeId === 'breadboard') {
      // Top rails horizontally linked
      for (let i = 0; i < 5; i++) {
        uf.union(terminalKey(comp.instanceId, `rail_pos_${i}`), terminalKey(comp.instanceId, `rail_pos_${i + 1}`));
        uf.union(terminalKey(comp.instanceId, `rail_neg_${i}`), terminalKey(comp.instanceId, `rail_neg_${i + 1}`));
        uf.union(terminalKey(comp.instanceId, `rail_bpos_${i}`), terminalKey(comp.instanceId, `rail_bpos_${i + 1}`));
        uf.union(terminalKey(comp.instanceId, `rail_bneg_${i}`), terminalKey(comp.instanceId, `rail_bneg_${i + 1}`));
      }
      // Vertical 5-hole terminal strips (upper A..E linked, lower F..J linked, isolated across center gap)
      const upper = ['a', 'b', 'c', 'd', 'e'];
      const lower = ['f', 'g', 'h', 'i', 'j'];
      for (let c = 1; c <= 10; c++) {
        for (let r = 0; r < upper.length - 1; r++) {
          uf.union(
            terminalKey(comp.instanceId, `col_${c}_${upper[r]}`),
            terminalKey(comp.instanceId, `col_${c}_${upper[r + 1]}`)
          );
          uf.union(
            terminalKey(comp.instanceId, `col_${c}_${lower[r]}`),
            terminalKey(comp.instanceId, `col_${c}_${lower[r + 1]}`)
          );
        }
      }
    }

    // Internal Arduino GND tie
    if (comp.typeId === 'arduino_uno') {
      uf.union(terminalKey(comp.instanceId, 'GND'), terminalKey(comp.instanceId, 'GND2'));
    }

    // Closed switches & pressed buttons behave as low-resistance shorts (or stamped below)
    if (comp.typeId === 'toggle_switch' && comp.switchClosed && !comp.faulty) {
      uf.union(terminalKey(comp.instanceId, 'a'), terminalKey(comp.instanceId, 'b'));
    }
    if (comp.typeId === 'push_button' && comp.buttonPressed && !comp.faulty) {
      uf.union(terminalKey(comp.instanceId, 'a'), terminalKey(comp.instanceId, 'b'));
    }
  }

  // Merge wire connections (skipping intentionally broken wires for Lab 03 troubleshooting)
  for (const w of wires) {
    if (w.broken) continue;
    const k1 = terminalKey(w.fromInstanceId, w.fromTerminalId);
    const k2 = terminalKey(w.toInstanceId, w.toTerminalId);
    uf.union(k1, k2);
  }

  const netByTerminal: Record<string, string> = {};
  for (const k of uf.parent.keys()) {
    netByTerminal[k] = uf.find(k);
  }
  return { uf, netByTerminal };
}

/** Returns all terminal IDs internally connected to a breadboard hole for subtle hover highlighting */
export function getBreadboardNodeTerminals(terminalId: string): string[] {
  if (terminalId.startsWith('rail_pos_')) {
    return Array.from({ length: 6 }, (_, i) => `rail_pos_${i}`);
  }
  if (terminalId.startsWith('rail_neg_')) {
    return Array.from({ length: 6 }, (_, i) => `rail_neg_${i}`);
  }
  if (terminalId.startsWith('rail_bpos_')) {
    return Array.from({ length: 6 }, (_, i) => `rail_bpos_${i}`);
  }
  if (terminalId.startsWith('rail_bneg_')) {
    return Array.from({ length: 6 }, (_, i) => `rail_bneg_${i}`);
  }
  const m = /^col_(\d+)_([a-j])$/.exec(terminalId);
  if (m) {
    const col = m[1];
    const row = m[2];
    const group = ['a', 'b', 'c', 'd', 'e'].includes(row) ? ['a', 'b', 'c', 'd', 'e'] : ['f', 'g', 'h', 'i', 'j'];
    return group.map((r) => `col_${col}_${r}`);
  }
  return [terminalId];
}

export interface WireValidationResult {
  valid: boolean;
  severity: 'ok' | 'warning' | 'error';
  message: string;
}

const THREE_V3_BOARDS = new Set([
  'esp32_devkit',
  'nodemcu_esp8266',
  'rpi_pico',
  'stm32_bluepill',
  'rpi_4',
]);

/** Validates a proposed terminal-to-terminal wire before adding it to the circuit */
export function validateWireConnection(
  components: PlacedComponent[],
  wires: WireConnection[],
  fromInstanceId: string,
  fromTerminalId: string,
  toInstanceId: string,
  toTerminalId: string
): WireValidationResult {
  if (fromInstanceId === toInstanceId && fromTerminalId === toTerminalId) {
    return { valid: false, severity: 'error', message: 'Cannot connect a terminal to itself.' };
  }

  const duplicate = wires.some(
    (w) =>
      !w.broken &&
      ((w.fromInstanceId === fromInstanceId && w.fromTerminalId === fromTerminalId && w.toInstanceId === toInstanceId && w.toTerminalId === toTerminalId) ||
        (w.fromInstanceId === toInstanceId && w.fromTerminalId === toTerminalId && w.toInstanceId === fromInstanceId && w.toTerminalId === fromTerminalId))
  );
  if (duplicate) {
    return { valid: false, severity: 'warning', message: 'Duplicate wire: those two terminals are already connected.' };
  }

  const fromComp = components.find((c) => c.instanceId === fromInstanceId);
  const toComp = components.find((c) => c.instanceId === toInstanceId);
  if (!fromComp || !toComp) {
    return { valid: false, severity: 'error', message: 'One of the selected components is no longer on the workbench.' };
  }

  const fromTerm = COMPONENT_CATALOG[fromComp.typeId]?.terminals.find((t) => t.id === fromTerminalId);
  const toTerm = COMPONENT_CATALOG[toComp.typeId]?.terminals.find((t) => t.id === toTerminalId);
  if (!fromTerm || !toTerm) {
    return { valid: false, severity: 'error', message: 'Selected terminal could not be resolved.' };
  }

  // Warn about shorting both legs of the same passive/LED component
  if (fromInstanceId === toInstanceId && fromComp.typeId !== 'breadboard') {
    if (
      (fromComp.typeId.startsWith('resistor_') || fromComp.typeId.startsWith('led_')) &&
      ((fromTerminalId === 'a' && toTerminalId === 'b') ||
        (fromTerminalId === 'b' && toTerminalId === 'a') ||
        (fromTerminalId === 'anode' && toTerminalId === 'cathode') ||
        (fromTerminalId === 'cathode' && toTerminalId === 'anode'))
    ) {
      return {
        valid: true,
        severity: 'warning',
        message: `Both ${fromComp.label} terminals are now connected to the same electrical node (bypassing the component).`,
      };
    }
  }

  // Direct power-to-ground short check
  const isDirectShort =
    (fromTerm.role === 'power' && toTerm.role === 'ground') ||
    (fromTerm.role === 'ground' && toTerm.role === 'power');
  if (isDirectShort) {
    return {
      valid: true,
      severity: 'warning',
      message: 'Potential short circuit detected between a power rail and ground. Add a load or resistor.',
    };
  }

  // 5V -> 3.3V compatibility check
  const fromIs5V = fromTerm.role === 'power' && (fromTerm.voltage ?? fromComp.voltageSource ?? 0) >= 4.5;
  const toIs5V = toTerm.role === 'power' && (toTerm.voltage ?? toComp.voltageSource ?? 0) >= 4.5;
  if (
    (fromIs5V && THREE_V3_BOARDS.has(toComp.typeId) && (toTerm.role === 'gpio' || toTerm.role === 'adc' || toTerm.role === 'pwm')) ||
    (toIs5V && THREE_V3_BOARDS.has(fromComp.typeId) && (fromTerm.role === 'gpio' || fromTerm.role === 'adc' || fromTerm.role === 'pwm'))
  ) {
    return {
      valid: true,
      severity: 'warning',
      message: `Voltage mismatch: connecting 5V directly to a 3.3V ${THREE_V3_BOARDS.has(toComp.typeId) ? toComp.label : fromComp.label} pin can damage the board.`,
    };
  }

  return {
    valid: true,
    severity: 'ok',
    message: `Connected ${fromComp.label} · ${fromTerm.label} → ${toComp.label} · ${toTerm.label}.`,
  };
}

export function simulateCircuit(
  components: PlacedComponent[],
  wires: WireConnection[],
  running: boolean,
  mcuState?: McuRuntimeState | null
): CircuitSimulationResult {
  const assumptions = [
    'DC nodal solver with 6 fixed-point diode/LED iterations.',
    'Breadboard rails link horizontally; column groups link A–E and F–J vertically.',
    'LEDs modeled with Vf (2.0V Red, 2.1V Yellow, 2.2V Green) and Rs = 12Ω slope.',
    'PWM pins supply average DC voltage (dutyCycle × logicVoltage).',
  ];

  const { uf, netByTerminal } = buildNetlist(components, wires);

  // Identify ground reference nets
  const groundNets = new Set<string>();
  const voltageSources: { key: string; voltage: number; rInternal: number; label: string; instanceId: string }[] = [];
  const mcuPinVoltages: Record<number, number> = {};

  for (const comp of components) {
    if (
      comp.typeId === 'supply_5v' ||
      comp.typeId === 'supply_3v3' ||
      comp.typeId === 'battery_9v' ||
      comp.typeId === 'battery_4aa' ||
      comp.typeId === 'dc_bench_psu'
    ) {
      const spec = COMPONENT_CATALOG[comp.typeId];
      const v = comp.voltageSource ?? spec.voltageOutput ?? 5;
      groundNets.add(uf.find(terminalKey(comp.instanceId, 'neg')));
      voltageSources.push({
        key: terminalKey(comp.instanceId, 'pos'),
        voltage: v,
        rInternal: 0.4,
        label: comp.label,
        instanceId: comp.instanceId,
      });
    } else if (comp.typeId === 'ground_node') {
      groundNets.add(uf.find(terminalKey(comp.instanceId, 'gnd')));
    } else if (
      comp.typeId === 'arduino_uno' ||
      comp.typeId === 'esp32_devkit' ||
      comp.typeId === 'arduino_nano' ||
      comp.typeId === 'arduino_mega' ||
      comp.typeId === 'nodemcu_esp8266' ||
      comp.typeId === 'rpi_pico' ||
      comp.typeId === 'stm32_bluepill' ||
      comp.typeId === 'rpi_4'
    ) {
      const is3v3Only =
        comp.typeId === 'esp32_devkit' ||
        comp.typeId === 'nodemcu_esp8266' ||
        comp.typeId === 'rpi_pico' ||
        comp.typeId === 'stm32_bluepill' ||
        comp.typeId === 'rpi_4';
      const isEsp = is3v3Only;
      const logicV = is3v3Only ? 3.3 : 5.0;
      groundNets.add(uf.find(terminalKey(comp.instanceId, 'GND')));
      if (!isEsp) {
        groundNets.add(uf.find(terminalKey(comp.instanceId, 'GND2')));
        voltageSources.push({
          key: terminalKey(comp.instanceId, '5V'),
          voltage: 5.0,
          rInternal: 0.5,
          label: `${comp.label} 5V`,
          instanceId: comp.instanceId,
        });
      }
      voltageSources.push({
        key: terminalKey(comp.instanceId, '3V3'),
        voltage: 3.3,
        rInternal: 0.8,
        label: `${comp.label} 3.3V`,
        instanceId: comp.instanceId,
      });

      // Inject active GPIO/PWM output voltages from embedded runtime
      const spec = COMPONENT_CATALOG[comp.typeId];
      for (const term of spec.terminals) {
        if (term.pinNumber === undefined) continue;
        if (mcuState && mcuState.running && mcuState.pinModes[term.pinNumber] === 'OUTPUT') {
          const pwm = mcuState.pinPwm[term.pinNumber];
          const dig = mcuState.pinDigital[term.pinNumber] ?? 0;
          const outV = pwm !== undefined ? (pwm / 255) * logicV : dig ? logicV : 0;
          mcuPinVoltages[term.pinNumber] = outV;
          voltageSources.push({
            key: terminalKey(comp.instanceId, term.id),
            voltage: outV,
            rInternal: 25,
            label: `${comp.label} ${term.label}`,
            instanceId: comp.instanceId,
          });
        } else if (mcuState && mcuState.running && mcuState.pinModes[term.pinNumber] === 'INPUT_PULLUP') {
          voltageSources.push({
            key: terminalKey(comp.instanceId, term.id),
            voltage: logicV,
            rInternal: 20000,
            label: `${comp.label} ${term.label} (pull-up)`,
            instanceId: comp.instanceId,
          });
        }
      }
    } else if (comp.typeId === 'potentiometer') {
      // Potentiometer acts as a buffered analog divider if wired
      const ratio = Math.min(1, Math.max(0, comp.potPosition ?? 0.5));
      const vccNet = uf.find(terminalKey(comp.instanceId, 'vcc'));
      const gndNet = uf.find(terminalKey(comp.instanceId, 'gnd'));
      if (groundNets.has(gndNet) || groundNets.size > 0) {
        // We handle potentiometer resistance divider directly via resistor stamps below!
        void vccNet;
        void ratio;
      }
    } else if (comp.typeId === 'analog_sensor' || comp.typeId === 'hc_sr04' || comp.typeId === 'dht11_sensor') {
      const ratio = Math.min(1, Math.max(0, comp.sensorValue ?? 0.5));
      const sigV = ratio * (mcuState?.boardType === 'esp32_devkit' ? 3.3 : 5.0);
      voltageSources.push({
        key: terminalKey(comp.instanceId, 'sig'),
        voltage: sigV,
        rInternal: 1000,
        label: `${comp.label} AO`,
        instanceId: comp.instanceId,
      });
    } else if (comp.typeId === 'digital_sensor') {
      const sigV = comp.digitalSensorHigh ? 5.0 : 0.0;
      voltageSources.push({
        key: terminalKey(comp.instanceId, 'sig'),
        voltage: sigV,
        rInternal: 220,
        label: `${comp.label} DO`,
        instanceId: comp.instanceId,
      });
    } else if (comp.typeId === 'energy_meter_pzem') {
      // PZEM-004T models a 230 V AC RMS single-phase metered supply (L IN / N IN -> L OUT / N OUT)
      groundNets.add(uf.find(terminalKey(comp.instanceId, 'n_in')));
      voltageSources.push({
        key: terminalKey(comp.instanceId, 'l_in'),
        voltage: 230.0,
        rInternal: 0.25,
        label: `${comp.label} 230V AC`,
        instanceId: comp.instanceId,
      });
    }
  }

  // Assign contiguous node indices (0..N-1), with all ground nets mapped to -1
  const allNets = new Set<string>(Object.values(netByTerminal));
  const netIndex = new Map<string, number>();
  let idx = 0;
  for (const net of allNets) {
    if (groundNets.has(net)) {
      netIndex.set(net, -1);
    } else {
      netIndex.set(net, idx++);
    }
  }
  const numNodes = idx;

  // Iterative solution to support nonlinear LEDs & diodes
  const diodeForwardOn = new Map<string, boolean>();
  let nodeVoltagesArr = new Array<number>(numNodes).fill(0);

  const getNetIdx = (instanceId: string, terminalId: string) => {
    const net = uf.find(terminalKey(instanceId, terminalId));
    return netIndex.get(net) ?? -1;
  };
  const getV = (nIdx: number) => (nIdx === -1 ? 0 : nodeVoltagesArr[nIdx] ?? 0);

  const maxIter = running ? 8 : 1;
  const branchCurrentsMa: Record<string, number> = {};
  const componentStates: Record<string, NonNullable<PlacedComponent['simState']>> = {};
  const errors: string[] = [];
  const warnings: string[] = [];
  let shortCircuitDetected = false;

  if (running && numNodes > 0) {
    for (let iter = 0; iter < maxIter; iter++) {
      const G: number[][] = Array.from({ length: numNodes }, () => new Array<number>(numNodes).fill(0));
      const I: number[] = new Array<number>(numNodes).fill(0);

      // Tiny shunt conductance to ground keeps floating nets solvable (1e-9 S = 1GΩ)
      for (let r = 0; r < numNodes; r++) G[r][r] += 1e-9;

      const stampRes = (n1: number, n2: number, rOhms: number) => {
        const g = 1 / Math.max(0.01, rOhms);
        if (n1 >= 0) G[n1][n1] += g;
        if (n2 >= 0) G[n2][n2] += g;
        if (n1 >= 0 && n2 >= 0) {
          G[n1][n2] -= g;
          G[n2][n1] -= g;
        }
      };

      const stampNorton = (n1: number, n2: number, g: number, iSrcIntoN1: number) => {
        if (n1 >= 0) {
          G[n1][n1] += g;
          I[n1] += iSrcIntoN1;
        }
        if (n2 >= 0) {
          G[n2][n2] += g;
          I[n2] -= iSrcIntoN1;
        }
        if (n1 >= 0 && n2 >= 0) {
          G[n1][n2] -= g;
          G[n2][n1] -= g;
        }
      };

      // Stamp voltage sources (Norton equivalent: I = V / R_in, G = 1 / R_in)
      for (const vs of voltageSources) {
        const n = netIndex.get(uf.find(vs.key)) ?? -1;
        if (n === -1) {
          if (vs.voltage > 0.5 && !vs.label.includes('pull-up')) {
            shortCircuitDetected = true;
          }
          continue;
        }
        const g = 1 / vs.rInternal;
        G[n][n] += g;
        I[n] += vs.voltage * g;
      }

      // Stamp passive & nonlinear components
      for (const comp of components) {
        if (comp.faulty) continue; // Simulates an internal open fault
        const spec = COMPONENT_CATALOG[comp.typeId];
        if (
          comp.typeId === 'resistor_100' ||
          comp.typeId === 'resistor_220' ||
          comp.typeId === 'resistor_330' ||
          comp.typeId === 'resistor_1k' ||
          comp.typeId === 'resistor_10k' ||
          comp.typeId === 'dc_motor'
        ) {
          const r = comp.resistanceOhms ?? spec.defaultResistance ?? 220;
          stampRes(getNetIdx(comp.instanceId, 'a'), getNetIdx(comp.instanceId, 'b'), r);
        } else if (comp.typeId === 'potentiometer') {
          const totalR = comp.resistanceOhms ?? 10000;
          const ratio = Math.min(0.99, Math.max(0.01, comp.potPosition ?? 0.5));
          const rTop = totalR * (1 - ratio);
          const rBot = totalR * ratio;
          stampRes(getNetIdx(comp.instanceId, 'vcc'), getNetIdx(comp.instanceId, 'wiper'), rTop);
          stampRes(getNetIdx(comp.instanceId, 'wiper'), getNetIdx(comp.instanceId, 'gnd'), rBot);
        } else if (
          comp.typeId === 'led_red' ||
          comp.typeId === 'led_green' ||
          comp.typeId === 'led_yellow' ||
          comp.typeId === 'led_rgb' ||
          comp.typeId === 'diode_1n4007' ||
          comp.typeId === 'buzzer'
        ) {
          const nA = getNetIdx(comp.instanceId, 'anode');
          const nK = getNetIdx(comp.instanceId, 'cathode');
          const vf = spec.forwardVoltage ?? 2.0;
          const rs = comp.typeId === 'buzzer' ? 180 : 12;
          const vDiff = getV(nA) - getV(nK);
          const wasOn = diodeForwardOn.get(comp.instanceId) ?? false;
          const isOn = iter === 0 ? false : vDiff >= vf - 0.12 || (wasOn && vDiff >= vf - 0.01);
          diodeForwardOn.set(comp.instanceId, isOn);

          if (isOn) {
            const g = 1 / rs;
            // Forward diode KCL: leaving nA is I(A->K) = (Va - Vk - Vf) / Rs
            // => g*(Va - Vk) = +Vf*g on RHS (inject +Vf*g into nA, extract from nK)
            stampNorton(nA, nK, g, vf * g);
          } else {
            stampRes(nA, nK, 5e7); // reverse leakage
          }
        } else if (comp.typeId === 'energy_meter_pzem') {
          // Internal current-shunt pass-through (L IN -> L OUT) & Neutral bus (N IN -> N OUT)
          stampRes(getNetIdx(comp.instanceId, 'l_in'), getNetIdx(comp.instanceId, 'l_out'), 0.05);
          stampRes(getNetIdx(comp.instanceId, 'n_in'), getNetIdx(comp.instanceId, 'n_out'), 0.05);
        } else if (comp.typeId === 'smart_plug') {
          // Inline smart relay pass-through (closed when running unless faulted)
          stampRes(getNetIdx(comp.instanceId, 'l_in'), getNetIdx(comp.instanceId, 'load_l'), 0.08);
          stampRes(getNetIdx(comp.instanceId, 'n_in'), getNetIdx(comp.instanceId, 'load_n'), 0.08);
        } else if (comp.typeId === 'smart_bulb') {
          // 9 W @ 230 V AC => R = 230^2 / 9 ≈ 5878 Ω
          stampRes(getNetIdx(comp.instanceId, 'l_in'), getNetIdx(comp.instanceId, 'gnd'), 5877.8);
        } else if (comp.typeId === 'smart_ceiling_fan') {
          // 35 W @ 230 V AC => R ≈ 1511 Ω
          stampRes(getNetIdx(comp.instanceId, 'pwr'), getNetIdx(comp.instanceId, 'neutral'), 1511.4);
        } else if (comp.typeId === 'smart_ac_unit') {
          // 1,200 W @ 230 V AC => R ≈ 44.1 Ω
          stampRes(getNetIdx(comp.instanceId, 'live'), getNetIdx(comp.instanceId, 'neutral'), 44.08);
        }
      }

      const solved = solveLinearSystem(G, I);
      if (solved) {
        // Gentle damping on diode iterations prevents oscillation
        for (let r = 0; r < numNodes; r++) {
          nodeVoltagesArr[r] = iter < 2 ? solved[r] : 0.4 * nodeVoltagesArr[r] + 0.6 * solved[r];
        }
      }
    }
  }

  // Compute component currents, drops, illumination, and fault states
  let totalCurrentMa = 0;
  let sourceVoltage = 0;
  const seenSources = new Set<string>();

  for (const vs of voltageSources) {
    if (vs.voltage > sourceVoltage && !vs.label.includes('AO') && !vs.label.includes('DO')) {
      sourceVoltage = vs.voltage;
    }
    const n = netIndex.get(uf.find(vs.key)) ?? -1;
    const vNode = getV(n);
    if (running && vs.voltage > 0 && !vs.label.includes('pull-up')) {
      const iSrcMa = Math.max(0, ((vs.voltage - vNode) / vs.rInternal) * 1000);
      if (!seenSources.has(vs.instanceId + vs.label) && !vs.label.includes('D')) {
        totalCurrentMa += iSrcMa;
        seenSources.add(vs.instanceId + vs.label);
      }
      const overCurrentThresholdMa = vs.voltage >= 50 ? 16000 : 1200;
      if (n === -1 || (iSrcMa > overCurrentThresholdMa && vs.rInternal < 2)) {
        shortCircuitDetected = true;
      }
    }
  }

  for (const comp of components) {
    const spec = COMPONENT_CATALOG[comp.typeId];
    let currentMa = 0;
    let voltageDrop = 0;
    let litIntensity = 0;
    let reverseBiased = false;
    let overCurrent = false;
    let active = false;

    if (running && !comp.faulty) {
      if (
        comp.typeId === 'resistor_100' ||
        comp.typeId === 'resistor_220' ||
        comp.typeId === 'resistor_330' ||
        comp.typeId === 'resistor_1k' ||
        comp.typeId === 'resistor_10k' ||
        comp.typeId === 'dc_motor'
      ) {
        const va = getV(getNetIdx(comp.instanceId, 'a'));
        const vb = getV(getNetIdx(comp.instanceId, 'b'));
        voltageDrop = va - vb;
        const r = comp.resistanceOhms ?? spec.defaultResistance ?? 220;
        currentMa = (Math.abs(voltageDrop) / r) * 1000;
        active = currentMa > 0.2;
      } else if (
        comp.typeId === 'led_red' ||
        comp.typeId === 'led_green' ||
        comp.typeId === 'led_yellow' ||
        comp.typeId === 'led_rgb' ||
        comp.typeId === 'diode_1n4007' ||
        comp.typeId === 'buzzer'
      ) {
        const va = getV(getNetIdx(comp.instanceId, 'anode'));
        const vk = getV(getNetIdx(comp.instanceId, 'cathode'));
        voltageDrop = va - vk;
        const vf = spec.forwardVoltage ?? 2.0;
        const rs = comp.typeId === 'buzzer' ? 180 : 12;
        if (voltageDrop >= vf - 0.15) {
          currentMa = Math.max(0, ((voltageDrop - vf) / rs) * 1000);
          // Clamp realistic display noise for tiny currents
          if (currentMa < 0.05 && voltageDrop > vf - 0.05) currentMa = 0;
          litIntensity = Math.min(1, Math.max(0, currentMa / 15));
          active = currentMa >= 1.0;
          if (comp.typeId.startsWith('led_') && currentMa > (spec.maxCurrentMa ?? 25)) {
            overCurrent = true;
            warnings.push(
              `${comp.label}: Over-current detected (${currentMa.toFixed(1)} mA > ${spec.maxCurrentMa ?? 25} mA max). Increase series resistance.`
            );
          }
        } else if (voltageDrop < -0.5) {
          reverseBiased = true;
        }
      } else if (comp.typeId === 'toggle_switch') {
        active = Boolean(comp.switchClosed);
      } else if (comp.typeId === 'push_button') {
        active = Boolean(comp.buttonPressed);
      } else if (comp.typeId === 'analog_sensor') {
        const vSig = getV(getNetIdx(comp.instanceId, 'sig'));
        voltageDrop = vSig;
        active = vSig > 0.05;
      } else if (comp.typeId === 'potentiometer') {
        const vWiper = getV(getNetIdx(comp.instanceId, 'wiper'));
        voltageDrop = vWiper;
        active = true;
      } else if (comp.typeId === 'energy_meter_pzem') {
        const vL = getV(getNetIdx(comp.instanceId, 'l_out'));
        const vN = getV(getNetIdx(comp.instanceId, 'n_out'));
        voltageDrop = Math.abs(vL - vN);
        const vIn = getV(getNetIdx(comp.instanceId, 'l_in'));
        currentMa = (Math.abs(vIn - vL) / 0.05) * 1000;
        active = voltageDrop > 50 && currentMa > 5;
        litIntensity = active ? 1 : 0;
      } else if (comp.typeId === 'smart_plug') {
        const vLIn = getV(getNetIdx(comp.instanceId, 'l_in'));
        const vLOut = getV(getNetIdx(comp.instanceId, 'load_l'));
        const vNOut = getV(getNetIdx(comp.instanceId, 'load_n'));
        voltageDrop = Math.abs(vLOut - vNOut);
        currentMa = (Math.abs(vLIn - vLOut) / 0.08) * 1000;
        active = voltageDrop > 50 && currentMa > 5;
        litIntensity = active ? 1 : 0;
      } else if (comp.typeId === 'smart_bulb') {
        const vL = getV(getNetIdx(comp.instanceId, 'l_in'));
        const vN = getV(getNetIdx(comp.instanceId, 'gnd'));
        voltageDrop = Math.abs(vL - vN);
        currentMa = (voltageDrop / 5877.8) * 1000;
        active = voltageDrop > 60 && currentMa > 5;
        litIntensity = active ? Math.min(1, voltageDrop / 230) : 0;
      } else if (comp.typeId === 'smart_ceiling_fan') {
        const vL = getV(getNetIdx(comp.instanceId, 'pwr'));
        const vN = getV(getNetIdx(comp.instanceId, 'neutral'));
        voltageDrop = Math.abs(vL - vN);
        currentMa = (voltageDrop / 1511.4) * 1000;
        active = voltageDrop > 60 && currentMa > 10;
        litIntensity = active ? Math.min(1, voltageDrop / 230) : 0;
      } else if (comp.typeId === 'smart_ac_unit') {
        const vL = getV(getNetIdx(comp.instanceId, 'live'));
        const vN = getV(getNetIdx(comp.instanceId, 'neutral'));
        voltageDrop = Math.abs(vL - vN);
        currentMa = (voltageDrop / 44.08) * 1000;
        active = voltageDrop > 60 && currentMa > 100;
        litIntensity = active ? Math.min(1, voltageDrop / 230) : 0;
      }
    }

    branchCurrentsMa[comp.instanceId] = currentMa;
    componentStates[comp.instanceId] = {
      currentMa,
      voltageDrop,
      powerMw: Math.abs(voltageDrop) * currentMa,
      litIntensity,
      reverseBiased,
      overCurrent,
      shorted: shortCircuitDetected && active,
      active,
    };
  }

  // Update totalCurrentMa cleanly from active load branches if supply measurement includes parasitic noise
  const branchSum = components
    .filter(
      (c) =>
        c.typeId.startsWith('led_') ||
        c.typeId === 'dc_motor' ||
        c.typeId === 'buzzer' ||
        c.typeId === 'smart_bulb' ||
        c.typeId === 'smart_ceiling_fan' ||
        c.typeId === 'smart_ac_unit'
    )
    .reduce((acc, c) => acc + (branchCurrentsMa[c.instanceId] ?? 0), 0);
  if (running && totalCurrentMa < 0.05 && branchSum > 0.05) {
    totalCurrentMa = branchSum;
  }

  if (shortCircuitDetected && running) {
    errors.push('Potential short circuit detected between the power rail and ground with minimal resistance.');
  }

  // Detailed educational diagnostics for LEDs and bypassed resistors
  if (running) {
    for (const comp of components) {
      if (comp.typeId.startsWith('resistor_')) {
        const na = uf.find(terminalKey(comp.instanceId, 'a'));
        const nb = uf.find(terminalKey(comp.instanceId, 'b'));
        if (na === nb) {
          warnings.push(`Both ${comp.label} terminals are connected to the same electrical node.`);
        }
      } else if (comp.typeId.startsWith('led_')) {
        const na = uf.find(terminalKey(comp.instanceId, 'anode'));
        const nk = uf.find(terminalKey(comp.instanceId, 'cathode'));
        const st = componentStates[comp.instanceId];
        if (na === nk) {
          warnings.push(`Both ${comp.label} terminals are connected to the same electrical node.`);
        } else if (st?.reverseBiased) {
          warnings.push(`${comp.label} is reverse biased — swap its anode (+) and cathode (−) connections.`);
        } else if (sourceVoltage > 0.1 && !groundNets.has(nk) && (nodeVoltagesArr[netIndex.get(na) ?? -1] ?? 0) > 0.5 && (st?.currentMa ?? 0) < 0.2) {
          warnings.push(`Your ${comp.label} cathode is not connected to the ground path.`);
        }
      }
    }
  }

  // Open circuit heuristic: supply present, load present, running, zero current
  const hasPower = sourceVoltage > 0.1;
  const hasLoad = components.some((c) => c.typeId.startsWith('led_') || c.typeId.startsWith('resistor_') || c.typeId === 'buzzer');
  const openCircuitDetected = running && hasPower && hasLoad && totalCurrentMa < 0.25 && !shortCircuitDetected;

  // Build readable nodeVoltages map by terminalKey
  const nodeVoltages: Record<string, number> = {};
  for (const [tKey, netId] of Object.entries(netByTerminal)) {
    const nIdx = netIndex.get(netId) ?? -1;
    nodeVoltages[tKey] = nIdx === -1 ? 0 : Number((nodeVoltagesArr[nIdx] ?? 0).toFixed(3));
  }

  const equivalentResistanceOhms =
    running && sourceVoltage > 0.1 && totalCurrentMa > 0.2
      ? Number(((sourceVoltage / totalCurrentMa) * 1000).toFixed(1))
      : null;

  // Check analog pins on any Arduino / ESP32 for live ADC readout
  for (const comp of components) {
    if (comp.typeId === 'arduino_uno' || comp.typeId === 'esp32_devkit') {
      const spec = COMPONENT_CATALOG[comp.typeId];
      for (const term of spec.terminals) {
        if (term.pinNumber !== undefined && term.role === 'adc') {
          mcuPinVoltages[term.pinNumber] = nodeVoltages[terminalKey(comp.instanceId, term.id)] ?? 0;
        }
        if (term.pinNumber !== undefined && term.role === 'gpio' && mcuState?.pinModes[term.pinNumber] !== 'OUTPUT') {
          mcuPinVoltages[term.pinNumber] = nodeVoltages[terminalKey(comp.instanceId, term.id)] ?? 0;
        }
      }
    }
  }

  const roundedCurrentMa = Number(totalCurrentMa.toFixed(2));
  const roundedSourceV = Number(sourceVoltage.toFixed(2));
  const totalPowerMw = Number((roundedSourceV * roundedCurrentMa).toFixed(2));

  return {
    valid: !shortCircuitDetected && errors.length === 0,
    running,
    nodeVoltages,
    netByTerminal,
    branchCurrentsMa,
    componentStates,
    totalCurrentMa: roundedCurrentMa,
    totalPowerMw,
    sourceVoltage: roundedSourceV,
    equivalentResistanceOhms,
    errors,
    warnings,
    shortCircuitDetected,
    openCircuitDetected,
    mcuPinVoltages,
    assumptions,
  };
}

/** Measure voltage / continuity / resistance between two selected multimeter probe points */
export function evaluateMultimeter(
  probe: MultimeterProbeState,
  components: PlacedComponent[],
  wires: WireConnection[],
  sim: CircuitSimulationResult
): MultimeterProbeState {
  if (!probe.redTarget || !probe.blackTarget) {
    return {
      ...probe,
      reading: null,
      unit: probe.mode === 'V_DC' ? 'V' : probe.mode === 'I_MA' ? 'mA' : probe.mode === 'R_OHM' ? 'Ω' : 'CONT',
      displayText: '---',
      note: 'Click two terminals in the 3D workbench to place Red (+) and Black (−) probes.',
    };
  }

  const rKey = terminalKey(probe.redTarget.instanceId, probe.redTarget.terminalId);
  const bKey = terminalKey(probe.blackTarget.instanceId, probe.blackTarget.terminalId);

  if (probe.mode === 'V_DC') {
    const vRed = sim.nodeVoltages[rKey] ?? 0;
    const vBlack = sim.nodeVoltages[bKey] ?? 0;
    const diff = Number((vRed - vBlack).toFixed(2));
    return {
      ...probe,
      reading: diff,
      unit: 'V',
      displayText: `${diff >= 0 ? '' : ''}${diff.toFixed(2)} V`,
      note: sim.running
        ? `Potential difference: (${vRed.toFixed(2)}V − ${vBlack.toFixed(2)}V)`
        : 'Start the simulation to read live DC voltage.',
    };
  }

  if (probe.mode === 'CONT') {
    const netR = sim.netByTerminal[rKey];
    const netB = sim.netByTerminal[bKey];
    const connected = Boolean(netR && netB && netR === netB);
    return {
      ...probe,
      reading: connected ? 0 : 1,
      unit: '',
      displayText: connected ? '0.0 Ω · BEEP' : 'OPEN (OL)',
      note: connected
        ? 'Continuous electrical path verified between probes.'
        : 'No direct electrical continuity detected (open path or resistive element in between).',
    };
  }

  if (probe.mode === 'R_OHM') {
    const netR = sim.netByTerminal[rKey];
    const netB = sim.netByTerminal[bKey];
    if (netR && netB && netR === netB) {
      return { ...probe, reading: 0, unit: 'Ω', displayText: '0.0 Ω', note: 'Direct short / wire continuity.' };
    }
    // Check if probing directly across a single resistor or known branch
    if (probe.redTarget.instanceId === probe.blackTarget.instanceId) {
      const comp = components.find((c) => c.instanceId === probe.redTarget!.instanceId);
      const spec = comp ? COMPONENT_CATALOG[comp.typeId] : null;
      if (comp && spec?.defaultResistance) {
        const val = comp.resistanceOhms ?? spec.defaultResistance;
        return {
          ...probe,
          reading: val,
          unit: 'Ω',
          displayText: val >= 1000 ? `${(val / 1000).toFixed(2)} kΩ` : `${val.toFixed(0)} Ω`,
          note: `Measured directly across ${comp.label}.`,
        };
      }
    }
    if (sim.equivalentResistanceOhms !== null) {
      return {
        ...probe,
        reading: sim.equivalentResistanceOhms,
        unit: 'Ω',
        displayText:
          sim.equivalentResistanceOhms >= 1000
            ? `${(sim.equivalentResistanceOhms / 1000).toFixed(2)} kΩ`
            : `${sim.equivalentResistanceOhms.toFixed(1)} Ω`,
        note: 'Calculated equivalent circuit resistance (V / I).',
      };
    }
    return {
      ...probe,
      reading: null,
      unit: 'Ω',
      displayText: 'OL',
      note: 'Open loop or disconnected probes.',
    };
  }

  // Current mode (mA): report branch current through probed component or total current
  const compId = probe.redTarget.instanceId;
  const branchI = sim.branchCurrentsMa[compId];
  const val = branchI && branchI > 0.01 ? branchI : sim.totalCurrentMa;
  // Also account for broken wire
  const hasBrokenWire = wires.some((w) => w.broken);
  return {
    ...probe,
    reading: Number(val.toFixed(2)),
    unit: 'mA',
    displayText: `${val.toFixed(1)} mA`,
    note: hasBrokenWire && val < 0.1 ? 'Zero current — check for an open connection.' : 'Series branch current reading.',
  };
}

export type CircuitDiagnosticCode =
  | 'short_circuit'
  | 'voltage_mismatch'
  | 'missing_resistor'
  | 'reverse_polarity'
  | 'same_node_bypass'
  | 'broken_wire'
  | 'power_missing'
  | 'ground_missing'
  | 'incomplete_loop'
  | 'ready_for_testing';

export type CircuitDiagnosticSeverity = 'error' | 'warning' | 'info' | 'ok';

export interface CircuitDiagnosticItem {
  code: CircuitDiagnosticCode;
  severity: CircuitDiagnosticSeverity;
  title: string;
  message: string;
  fixHint: string;
  componentIds: string[];
  wireIds: string[];
}

export interface CircuitDiagnosticReport {
  items: CircuitDiagnosticItem[];
  primary: CircuitDiagnosticItem | null;
  summary: string;
  highlightedComponentIds: string[];
  usesAcSimplifiedModel: boolean;
  modelNote: string;
}

const AC_SIMPLIFIED_TYPES = new Set([
  'energy_meter_pzem',
  'smart_plug',
  'smart_bulb',
  'smart_ceiling_fan',
  'smart_ac_unit',
]);

const PROTOCOL_SIMPLIFIED_TYPES = new Set([
  'esp32_devkit',
  'nodemcu_esp8266',
  'rpi_4',
  'rpi_pico',
  'stm32_bluepill',
  'lora_sx1278',
  'mqtt_broker',
  'rfid_rc522',
  'gps_neo6m',
  'esp32_cam',
  'ble_beacon',
  'lidar_rplidar',
]);

/**
 * Produces structured, deterministic electrical diagnostics for both the workbench UI
 * and Nexo's live guidance engine. Purely reads the solved MNA state and netlist.
 */
export function diagnoseCircuit(
  components: PlacedComponent[],
  wires: WireConnection[],
  sim: CircuitSimulationResult
): CircuitDiagnosticReport {
  const items: CircuitDiagnosticItem[] = [];
  const { netByTerminal } = buildNetlist(components, wires);

  const usesAcSimplifiedModel = components.some((c) => AC_SIMPLIFIED_TYPES.has(c.typeId));
  const usesProtocolModel = components.some((c) => PROTOCOL_SIMPLIFIED_TYPES.has(c.typeId));

  // 1. Direct short circuit (highest severity)
  if (sim.shortCircuitDetected) {
    const shortedIds = Object.entries(sim.componentStates)
      .filter(([, st]) => st.shorted)
      .map(([id]) => id);
    items.push({
      code: 'short_circuit',
      severity: 'error',
      title: 'Short circuit detected',
      message: 'A direct low-resistance path connects a power rail to ground.',
      fixHint: 'Remove the jumper bridging VCC/5V/3.3V directly to GND or insert a load/resistor.',
      componentIds: shortedIds,
      wireIds: [],
    });
  }

  // 2. Broken / open jumper wires
  const brokenWires = wires.filter((w) => w.broken);
  if (brokenWires.length > 0) {
    const brokenCompIds = Array.from(
      new Set(brokenWires.flatMap((w) => [w.fromInstanceId, w.toInstanceId]))
    );
    items.push({
      code: 'broken_wire',
      severity: 'warning',
      title: `${brokenWires.length} broken wire${brokenWires.length > 1 ? 's' : ''}`,
      message: 'At least one jumper looks connected but has an internal open fault.',
      fixHint: 'Click the highlighted jumper wire to inspect continuity and repair or replace it.',
      componentIds: brokenCompIds,
      wireIds: brokenWires.map((w) => w.id),
    });
  }

  // 3. Same-node bypass across passive 2-terminal parts
  const bypassedIds: string[] = [];
  for (const comp of components) {
    if (comp.typeId.startsWith('resistor_')) {
      const na = netByTerminal[terminalKey(comp.instanceId, 'a')];
      const nb = netByTerminal[terminalKey(comp.instanceId, 'b')];
      if (na && nb && na === nb) bypassedIds.push(comp.instanceId);
    } else if (comp.typeId.startsWith('led_')) {
      const na = netByTerminal[terminalKey(comp.instanceId, 'anode')];
      const nc = netByTerminal[terminalKey(comp.instanceId, 'cathode')];
      if (na && nc && na === nc) bypassedIds.push(comp.instanceId);
    }
  }
  if (bypassedIds.length > 0) {
    items.push({
      code: 'same_node_bypass',
      severity: 'warning',
      title: 'Component bypassed on same node',
      message: 'Both legs of a resistor or LED share the same electrical node.',
      fixHint: 'Move one leg to a different breadboard column or remove the parallel bypass wire.',
      componentIds: bypassedIds,
      wireIds: [],
    });
  }

  // 4. Reverse-biased LEDs
  const reversedLedIds = components
    .filter((c) => c.typeId.startsWith('led_') && sim.componentStates[c.instanceId]?.reverseBiased)
    .map((c) => c.instanceId);
  if (reversedLedIds.length > 0) {
    items.push({
      code: 'reverse_polarity',
      severity: 'warning',
      title: 'Reverse polarity on LED',
      message: 'An LED cathode is at a higher voltage than its anode, blocking current flow.',
      fixHint: 'Swap the anode (+) and cathode (−) connections so current flows from + to GND.',
      componentIds: reversedLedIds,
      wireIds: [],
    });
  }

  // 5. Missing current-limiting resistor / LED over-current
  const overCurrentLedIds = new Set<string>();
  const resistors = components.filter((c) => c.typeId.startsWith('resistor_'));
  for (const comp of components) {
    if (!comp.typeId.startsWith('led_')) continue;
    const st = sim.componentStates[comp.instanceId];
    if (st?.overCurrent) {
      overCurrentLedIds.add(comp.instanceId);
      continue;
    }
    const anodeNet = netByTerminal[terminalKey(comp.instanceId, 'anode')];
    const cathodeNet = netByTerminal[terminalKey(comp.instanceId, 'cathode')];
    if (!anodeNet || !cathodeNet) continue;

    // Check if any active power rail shares the LED anode net directly without a resistor in between
    const directPowerOnAnode = components.some((src) => {
      const spec = COMPONENT_CATALOG[src.typeId];
      if (!spec) return false;
      return spec.terminals.some((t) => {
        if (t.role !== 'power') return false;
        const v = t.voltage ?? src.voltageSource ?? 0;
        return v >= 3.0 && netByTerminal[terminalKey(src.instanceId, t.id)] === anodeNet;
      });
    });
    const directGndOnCathode = components.some((gndSrc) => {
      const spec = COMPONENT_CATALOG[gndSrc.typeId];
      if (!spec) return false;
      return spec.terminals.some(
        (t) => t.role === 'ground' && netByTerminal[terminalKey(gndSrc.instanceId, t.id)] === cathodeNet
      );
    });
    const hasResistorOnLoop = resistors.some((r) => {
      const rA = netByTerminal[terminalKey(r.instanceId, 'a')];
      const rB = netByTerminal[terminalKey(r.instanceId, 'b')];
      return rA === anodeNet || rB === anodeNet || rA === cathodeNet || rB === cathodeNet;
    });
    if (directPowerOnAnode && directGndOnCathode && !hasResistorOnLoop) {
      overCurrentLedIds.add(comp.instanceId);
    }
  }
  if (overCurrentLedIds.size > 0) {
    items.push({
      code: 'missing_resistor',
      severity: 'error',
      title: 'Missing LED current-limiting resistor',
      message: 'An LED is driven without sufficient series resistance and risks over-current damage.',
      fixHint: 'Insert a 220 Ω–330 Ω resistor in series with the LED anode or cathode.',
      componentIds: Array.from(overCurrentLedIds),
      wireIds: [],
    });
  }

  // 6. 5V rail wired directly to a 3.3V-logic board signal/power pin
  const voltageMismatchIds = new Set<string>();
  const fiveVoltNets = new Set<string>();
  for (const c of components) {
    const spec = COMPONENT_CATALOG[c.typeId];
    if (!spec) continue;
    for (const t of spec.terminals) {
      if (t.role === 'power' && (t.voltage ?? c.voltageSource ?? 0) >= 4.5) {
        const net = netByTerminal[terminalKey(c.instanceId, t.id)];
        if (net) fiveVoltNets.add(net);
      }
    }
  }
  for (const c of components) {
    if (!THREE_V3_BOARDS.has(c.typeId)) continue;
    const spec = COMPONENT_CATALOG[c.typeId];
    if (!spec) continue;
    for (const t of spec.terminals) {
      if (t.role === 'gpio' || t.role === 'adc' || t.role === 'pwm' || t.role === 'signal') {
        const net = netByTerminal[terminalKey(c.instanceId, t.id)];
        if (net && fiveVoltNets.has(net)) {
          voltageMismatchIds.add(c.instanceId);
        }
      }
    }
  }
  if (voltageMismatchIds.size > 0) {
    items.push({
      code: 'voltage_mismatch',
      severity: 'error',
      title: 'Voltage mismatch (5 V on 3.3 V pin)',
      message: 'A 5 V supply rail is connected directly to a 3.3 V logic pin.',
      fixHint: 'Use a 3.3 V rail, resistor divider, or bidirectional logic-level shifter.',
      componentIds: Array.from(voltageMismatchIds),
      wireIds: [],
    });
  }

  // 7. Missing power or ground source on non-empty bench
  const hasPowerSource = components.some((c) => {
    const spec = COMPONENT_CATALOG[c.typeId];
    return Boolean(spec?.terminals.some((t) => t.role === 'power'));
  });
  const hasGroundRef = components.some((c) => {
    const spec = COMPONENT_CATALOG[c.typeId];
    return Boolean(spec?.terminals.some((t) => t.role === 'ground'));
  });

  if (components.length > 0 && !hasPowerSource) {
    items.push({
      code: 'power_missing',
      severity: 'warning',
      title: 'No power source on bench',
      message: 'Add a battery, bench power supply, or microcontroller board to energize the circuit.',
      fixHint: 'Drag a 5 V / 9 V supply, Arduino Uno, or ESP32 from the inventory panel.',
      componentIds: [],
      wireIds: [],
    });
  } else if (components.length > 0 && !hasGroundRef) {
    items.push({
      code: 'ground_missing',
      severity: 'warning',
      title: 'No ground reference',
      message: 'Circuits require a common GND return path for current to flow.',
      fixHint: 'Connect the negative terminal or GND pin to complete the reference rail.',
      componentIds: [],
      wireIds: [],
    });
  } else if (hasPowerSource && hasGroundRef && wires.length > 0) {
    const ungroundedLoads = components
      .filter((c) => c.typeId.startsWith('led_'))
      .filter((led) => {
        const cathNet = netByTerminal[terminalKey(led.instanceId, 'cathode')];
        if (!cathNet) return true;
        const connectedToSomething = wires.some(
          (w) => !w.broken && (w.fromInstanceId === led.instanceId || w.toInstanceId === led.instanceId)
        );
        if (!connectedToSomething) return false;
        const hasGndReturn = components.some((src) => {
          const spec = COMPONENT_CATALOG[src.typeId];
          return Boolean(
            spec?.terminals.some((t) => t.role === 'ground' && netByTerminal[terminalKey(src.instanceId, t.id)] === cathNet)
          );
        });
        const hasResistorReturn = resistors.some((r) => {
          const ra = netByTerminal[terminalKey(r.instanceId, 'a')];
          const rb = netByTerminal[terminalKey(r.instanceId, 'b')];
          return ra === cathNet || rb === cathNet;
        });
        return !hasGndReturn && !hasResistorReturn;
      })
      .map((c) => c.instanceId);

    if (ungroundedLoads.length > 0 && items.length === 0) {
      items.push({
        code: 'ground_missing',
        severity: 'info',
        title: 'LED cathode needs a return path',
        message: 'A wired LED does not yet trace back to GND or a series return resistor.',
        fixHint: 'Connect the LED cathode (−) to GND directly or through a 220 Ω resistor.',
        componentIds: ungroundedLoads,
        wireIds: [],
      });
    }
  }

  // 8. General open loop notice
  if (items.length === 0 && sim.openCircuitDetected && wires.length > 0) {
    items.push({
      code: 'incomplete_loop',
      severity: 'info',
      title: 'Open circuit loop',
      message: 'No closed conductive path currently carries measurable current.',
      fixHint: 'Trace from VCC through your load back to GND, or press switches/buttons to close the path.',
      componentIds: [],
      wireIds: [],
    });
  }

  // 9. Ready / healthy
  if (items.length === 0) {
    items.push({
      code: 'ready_for_testing',
      severity: 'ok',
      title: sim.running ? 'Circuit healthy' : 'Ready for simulation',
      message: sim.running
        ? `DC nodal solver active · ${wires.length} wire${wires.length === 1 ? '' : 's'} energized.`
        : 'No wiring faults detected. Click Run Simulation to energize the bench.',
      fixHint: sim.running
        ? 'Use the multimeter probe to verify node voltages and branch currents.'
        : 'Press Run Simulation and observe LEDs, current pulses, and telemetry.',
      componentIds: [],
      wireIds: [],
    });
  }

  const primary = items[0] ?? null;
  const highlightedComponentIds = Array.from(
    new Set(
      items
        .filter((i) => i.severity === 'error' || i.severity === 'warning')
        .flatMap((i) => i.componentIds)
    )
  );

  const modelNote = usesAcSimplifiedModel
    ? 'Hybrid model: DC wiring uses real MNA nodal solving; smart-home AC loads/energy telemetry use simplified behavioral models.'
    : usesProtocolModel
      ? 'Hybrid model: DC rails/loads use real MNA nodal solving; wireless/camera/MCU bus protocols use simplified visual simulation.'
      : 'Physics model: quasi-static DC Modified Nodal Analysis (MNA) with piecewise-linear LED/diode Vf & Rs iteration.';

  const summary = primary
    ? `${primary.title}${items.length > 1 ? ` (+${items.length - 1} more)` : ''}`
    : 'Ready';

  return {
    items,
    primary,
    summary,
    highlightedComponentIds,
    usesAcSimplifiedModel,
    modelNote,
  };
}
