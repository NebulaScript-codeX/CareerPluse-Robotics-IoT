import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { buildNetlist, terminalKey } from './circuitSolver';
import { evaluateWiringPlan, getLabWiringPlan } from './wiringGuideEngine';
import type {
  CircuitSimulationResult,
  ComponentTypeId,
  McuRuntimeState,
  MultimeterProbeState,
  PlacedComponent,
  ValidationRuleResult,
  WireConnection,
} from '../types/platform';

export interface ValidationContext {
  components: PlacedComponent[];
  wires: WireConnection[];
  sim: CircuitSimulationResult;
  mcu: McuRuntimeState | null;
  multimeter: MultimeterProbeState;
  codeRan: boolean;
  multimeterReadCount: number;
  repairedFault: boolean;
}

/** Only intact (non-broken) wires count toward any valid circuit or link. */
export function getIntactWires(wires: WireConnection[]): WireConnection[] {
  return wires.filter((w) => !w.broken);
}

/** Counts intact wires bridging two distinct placed component instances (rejects self-shorts and dangling wires). */
export function countIntactInterCompWires(
  wires: WireConnection[],
  components: PlacedComponent[]
): number {
  const placedIds = new Set(components.map((c) => c.instanceId));
  let count = 0;
  for (const w of wires) {
    if (w.broken) continue;
    if (w.fromInstanceId === w.toInstanceId) continue;
    if (!placedIds.has(w.fromInstanceId) || !placedIds.has(w.toInstanceId)) continue;
    count += 1;
  }
  return count;
}

/**
 * Checks whether an intact wire OR breadboard netlist continuity links a component matching `predA`
 * to a DISTINCT component matching `predB`. Rejects broken wires, self-links, and unplaced IDs.
 */
export function hasIntactLinkBetween(
  components: PlacedComponent[],
  wires: WireConnection[],
  predA: (c: PlacedComponent) => boolean,
  predB: (c: PlacedComponent) => boolean
): boolean {
  const compById = new Map(components.map((c) => [c.instanceId, c]));
  const intact = getIntactWires(wires);

  for (const w of intact) {
    if (w.fromInstanceId === w.toInstanceId) continue;
    const a = compById.get(w.fromInstanceId);
    const b = compById.get(w.toInstanceId);
    if (!a || !b) continue;
    if ((predA(a) && predB(b)) || (predA(b) && predB(a))) return true;
  }

  // Fallback: check indirect continuity through breadboard columns/rails
  const { netByTerminal } = buildNetlist(components, intact);
  const netA = new Map<string, Set<string>>();
  for (const c of components) {
    if (!predA(c)) continue;
    const spec = COMPONENT_CATALOG[c.typeId];
    if (!spec) continue;
    for (const t of spec.terminals) {
      const net = netByTerminal[terminalKey(c.instanceId, t.id)];
      if (!net) continue;
      let set = netA.get(net);
      if (!set) {
        set = new Set();
        netA.set(net, set);
      }
      set.add(c.instanceId);
    }
  }
  if (netA.size === 0) return false;
  for (const c of components) {
    if (!predB(c)) continue;
    const spec = COMPONENT_CATALOG[c.typeId];
    if (!spec) continue;
    for (const t of spec.terminals) {
      const net = netByTerminal[terminalKey(c.instanceId, t.id)];
      const owners = net ? netA.get(net) : undefined;
      if (!owners) continue;
      for (const ownerId of owners) {
        if (ownerId !== c.instanceId) return true;
      }
    }
  }
  return false;
}

/** Counts how many intact inter-component links touch at least one component matching `pred`. */
function countIntactLinksTouching(
  components: PlacedComponent[],
  wires: WireConnection[],
  pred: (c: PlacedComponent) => boolean
): number {
  const compById = new Map(components.map((c) => [c.instanceId, c]));
  let count = 0;
  for (const w of wires) {
    if (w.broken || w.fromInstanceId === w.toInstanceId) continue;
    const a = compById.get(w.fromInstanceId);
    const b = compById.get(w.toInstanceId);
    if (!a || !b) continue;
    if (pred(a) || pred(b)) count += 1;
  }
  return count;
}

/** Verifies every required pin-to-pin connection in the lab's explicit wiring plan (intact wires or netlist continuity). */
function checkLabWiringPlan(
  labId: string,
  components: PlacedComponent[],
  wires: WireConnection[],
  sim: CircuitSimulationResult
): { passed: boolean; detail: string; completedCount: number; totalCount: number } {
  const plan = getLabWiringPlan(labId, components);
  const res = evaluateWiringPlan(plan, components, wires);
  if (sim.shortCircuitDetected) {
    return {
      passed: false,
      detail: 'Short circuit detected — remove direct power-to-ground bridges first.',
      completedCount: res.completedCount,
      totalCount: res.totalCount,
    };
  }
  if (res.totalCount === 0) {
    return {
      passed: false,
      detail: 'Required components must be placed and wired before verification.',
      completedCount: 0,
      totalCount: 0,
    };
  }
  if (res.completedCount < res.totalCount) {
    const next = res.nextPending;
    const hint = next
      ? `Next: connect ${next.fromLabel} (${next.fromTerminalLabel}) → ${next.toLabel} (${next.toTerminalLabel}).`
      : 'Complete all required pin-to-pin connections.';
    return {
      passed: false,
      detail: `${res.completedCount}/${res.totalCount} required pin connections verified. ${hint}`,
      completedCount: res.completedCount,
      totalCount: res.totalCount,
    };
  }
  return {
    passed: true,
    detail: `All ${res.completedCount}/${res.totalCount} required pin-to-pin connections verified.`,
    completedCount: res.completedCount,
    totalCount: res.totalCount,
  };
}

const byTypes = (types: readonly ComponentTypeId[] | ComponentTypeId[]) => {
  const set = new Set<string>(types);
  return (c: PlacedComponent) => set.has(c.typeId);
};

const isPowerComp = (c: PlacedComponent) =>
  c.typeId === 'supply_5v' ||
  c.typeId === 'supply_3v3' ||
  c.typeId === 'battery_9v' ||
  c.typeId === 'arduino_uno' ||
  c.typeId === 'esp32_devkit';

const isMcuComp = (c: PlacedComponent) =>
  c.typeId === 'arduino_uno' ||
  c.typeId === 'arduino_nano' ||
  c.typeId === 'esp32_devkit' ||
  c.typeId === 'nodemcu_esp8266' ||
  c.typeId === 'rpi_pico';

const isLedComp = (c: PlacedComponent) => c.typeId.startsWith('led_');
const isResComp = (c: PlacedComponent) => c.typeId.startsWith('resistor_');

export function evaluatePracticalRules(
  practicalId: string,
  ctx: ValidationContext
): ValidationRuleResult[] {
  const { components, wires, sim, mcu, multimeterReadCount, repairedFault, codeRan } = ctx;
  const intactCount = countIntactInterCompWires(wires, components);
  const leds = components.filter(isLedComp);
  const resistors = components.filter(isResComp);
  const litLeds = leds.filter((l) => (sim.componentStates[l.instanceId]?.litIntensity ?? 0) > 0.1);
  const unsafeLeds = leds.filter((l) => sim.componentStates[l.instanceId]?.overCurrent);
  const reverseLeds = leds.filter((l) => sim.componentStates[l.instanceId]?.reverseBiased);
  const hasBreadboard = components.some((c) => c.typeId === 'breadboard');
  const hasPower = components.some(isPowerComp);

  switch (practicalId) {
    case 'm1-lab-01': {
      const seriesLinked =
        intactCount >= 3 &&
        hasIntactLinkBetween(components, wires, isPowerComp, isResComp) &&
        hasIntactLinkBetween(components, wires, isResComp, isLedComp) &&
        hasIntactLinkBetween(components, wires, isLedComp, (c) => isPowerComp(c) || c.typeId === 'ground_node');
      return [
        { id: 'bb', label: 'Breadboard placed', passed: hasBreadboard, detail: hasBreadboard ? 'Half-size breadboard active.' : 'Place a breadboard from the Boards category.' },
        { id: 'comp', label: 'LED, resistor, and supply present', passed: leds.length >= 1 && resistors.length >= 1 && hasPower, detail: leds.length && resistors.length && hasPower ? 'All required components placed.' : 'Ensure you have a power supply, a resistor, and an LED.' },
        { id: 'res', label: 'Safe resistor limiting', passed: resistors.some((r) => (r.resistanceOhms ?? COMPONENT_CATALOG[r.typeId].defaultResistance ?? 0) >= 150), detail: resistors.length ? 'Check resistor ohms (>= 150Ω recommended for 5V).' : 'Add a 220Ω or 330Ω resistor.' },
        { id: 'pol', label: 'Correct LED polarity & wiring', passed: seriesLinked && litLeds.length >= 1 && reverseLeds.length === 0, detail: !seriesLinked ? 'Wire +5V → resistor → LED anode → cathode → GND with intact jumpers.' : litLeds.length >= 1 ? `LED illuminated (${(sim.branchCurrentsMa[litLeds[0].instanceId] ?? 0).toFixed(1)} mA).` : reverseLeds.length ? 'LED is reverse-biased — swap anode (+) and cathode (−).' : 'Complete the series path and click Run.' },
        { id: 'safe', label: 'No over-current or short circuit', passed: !sim.shortCircuitDetected && unsafeLeds.length === 0 && sim.running, detail: !sim.running ? 'Run the simulation to verify current.' : sim.shortCircuitDetected ? 'Short circuit detected!' : unsafeLeds.length ? 'LED current exceeds 25 mA — use a larger resistor.' : 'Current within safe LED operating range.' },
      ];
    }

    case 'm1-lab-02': {
      const wiredOk =
        !sim.shortCircuitDetected &&
        intactCount >= 3 &&
        hasIntactLinkBetween(components, wires, isResComp, isResComp) &&
        hasIntactLinkBetween(components, wires, isPowerComp, isResComp);
      return [
        { id: 'two_r', label: 'At least two resistors wired together & powered', passed: resistors.length >= 2 && wiredOk, detail: resistors.length < 2 ? 'Place at least two resistors to compare networks.' : wiredOk ? `${resistors.length} resistors wired cleanly.` : 'Wire supply → resistor A → resistor B → GND using intact jumpers.' },
        { id: 'running', label: 'Live simulation running', passed: sim.running && sim.totalCurrentMa > 0.2, detail: sim.running && sim.totalCurrentMa > 0.2 ? `Total current: ${sim.totalCurrentMa.toFixed(1)} mA, Req: ${sim.equivalentResistanceOhms ?? '—'} Ω.` : 'Connect power and click Run.' },
        { id: 'dmm', label: 'Measured with Digital Multimeter', passed: multimeterReadCount >= 1, detail: multimeterReadCount >= 1 ? `Multimeter reading captured (${ctx.multimeter.displayText}).` : 'Use the Multimeter tool and probe two terminals.' },
        { id: 'no_short', label: 'Safe network (no shorts)', passed: !sim.shortCircuitDetected, detail: sim.shortCircuitDetected ? 'Remove the direct power-to-ground short.' : 'No short circuits detected.' },
      ];
    }

    case 'm1-lab-03': {
      const brokenRemaining = wires.some((w) => w.broken) || components.some((c) => c.faulty);
      const wp = checkLabWiringPlan('m1-lab-03', components, wires, sim);
      return [
        { id: 'dmm', label: 'Inspected circuit with Multimeter', passed: multimeterReadCount >= 1 || repairedFault, detail: multimeterReadCount >= 1 ? 'Diagnostic measurement performed.' : 'Probe nodes to locate the open connection.' },
        { id: 'fix', label: 'Open connection repaired & loop intact', passed: !brokenRemaining && repairedFault && wp.passed, detail: brokenRemaining ? 'Click the faulty dashed wire or component and repair it.' : !repairedFault ? 'Repair or replace the open-circuit break.' : wp.detail },
        { id: 'lit', label: 'Circuit verified live', passed: sim.running && litLeds.length >= 1 && !brokenRemaining && wp.passed, detail: sim.running && litLeds.length >= 1 && !brokenRemaining ? `Restored! LED draws ${(sim.branchCurrentsMa[litLeds[0].instanceId] ?? 0).toFixed(1)} mA.` : 'Run the simulation after repairing to confirm the LED illuminates.' },
      ];
    }

    case 'm2-lab-01': {
      const hasMcu = components.some((c) => c.typeId === 'arduino_uno' || c.typeId === 'esp32_devkit');
      const outputConfigured = mcu ? Object.values(mcu.pinModes).includes('OUTPUT') : false;
      const wp = checkLabWiringPlan('m2-lab-01', components, wires, sim);
      const flexibleLink =
        wp.passed ||
        (!sim.shortCircuitDetected &&
          intactCount >= 3 &&
          hasIntactLinkBetween(components, wires, isMcuComp, isResComp) &&
          hasIntactLinkBetween(components, wires, isResComp, isLedComp) &&
          hasIntactLinkBetween(components, wires, isLedComp, isMcuComp));
      return [
        { id: 'mcu', label: 'Microcontroller board active', passed: hasMcu, detail: hasMcu ? 'Board present in workspace.' : 'Add Arduino UNO R3 or ESP32 DevKit.' },
        { id: 'led', label: 'LED + resistor connected to MCU', passed: leds.length >= 1 && resistors.length >= 1 && flexibleLink, detail: flexibleLink ? 'Output branch wired cleanly.' : wp.detail },
        { id: 'code', label: 'GPIO pinMode(OUTPUT) compiled & running', passed: Boolean(codeRan && mcu?.compiled && outputConfigured), detail: outputConfigured ? 'GPIO pin configured as OUTPUT.' : 'Write pinMode(pin, OUTPUT) and click Compile & Run.' },
        { id: 'active', label: 'LED responds to GPIO signal', passed: Boolean(sim.running && flexibleLink && (litLeds.length >= 1 || (mcu && Object.values(mcu.pinDigital).some((v) => v === 1)))), detail: litLeds.length >= 1 ? 'LED successfully controlled by MCU output!' : 'Ensure digitalWrite sets the wired pin HIGH.' },
      ];
    }

    case 'm2-lab-02': {
      const pwmValues = mcu ? Object.values(mcu.pinPwm) : [];
      const hasPwm = pwmValues.some((v) => v > 10 && v < 250);
      const wp = checkLabWiringPlan('m2-lab-02', components, wires, sim);
      const wiredOk =
        wp.passed ||
        (!sim.shortCircuitDetected &&
          intactCount >= 3 &&
          hasIntactLinkBetween(components, wires, isMcuComp, isResComp) &&
          hasIntactLinkBetween(components, wires, isResComp, isLedComp) &&
          hasIntactLinkBetween(components, wires, isLedComp, isMcuComp));
      return [
        { id: 'pwm_wire', label: 'PWM LED branch wired (D9 → R → LED → GND)', passed: wiredOk, detail: wiredOk ? 'PWM output branch verified.' : wp.detail },
        { id: 'pwm_code', label: 'analogWrite() PWM active', passed: Boolean(codeRan && mcu?.running && pwmValues.length > 0), detail: pwmValues.length ? `PWM duty value: ${pwmValues[0]} / 255 (${Math.round((pwmValues[0] / 255) * 100)}%).` : 'Call analogWrite(9, value) in your code and run.' },
        { id: 'duty', label: 'Intermediate duty cycle tested (10–250)', passed: hasPwm, detail: hasPwm ? 'Dimmed PWM brightness active.' : 'Try a duty cycle between 10 and 250 (e.g., 128 for 50%).' },
        { id: 'led', label: 'Connected LED illuminated smoothly', passed: sim.running && wiredOk && litLeds.length >= 1 && !sim.shortCircuitDetected, detail: litLeds.length ? `LED brightness: ${Math.round((sim.componentStates[litLeds[0].instanceId]?.litIntensity ?? 0) * 100)}%.` : 'Verify LED is wired to your PWM pin (e.g. D9) through a resistor.' },
      ];
    }

    case 'm2-lab-03': {
      const hasSensor = components.some((c) => c.typeId === 'analog_sensor' || c.typeId === 'potentiometer');
      const hasSerial = Boolean(mcu && mcu.serialLines.some((line) => /\d/.test(line)));
      const wp = checkLabWiringPlan('m2-lab-03', components, wires, sim);
      return [
        { id: 'sensor', label: 'Analog sensor or potentiometer placed', passed: hasSensor, detail: hasSensor ? 'Analog input source ready.' : 'Place an Analog Light Sensor or Potentiometer.' },
        { id: 'wired', label: 'Sensor wired to 5V, GND & ADC pin', passed: wp.passed, detail: wp.detail },
        { id: 'serial', label: 'Live ADC values printed to Serial Monitor', passed: Boolean(codeRan && mcu?.running && hasSerial), detail: hasSerial ? `${mcu?.serialLines.length ?? 0} serial samples recorded.` : 'Use analogRead() and Serial.println() then click Run.' },
      ];
    }

    case 'm3-lab-01': {
      const hasUno = components.some((c) => c.typeId === 'arduino_uno' || c.typeId === 'esp32_devkit');
      const hasUs = components.some((c) => c.typeId === 'hc_sr04');
      const wp = checkLabWiringPlan('m3-lab-01', components, wires, sim);
      return [
        { id: 'v-m3l1-comp', label: 'HC-SR04 and Arduino UNO present', passed: hasUno && hasUs, detail: hasUno && hasUs ? 'Ultrasonic sensor & controller placed.' : 'Ensure both Arduino UNO and HC-SR04 are on the bench.' },
        { id: 'v-m3l1-wires', label: '5V, GND, TRIG & ECHO wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m3l1-sim', label: 'Simulation running cleanly', passed: Boolean(sim.running && (codeRan || (mcu?.serialLines.length ?? 0) > 0)), detail: codeRan ? 'Ultrasonic telemetry active.' : 'Click Run Code and start the simulation.' },
      ];
    }

    case 'm3-lab-02': {
      const hasEnv = components.some((c) => c.typeId === 'dht11_sensor' || c.typeId === 'dht22_sensor');
      const wp = checkLabWiringPlan('m3-lab-02', components, wires, sim);
      return [
        { id: 'v-m3l2-comp', label: 'Environment sensor (DHT11/DHT22) placed', passed: hasEnv, detail: hasEnv ? 'Climate sensor mounted.' : 'Place a DHT11 or DHT22 sensor.' },
        { id: 'v-m3l2-wires', label: 'DHT VCC, GND & DATA wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m3l2-sim', label: 'Simulation running with code', passed: Boolean(sim.running && codeRan && !mcu?.compileError), detail: codeRan ? 'Calibration output running.' : 'Run your calibration sketch.' },
      ];
    }

    case 'm3-lab-03': {
      const hasAlertSensor = components.some((c) => c.typeId === 'pir_sensor' || c.typeId === 'analog_sensor' || c.typeId === 'digital_sensor');
      const hasAlertOut = leds.length >= 1 || components.some((c) => c.typeId === 'buzzer');
      const wp = checkLabWiringPlan('m3-lab-03', components, wires, sim);
      return [
        { id: 'v-m3l3-sensor', label: 'Motion or Light sensor present', passed: hasAlertSensor, detail: hasAlertSensor ? 'Alert sensor ready.' : 'Place a PIR or LDR/Light sensor.' },
        { id: 'v-m3l3-alert', label: 'Alert LED or Buzzer placed', passed: hasAlertOut, detail: hasAlertOut ? 'Alert indicator ready.' : 'Place a warning LED or Buzzer.' },
        { id: 'v-m3l3-wires', label: 'PIR & alert output wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m3l3-sim', label: 'Simulation active', passed: Boolean(sim.running && codeRan), detail: sim.running ? 'Alert monitoring live.' : 'Run the alert sketch.' },
      ];
    }

    case 'm4-lab-01': {
      const hasDrv = components.some((c) => c.typeId === 'l298n_driver');
      const hasDc = components.some((c) => c.typeId === 'dc_motor');
      const wp = checkLabWiringPlan('m4-lab-01', components, wires, sim);
      return [
        { id: 'v-m4l1-drv', label: 'L298N driver & DC motor present', passed: hasDrv && hasDc, detail: hasDrv && hasDc ? 'Driver and DC motor mounted.' : 'Place an L298N driver and DC motor.' },
        { id: 'v-m4l1-link', label: 'MCU → L298N → DC Motor harness verified', passed: wp.passed, detail: wp.detail },
        { id: 'v-m4l1-sim', label: 'Simulation running cleanly', passed: Boolean(sim.running && codeRan && !mcu?.compileError), detail: codeRan ? 'PWM motor control active.' : 'Run the speed & direction sketch.' },
      ];
    }

    case 'm4-lab-02': {
      const hasUno = components.some((c) => c.typeId === 'arduino_uno' || c.typeId === 'esp32_devkit');
      const hasServo = components.some((c) => c.typeId === 'servo_sg90');
      const wp = checkLabWiringPlan('m4-lab-02', components, wires, sim);
      return [
        { id: 'v-m4l2-srv', label: 'SG90 Servo & UNO present', passed: hasUno && hasServo, detail: hasUno && hasServo ? 'Servo and MCU ready.' : 'Place Arduino UNO and SG90 Servo.' },
        { id: 'v-m4l2-wires', label: 'Servo VCC, GND & SIG wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m4l2-sim', label: 'Simulation running cleanly', passed: Boolean(sim.running && codeRan && !mcu?.compileError), detail: codeRan ? 'Servo sweep running.' : 'Run the servo positioning sketch.' },
      ];
    }

    case 'm4-lab-03': {
      const hasDrv = components.some((c) => c.typeId === 'l298n_driver');
      const hasStp = components.some((c) => c.typeId === 'stepper_28byj');
      const wp = checkLabWiringPlan('m4-lab-03', components, wires, sim);
      return [
        { id: 'v-m4l3-stp', label: 'Stepper motor & L298N driver present', passed: hasDrv && hasStp, detail: hasDrv && hasStp ? 'Stepper and driver mounted.' : 'Place L298N and 28BYJ-48 stepper.' },
        { id: 'v-m4l3-wires', label: 'All 4 stepper coil wires verified (OUT1–4 → IN1–4)', passed: wp.passed, detail: wp.detail },
        { id: 'v-m4l3-sim', label: 'Sequence simulation active', passed: Boolean(sim.running && codeRan && !mcu?.compileError), detail: codeRan ? 'Four-phase coil sequence live.' : 'Run the stepper sequence sketch.' },
      ];
    }

    case 'm5-lab-01': {
      const hasChassis = components.some((c) => c.typeId === 'chassis_aluminum' || c.typeId === 'chassis_acrylic');
      const motorCount = components.filter((c) => c.typeId === 'tt_gear_motor' || c.typeId === 'dc_motor').length;
      const wheelCount = components.filter((c) => c.typeId === 'robot_wheel' || c.typeId === 'omni_wheel' || c.typeId === 'mecanum_wheel').length;
      const casterCount = components.filter((c) => c.typeId === 'caster_wheel' || c.typeId === 'ball_caster').length;
      return [
        { id: 'v-m5l1-ch', label: 'Robot chassis deck placed', passed: hasChassis, detail: hasChassis ? 'Structural frame active.' : 'Place an Aluminum or Acrylic chassis deck.' },
        { id: 'v-m5l1-mot', label: 'Drive motors mounted (≥2)', passed: motorCount >= 2, detail: `${motorCount}/2 drive motor(s) mounted.` },
        { id: 'v-m5l1-whl', label: 'Drive wheel(s) & caster placed', passed: wheelCount >= 1 && casterCount >= 1, detail: wheelCount >= 1 && casterCount >= 1 ? `${wheelCount} wheel(s) and ${casterCount} caster(s) balanced.` : `Add both a drive wheel (${wheelCount}/1) and a caster wheel (${casterCount}/1).` },
        { id: 'v-m5l1-safe', label: 'Layout clear (no short circuits)', passed: !sim.shortCircuitDetected, detail: sim.shortCircuitDetected ? 'Short circuit detected — resolve before completing.' : 'Chassis layout clear of electrical faults.' },
      ];
    }

    case 'm5-lab-02': {
      const hasSmall = components.some((c) => c.typeId === 'spur_gear_small');
      const hasLarge = components.some((c) => c.typeId === 'spur_gear_large');
      const hasBox = components.some((c) => c.typeId === 'compound_gearbox');
      return [
        { id: 'v-m5l2-pair', label: 'Driver & driven spur gears placed', passed: hasSmall && hasLarge, detail: hasSmall && hasLarge ? '12T/36T reduction pair ready.' : 'Place both 12T Pinion and 36T Spur Gear.' },
        { id: 'v-m5l2-gb', label: 'Compound gearbox placed for comparison', passed: hasBox, detail: hasBox ? 'Two-stage compound gearbox mounted.' : 'Add a Compound Gearbox from inventory.' },
        { id: 'v-m5l2-safe', label: 'Layout clear (no short circuits)', passed: !sim.shortCircuitDetected, detail: sim.shortCircuitDetected ? 'Short circuit detected — resolve before completing.' : 'Gear train layout clear.' },
      ];
    }

    case 'm5-lab-03': {
      const hasArm = components.some((c) => c.typeId === 'robot_arm_6dof');
      const hasJoint = components.some((c) => c.typeId === 'revolute_joint' || c.typeId === 'prismatic_joint');
      const hasGrip = components.some((c) => c.typeId === 'end_effector_gripper');
      return [
        { id: 'v-m5l3-arm', label: '6-DOF robotic arm placed', passed: hasArm, detail: hasArm ? '6-DOF manipulator active.' : 'Place the 6-DOF Robotic Arm.' },
        { id: 'v-m5l3-joint', label: 'Revolute or prismatic joint added', passed: hasJoint, detail: hasJoint ? 'Reference joint module placed.' : 'Add a Revolute or Prismatic Joint.' },
        { id: 'v-m5l3-grip', label: 'End-effector gripper placed', passed: hasGrip, detail: hasGrip ? 'Parallel servo gripper mounted.' : 'Add an End-Effector Gripper.' },
        { id: 'v-m5l3-safe', label: 'Layout clear (no short circuits)', passed: !sim.shortCircuitDetected, detail: sim.shortCircuitDetected ? 'Short circuit detected — resolve before completing.' : 'Arm assembly layout clear.' },
      ];
    }

    case 'm6-lab-01': {
      const hasMcu = components.some(isMcuComp);
      const hasSensor = components.some(byTypes(['hc_sr04', 'line_sensor_array', 'ir_obstacle_module', 'pir_sensor', 'dht22_sensor']));
      const wp = checkLabWiringPlan('m6-lab-01', components, wires, sim);
      return [
        { id: 'v-m6l1-sen', label: 'Controller & sensor present', passed: hasMcu && hasSensor, detail: hasMcu && hasSensor ? 'MCU and perception sensor ready.' : 'Place a controller and a sensor module.' },
        { id: 'v-m6l1-w', label: 'Sensor harness wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m6l1-c', label: 'Code executed & running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Sensor telemetry running.' : 'Click Run Code and start simulation.' },
      ];
    }

    case 'm6-lab-02': {
      const hasBot = components.some((c) => c.typeId === 'mobile_robot_base');
      const hasDrv = components.some((c) => c.typeId === 'l298n_driver' || c.typeId === 'l293d_ic');
      const wp = checkLabWiringPlan('m6-lab-02', components, wires, sim);
      return [
        { id: 'v-m6l2-bot', label: 'Mobile robot & driver present', passed: hasBot && hasDrv, detail: hasBot && hasDrv ? 'Mobile robot base and motor driver mounted.' : 'Place Mobile Robot Base and L298N/L293D driver.' },
        { id: 'v-m6l2-w', label: 'Motor harness wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m6l2-c', label: 'Movement firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Movement commands executing.' : 'Click Run Code to execute movement loop.' },
      ];
    }

    case 'm6-lab-03': {
      const wp = checkLabWiringPlan('m6-lab-03', components, wires, sim);
      return [
        { id: 'v-m6l3-w', label: 'Status LED circuit wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m6l3-c', label: 'Debugged sketch runs cleanly', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: mcu?.compileError ? mcu.compileError : codeRan ? 'Debugged firmware verified.' : 'Fix the sketch and click Run Code.' },
      ];
    }

    case 'm7-lab-01': {
      const iotPred = byTypes(['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno', 'rpi_pico']);
      const epPred = byTypes(['iot_gateway', 'cloud_server', 'smart_home_hub']);
      const hasIotMcu = components.some(iotPred);
      const hasEndpoint = components.some(epPred);
      const linked = !sim.shortCircuitDetected && hasIntactLinkBetween(components, wires, iotPred, epPred);
      return [
        { id: 'v-m7l1-dev', label: 'IoT device node placed', passed: hasIotMcu, detail: hasIotMcu ? 'Device controller placed.' : 'Place ESP32, NodeMCU, UNO, or Pico.' },
        { id: 'v-m7l1-ep', label: 'Gateway / cloud endpoint placed', passed: hasEndpoint, detail: hasEndpoint ? 'Registration endpoint ready.' : 'Place IoT Gateway, Smart Hub, or Cloud Server.' },
        { id: 'v-m7l1-w', label: 'IoT node wired to gateway/endpoint', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Device-to-endpoint link verified.' : 'Connect an intact wire between the IoT controller and Gateway/Cloud endpoint.' },
        { id: 'v-m7l1-c', label: 'Registration code executed', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Device identity emitted.' : 'Run registration firmware.' },
      ];
    }

    case 'm7-lab-02': {
      const senPred = byTypes(['dht22_sensor', 'dht11_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'pir_sensor', 'hc_sr04']);
      const gwPred = byTypes(['iot_gateway', 'edge_computer']);
      const clPred = byTypes(['cloud_server', 'mqtt_broker_node']);
      const hasSensor = components.some(senPred);
      const hasGw = components.some(gwPred);
      const hasCloud = components.some(clPred);
      const pathOk =
        !sim.shortCircuitDetected &&
        intactCount >= 2 &&
        hasIntactLinkBetween(components, wires, senPred, (c) => gwPred(c) || isMcuComp(c)) &&
        hasIntactLinkBetween(components, wires, gwPred, clPred);
      return [
        { id: 'v-m7l2-s', label: 'Sensor node placed', passed: hasSensor, detail: hasSensor ? 'Telemetry source active.' : 'Add DHT22, Soil, Gas, PIR, or HC-SR04.' },
        { id: 'v-m7l2-gw', label: 'Gateway / Edge node placed', passed: hasGw, detail: hasGw ? 'Gateway ready for routing.' : 'Place an IoT Gateway or Edge Computer.' },
        { id: 'v-m7l2-cl', label: 'Cloud / Broker endpoint placed', passed: hasCloud, detail: hasCloud ? 'Upstream destination ready.' : 'Place a Cloud Server or MQTT Broker.' },
        { id: 'v-m7l2-w', label: 'Sensor → Gateway → Cloud path wired', passed: pathOk, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : pathOk ? 'Multi-hop telemetry path verified.' : 'Wire Sensor to Gateway/MCU and Gateway to Cloud/Broker with intact links.' },
        { id: 'v-m7l2-c', label: 'Telemetry routing running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Packets routing cleanly.' : 'Run routing sketch.' },
      ];
    }

    case 'm7-lab-03': {
      const nodePred = byTypes(['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno']);
      const gwPred = byTypes(['iot_gateway', 'mqtt_broker_node']);
      const hasNode = components.some(nodePred);
      const hasGw = components.some(gwPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, nodePred, gwPred);
      return [
        { id: 'v-m7l3-n', label: 'Edge node & gateway present', passed: hasNode && hasGw, detail: hasNode && hasGw ? 'Buffering topology ready.' : 'Place ESP32/MCU and IoT Gateway.' },
        { id: 'v-m7l3-w', label: 'Edge-to-gateway links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Edge buffering links verified.' : 'Connect intact wires between the Edge Node and Gateway/Broker.' },
        { id: 'v-m7l3-c', label: 'Offline/recovery loop verified', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Queue recovery loop executing.' : 'Run recovery sketch.' },
      ];
    }

    case 'm8-lab-01': {
      const brokerPred = byTypes(['mqtt_broker_node', 'cloud_server']);
      const pubPred = byTypes(['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno']);
      const hasBroker = components.some(brokerPred);
      const hasPub = components.some(pubPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, pubPred, brokerPred);
      return [
        { id: 'v-m8l1-b', label: 'MQTT broker appliance placed', passed: hasBroker, detail: hasBroker ? 'Broker online.' : 'Place MQTT Broker Node.' },
        { id: 'v-m8l1-p', label: 'Publisher MCU node placed', passed: hasPub, detail: hasPub ? 'Publisher ready.' : 'Place ESP32 or NodeMCU.' },
        { id: 'v-m8l1-w', label: 'Publisher linked to MQTT broker (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Pub/Sub links verified.' : 'Connect intact wires between your MCU publisher and the MQTT Broker.' },
        { id: 'v-m8l1-c', label: 'MQTT publish code running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Publishing topic frames.' : 'Run MQTT sketch.' },
      ];
    }

    case 'm8-lab-02': {
      const routerPred = byTypes(['wifi_router', 'wifi_access_point']);
      const cloudPred = byTypes(['cloud_server']);
      const hasRouter = components.some(routerPred);
      const hasCloud = components.some(cloudPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, routerPred, cloudPred);
      return [
        { id: 'v-m8l2-r', label: 'Wi-Fi Router/AP placed', passed: hasRouter, detail: hasRouter ? 'WLAN link ready.' : 'Place Wi-Fi Router or Access Point.' },
        { id: 'v-m8l2-s', label: 'HTTP Cloud Server placed', passed: hasCloud, detail: hasCloud ? 'REST endpoint ready.' : 'Place Cloud Server.' },
        { id: 'v-m8l2-w', label: 'Router linked to Cloud Server (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'HTTP uplink verified.' : 'Connect intact wires linking Wi-Fi Router/AP to Cloud Server.' },
        { id: 'v-m8l2-c', label: 'HTTP telemetry code running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'POST telemetry active.' : 'Run HTTP sketch.' },
      ];
    }

    case 'm8-lab-03': {
      const radioPred = byTypes(['wifi_router', 'wifi_access_point', 'ble_beacon', 'wearable_sensor', 'zigbee_coordinator', 'zigbee_router', 'lora_node', 'lorawan_gateway']);
      const radios = components.filter(radioPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, radioPred, (c) => radioPred(c) || isMcuComp(c));
      return [
        { id: 'v-m8l3-r', label: 'At least 2 wireless protocols placed', passed: radios.length >= 2, detail: `${radios.length} radio/network node(s) placed.` },
        { id: 'v-m8l3-w', label: 'Benchmark radio links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Protocol benchmark links verified.' : 'Wire intact links connecting your wireless protocol modules.' },
        { id: 'v-m8l3-c', label: 'Comparison simulation running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Latency benchmark active.' : 'Run comparison firmware.' },
      ];
    }

    case 'm9-lab-01': {
      const srcPred = byTypes(['telemetry_streamer', 'bh1750_light_sensor', 'dht22_sensor', 'esp32_devkit']);
      const apiPred = byTypes(['rest_api_server']);
      const hasSrc = components.some(srcPred);
      const hasApi = components.some(apiPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, srcPred, apiPred);
      return [
        { id: 'v-m9l1-src', label: 'Telemetry source node placed', passed: hasSrc, detail: hasSrc ? 'Telemetry source active.' : 'Place a Telemetry Streamer or BH1750 Light Sensor.' },
        { id: 'v-m9l1-api', label: 'REST API Ingestion Server present', passed: hasApi, detail: hasApi ? 'REST endpoint ready.' : 'Place the REST API Ingestion Server.' },
        { id: 'v-m9l1-w', label: 'Source wired to REST API Server (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Ingestion pipeline verified.' : 'Wire intact links from the telemetry source to the REST API Server.' },
        { id: 'v-m9l1-c', label: 'HTTP ingestion sketch running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'POST telemetry streaming.' : 'Click Compile & Run to start telemetry.' },
      ];
    }

    case 'm9-lab-02': {
      const dbPred = byTypes(['timeseries_db_node']);
      const uiPred = byTypes(['dashboard_display']);
      const feedPred = byTypes(['rest_api_server', 'telemetry_streamer', 'bh1750_light_sensor', 'esp32_devkit']);
      const hasDb = components.some(dbPred);
      const hasUi = components.some(uiPred);
      const hasFeed = components.some(feedPred);
      const linked =
        !sim.shortCircuitDetected &&
        intactCount >= 2 &&
        hasIntactLinkBetween(components, wires, feedPred, dbPred) &&
        hasIntactLinkBetween(components, wires, dbPred, uiPred);
      return [
        { id: 'v-m9l2-stack', label: 'TSDB, Dashboard & feed node present', passed: hasDb && hasUi && hasFeed, detail: hasDb && hasUi && hasFeed ? 'Pipeline nodes ready.' : `Missing: ${[!hasFeed && 'REST/Sensor feed', !hasDb && 'TSDB Node', !hasUi && 'Dashboard Display'].filter(Boolean).join(', ')}.` },
        { id: 'v-m9l2-w', label: 'Feed → TSDB → Dashboard wired', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Storage & dashboard links verified.' : 'Wire feed node to TSDB and TSDB to Dashboard Display with intact links.' },
        { id: 'v-m9l2-c', label: 'Dashboard streaming live', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Charts receiving live records.' : 'Run your telemetry sketch.' },
      ];
    }

    case 'm9-lab-03': {
      const uiPred = byTypes(['dashboard_display']);
      const alertPred = byTypes(['alert_notifier']);
      const hasUi = components.some(uiPred);
      const hasAlert = components.some(alertPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && hasIntactLinkBetween(components, wires, uiPred, alertPred);
      return [
        { id: 'v-m9l3-ui', label: 'Dashboard Display placed', passed: hasUi, detail: hasUi ? 'Dashboard active.' : 'Place a Dashboard Display from Cloud & Telemetry.' },
        { id: 'v-m9l3-al', label: 'Alert Notifier stack present', passed: hasAlert, detail: hasAlert ? 'Alert tower ready.' : 'Place an Alert Notifier.' },
        { id: 'v-m9l3-w', label: 'Dashboard linked to Alert Notifier (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Alert path verified.' : 'Connect intact wires between Dashboard Display and Alert Notifier.' },
        { id: 'v-m9l3-c', label: 'Alert threshold sketch running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Thresholds monitored.' : 'Click Compile & Run.' },
      ];
    }

    case 'm10-lab-01': {
      const hasSense = components.some((c) => c.typeId === 'bh1750_light_sensor' || c.typeId === 'smart_home_hub');
      const hasPir = components.some((c) => c.typeId === 'pir_sensor');
      const hasBulb = components.some((c) => c.typeId === 'smart_bulb');
      const wp = checkLabWiringPlan('m10-lab-01', components, wires, sim);
      return [
        { id: 'v-m10l1-comp', label: 'PIR, Bulb, and Lux Sensor/Hub placed', passed: hasSense && hasPir && hasBulb, detail: hasSense && hasPir && hasBulb ? 'Occupancy lighting hardware ready.' : `Missing: ${[!hasPir && 'PIR Sensor', !hasBulb && 'Smart Bulb', !hasSense && 'BH1750/Smart Hub'].filter(Boolean).join(', ')}.` },
        { id: 'v-m10l1-w', label: 'PIR SIG & GND wired to Smart Bulb', passed: wp.passed, detail: wp.detail },
        { id: 'v-m10l1-c', label: 'Occupancy gating firmware active', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'PIR + Lux gating active.' : 'Click Compile & Run.' },
      ];
    }

    case 'm10-lab-02': {
      const hasAccess = components.some((c) => c.typeId === 'smart_door_lock' || c.typeId === 'rfid_reader_rc522');
      const hasApp = components.some((c) => c.typeId === 'smart_ac_unit' || c.typeId === 'smart_ceiling_fan');
      const wp = checkLabWiringPlan('m10-lab-02', components, wires, sim);
      return [
        { id: 'v-m10l2-acc', label: 'Smart Lock or RFID Reader placed', passed: hasAccess, detail: hasAccess ? 'Access device placed.' : 'Add Smart Door Lock or RFID RC522 Reader.' },
        { id: 'v-m10l2-app', label: 'Smart AC or Ceiling Fan present', passed: hasApp, detail: hasApp ? 'Controlled appliance ready.' : 'Place a Smart AC Unit or Ceiling Fan.' },
        { id: 'v-m10l2-w', label: 'Access lock & appliance bus wired', passed: wp.passed, detail: wp.detail },
        { id: 'v-m10l2-c', label: 'Rule engine firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan && !mcu?.compileError ? 'Rule engine evaluating triggers.' : 'Click Compile & Run.' },
      ];
    }

    case 'm10-lab-03': {
      const hasMeter = components.some((c) => c.typeId === 'energy_meter_pzem');
      const hasPlug = components.some((c) => c.typeId === 'smart_plug');
      const loadComps = components.filter((c) => c.typeId === 'smart_ac_unit' || c.typeId === 'smart_bulb' || c.typeId === 'smart_ceiling_fan');
      const hasMeteredLoad = loadComps.length >= 1;
      const wp = checkLabWiringPlan('m10-lab-03', components, wires, sim);
      const liveReading = sim.running && sim.sourceVoltage > 0 && sim.totalCurrentMa > 0.1;
      return [
        { id: 'v-m10l3-meter', label: 'PZEM Meter & Smart Plug placed', passed: hasMeter && hasPlug, detail: hasMeter && hasPlug ? 'Metering core ready.' : `Missing: ${[!hasMeter && 'PZEM Energy Meter', !hasPlug && 'Smart Plug'].filter(Boolean).join(', ')}.` },
        { id: 'v-m10l3-load', label: 'Monitored appliance placed (AC / Bulb / Fan)', passed: hasMeteredLoad, detail: hasMeteredLoad ? `${COMPONENT_CATALOG[loadComps[0].typeId].shortName} placed & registered.` : 'Place a Smart AC Unit, Smart Bulb, or Smart Fan.' },
        { id: 'v-m10l3-w', label: 'PZEM → Plug → Appliance L/N wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m10l3-sim', label: 'Live V/I/W metering & sketch running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: liveReading ? `${sim.sourceVoltage.toFixed(0)} V · ${(sim.totalCurrentMa / 1000).toFixed(3)} A · ${(sim.totalPowerMw / 1000).toFixed(1)} W measured.` : !sim.running ? 'Wire L/N through PZEM → Plug → Appliance and click Compile & Run.' : 'Check Live/Neutral continuity across meter, plug, and load.' },
      ];
    }

    case 'm11-lab-01': {
      const sensPred = byTypes(['pressure_sensor_ind', 'scada_hmi_panel', 'vibration_sensor']);
      const hasSens = components.some(sensPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, sensPred) >= 1;
      return [
        { id: 'v-m11l1-s', label: 'Pressure / Vibration / HMI node placed', passed: hasSens, detail: hasSens ? 'Industrial monitoring node placed.' : 'Place a Pressure Sensor or SCADA HMI Panel.' },
        { id: 'v-m11l1-w', label: 'Industrial sensor fieldbus wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Fieldbus links verified.' : 'Connect intact wires from the sensor/HMI node to your controller.' },
        { id: 'v-m11l1-c', label: 'Telemetry firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Industrial stream active.' : 'Click Compile & Run.' },
      ];
    }

    case 'm11-lab-02': {
      const proxPred = byTypes(['proximity_inductive']);
      const hasProx = components.some(proxPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, proxPred) >= 1;
      return [
        { id: 'v-m11l2-p', label: 'Inductive Proximity Sensor placed', passed: hasProx, detail: hasProx ? 'Sensor ready on conveyor.' : 'Add an Inductive Proximity Sensor.' },
        { id: 'v-m11l2-w', label: 'Proximity sensor & PLC I/O wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'PLC I/O wiring verified.' : 'Connect intact wires from the Inductive Proximity Sensor to the PLC/MCU.' },
        { id: 'v-m11l2-c', label: 'PLC ladder firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Ladder logic executing.' : 'Click Compile & Run.' },
      ];
    }

    case 'm11-lab-03': {
      const vibPred = byTypes(['vibration_sensor']);
      const hasVib = components.some(vibPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, vibPred) >= 1;
      return [
        { id: 'v-m11l3-v', label: 'Piezo Vibration Sensor placed', passed: hasVib, detail: hasVib ? 'RMS vibration node ready.' : 'Place a Vibration Sensor.' },
        { id: 'v-m11l3-w', label: 'Vibration diagnostic links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Diagnostic links verified.' : 'Wire intact links from the Vibration Sensor to the controller/HMI.' },
        { id: 'v-m11l3-c', label: 'Predictive maintenance loop active', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Monitoring ISO 10816 bands.' : 'Click Compile & Run.' },
      ];
    }

    case 'm12-lab-01': {
      const secPred = byTypes(['secure_element_atecc', 'hsm_key_vault']);
      const hasSec = components.some(secPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, secPred) >= 1;
      return [
        { id: 'v-m12l1-s', label: 'Secure Element or HSM Vault placed', passed: hasSec, detail: hasSec ? 'Hardware root-of-trust ready.' : 'Place ATECC608 Secure Element or HSM Key Vault.' },
        { id: 'v-m12l1-w', label: 'Root-of-trust TLS links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'mTLS links verified.' : 'Wire intact links between the Secure Element/HSM and MCU/gateway.' },
        { id: 'v-m12l1-c', label: 'mTLS auth firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Certificate handshake simulated.' : 'Click Compile & Run.' },
      ];
    }

    case 'm12-lab-02': {
      const verPred = byTypes(['secure_element_atecc', 'cert_authority_node']);
      const hasVer = components.some(verPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, verPred) >= 1;
      return [
        { id: 'v-m12l2-v', label: 'Signature verification node placed', passed: hasVer, detail: hasVer ? 'OTA signature anchor ready.' : 'Place Secure Element ATECC or Certificate Authority Node.' },
        { id: 'v-m12l2-w', label: 'OTA verification pipeline wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'OTA trust links verified.' : 'Wire intact links connecting the verification node to the OTA/MCU path.' },
        { id: 'v-m12l2-c', label: 'Signed OTA check running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Signature check active.' : 'Click Compile & Run.' },
      ];
    }

    case 'm12-lab-03': {
      const caPred = byTypes(['cert_authority_node']);
      const hasCa = components.some(caPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, caPred) >= 1;
      return [
        { id: 'v-m12l3-ca', label: 'Certificate Authority Node placed', passed: hasCa, detail: hasCa ? 'Revocation authority active.' : 'Place a Certificate Authority Node.' },
        { id: 'v-m12l3-w', label: 'CA & SOC monitor links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'SOC monitoring links verified.' : 'Wire intact links connecting the Certificate Authority Node.' },
        { id: 'v-m12l3-c', label: 'SIEM incident monitor active', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Alert triage running.' : 'Click Compile & Run.' },
      ];
    }

    case 'm13-lab-01': {
      const ctrlPred = byTypes(['l298n_driver', 'esp32_devkit']);
      const hasCtrl = components.some(ctrlPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, ctrlPred) >= 2;
      return [
        { id: 'v-m13l1-c', label: 'Motor Driver or ESP32 Controller placed', passed: hasCtrl, detail: hasCtrl ? 'Line-follower control stack ready.' : 'Place L298N Driver or ESP32 DevKit.' },
        { id: 'v-m13l1-w', label: 'IR & motor links wired to controller (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'PID drive links verified.' : 'Connect intact wires from L298N/ESP32 to sensors/motors.' },
        { id: 'v-m13l1-s', label: 'PID loop firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'PID tracking live.' : 'Click Compile & Run.' },
      ];
    }

    case 'm13-lab-02': {
      const usPred = byTypes(['hc_sr04']);
      const hasUs = components.some(usPred);
      const linked = !sim.shortCircuitDetected && intactCount >= 2 && countIntactLinksTouching(components, wires, usPred) >= 2;
      return [
        { id: 'v-m13l2-u', label: 'Ultrasonic Range Sensor placed', passed: hasUs, detail: hasUs ? 'Short-range safety sensor ready.' : 'Place an HC-SR04 sensor.' },
        { id: 'v-m13l2-w', label: 'HC-SR04 safety links wired (≥2 intact)', passed: linked, detail: sim.shortCircuitDetected ? 'Short circuit detected.' : linked ? 'Safety sensor links verified.' : 'Connect intact wires between HC-SR04 and controller.' },
        { id: 'v-m13l2-c', label: 'Obstacle-stop firmware active', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Obstacle hold verified.' : 'Click Compile & Run.' },
      ];
    }

    case 'm13-lab-03': {
      const hasBot = components.some((c) => c.typeId === 'differential_robot_bot');
      const wp = checkLabWiringPlan('m13-lab-03', components, wires, sim);
      return [
        { id: 'v-m13l3-b', label: 'Differential Robot Bot deployed', passed: hasBot, detail: hasBot ? 'AMR placed in warehouse bay.' : 'Place the Differential Robot Bot.' },
        { id: 'v-m13l3-w', label: 'Dock-to-AMR harness wired accurately', passed: wp.passed, detail: wp.detail },
        { id: 'v-m13l3-c', label: 'A* navigation firmware active', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Mission pathing active.' : 'Click Compile & Run.' },
      ];
    }

    case 'm14-lab-01':
    case 'm14-lab-02':
    case 'm14-lab-03': {
      const target = practicalId === 'm14-lab-01' ? 'ros2_lidar_3d' : practicalId === 'm14-lab-02' ? 'ros2_compute_unit' : 'ros2_lidar_3d';
      const hasReq = components.some((c) => c.typeId === target);
      const wp = checkLabWiringPlan(practicalId, components, wires, sim);
      return [
        { id: `v-${practicalId}-c`, label: 'Required ROS 2 hardware placed', passed: hasReq, detail: hasReq ? 'ROS 2 asset deployed.' : `Place ${target}.` },
        { id: `v-${practicalId}-w`, label: 'ROS 2 DDS links wired accurately', passed: wp.passed, detail: wp.detail },
        { id: `v-${practicalId}-r`, label: 'ROS 2 bridge firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Topic bridge active.' : 'Click Compile & Run.' },
      ];
    }
    case 'm15-lab-01':
    case 'm15-lab-02':
    case 'm15-lab-03': {
      const target = practicalId === 'm15-lab-01' ? 'vision_ring_light' : practicalId === 'm15-lab-02' ? 'ai_sorting_bin' : 'stereo_depth_camera';
      const hasReq = components.some((c) => c.typeId === target);
      const wp = checkLabWiringPlan(practicalId, components, wires, sim);
      return [
        { id: `v-${practicalId}-c`, label: 'Required AI vision asset placed', passed: hasReq, detail: hasReq ? 'Vision hardware ready.' : `Place ${target}.` },
        { id: `v-${practicalId}-w`, label: 'Edge AI vision links wired accurately', passed: wp.passed, detail: wp.detail },
        { id: `v-${practicalId}-r`, label: 'Inference loop running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Edge AI loop active.' : 'Click Compile & Run.' },
      ];
    }
    case 'm16-lab-01':
    case 'm16-lab-02':
    case 'm16-lab-03': {
      const target = practicalId === 'm16-lab-01' ? 'vacuum_gripper_tool' : practicalId === 'm16-lab-02' ? 'robot_controller_cab' : 'safety_light_curtain';
      const hasReq = components.some((c) => c.typeId === target);
      const wp = checkLabWiringPlan(practicalId, components, wires, sim);
      return [
        { id: `v-${practicalId}-c`, label: 'Required industrial cell asset placed', passed: hasReq, detail: hasReq ? 'Cell asset ready.' : `Place ${target}.` },
        { id: `v-${practicalId}-w`, label: 'Workcell & safety links wired accurately', passed: wp.passed, detail: wp.detail },
        { id: `v-${practicalId}-r`, label: 'Workcell program running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Cell telemetry active.' : 'Click Compile & Run.' },
      ];
    }
    case 'm17-lab-01':
    case 'm17-lab-02':
    case 'm17-lab-03': {
      const hasReq = practicalId === 'm17-lab-01'
        ? components.some((c) => c.typeId === 'dt_telemetry_mirror')
        : practicalId === 'm17-lab-02'
        ? components.some((c) => c.typeId === 'dt_current_clamp' || c.typeId === 'dt_fault_injector')
        : components.some((c) => c.typeId === 'dt_sync_gateway');
      const wp = checkLabWiringPlan(practicalId, components, wires, sim);
      return [
        { id: `v-${practicalId}-c`, label: 'Required Digital Twin asset placed', passed: hasReq, detail: hasReq ? 'Twin asset ready.' : 'Place the required twin module from Inventory.' },
        { id: `v-${practicalId}-w`, label: 'Digital Twin telemetry links wired accurately', passed: wp.passed, detail: wp.detail },
        { id: `v-${practicalId}-r`, label: 'Twin telemetry running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Twin mirror synced.' : 'Click Compile & Run.' },
      ];
    }
    case 'm18-lab-01':
    case 'm18-lab-02':
    case 'm18-lab-03': {
      const hasReq = practicalId === 'm18-lab-01'
        ? components.filter((c) => c.typeId === 'swarm_follower_bot').length >= 2
        : practicalId === 'm18-lab-02'
        ? components.some((c) => c.typeId === 'smart_traffic_node')
        : components.some((c) => c.typeId === 'solar_weather_mast');
      const wp = checkLabWiringPlan(practicalId, components, wires, sim);
      return [
        { id: `v-${practicalId}-c`, label: 'Required autonomy asset placed', passed: hasReq, detail: hasReq ? 'System asset ready.' : 'Place the required Module 18 asset.' },
        { id: `v-${practicalId}-w`, label: 'Mission mesh/telemetry links wired accurately', passed: wp.passed, detail: wp.detail },
        { id: `v-${practicalId}-r`, label: 'Autonomy firmware running', passed: Boolean(codeRan && sim.running && !mcu?.compileError), detail: codeRan ? 'Mission active.' : 'Click Compile & Run.' },
      ];
    }

    default:
      return [];
  }
}

export function evaluateProjectRules(
  projectId: string,
  ctx: ValidationContext
): ValidationRuleResult[] {
  const { components, wires, sim, mcu, codeRan } = ctx;
  const intactCount = countIntactInterCompWires(wires, components);
  const hasMcu = components.some((c) => c.typeId === 'arduino_uno' || c.typeId === 'esp32_devkit');
  const leds = components.filter(isLedComp);
  const resistors = components.filter(isResComp);
  const litLeds = leds.filter((l) => (sim.componentStates[l.instanceId]?.litIntensity ?? 0) > 0.08);
  const inputs = components.filter((c) => c.typeId === 'push_button' || c.typeId === 'toggle_switch' || c.typeId === 'potentiometer' || c.typeId === 'analog_sensor' || c.typeId === 'digital_sensor');

  if (projectId === 'm1-project') {
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 4 &&
      hasIntactLinkBetween(components, wires, isMcuComp, isResComp) &&
      hasIntactLinkBetween(components, wires, isResComp, isLedComp);
    return [
      { id: 'board', label: 'Microcontroller selected & placed', passed: hasMcu, detail: hasMcu ? 'MCU board active.' : 'Select Arduino UNO R3 or ESP32 DevKit.' },
      { id: 'parts', label: 'At least 2 LEDs + current-limiting resistors', passed: leds.length >= 2 && resistors.length >= 2, detail: `${leds.length} LED(s), ${resistors.length} resistor(s) placed.` },
      { id: 'wires', label: 'MCU → Resistors → LEDs wired without shorts', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Fix the short circuit.' : wiredOk ? `${intactCount} intact connection(s).` : 'Wire MCU output pins through resistors to the LEDs using intact jumpers.' },
      { id: 'code', label: 'Embedded C++ compiled cleanly', passed: Boolean(codeRan && mcu?.compiled && !mcu.compileError), detail: mcu?.compileError ? mcu.compileError : mcu?.compiled ? 'Compilation succeeded.' : 'Write setup()/loop() code and press Compile & Run.' },
      { id: 'evidence', label: 'Simulation shows live LED output', passed: Boolean(sim.running && wiredOk && litLeds.length >= 1), detail: litLeds.length >= 1 ? `${litLeds.length} LED(s) actively driven by your circuit.` : 'Verify pin mapping matches your digitalWrite/analogWrite calls.' },
    ];
  }

  if (projectId === 'm3-project') {
    const climatePred = byTypes(['dht22_sensor', 'dht11_sensor']);
    const detectPred = byTypes(['pir_sensor', 'hc_sr04']);
    const alertPred = (c: PlacedComponent) => isLedComp(c) || c.typeId === 'buzzer';
    const hasClimate = components.some(climatePred);
    const hasDetect = components.some(detectPred);
    const hasAlert = components.some(alertPred);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 5 &&
      hasIntactLinkBetween(components, wires, isMcuComp, (c) => climatePred(c) || detectPred(c)) &&
      hasIntactLinkBetween(components, wires, (c) => isMcuComp(c) || isResComp(c), alertPred);
    return [
      { id: 'm3p-mcu', label: 'Controller board present', passed: hasMcu, detail: hasMcu ? 'MCU active.' : 'Place Arduino UNO or ESP32.' },
      { id: 'm3p-climate', label: 'Climate sensor integrated', passed: hasClimate, detail: hasClimate ? 'DHT climate sensor placed.' : 'Add DHT22 or DHT11.' },
      { id: 'm3p-detect', label: 'Proximity/motion sensor integrated', passed: hasDetect, detail: hasDetect ? 'PIR or HC-SR04 placed.' : 'Add PIR HC-SR501 or HC-SR04.' },
      { id: 'm3p-alert', label: 'Alert indicator present', passed: hasAlert, detail: hasAlert ? 'Alert output connected.' : 'Place an LED or Buzzer.' },
      { id: 'm3p-wires', label: 'Sensors & alert wired to MCU (≥5 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact connection(s).` : 'Wire MCU to the climate/motion sensors and alert indicator.' },
      { id: 'm3p-sim', label: 'Firmware simulation verified', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan && !mcu?.compileError ? 'Telemetry firmware active.' : 'Compile & Run your sketch.' },
    ];
  }

  if (projectId === 'm4-project') {
    const drvPred = byTypes(['l298n_driver']);
    const drivePred = byTypes(['dc_motor', 'stepper_28byj']);
    const hasDrv = components.some(drvPred);
    const hasDrive = components.some(drivePred);
    const hasAux = components.some((c) => c.typeId === 'servo_sg90') || components.filter(drivePred).length >= 2;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 5 &&
      hasIntactLinkBetween(components, wires, isMcuComp, drvPred) &&
      hasIntactLinkBetween(components, wires, drvPred, drivePred);
    return [
      { id: 'm4p-mcu', label: 'Controller board present', passed: hasMcu, detail: hasMcu ? 'MCU active.' : 'Place Arduino UNO or ESP32.' },
      { id: 'm4p-drv', label: 'L298N motor driver present', passed: hasDrv, detail: hasDrv ? 'H-bridge driver active.' : 'Add an L298N driver board.' },
      { id: 'm4p-mot', label: 'Primary drive motor present', passed: hasDrive, detail: hasDrive ? 'Drive motor mounted.' : 'Place a DC motor or stepper.' },
      { id: 'm4p-aux', label: 'Steering / auxiliary actuator present', passed: hasAux, detail: hasAux ? 'Secondary actuator mounted.' : 'Add an SG90 servo or second motor.' },
      { id: 'm4p-wires', label: 'MCU → L298N → Motor harness wired (≥5 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact connection(s).` : 'Wire MCU control signals to L298N and driver outputs to your motor.' },
      { id: 'm4p-sim', label: 'Controller firmware verified', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan && !mcu?.compileError ? 'Drive cycle firmware running.' : 'Compile & Run your sketch.' },
    ];
  }

  if (projectId === 'm5-project') {
    const hasChassis = components.some((c) => c.typeId === 'chassis_aluminum' || c.typeId === 'chassis_acrylic');
    const hasMotors = components.some((c) => c.typeId === 'tt_gear_motor' || c.typeId === 'dc_motor');
    const hasWheels = components.some((c) => c.typeId === 'robot_wheel');
    const hasMechExtra = components.some((c) =>
      ['caster_wheel', 'standoff_spacer', 'fastener_kit', 'spur_gear_small', 'spur_gear_large', 'compound_gearbox', 'revolute_joint', 'prismatic_joint', 'end_effector_gripper', 'robot_arm_6dof'].includes(c.typeId)
    );
    const hasDrv = components.some((c) => c.typeId === 'l298n_driver' || c.typeId === 'l293d_ic');
    return [
      { id: 'm5p-ch', label: 'Structural robot chassis placed', passed: hasChassis, detail: hasChassis ? 'Chassis deck active.' : 'Place an Aluminum or Acrylic chassis.' },
      { id: 'm5p-drvtrain', label: 'Drive motor(s) & robot wheel(s) mounted', passed: hasMotors && hasWheels, detail: hasMotors && hasWheels ? 'Drivetrain components placed.' : 'Add TT Gear Motor(s) and Robot Wheel(s).' },
      { id: 'm5p-mech', label: 'Mechanical hardware / gear / joint module added', passed: hasMechExtra, detail: hasMechExtra ? 'Secondary mechanical assembly included.' : 'Add caster, standoffs, fasteners, gears, or joints.' },
      { id: 'm5p-mcu', label: 'Controller board & motor driver integrated', passed: hasMcu && hasDrv, detail: hasMcu && hasDrv ? 'Controller + H-bridge ready.' : 'Add Arduino UNO/ESP32 and L298N driver.' },
      { id: 'm5p-no-short', label: 'Safe layout (no short circuits)', passed: !sim.shortCircuitDetected, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : 'Mechanical and electrical checks clear.' },
    ];
  }

  if (projectId === 'm6-project') {
    const botPred = byTypes(['mobile_robot_base', 'chassis_aluminum', 'chassis_acrylic']);
    const drvPred = byTypes(['l298n_driver', 'l293d_ic']);
    const senPred = byTypes(['hc_sr04', 'line_sensor_array', 'ir_obstacle_module', 'pir_sensor', 'rotary_encoder']);
    const hasBot = components.some(botPred);
    const hasDrv = components.some(drvPred);
    const hasSensor = components.some(senPred);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 5 &&
      hasIntactLinkBetween(components, wires, isMcuComp, drvPred) &&
      hasIntactLinkBetween(components, wires, isMcuComp, senPred);
    return [
      { id: 'm6p-mcu', label: 'Programmable controller active', passed: hasMcu || components.some((c) => c.typeId === 'arduino_nano'), detail: hasMcu ? 'MCU ready.' : 'Place Arduino UNO, Nano, or ESP32.' },
      { id: 'm6p-bot', label: 'Mobile robot platform & driver integrated', passed: hasBot && hasDrv, detail: hasBot && hasDrv ? 'Platform and H-bridge driver mounted.' : 'Add Mobile Robot Base and L298N/L293D driver.' },
      { id: 'm6p-sen', label: 'Perception sensor mounted', passed: hasSensor, detail: hasSensor ? 'Navigation sensor present.' : 'Add HC-SR04, Line Array, or IR sensor.' },
      { id: 'm6p-wires', label: 'Sensor & driver harness wired to MCU (≥5 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact connection(s).` : 'Wire MCU to both the perception sensor and motor driver.' },
      { id: 'm6p-sim', label: 'Control firmware verified live', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: mcu?.compileError ? mcu.compileError : codeRan ? 'Autonomous firmware active.' : 'Compile & Run your control sketch.' },
    ];
  }

  if (projectId === 'm7-project') {
    const devPred = byTypes(['esp32_devkit', 'arduino_uno', 'arduino_nano', 'nodemcu_esp8266', 'rpi_pico']);
    const senPred = byTypes(['dht22_sensor', 'dht11_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'pir_sensor', 'hc_sr04', 'ldr_module', 'bme280_sensor']);
    const actPred = byTypes(['smart_relay_module', 'led_green', 'led_red', 'led_yellow', 'buzzer', 'servo_sg90', 'dc_motor']);
    const netPred = byTypes(['iot_gateway', 'edge_computer', 'wifi_router', 'wifi_access_point', 'mqtt_broker_node', 'cloud_server', 'smart_home_hub']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, devPred, netPred) &&
      hasIntactLinkBetween(components, wires, devPred, (c) => senPred(c) || actPred(c));
    return [
      { id: 'm7p-dev', label: 'IoT controller device placed', passed: components.some(devPred), detail: components.some(devPred) ? 'Controller ready.' : 'Place ESP32, NodeMCU, UNO, Nano, or Pico.' },
      { id: 'm7p-sen', label: 'Telemetry sensor integrated', passed: components.some(senPred), detail: components.some(senPred) ? 'Sensor active.' : 'Add a temperature, soil, gas, PIR, or distance sensor.' },
      { id: 'm7p-act', label: 'Actuator or indicator added', passed: components.some(actPred), detail: components.some(actPred) ? 'Output actuator ready.' : 'Add a Smart Relay, LED, Buzzer, or Motor.' },
      { id: 'm7p-net', label: 'Gateway / router / cloud infrastructure', passed: components.some(netPred), detail: components.some(netPred) ? 'Network layer present.' : 'Add IoT Gateway, Router, Broker, or Cloud Server.' },
      { id: 'm7p-wires', label: 'Controller linked to sensor/actuator & network (≥3 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire the IoT controller to your sensor/actuator and network gateway.' },
      { id: 'm7p-sim', label: 'Telemetry firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan && !mcu?.compileError ? 'IoT network telemetry active.' : 'Run your telemetry code.' },
    ];
  }

  if (projectId === 'm8-project') {
    const devPred = byTypes(['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno', 'rpi_pico']);
    const commsPred = byTypes(['wifi_router', 'wifi_access_point', 'ble_beacon', 'wearable_sensor', 'zigbee_coordinator', 'zigbee_router', 'lora_node', 'lorawan_gateway']);
    const brokerPred = byTypes(['mqtt_broker_node', 'cloud_server', 'iot_gateway']);
    const senPred = byTypes(['dht22_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'hc_sr04', 'pir_sensor', 'ldr_module', 'bme280_sensor']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, devPred, (c) => commsPred(c) || brokerPred(c)) &&
      hasIntactLinkBetween(components, wires, commsPred, brokerPred);
    return [
      { id: 'm8p-dev', label: 'MCU node configured', passed: components.some(devPred), detail: components.some(devPred) ? 'Node ready.' : 'Place ESP32, NodeMCU, UNO, or Pico.' },
      { id: 'm8p-comms', label: 'Wireless / protocol module added', passed: components.some(commsPred), detail: components.some(commsPred) ? 'Protocol hardware active.' : 'Add Wi-Fi, BLE, Zigbee, or LoRa equipment.' },
      { id: 'm8p-broker', label: 'Broker / Gateway / Cloud endpoint', passed: components.some(brokerPred), detail: components.some(brokerPred) ? 'Messaging endpoint present.' : 'Add MQTT Broker, IoT Gateway, or Cloud Server.' },
      { id: 'm8p-sen', label: 'Sensor telemetry source', passed: components.some(senPred), detail: components.some(senPred) ? 'Live telemetry source active.' : 'Add an environmental or motion sensor.' },
      { id: 'm8p-wires', label: 'MCU → Protocol → Broker links wired (≥3 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire intact links connecting your MCU, radio module, and broker/cloud.' },
      { id: 'm8p-sim', label: 'Messaging code verified live', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan && !mcu?.compileError ? 'Messaging loop executing.' : 'Run your protocol firmware.' },
    ];
  }

  if (projectId === 'm9-project') {
    const edgePred = byTypes(['esp32_devkit', 'telemetry_streamer']);
    const apiPred = byTypes(['rest_api_server']);
    const dbPred = byTypes(['timeseries_db_node']);
    const uiPred = byTypes(['dashboard_display']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, edgePred, apiPred) &&
      hasIntactLinkBetween(components, wires, apiPred, dbPred) &&
      hasIntactLinkBetween(components, wires, dbPred, uiPred);
    return [
      { id: 'm9p-edge', label: 'Edge node or telemetry streamer placed', passed: components.some(edgePred), detail: components.some(edgePred) ? 'Edge ready.' : 'Place ESP32 or Telemetry Streamer.' },
      { id: 'm9p-api', label: 'REST API Server added', passed: components.some(apiPred), detail: components.some(apiPred) ? 'API active.' : 'Add REST API Server.' },
      { id: 'm9p-db', label: 'Time-Series DB Node added', passed: components.some(dbPred), detail: components.some(dbPred) ? 'DB ready.' : 'Add Time-Series DB Node.' },
      { id: 'm9p-ui', label: 'Dashboard Display added', passed: components.some(uiPred), detail: components.some(uiPred) ? 'Dashboard active.' : 'Add Dashboard Display.' },
      { id: 'm9p-wires', label: 'Edge → API → DB → Dashboard wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire the full Edge → REST API → TSDB → Dashboard pipeline with intact links.' },
      { id: 'm9p-sim', label: 'Telemetry firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Streaming.' : 'Run your telemetry sketch.' },
    ];
  }

  if (projectId === 'm10-project') {
    const hubPred = byTypes(['esp32_devkit', 'smart_home_hub']);
    const lightPred = byTypes(['smart_bulb']);
    const lockPred = byTypes(['smart_door_lock', 'rfid_reader_rc522']);
    const meterPred = byTypes(['energy_meter_pzem']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      countIntactLinksTouching(components, wires, meterPred) >= 1 &&
      hasIntactLinkBetween(components, wires, (c) => hubPred(c) || meterPred(c) || c.typeId === 'smart_plug', lightPred);
    return [
      { id: 'm10p-hub', label: 'Smart home controller placed', passed: components.some(hubPred), detail: components.some(hubPred) ? 'Hub ready.' : 'Place ESP32 or Smart Home Hub.' },
      { id: 'm10p-light', label: 'Smart Bulb lighting placed', passed: components.some(lightPred), detail: components.some(lightPred) ? 'Lighting ready.' : 'Add Smart Bulb.' },
      { id: 'm10p-lock', label: 'Smart Door Lock or RFID Reader', passed: components.some(lockPred), detail: components.some(lockPred) ? 'Access ready.' : 'Add Smart Door Lock or RFID Reader.' },
      { id: 'm10p-meter', label: 'PZEM Energy Meter added', passed: components.some(meterPred), detail: components.some(meterPred) ? 'Meter ready.' : 'Add Energy Meter PZEM.' },
      { id: 'm10p-wires', label: 'Meter, hub & lighting links wired (≥3 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire PZEM Energy Meter and Smart Bulb into the smart home circuit.' },
      { id: 'm10p-sim', label: 'Home firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your smart home sketch.' },
    ];
  }

  if (projectId === 'm11-project') {
    const plcPred = byTypes(['plc_controller']);
    const mtrPred = byTypes(['industrial_motor_3ph']);
    const convPred = byTypes(['conveyor_belt_unit']);
    const hmiPred = byTypes(['scada_hmi_panel']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, plcPred, mtrPred) &&
      hasIntactLinkBetween(components, wires, plcPred, convPred) &&
      hasIntactLinkBetween(components, wires, plcPred, hmiPred);
    return [
      { id: 'm11p-plc', label: 'PLC Controller placed', passed: components.some(plcPred), detail: components.some(plcPred) ? 'PLC ready.' : 'Place PLC Controller.' },
      { id: 'm11p-mtr', label: '3-Phase Industrial Motor placed', passed: components.some(mtrPred), detail: components.some(mtrPred) ? 'Motor ready.' : 'Add 3-Phase Motor.' },
      { id: 'm11p-cnv', label: 'Conveyor Belt Unit placed', passed: components.some(convPred), detail: components.some(convPred) ? 'Conveyor ready.' : 'Add Conveyor Belt.' },
      { id: 'm11p-hmi', label: 'SCADA HMI Panel placed', passed: components.some(hmiPred), detail: components.some(hmiPred) ? 'HMI ready.' : 'Add SCADA HMI Panel.' },
      { id: 'm11p-wires', label: 'PLC wired to Motor, Conveyor & HMI', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Connect intact links from PLC Controller to 3-Phase Motor, Conveyor, and HMI Panel.' },
      { id: 'm11p-sim', label: 'Plant firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your plant sketch.' },
    ];
  }

  if (projectId === 'm12-project') {
    const caPred = byTypes(['cert_authority_node']);
    const fwPred = byTypes(['tls_firewall_gw']);
    const otaPred = byTypes(['ota_update_server']);
    const siemPred = byTypes(['siem_monitor_node']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, caPred, fwPred) &&
      hasIntactLinkBetween(components, wires, fwPred, otaPred) &&
      hasIntactLinkBetween(components, wires, fwPred, siemPred);
    return [
      { id: 'm12p-ca', label: 'Certificate Authority Node placed', passed: components.some(caPred), detail: components.some(caPred) ? 'CA ready.' : 'Place Certificate Authority Node.' },
      { id: 'm12p-fw', label: 'TLS Firewall Gateway placed', passed: components.some(fwPred), detail: components.some(fwPred) ? 'Firewall ready.' : 'Add TLS Firewall Gateway.' },
      { id: 'm12p-ota', label: 'OTA Update Server placed', passed: components.some(otaPred), detail: components.some(otaPred) ? 'OTA ready.' : 'Add OTA Update Server.' },
      { id: 'm12p-siem', label: 'SIEM Monitor Node placed', passed: components.some(siemPred), detail: components.some(siemPred) ? 'SIEM ready.' : 'Add SIEM Monitor Node.' },
      { id: 'm12p-wires', label: 'CA ↔ Firewall ↔ OTA/SIEM links wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire TLS Firewall Gateway to CA, OTA Server, and SIEM Monitor with intact links.' },
      { id: 'm12p-sim', label: 'Security firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your security sketch.' },
    ];
  }

  if (projectId === 'm13-project') {
    const botPred = byTypes(['differential_robot_bot']);
    const lidarPred = byTypes(['lidar_scanner_2d']);
    const bayPred = byTypes(['delivery_station']);
    const dockPred = byTypes(['charging_dock']);
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, botPred, lidarPred) &&
      hasIntactLinkBetween(components, wires, botPred, dockPred);
    return [
      { id: 'm13p-bot', label: 'Differential Robot Bot deployed', passed: components.some(botPred), detail: components.some(botPred) ? 'AMR ready.' : 'Place Differential Robot Bot.' },
      { id: 'm13p-lidar', label: '2D LiDAR Scanner mounted', passed: components.some(lidarPred), detail: components.some(lidarPred) ? 'LiDAR ready.' : 'Add 2D LiDAR Scanner.' },
      { id: 'm13p-bay', label: 'Delivery Station placed', passed: components.some(bayPred), detail: components.some(bayPred) ? 'Bay ready.' : 'Add Delivery Station.' },
      { id: 'm13p-dock', label: 'Charging Dock placed', passed: components.some(dockPred), detail: components.some(dockPred) ? 'Dock ready.' : 'Add Charging Dock.' },
      { id: 'm13p-wires', label: 'AMR linked to LiDAR & Charging Dock (≥3 intact)', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Connect intact wires from Differential Robot Bot to 2D LiDAR and Charging Dock.' },
      { id: 'm13p-sim', label: 'Mission firmware running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your AMR sketch.' },
    ];
  }

  if (projectId === 'm14-project') {
    const req = ['ros2_compute_unit', 'dds_broker_switch', 'ros2_lidar_3d', 'ros2_mobile_base'] as const;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, byTypes(['ros2_compute_unit']), byTypes(['dds_broker_switch'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['dds_broker_switch']), byTypes(['ros2_lidar_3d'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['dds_broker_switch', 'ros2_compute_unit']), byTypes(['ros2_mobile_base']));
    return [
      ...req.map((r) => ({ id: `m14p-${r}`, label: `${r} placed`, passed: components.some((c) => c.typeId === r), detail: components.some((c) => c.typeId === r) ? 'Ready.' : `Place ${r}.` })),
      { id: 'm14p-wires', label: 'ROS 2 Compute ↔ DDS ↔ LiDAR/Base wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire Compute Unit, 3D LiDAR, and Mobile Base through the DDS Switch.' },
      { id: 'm14p-sim', label: 'ROS 2 stack running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your ROS 2 sketch.' },
    ];
  }

  if (projectId === 'm15-project') {
    const req = ['edge_ai_jetson', 'stereo_depth_camera', 'vision_ring_light', 'ai_sorting_bin'] as const;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, byTypes(['stereo_depth_camera']), byTypes(['edge_ai_jetson'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['edge_ai_jetson']), byTypes(['ai_sorting_bin'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['vision_ring_light']), byTypes(['stereo_depth_camera', 'edge_ai_jetson']));
    return [
      ...req.map((r) => ({ id: `m15p-${r}`, label: `${r} placed`, passed: components.some((c) => c.typeId === r), detail: components.some((c) => c.typeId === r) ? 'Ready.' : `Place ${r}.` })),
      { id: 'm15p-wires', label: 'Ring Light, Camera → NPU → Bin wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire Depth Camera, Ring Light, Edge AI Jetson, and Sorting Bin together.' },
      { id: 'm15p-sim', label: 'Edge AI sorter running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your AI sketch.' },
    ];
  }

  if (projectId === 'm16-project') {
    const req = ['industrial_arm_6axis', 'robot_controller_cab', 'vacuum_gripper_tool', 'estop_pedestal'] as const;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, byTypes(['robot_controller_cab']), byTypes(['industrial_arm_6axis'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['industrial_arm_6axis']), byTypes(['vacuum_gripper_tool'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['estop_pedestal']), byTypes(['robot_controller_cab']));
    return [
      ...req.map((r) => ({ id: `m16p-${r}`, label: `${r} placed`, passed: components.some((c) => c.typeId === r), detail: components.some((c) => c.typeId === r) ? 'Ready.' : `Place ${r}.` })),
      { id: 'm16p-wires', label: 'E-Stop → RC Cabinet → Arm → Gripper wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire E-Stop to RC Cabinet, Cabinet to 6-Axis Arm, and Arm to Vacuum Gripper.' },
      { id: 'm16p-sim', label: 'Workcell program running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your cell sketch.' },
    ];
  }

  if (projectId === 'm17-project') {
    const req = ['dt_turbine_asset', 'dt_sync_gateway', 'dt_telemetry_mirror', 'dt_thermal_camera'] as const;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, byTypes(['dt_turbine_asset']), byTypes(['dt_sync_gateway'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['dt_sync_gateway']), byTypes(['dt_telemetry_mirror'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['dt_thermal_camera']), byTypes(['dt_turbine_asset', 'dt_sync_gateway']));
    return [
      ...req.map((r) => ({ id: `m17p-${r}`, label: `${r} placed`, passed: components.some((c) => c.typeId === r), detail: components.some((c) => c.typeId === r) ? 'Ready.' : `Place ${r}.` })),
      { id: 'm17p-wires', label: 'Turbine & Thermal → Gateway → Mirror wired', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire Turbine and Thermal Camera through DT Gateway to Telemetry Mirror.' },
      { id: 'm17p-sim', label: 'Twin suite running cleanly', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your twin sketch.' },
    ];
  }

  if (projectId === 'm18-project') {
    const req = ['quadcopter_uav', 'drone_landing_pad', 'solar_weather_mast', 'swarm_leader_bot'] as const;
    const wiredOk =
      !sim.shortCircuitDetected &&
      intactCount >= 3 &&
      hasIntactLinkBetween(components, wires, byTypes(['drone_landing_pad']), byTypes(['quadcopter_uav'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['solar_weather_mast']), byTypes(['drone_landing_pad', 'quadcopter_uav'])) &&
      hasIntactLinkBetween(components, wires, byTypes(['swarm_leader_bot']), byTypes(['drone_landing_pad', 'solar_weather_mast', 'quadcopter_uav']));
    return [
      ...req.map((r) => ({ id: `m18p-${r}`, label: `${r} placed`, passed: components.some((c) => c.typeId === r), detail: components.some((c) => c.typeId === r) ? 'Ready.' : `Place ${r}.` })),
      { id: 'm18p-wires', label: 'Pad, Weather Mast, Swarm & UAV linked', passed: wiredOk, detail: sim.shortCircuitDetected ? 'Resolve short circuit.' : wiredOk ? `${intactCount} intact link(s).` : 'Wire Landing Pad, Weather Mast, Swarm Leader, and Quadcopter UAV.' },
      { id: 'm18p-sim', label: 'Integrated autonomy running', passed: Boolean(codeRan && sim.running && mcu?.compiled && !mcu.compileError), detail: codeRan ? 'Active.' : 'Run your mission sketch.' },
    ];
  }

  // Fallback for M02 or custom mini projects
  const wiredDefault =
    !sim.shortCircuitDetected &&
    intactCount >= 4 &&
    hasIntactLinkBetween(components, wires, isMcuComp, (c) => isLedComp(c) || isResComp(c));
  return [
    { id: 'board', label: 'Microcontroller board selected', passed: hasMcu, detail: hasMcu ? 'MCU ready.' : 'Place Arduino UNO R3 or ESP32 DevKit.' },
    { id: 'io', label: 'Input device & output LED/actuator placed', passed: inputs.length >= 1 && leds.length >= 1 && resistors.length >= 1, detail: `${inputs.length} input(s), ${leds.length} LED(s), ${resistors.length} resistor(s).` },
    { id: 'wiring', label: 'Valid electrical wiring (no shorts)', passed: wiredDefault, detail: sim.shortCircuitDetected ? 'Short circuit detected!' : wiredDefault ? `${intactCount} intact jumper wire(s) connected.` : 'Wire your MCU to the input and LED/resistor branch with intact jumpers.' },
    { id: 'code', label: 'Code reads input & drives output cleanly', passed: Boolean(codeRan && mcu?.compiled && !mcu.compileError), detail: mcu?.compiled ? 'Running embedded logic.' : 'Click Compile & Run to execute your sketch.' },
    { id: 'serial', label: 'Telemetry or live output verified', passed: Boolean(sim.running && (litLeds.length >= 1 || (mcu?.serialLines.length ?? 0) > 0)), detail: sim.running && (litLeds.length >= 1 || (mcu?.serialLines.length ?? 0) > 0) ? 'Active hardware response verified.' : 'Confirm your output illuminates or prints to Serial Monitor.' },
  ];
}
