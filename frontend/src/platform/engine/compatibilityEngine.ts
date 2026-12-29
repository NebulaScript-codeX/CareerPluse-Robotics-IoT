import { getAssetEntry } from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId, PlacedComponent } from '../types/platform';

export type CompatibilitySeverity = 'error' | 'warning' | 'info';

export interface CompatibilityIssue {
  id: string;
  severity: CompatibilitySeverity;
  title: string;
  detail: string;
  recommendation: string;
}

/**
 * Validates electrical, logic-level, driver, and power compatibility for a component
 * relative to the active controller board and currently placed workbench hardware.
 */
export function checkComponentCompatibility(
  typeId: ComponentTypeId,
  placedComponents: PlacedComponent[] = []
): CompatibilityIssue[] {
  const entry = getAssetEntry(typeId);
  const spec = COMPONENT_CATALOG[typeId];
  if (!entry || !spec) return [];

  const issues: CompatibilityIssue[] = [];
  const activeBoard = placedComponents.find(
    (c) =>
      c.typeId === 'arduino_uno' ||
      c.typeId === 'arduino_nano' ||
      c.typeId === 'esp32_devkit' ||
      c.typeId === 'arduino_mega' ||
      c.typeId === 'rpi_pico'
  );
  const boardEntry = activeBoard ? getAssetEntry(activeBoard.typeId) : undefined;
  const boardLogic = boardEntry?.operatingVoltage.logic ?? (activeBoard?.typeId === 'esp32_devkit' ? 3.3 : 5);

  // 1. 5V logic output into 3.3V microcontroller check
  if (activeBoard && boardLogic < 4 && entry.operatingVoltage.logic && entry.operatingVoltage.logic >= 4.5) {
    issues.push({
      id: `logic-${typeId}`,
      severity: 'warning',
      title: `Logic-Level Mismatch (${entry.operatingVoltage.logic}V → 3.3V)`,
      detail: `${spec.shortName} outputs ${entry.operatingVoltage.logic}V logic while ${activeBoard.label} GPIOs tolerate 3.3V max.`,
      recommendation: 'Add a 10 kΩ / 20 kΩ resistor voltage divider or bi-directional level shifter on the signal line.',
    });
  }

  // 2. Motor / Stepper direct-to-MCU driver requirement
  if (entry.requiresDriver) {
    const hasCompatibleDriver = placedComponents.some((c) => {
      const ce = getAssetEntry(c.typeId);
      if (!ce?.isDriver) return false;
      if (entry.isActuator === 'stepper') return ce.isDriver === 'stepper' || ce.isDriver === 'dual';
      if (entry.isActuator === 'dc') return ce.isDriver === 'dc' || ce.isDriver === 'dual';
      return true;
    });
    if (!hasCompatibleDriver) {
      issues.push({
        id: `driver-${typeId}`,
        severity: 'error',
        title: `Requires Dedicated Motor Driver`,
        detail: `${spec.shortName} draws far more current than a 20 mA microcontroller pin and generates inductive flyback spikes.`,
        recommendation:
          entry.isActuator === 'stepper'
            ? 'Pair with an L298N, A4988, or DRV8825 stepper driver.'
            : 'Pair with an L298N or L293D H-bridge driver.',
      });
    }
  }

  // 3. Stepper-only driver paired with DC motor warning
  if (entry.isDriver === 'stepper' && placedComponents.some((c) => getAssetEntry(c.typeId)?.isActuator === 'dc')) {
    issues.push({
      id: `drv-mismatch-${typeId}`,
      severity: 'warning',
      title: 'Driver Intended for Stepper Coils',
      detail: `${spec.shortName} uses current-chopping STEP/DIR control optimized for bipolar steppers, not standard brushed DC motors.`,
      recommendation: 'Use L298N or L293D for brushed DC motors, and reserve A4988/DRV8825 for NEMA 17 steppers.',
    });
  }

  // 4. High-voltage actuator external power check
  if (entry.operatingVoltage.min >= 8) {
    const hasExternalPsu = placedComponents.some(
      (c) => c.typeId === 'battery_9v' || c.typeId === 'dc_bench_psu' || c.typeId === 'battery_4aa'
    );
    if (!hasExternalPsu) {
      issues.push({
        id: `pwr-${typeId}`,
        severity: 'warning',
        title: `External ${entry.operatingVoltage.recommended}V Supply Required`,
        detail: `USB 5V cannot satisfy ${spec.shortName}'s ${entry.operatingVoltage.min}–${entry.operatingVoltage.max}V operating range.`,
        recommendation: 'Add a DC Bench PSU (12V) or 9V battery pack and tie its GND to controller GND.',
      });
    }
  }

  // 5. High-torque servo brownout advisory
  if (typeId === 'servo_mg996r') {
    issues.push({
      id: 'mg996r-psu',
      severity: 'info',
      title: 'Separate 5–6V Servo Rail Recommended',
      detail: 'MG996R stall spikes can reach 2.5 A and reset an Arduino running off USB power.',
      recommendation: 'Feed VCC from an external 5–6V supply and share GND with the controller.',
    });
  }

  // 6. BME280 3.3V advisory
  if (typeId === 'bme280_sensor' && boardLogic >= 4.5) {
    issues.push({
      id: 'bme280-vcc',
      severity: 'info',
      title: 'Check 3.3V Supply Rail',
      detail: 'Bare BME280 silicon is rated up to 3.6V max; verify your breakout includes an onboard regulator before wiring 5V.',
      recommendation: 'Connect VCC to the Arduino 3.3V header to stay completely safe.',
    });
  }

  return issues;
}
