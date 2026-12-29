import type {
  AssessmentCheckResult,
  AssessmentQuestion,
  CircuitSimulationResult,
  ComponentTypeId,
  McuRuntimeState,
  PlacedComponent,
  WireConnection,
} from '../types/platform';

export interface AssessmentEvalInput {
  question: AssessmentQuestion;
  components: PlacedComponent[];
  wires: WireConnection[];
  sim: CircuitSimulationResult;
  mcuState: McuRuntimeState;
  running: boolean;
  selectedOption: string;
  selectedReasoning: string;
  numericAnswer: string;
  selected3DPartId: string | null;
  orderList: string[];
  matchMap: Record<string, string>;
  paramValues: Record<string, number | string | boolean>;
  selectedFaultCompId: string | null;
  codeRan: boolean;
}

export interface AssessmentEvalResult {
  passed: boolean;
  earnedFraction: number;
  message: string;
  checks: AssessmentCheckResult[];
}

function hasAny(components: PlacedComponent[], types: ComponentTypeId[], minCount = 1): boolean {
  const count = components.filter((c) => types.includes(c.typeId)).length;
  return count >= minCount;
}

function wireConnects(
  wires: WireConnection[],
  components: PlacedComponent[],
  fromTypeId: ComponentTypeId,
  fromTermId: string,
  toTypeId: ComponentTypeId,
  toTermId: string
): boolean {
  return wires.some((w) => {
    const a = components.find((c) => c.instanceId === w.fromInstanceId);
    const b = components.find((c) => c.instanceId === w.toInstanceId);
    if (!a || !b || w.broken) return false;
    const fwd =
      a.typeId === fromTypeId &&
      w.fromTerminalId === fromTermId &&
      b.typeId === toTypeId &&
      w.toTerminalId === toTermId;
    const rev =
      b.typeId === fromTypeId &&
      w.toTerminalId === fromTermId &&
      a.typeId === toTypeId &&
      w.fromTerminalId === toTermId;
    return fwd || rev;
  });
}

/** Evaluates legacy `checkKey` build rules for backwards compatibility with Modules 01–08 */
export function evaluateBuildCheckKey(checkKey: string, components: PlacedComponent[]): boolean {
  switch (checkKey) {
    case 'has_chassis':
      return hasAny(components, ['chassis_aluminum', 'chassis_acrylic']);
    case 'has_wheels_caster':
      return hasAny(components, ['tt_gear_motor', 'dc_motor']) && hasAny(components, ['robot_wheel']);
    case 'has_robot_driver':
      return hasAny(components, ['mobile_robot_base']) && hasAny(components, ['l298n_driver', 'l293d_ic']);
    case 'has_sensor_mcu':
      return hasAny(components, [
        'hc_sr04', 'line_sensor_array', 'ir_obstacle_module', 'pir_sensor', 'dht22_sensor',
        'iot_gateway', 'wifi_router', 'wifi_access_point', 'edge_computer', 'cloud_server',
        'mqtt_broker_node', 'lorawan_gateway', 'zigbee_coordinator', 'soil_moisture_sensor', 'gas_mq2_sensor',
      ]);
    case 'has_iot_stack_m7':
      return (
        hasAny(components, ['dht22_sensor', 'dht11_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'bme280_sensor', 'pir_sensor']) &&
        hasAny(components, ['iot_gateway', 'edge_computer', 'smart_home_hub']) &&
        hasAny(components, ['cloud_server', 'mqtt_broker_node'])
      );
    case 'has_iot_stack_m8':
      return (
        hasAny(components, ['mqtt_broker_node']) &&
        hasAny(components, ['wifi_router', 'wifi_access_point', 'dht22_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'ble_beacon', 'lora_node'])
      );
    case 'has_cloud_stack_m9':
      return hasAny(components, ['rest_api_server']) && hasAny(components, ['timeseries_db_node']);
    case 'has_smarthome_stack_m10':
      return hasAny(components, ['smart_bulb']) && hasAny(components, ['energy_meter_pzem', 'smart_door_lock']);
    case 'has_iiot_stack_m11':
      return hasAny(components, ['industrial_motor_3ph']) && hasAny(components, ['conveyor_belt_unit', 'scada_hmi_panel']);
    case 'has_security_stack_m12':
      return hasAny(components, ['tls_firewall_gw']) && hasAny(components, ['cert_authority_node', 'siem_monitor_node']);
    case 'has_robotics_stack_m13':
      return hasAny(components, ['lidar_scanner_2d']) && hasAny(components, ['delivery_station', 'charging_dock']);
    default:
      return components.length >= 2;
  }
}

/**
 * Computes live requirement checks for every question kind so students see
 * genuine ✓ Completed / ○ Pending / ✕ Incorrect status without contradictions.
 */
export function evaluateAssessmentQuestion(input: AssessmentEvalInput): AssessmentEvalResult {
  const {
    question,
    components,
    wires,
    sim,
    mcuState,
    running,
    selectedOption,
    selectedReasoning,
    numericAnswer,
    selected3DPartId,
    orderList,
    matchMap,
    paramValues,
    selectedFaultCompId,
    codeRan,
  } = input;

  const checks: AssessmentCheckResult[] = [];

  if (question.kind === 'identify_3d' && question.identify3D) {
    const cfg = question.identify3D;
    if (!selected3DPartId) {
      checks.push({ id: 'pick', label: 'Select a component part on the 3D model', status: 'pending' });
      return {
        passed: false,
        earnedFraction: 0,
        message: 'Rotate and zoom the 3D model, then click directly on the requested physical part before checking.',
        checks,
      };
    }
    const picked = cfg.availableParts.find((p) => p.id === selected3DPartId);
    const ok = selected3DPartId === cfg.targetPartId;
    checks.push({
      id: 'pick',
      label: ok ? `Identified: ${cfg.targetPartLabel}` : `Selected "${picked?.label ?? selected3DPartId}" (incorrect part)`,
      status: ok ? 'ok' : 'error',
      detail: ok ? 'Exact physical mesh verified.' : 'Inspect the region described in the prompt or run Hint 1.',
    });
    return {
      passed: ok,
      earnedFraction: ok ? 1 : 0,
      message: ok
        ? question.explanation
        : `You selected "${picked?.label ?? selected3DPartId}" (${picked?.region ?? 'wrong region'}). Rotate the 3D model to inspect other sides and try again.`,
      checks,
    };
  }

  if ((question.kind === 'drag_architecture' || question.kind === 'sequence_build') && question.correctOrder) {
    const expected = question.correctOrder;
    let rightCount = 0;
    expected.forEach((id, idx) => {
      const actualId = orderList[idx];
      const label = question.orderingItems?.find((i) => i.id === actualId)?.label ?? actualId ?? 'Empty';
      const ok = actualId === id;
      if (ok) rightCount++;
      checks.push({
        id: `slot-${idx}`,
        label: `Step ${idx + 1}: ${label}`,
        status: !actualId ? 'pending' : ok ? 'ok' : 'error',
        detail: ok ? 'Correct position' : 'Out of sequence — reorder this stage.',
      });
    });
    const passed = rightCount === expected.length;
    return {
      passed,
      earnedFraction: expected.length > 0 ? rightCount / expected.length : 0,
      message: passed
        ? question.explanation
        : `${rightCount} of ${expected.length} stages are in the correct position. Reorder the flagged items and re-check.`,
      checks,
    };
  }

  if (question.kind === 'match_components' && question.matchConfig) {
    const { items, correctMap } = question.matchConfig;
    let right = 0;
    for (const item of items) {
      const chosen = matchMap[item.id];
      const ok = chosen === correctMap[item.id];
      if (ok) right++;
      checks.push({
        id: item.id,
        label: item.label,
        status: !chosen ? 'pending' : ok ? 'ok' : 'error',
        detail: !chosen ? 'No function selected yet' : ok ? 'Matched correctly' : 'Incorrect function pairing',
      });
    }
    const passed = right === items.length;
    return {
      passed,
      earnedFraction: items.length > 0 ? right / items.length : 0,
      message: passed
        ? question.explanation
        : `${right}/${items.length} components matched correctly. Review the flagged hardware roles and update your pairings.`,
      checks,
    };
  }

  if (question.kind === 'param_config' && question.paramControls) {
    let okCount = 0;
    for (const ctrl of question.paramControls) {
      const val = paramValues[ctrl.id] ?? ctrl.defaultValue;
      let ok = false;
      if (ctrl.kind === 'slider') {
        const num = Number(val);
        const minOk = ctrl.targetMin === undefined || num >= ctrl.targetMin;
        const maxOk = ctrl.targetMax === undefined || num <= ctrl.targetMax;
        ok = Number.isFinite(num) && minOk && maxOk;
      } else {
        ok = val === ctrl.expectedValue;
      }
      if (ok) okCount++;
      checks.push({
        id: ctrl.id,
        label: ctrl.requirementLabel,
        status: ok ? 'ok' : 'error',
        detail: ctrl.kind === 'slider' ? `Current: ${val}${ctrl.unit ? ` ${ctrl.unit}` : ''}` : `Current: ${String(val)}`,
      });
    }
    const passed = okCount === question.paramControls.length;
    return {
      passed,
      earnedFraction: question.paramControls.length > 0 ? okCount / question.paramControls.length : 0,
      message: passed
        ? question.explanation
        : `${okCount}/${question.paramControls.length} configuration targets satisfied. Adjust the highlighted parameters until all engineering criteria pass.`,
      checks,
    };
  }

  if (question.kind === 'wire_circuit' && question.requiredWireLinks) {
    let wiredCount = 0;
    for (const link of question.requiredWireLinks) {
      const ok = wireConnects(wires, components, link.fromTypeId, link.fromTerminalId, link.toTypeId, link.toTerminalId);
      if (ok) wiredCount++;
      checks.push({
        id: link.id,
        label: link.label,
        status: ok ? 'ok' : 'pending',
        detail: ok ? 'Verified electrical link' : 'Connect the designated terminals using the Wire tool',
      });
    }
    const noShort = !sim.shortCircuitDetected;
    checks.push({
      id: 'no-short',
      label: 'No short circuit detected',
      status: noShort ? 'ok' : 'error',
      detail: noShort ? 'Circuit topology safe' : 'Live/Neutral or V+/GND shorted — remove the offending jumper!',
    });
    const simOk = running && sim.sourceVoltage > 0 && sim.totalCurrentMa > 0;
    checks.push({
      id: 'sim-active',
      label: 'Simulation running with live power readout',
      status: simOk ? 'ok' : 'pending',
      detail: simOk ? `${sim.sourceVoltage.toFixed(0)} V · ${(sim.totalCurrentMa / 1000).toFixed(3)} A` : 'Click Run to energize and verify',
    });
    const passed = wiredCount === question.requiredWireLinks.length && noShort && simOk;
    return {
      passed,
      earnedFraction: (wiredCount + (simOk ? 1 : 0)) / (question.requiredWireLinks.length + 1),
      message: passed
        ? question.explanation
        : !noShort
          ? 'Short circuit detected! Disconnect the shorted jumper before running.'
          : wiredCount < question.requiredWireLinks.length
            ? `${wiredCount}/${question.requiredWireLinks.length} required links connected. Complete the highlighted terminal connections.`
            : 'Wiring looks complete — click Run Simulation to energize and confirm live readings.',
      checks,
    };
  }

  if (question.kind === 'troubleshoot_3d') {
    const cfg = question.troubleshootConfig;
    const faultOk = !cfg?.faultComponentId || selectedFaultCompId === cfg.faultComponentId;
    const wireFixed = !cfg?.requireWireRepair || !wires.some((w) => w.broken);
    const fixChosen = !question.selectableOptions?.length || selectedOption === question.correctOptionId;
    const simOk = running && !sim.shortCircuitDetected;

    if (cfg?.faultComponentId) {
      checks.push({
        id: 'fault-id',
        label: `Identify faulty component (${cfg.faultLabel})`,
        status: !selectedFaultCompId ? 'pending' : faultOk ? 'ok' : 'error',
        detail: !selectedFaultCompId ? 'Click the suspected component in the 3D scene' : faultOk ? 'Faulty component located' : 'Not the root-cause component',
      });
    }
    if (cfg?.requireWireRepair) {
      checks.push({
        id: 'wire-fix',
        label: 'Repair broken jumper connection',
        status: wireFixed ? 'ok' : 'error',
        detail: wireFixed ? 'Continuity restored' : 'Open break still present — click Repair Jumper',
      });
    }
    if (question.selectableOptions?.length) {
      checks.push({
        id: 'diag-fix',
        label: 'Select correct engineering fix',
        status: !selectedOption ? 'pending' : fixChosen ? 'ok' : 'error',
      });
    }
    checks.push({
      id: 'verify-run',
      label: 'Run simulation to verify recovery',
      status: simOk ? 'ok' : 'pending',
    });

    const passed = faultOk && wireFixed && fixChosen && simOk;
    return {
      passed,
      earnedFraction: checks.filter((c) => c.status === 'ok').length / Math.max(1, checks.length),
      message: passed
        ? question.explanation
        : !wireFixed
          ? 'An open break remains in the circuit. Repair the faulty wire in the 3D view or checklist.'
          : !faultOk
            ? 'Click the faulty component directly in the 3D workbench to isolate the root cause.'
            : !fixChosen
              ? 'Select the correct engineering remediation option.'
              : 'Click Run Simulation to verify the system now responds normally.',
      checks,
    };
  }

  if (question.kind === 'code_debug') {
    const rules = question.codeEvalRules;
    const compiledOk = mcuState.compiled && !mcuState.compileError;
    const ranOk = codeRan && mcuState.running;
    checks.push({
      id: 'compile',
      label: 'Firmware compiles cleanly with zero errors',
      status: !codeRan && !mcuState.compileError ? 'pending' : compiledOk ? 'ok' : 'error',
      detail: mcuState.compileError ?? (compiledOk ? 'Zero syntax/runtime errors' : 'Press Compile & Run in editor'),
    });
    if (rules?.requireWifiConnected) {
      const ok = Boolean(mcuState.wifiStatus?.connected);
      checks.push({ id: 'wifi', label: 'Wi-Fi station connected', status: !ranOk ? 'pending' : ok ? 'ok' : 'error' });
    }
    if (rules?.requireMqttEvent) {
      const evCount = mcuState.mqttEvents?.length ?? 0;
      const ok = evCount > 0;
      checks.push({
        id: 'mqtt',
        label: 'MQTT telemetry frame published',
        status: !ranOk ? 'pending' : ok ? 'ok' : 'error',
        detail: ok ? `${evCount} MQTT event(s) logged` : 'Call client.publish(topic, payload)',
      });
    }
    for (const req of rules?.requiredPinMode ?? []) {
      const ok = mcuState.pinModes[req.pin] === req.mode;
      checks.push({
        id: `mode-${req.pin}`,
        label: `Pin ${req.pin} configured as ${req.mode}`,
        status: !ranOk ? 'pending' : ok ? 'ok' : 'error',
      });
    }
    for (const req of rules?.requiredPinDigital ?? []) {
      const ok = mcuState.pinDigital[req.pin] === req.value;
      checks.push({
        id: `dig-${req.pin}`,
        label: `Pin ${req.pin} outputs ${req.value ? 'HIGH (1)' : 'LOW (0)'}`,
        status: !ranOk ? 'pending' : ok ? 'ok' : 'error',
      });
    }
    const serialJoined = mcuState.serialLines.join('\n').toLowerCase();
    for (const sub of rules?.requiredSerialSubstrings ?? []) {
      const ok = serialJoined.includes(sub.toLowerCase());
      checks.push({
        id: `ser-${sub}`,
        label: `Serial output confirms "${sub}"`,
        status: !ranOk ? 'pending' : ok ? 'ok' : 'error',
      });
    }
    const passed = checks.every((c) => c.status === 'ok');
    return {
      passed,
      earnedFraction: checks.filter((c) => c.status === 'ok').length / Math.max(1, checks.length),
      message: passed
        ? question.explanation
        : !compiledOk
          ? mcuState.compileError ?? 'Click Compile & Run in the code editor to execute your fixed firmware.'
          : 'Firmware compiled, but some runtime conditions did not pass yet. Inspect the Serial Monitor and checklist.',
      checks,
    };
  }

  if (question.kind === 'scenario_decision') {
    const optOk = selectedOption === question.correctOptionId;
    const hasReasoning = Boolean(question.reasoningOptions?.length);
    const reasonOk = !hasReasoning || selectedReasoning === question.correctReasoningId;
    checks.push({
      id: 'decision',
      label: 'Select correct engineering solution',
      status: !selectedOption ? 'pending' : optOk ? 'ok' : 'error',
    });
    if (hasReasoning) {
      checks.push({
        id: 'reasoning',
        label: 'Select sound engineering justification',
        status: !selectedReasoning ? 'pending' : reasonOk ? 'ok' : 'error',
      });
    }
    const passed = optOk && reasonOk;
    return {
      passed,
      earnedFraction: hasReasoning ? ((optOk ? 0.6 : 0) + (reasonOk ? 0.4 : 0)) : optOk ? 1 : 0,
      message: passed
        ? question.explanation
        : !optOk
          ? 'Re-evaluate the risk and blast radius of your selected solution.'
          : 'Your solution choice is right, but the engineering justification is incomplete or inaccurate.',
      checks,
    };
  }

  if (
    question.kind === 'select_component' ||
    question.kind === 'identify_pin' ||
    question.kind === 'data_interpret' ||
    question.kind === 'circuit_reading'
  ) {
    const passed = selectedOption === question.correctOptionId;
    checks.push({
      id: 'choice',
      label: !selectedOption ? 'Select an engineering answer' : passed ? 'Verified correct answer' : 'Incorrect selection',
      status: !selectedOption ? 'pending' : passed ? 'ok' : 'error',
    });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed ? question.explanation : 'Incorrect selection. Inspect the diagram/data carefully or request a contextual hint.',
      checks,
    };
  }

  if (question.kind === 'build_verify') {
    if (question.requiredComponents && question.requiredComponents.length > 0) {
      let okCount = 0;
      for (const req of question.requiredComponents) {
        const min = req.minCount ?? 1;
        const found = components.filter((c) => req.acceptedTypes.includes(c.typeId)).length;
        const ok = found >= min;
        if (ok) okCount++;
        checks.push({
          id: req.id,
          label: req.label,
          status: ok ? 'ok' : 'pending',
          detail: `${found}/${min} placed`,
        });
      }
      const passed = okCount === question.requiredComponents.length;
      return {
        passed,
        earnedFraction: okCount / question.requiredComponents.length,
        message: passed
          ? question.explanation
          : `Placed ${okCount}/${question.requiredComponents.length} required hardware blocks. Open the Component Inventory drawer to add missing items.`,
        checks,
      };
    }
    const rules = question.validationRules ?? [];
    let okCount = 0;
    for (const r of rules) {
      const ok = evaluateBuildCheckKey(r.checkKey, components);
      if (ok) okCount++;
      checks.push({ id: r.id, label: r.label, status: ok ? 'ok' : 'pending' });
    }
    const passed = rules.length > 0 && okCount === rules.length;
    return {
      passed,
      earnedFraction: rules.length > 0 ? okCount / rules.length : 0,
      message: passed
        ? question.explanation
        : `Pending checks: ${checks.filter((c) => c.status !== 'ok').map((c) => c.label).join(', ')}.`,
      checks,
    };
  }

  if (question.kind === 'build_circuit') {
    const lit = components.some(
      (c) => c.typeId.startsWith('led_') && (sim.componentStates[c.instanceId]?.litIntensity ?? 0) > 0.1
    );
    const passed = running && lit && !sim.shortCircuitDetected;
    checks.push({ id: 'lit', label: 'LED illuminated cleanly', status: lit ? 'ok' : 'pending' });
    checks.push({ id: 'safe', label: 'No short circuit', status: sim.shortCircuitDetected ? 'error' : 'ok' });
    checks.push({ id: 'run', label: 'Simulation running', status: running ? 'ok' : 'pending' });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed
        ? question.explanation
        : 'Circuit not yet verified. Ensure +5V → Resistor → LED Anode → Cathode → GND is complete and click Run.',
      checks,
    };
  }

  if (question.kind === 'repair_fault') {
    const brokenLeft = wires.some((w) => w.broken);
    const lit = components.some(
      (c) => c.typeId.startsWith('led_') && (sim.componentStates[c.instanceId]?.litIntensity ?? 0) > 0.1
    );
    const passed = !brokenLeft && running && lit;
    checks.push({ id: 'wire', label: 'Broken jumper repaired', status: brokenLeft ? 'error' : 'ok' });
    checks.push({ id: 'lit', label: 'LED illuminated after repair', status: running && lit ? 'ok' : 'pending' });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed
        ? question.explanation
        : brokenLeft
          ? 'An open wire break still exists. Click the broken jumper and repair it, then run the simulation.'
          : 'Click Run Simulation to verify the LED illuminates.',
      checks,
    };
  }

  if (question.kind === 'measure_voltage' || question.kind === 'calculate_verify' || question.kind === 'read_adc') {
    const val = parseFloat(numericAnswer);
    const target = question.numericTarget!;
    const passed = Number.isFinite(val) && Math.abs(val - target.expected) <= target.tolerance;
    checks.push({
      id: 'num',
      label: target.label,
      status: !numericAnswer ? 'pending' : passed ? 'ok' : 'error',
      detail: numericAnswer ? `Entered ${numericAnswer} ${target.unit}` : 'Enter numeric measurement',
    });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed ? question.explanation : `Enter a numeric value in ${target.unit} close to the theoretical / measured result.`,
      checks,
    };
  }

  if (question.kind === 'code_gpio') {
    const passed = mcuState.running && mcuState.pinModes[9] === 'OUTPUT' && mcuState.pinDigital[9] === 1;
    checks.push({ id: 'gpio', label: 'D9 set OUTPUT and HIGH', status: passed ? 'ok' : 'pending' });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed ? question.explanation : 'Compile & Run your sketch with pinMode(9, OUTPUT) and digitalWrite(9, HIGH).',
      checks,
    };
  }

  if (question.kind === 'code_pwm') {
    const pwmVal = mcuState.pinPwm[9];
    const passed = Boolean(mcuState.running && pwmVal !== undefined && pwmVal >= 110 && pwmVal <= 145);
    checks.push({ id: 'pwm', label: 'PWM duty ~50% (110–145) on D9', status: passed ? 'ok' : 'pending' });
    return {
      passed,
      earnedFraction: passed ? 1 : 0,
      message: passed ? question.explanation : 'Compile & Run with analogWrite(9, value) between 110 and 145 (~50% duty cycle).',
      checks,
    };
  }

  return { passed: false, earnedFraction: 0, message: 'Complete the challenge requirements.', checks };
}
