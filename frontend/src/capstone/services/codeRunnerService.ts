import {
  AgricultureConfig,
  CapstoneId,
  FactoryConfig,
  WarehouseConfig,
} from '../types/studio';

export interface CodeRunResult {
  success: boolean;
  logs: string[];
  changes: string[];
  warehousePatch?: Partial<WarehouseConfig>;
  agriculturePatch?: Partial<AgricultureConfig>;
  factoryPatch?: Partial<FactoryConfig>;
}

function matchNumber(code: string, name: string): number | null {
  const re = new RegExp(`\\b${name}\\b\\s*(?:\\[\\s*\\])?\\s*=\\s*([0-9]+(?:\\.[0-9]+)?)`, 'i');
  const m = code.match(re);
  if (m) return parseFloat(m[1]);
  const defRe = new RegExp(`#define\\s+${name}\\s+([0-9]+(?:\\.[0-9]+)?)`, 'i');
  const dm = code.match(defRe);
  if (dm) return parseFloat(dm[1]);
  return null;
}

function matchBoolean(code: string, name: string): boolean | null {
  const re = new RegExp(`\\b${name}\\b\\s*=\\s*(true|false)`, 'i');
  const m = code.match(re);
  if (m) return m[1].toLowerCase() === 'true';
  const defRe = new RegExp(`#define\\s+${name}\\s+(true|false)`, 'i');
  const dm = code.match(defRe);
  if (dm) return dm[1].toLowerCase() === 'true';
  return null;
}

function matchString(code: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\b\\s*(?:\\[\\s*\\])?\\s*=\\s*["']([^"']+)["']`, 'i');
  const m = code.match(re);
  return m ? m[1] : null;
}

/**
 * Simulated runtime parser.
 * Extracts real editable parameters from C++ / Arduino / Python / MicroPython
 * source code and applies them directly to the live 3D simulation engine.
 * Clearly labeled as a simulated runtime (no native MCU compilation).
 */
export function applyCodeToSimulation(
  capstoneId: CapstoneId,
  code: string
): CodeRunResult {
  const logs: string[] = [];
  const changes: string[] = [];

  if (!code.trim()) {
    return {
      success: false,
      logs: ['ERROR: Source buffer is empty. Restore a template or enter control parameters.'],
      changes: [],
    };
  }

  logs.push('Parsing source inside CareerPluse Simulated Runtime (browser interpreter)...');

  if (capstoneId === 'warehouse') {
    const patch: Partial<WarehouseConfig> = {};
    const speed = matchNumber(code, 'MAX_SPEED');
    const range = matchNumber(code, 'SENSOR_RANGE');
    const avoid = matchBoolean(code, 'OBSTACLE_AVOIDANCE');
    const bay = matchString(code, 'TARGET_BAY');
    const planner = matchString(code, 'PLANNER');

    if (speed !== null) {
      const clamped = Math.max(0.8, Math.min(4.0, speed));
      patch.maxSpeed = clamped;
      changes.push(`maxSpeed = ${clamped.toFixed(1)} m/s`);
      if (speed !== clamped) logs.push(`WARN: MAX_SPEED clamped to safe range (${clamped.toFixed(1)} m/s)`);
    }
    if (range !== null) {
      const clamped = Math.max(2.0, Math.min(7.5, range));
      patch.sensorRange = clamped;
      changes.push(`sensorRange = ${clamped.toFixed(1)} m`);
    }
    if (avoid !== null) {
      patch.obstacleAvoidance = avoid;
      changes.push(`obstacleAvoidance = ${avoid}`);
    }
    if (bay && ['Bay A', 'Bay B', 'Bay C', 'Bay D'].includes(bay)) {
      patch.targetBay = bay as WarehouseConfig['targetBay'];
      changes.push(`targetBay = ${bay}`);
    }
    if (planner && ['astar', 'greedy', 'direct'].includes(planner.toLowerCase())) {
      patch.algorithm = planner.toLowerCase() as WarehouseConfig['algorithm'];
      changes.push(`algorithm = ${patch.algorithm}`);
    }

    if (changes.length === 0) {
      logs.push('INFO: No recognized constants modified (MAX_SPEED, SENSOR_RANGE, OBSTACLE_AVOIDANCE, TARGET_BAY, PLANNER).');
    } else {
      logs.push(`SERIAL: Applied ${changes.length} live navigation parameter(s): ${changes.join(', ')}`);
    }
    logs.push('OK: Warehouse AMR simulation synchronized (note: not compiled for physical hardware).');

    return { success: true, logs, changes, warehousePatch: patch };
  }

  if (capstoneId === 'agriculture') {
    const patch: Partial<AgricultureConfig> = {};
    const low = matchNumber(code, 'MOISTURE_LOW');
    const high = matchNumber(code, 'MOISTURE_HIGH');
    const autoIrr = matchBoolean(code, 'AUTO_IRRIGATION');
    const flow = matchNumber(code, 'FLOW_RATE_LPM');

    if (low !== null) {
      const clamped = Math.max(15, Math.min(60, Math.round(low)));
      patch.moistureThresholdLow = clamped;
      changes.push(`moistureThresholdLow = ${clamped}%`);
    }
    if (high !== null) {
      const clamped = Math.max(40, Math.min(90, Math.round(high)));
      patch.moistureThresholdHigh = clamped;
      changes.push(`moistureThresholdHigh = ${clamped}%`);
    }
    if (patch.moistureThresholdLow && patch.moistureThresholdHigh && patch.moistureThresholdLow >= patch.moistureThresholdHigh) {
      return {
        success: false,
        logs: [
          ...logs,
          `ERROR: Hysteresis error — MOISTURE_LOW (${patch.moistureThresholdLow}%) must be lower than MOISTURE_HIGH (${patch.moistureThresholdHigh}%).`,
        ],
        changes: [],
      };
    }
    if (autoIrr !== null) {
      patch.autoIrrigation = autoIrr;
      changes.push(`autoIrrigation = ${autoIrr}`);
    }
    if (flow !== null) {
      const clamped = Math.max(4, Math.min(28, Math.round(flow)));
      patch.flowRateLpm = clamped;
      changes.push(`flowRateLpm = ${clamped} L/min`);
    }

    if (changes.length === 0) {
      logs.push('INFO: No recognized constants modified (MOISTURE_LOW, MOISTURE_HIGH, AUTO_IRRIGATION, FLOW_RATE_LPM).');
    } else {
      logs.push(`SERIAL: Applied ${changes.length} irrigation rule parameter(s): ${changes.join(', ')}`);
    }
    logs.push('OK: Smart Agriculture rule engine updated.');
    return { success: true, logs, changes, agriculturePatch: patch };
  }

  // factory
  const patch: Partial<FactoryConfig> = {};
  const cSpeed = matchNumber(code, 'CONVEYOR_SPEED');
  const rSpeed = matchNumber(code, 'ROBOT_CYCLE_SPEED');
  const thresh = matchNumber(code, 'INSPECTION_THRESHOLD');
  const autoRec = matchBoolean(code, 'AUTO_CORRECTIVE_ACTION');
  const fault = matchString(code, 'FAULT_SCENARIO');

  if (cSpeed !== null) {
    const clamped = Math.max(0.5, Math.min(3.0, cSpeed));
    patch.conveyorSpeed = clamped;
    changes.push(`conveyorSpeed = ${clamped.toFixed(1)} m/s`);
  }
  if (rSpeed !== null) {
    const clamped = Math.max(0.5, Math.min(2.0, rSpeed));
    patch.robotCycleSpeed = clamped;
    changes.push(`robotCycleSpeed = ${clamped.toFixed(1)}x`);
  }
  if (thresh !== null) {
    const clamped = Math.max(60, Math.min(98, Math.round(thresh)));
    patch.inspectionThreshold = clamped;
    changes.push(`inspectionThreshold = ${clamped}`);
  }
  if (autoRec !== null) {
    patch.autoCorrectiveAction = autoRec;
    changes.push(`autoCorrectiveAction = ${autoRec}`);
  }
  if (
    fault &&
    ['none', 'defect_part', 'conveyor_jam', 'arm_overload', 'sensor_drift'].includes(fault)
  ) {
    patch.faultScenario = fault as FactoryConfig['faultScenario'];
    changes.push(`faultScenario = ${fault}`);
  }

  if (changes.length === 0) {
    logs.push('INFO: No recognized constants modified (CONVEYOR_SPEED, ROBOT_CYCLE_SPEED, INSPECTION_THRESHOLD, AUTO_CORRECTIVE_ACTION, FAULT_SCENARIO).');
  } else {
    logs.push(`SERIAL: Applied ${changes.length} factory cell parameter(s): ${changes.join(', ')}`);
  }
  logs.push('OK: Smart Factory deterministic inspection model synchronized.');

  return { success: true, logs, changes, factoryPatch: patch };
}
