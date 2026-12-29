import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type {
  CircuitSimulationResult,
  McuRuntimeState,
  PlacedComponent,
  ValidationRuleResult,
  WireConnection,
} from '../types/platform';
import type { NexoConnectionSpec, NexoScriptStep, NexoStepEvaluation } from './types';

export interface NexoLiveSnapshot {
  components: PlacedComponent[];
  wires: WireConnection[];
  code: string;
  sim: CircuitSimulationResult;
  mcu: McuRuntimeState;
  codeRan: boolean;
  rules: ValidationRuleResult[];
  manualIntroAck: boolean;
}

function termMatches(actual: string, expected: string, alts?: string[]): boolean {
  if (actual === expected) return true;
  if (alts && alts.includes(actual)) return true;
  return false;
}

export function findMatchingWire(
  conn: NexoConnectionSpec,
  components: PlacedComponent[],
  wires: WireConnection[]
): WireConnection | null {
  const fromIds = new Set(components.filter((c) => c.typeId === conn.fromTypeId).map((c) => c.instanceId));
  const toComps = components.filter((c) => c.typeId === conn.toTypeId);
  const toIds = new Set(toComps.map((c) => c.instanceId));

  for (const w of wires) {
    if (w.broken) continue;
    const forward =
      fromIds.has(w.fromInstanceId) &&
      toIds.has(w.toInstanceId) &&
      termMatches(w.fromTerminalId, conn.fromTerminalId, conn.fromAlts) &&
      termMatches(w.toTerminalId, conn.toTerminalId, conn.toAlts);
    const reverse =
      conn.symmetric !== false &&
      toIds.has(w.fromInstanceId) &&
      fromIds.has(w.toInstanceId) &&
      termMatches(w.fromTerminalId, conn.toTerminalId, conn.toAlts) &&
      termMatches(w.toTerminalId, conn.fromTerminalId, conn.fromAlts);
    if (forward || reverse) return w;
  }
  return null;
}

/**
 * Evaluate a single newly created wire against the active NEXO connection spec.
 * Returns a specific engineering diagnosis when the student connects the wrong pins.
 */
export function diagnoseWrongWire(
  wire: WireConnection,
  step: NexoScriptStep | null,
  components: PlacedComponent[]
): { wrong: boolean; message: string | null } {
  if (!step?.expectedConnection) return { wrong: false, message: null };
  const conn = step.expectedConnection;
  if (findMatchingWire(conn, components, [wire])) return { wrong: false, message: null };

  const a = components.find((c) => c.instanceId === wire.fromInstanceId);
  const b = components.find((c) => c.instanceId === wire.toInstanceId);
  if (!a || !b) return { wrong: false, message: null };

  // Detect LED wired straight to GPIO/5V without series resistor
  const hasMcuOrPower =
    a.typeId === 'arduino_uno' || a.typeId === 'supply_5v' || b.typeId === 'arduino_uno' || b.typeId === 'supply_5v';
  const hasLed = a.typeId.startsWith('led_') || b.typeId.startsWith('led_');
  const touchesSignal =
    /^D\d+$/.test(wire.fromTerminalId) || /^D\d+$/.test(wire.toTerminalId) || wire.fromTerminalId === '5V' || wire.toTerminalId === '5V';
  if (hasMcuOrPower && hasLed && touchesSignal) {
    return {
      wrong: true,
      message: `Careful! That connects power/GPIO directly to an LED without a resistor. Put a 220Ω resistor in series first (${conn.label}).`,
    };
  }

  // Detect reversed LED anode/cathode to GND
  const ledTerm = a.typeId.startsWith('led_') ? wire.fromTerminalId : b.typeId.startsWith('led_') ? wire.toTerminalId : null;
  const touchesGnd = wire.fromTerminalId.startsWith('GND') || wire.toTerminalId.startsWith('GND');
  if (ledTerm === 'anode' && touchesGnd) {
    return {
      wrong: true,
      message: `Reversed polarity! You wired the LED Anode (+) to GND. Move that wire to Cathode (−) so current flows in the right direction.`,
    };
  }

  // Detect connecting to wrong pin on the target MCU
  if (
    (a.typeId === conn.fromTypeId && b.typeId === conn.toTypeId) ||
    (b.typeId === conn.fromTypeId && a.typeId === conn.toTypeId)
  ) {
    const aSpec = COMPONENT_CATALOG[a.typeId];
    const bSpec = COMPONENT_CATALOG[b.typeId];
    const aLbl = aSpec?.terminals.find((t) => t.id === wire.fromTerminalId)?.label ?? wire.fromTerminalId;
    const bLbl = bSpec?.terminals.find((t) => t.id === wire.toTerminalId)?.label ?? wire.toTerminalId;
    return {
      wrong: true,
      message: `Close! You connected ${a.label} ${aLbl} → ${b.label} ${bLbl}. For this step we need ${conn.label}.`,
    };
  }

  return { wrong: false, message: null };
}

/**
 * Pure, real-state evaluator for every step in a NEXO Mini Project script.
 * Zero fake progress — every flag derives from the live simulator snapshot.
 */
export function evaluateNexoStep(step: NexoScriptStep, snap: NexoLiveSnapshot): NexoStepEvaluation {
  const { components, wires, code, sim, mcu, codeRan, rules, manualIntroAck } = snap;

  // Global critical electrical fault check during active build
  if (sim.shortCircuitDetected && step.phase !== 'PROJECT_INTRODUCTION' && step.phase !== 'COMPONENT_SELECTION') {
    return {
      passed: false,
      error: 'Short circuit detected between power and ground! Remove the direct short jumper before continuing.',
      missingItems: ['Clear power-to-ground short circuit'],
    };
  }

  switch (step.phase) {
    case 'PROJECT_INTRODUCTION':
      return {
        passed: manualIntroAck,
        error: null,
        missingItems: manualIntroAck ? [] : ['Review brief & click Next step'],
      };

    case 'COMPONENT_SELECTION':
    case 'COMPONENT_PLACEMENT': {
      if (!step.targetTypeId) return { passed: true, error: null, missingItems: [] };
      const needed = step.minCount ?? 1;
      const count = components.filter((c) => c.typeId === step.targetTypeId).length;
      const specName = COMPONENT_CATALOG[step.targetTypeId as keyof typeof COMPONENT_CATALOG]?.shortName ?? step.targetTypeId;
      return {
        passed: count >= needed,
        error: null,
        missingItems: count >= needed ? [] : [`Place ${needed - count} more ${specName}`],
        progressNote: `${Math.min(count, needed)}/${needed} placed`,
      };
    }

    case 'CIRCUIT_CONNECTION': {
      if (!step.expectedConnection) return { passed: wires.length >= 2, error: null, missingItems: [] };
      const match = findMatchingWire(step.expectedConnection, components, wires);
      const fromPresent = components.some((c) => c.typeId === step.expectedConnection!.fromTypeId);
      const toPresent = components.some((c) => c.typeId === step.expectedConnection!.toTypeId);
      if (!fromPresent || !toPresent) {
        return {
          passed: false,
          error: `Missing required component on the bench for ${step.expectedConnection.label}.`,
          missingItems: [
            ...(!fromPresent ? [`Place ${COMPONENT_CATALOG[step.expectedConnection.fromTypeId as keyof typeof COMPONENT_CATALOG]?.shortName ?? step.expectedConnection.fromTypeId}`] : []),
            ...(!toPresent ? [`Place ${COMPONENT_CATALOG[step.expectedConnection.toTypeId as keyof typeof COMPONENT_CATALOG]?.shortName ?? step.expectedConnection.toTypeId}`] : []),
          ],
        };
      }
      return {
        passed: Boolean(match),
        error: null,
        missingItems: match ? [] : [`Connect ${step.expectedConnection.label}`],
      };
    }

    case 'CODE_CONFIGURATION': {
      const missing: string[] = [];
      for (const chk of step.codeChecks ?? []) {
        if (!chk.pattern.test(code)) {
          missing.push(`${chk.label} — ${chk.fixHint}`);
        }
      }
      if (mcu.compileError) {
        return {
          passed: false,
          error: `Syntax error${mcu.compileErrorLine ? ` (line ${mcu.compileErrorLine})` : ''}: ${mcu.compileError}`,
          missingItems: ['Fix syntax error and re-run'],
          codeMissing: missing,
        };
      }
      const passed = missing.length === 0 && codeRan && mcu.compiled && !mcu.compileError;
      return {
        passed,
        error: null,
        missingItems: passed
          ? []
          : [
              ...missing,
              ...(missing.length === 0 && (!codeRan || !mcu.compiled) ? ['Press Compile & Run in the Code tab'] : []),
            ],
        codeMissing: missing,
      };
    }

    case 'SIMULATION': {
      const litLeds = components.filter(
        (c) => c.typeId.startsWith('led_') && (sim.componentStates[c.instanceId]?.litIntensity ?? 0) > 0.08
      );
      const reverseLeds = components.filter(
        (c) => c.typeId.startsWith('led_') && sim.componentStates[c.instanceId]?.reverseBiased
      );
      const overLeds = components.filter(
        (c) => c.typeId.startsWith('led_') && sim.componentStates[c.instanceId]?.overCurrent
      );
      if (reverseLeds.length > 0) {
        return {
          passed: false,
          error: `One LED is reverse-biased — swap its Anode (+) and Cathode (−) wires.`,
          missingItems: ['Fix reversed LED polarity'],
        };
      }
      if (overLeds.length > 0) {
        return {
          passed: false,
          error: `Over-current warning on an LED! Make sure a 220Ω resistor is in series with the LED.`,
          missingItems: ['Add/connect 220Ω current-limiting resistor'],
        };
      }
      if (step.specialCheck === 'adc_serial_live') {
        const hasSerial = mcu.serialLines.some((l) => /\d/.test(l));
        const passed = sim.running && hasSerial;
        return {
          passed,
          error: !sim.running ? null : !hasSerial ? 'No numeric readings in Serial yet — verify Serial.println() and run your sketch.' : null,
          missingItems: passed ? [] : ['Run simulation and observe numeric Serial telemetry'],
        };
      }
      const passed = sim.running && litLeds.length >= 1;
      return {
        passed,
        error: !sim.running ? null : litLeds.length === 0 ? 'Simulation is running, but no LED is glowing yet. Check LED polarity and GND return path.' : null,
        missingItems: passed ? [] : ['Run simulation and verify live LED output'],
      };
    }

    case 'VALIDATION':
    case 'PROJECT_COMPLETION': {
      const pending = rules.filter((r) => !r.passed);
      return {
        passed: rules.length > 0 && pending.length === 0,
        error: pending.length > 0 ? pending[0].detail : null,
        missingItems: pending.map((r) => r.label),
      };
    }

    default:
      return { passed: false, error: null, missingItems: [] };
  }
}

/** Generate live contextual help for Free Build mode based on exact current state */
export function buildFreeBuildContextHint(snap: NexoLiveSnapshot): {
  title: string;
  message: string;
  targetAnchorId: string;
  targetTypeId?: string;
} {
  if (snap.sim.shortCircuitDetected) {
    return {
      title: 'Short Circuit Detected',
      message: 'Power and Ground are shorted directly! Disconnect that direct jumper before running power.',
      targetAnchorId: 'workbench',
    };
  }
  const hasMcu = snap.components.some((c) => c.typeId === 'arduino_uno' || c.typeId === 'esp32_devkit');
  if (!hasMcu) {
    return {
      title: 'Add a Microcontroller',
      message: 'Place an Arduino UNO R3 or ESP32 DevKit from Boards so your project can run C++ logic.',
      targetAnchorId: 'component-arduino_uno',
      targetTypeId: 'arduino_uno',
    };
  }
  const leds = snap.components.filter((c) => c.typeId.startsWith('led_'));
  if (leds.length === 0) {
    return {
      title: 'Add Output Hardware',
      message: 'Add an LED (and a 220Ω resistor!) from the left inventory to build a visible output path.',
      targetAnchorId: 'component-led_red',
      targetTypeId: 'led_red',
    };
  }
  const resistors = snap.components.filter((c) => c.typeId.startsWith('resistor_'));
  if (resistors.length === 0) {
    return {
      title: 'Protect Your LEDs',
      message: 'Add a 220Ω Resistor from Passive so your LEDs don’t draw excessive current at 5V.',
      targetAnchorId: 'component-resistor_220',
      targetTypeId: 'resistor_220',
    };
  }
  if (snap.wires.length < 3) {
    return {
      title: 'Wire Your Circuit',
      message: 'Switch to the Wire tool and connect a GPIO pin through your resistor and LED back to GND.',
      targetAnchorId: 'wire-tool',
    };
  }
  if (snap.mcu.compileError) {
    return {
      title: 'Fix Compile Error',
      message: `Your sketch reported: ${snap.mcu.compileError}`,
      targetAnchorId: 'code-editor',
    };
  }
  if (!snap.codeRan) {
    return {
      title: 'Compile & Run Your Sketch',
      message: 'Open the Code tab and click Compile & Run to execute your logic against the 3D circuit.',
      targetAnchorId: 'code-tab',
    };
  }
  if (!snap.sim.running) {
    return {
      title: 'Start Live Simulation',
      message: 'Click Run Simulation below to energize the circuit solver and test your build.',
      targetAnchorId: 'run-button',
    };
  }
  return {
    title: 'Inspect Pending Rules',
    message: snap.rules.find((r) => !r.passed)?.detail ?? 'Your build looks healthy! Open Brief to review every rule.',
    targetAnchorId: 'workbench',
  };
}
