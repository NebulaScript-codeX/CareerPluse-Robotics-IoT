import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type {
  CircuitSimulationResult,
  ComponentTypeId,
  GuidedStep,
  LabCompletionStatus,
  McuRuntimeState,
  MultimeterProbeState,
  PlacedComponent,
  ValidationRuleResult,
  WireConnection,
} from '../types/platform';
import {
  countIntactInterCompWires,
  evaluatePracticalRules,
  evaluateProjectRules,
  hasIntactLinkBetween,
  type ValidationContext,
} from './validationEngine';

/**
 * Centralized Lab Completion Engine — Permanent Platform-Wide Single Source of Truth.
 *
 * Strictly separates:
 *  - STEP COMPLETION (individual mission step confirmed, zero lab XP, zero celebration)
 *  - LAB COMPLETION (every mandatory step + component + assembly + live validation
 *    + simulation requirement + final verification passed)
 *
 * Supports all existing CareerPluse labs (Modules 01–06 practicals, mini projects,
 * 8 common 3D lab environments) and any future lab registered via
 * `registerLabCompletionConfig()`.
 */

export type LabDomainCategory =
  | 'Robot Builder'
  | 'Motor Control'
  | 'Sensor Lab'
  | 'Obstacle Avoidance'
  | 'Electronics Lab'
  | 'MCU Lab'
  | 'IoT Cloud'
  | 'Smart Home'
  | 'Digital Twin'
  | 'Custom';

export interface LabStepRequirement {
  id: string;
  title: string;
  optional?: boolean;
  evaluate: (ctx: LabEvaluationContext) => { passed: boolean; detail: string };
}

export interface LabComponentRequirement {
  id: string;
  label: string;
  typeIds: ComponentTypeId[];
  minCount: number;
  optional?: boolean;
}

export interface LabAssemblyRequirement {
  id: string;
  label: string;
  optional?: boolean;
  evaluate: (ctx: LabEvaluationContext) => { passed: boolean; detail: string };
}

export interface LabSimulationRequirement {
  id: string;
  label: string;
  requireRunning?: boolean;
  requireNoShort?: boolean;
  requireCodeRan?: boolean;
  requireNoCompileError?: boolean;
  customCheck?: (ctx: LabEvaluationContext) => { passed: boolean; detail: string };
}

export interface LabCompletionConfig {
  labId: string;
  kind: 'practical' | 'project' | 'environment';
  category: LabDomainCategory;
  title: string;
  xpReward: number;
  requiredSteps: LabStepRequirement[];
  requiredComponents: LabComponentRequirement[];
  assemblyConditions: LabAssemblyRequirement[];
  validationRules: (ctx: LabEvaluationContext) => ValidationRuleResult[];
  requiredSimulation: LabSimulationRequirement;
  finalVerification?: (ctx: LabEvaluationContext, preCheck: {
    allStepsPassed: boolean;
    allComponentsPassed: boolean;
    allAssemblyPassed: boolean;
    allValidationsPassed: boolean;
    simulationPassed: boolean;
  }) => { passed: boolean; detail: string };
}

export interface LabEvaluationContext extends ValidationContext {
  manualAckMap?: Record<string, boolean>;
  hasInteracted?: boolean;
  initialComponentCount?: number;
  initialWireCount?: number;
  isFinalVerified?: boolean;
  isValidating?: boolean;
  alreadyCompleted?: boolean;
  alreadyAwardedXp?: boolean;
}

export interface LabObjectiveResult {
  id: string;
  category: 'step' | 'component' | 'assembly' | 'validation' | 'simulation' | 'final';
  label: string;
  optional: boolean;
  passed: boolean;
  detail: string;
}

export interface LabCompletionEvaluation {
  labId: string;
  kind: 'practical' | 'project' | 'environment';
  category: LabDomainCategory;
  status: LabCompletionStatus;
  totalRequiredObjectives: number;
  completedObjectivesCount: number;
  pendingObjectivesCount: number;
  totalSteps: number;
  completedStepsCount: number;
  completedStepIds: string[];
  pendingStepIds: string[];
  completedObjectives: LabObjectiveResult[];
  pendingObjectives: LabObjectiveResult[];
  optionalObjectives: LabObjectiveResult[];
  failedValidations: ValidationRuleResult[];
  validationRules: ValidationRuleResult[];
  stepResults: LabObjectiveResult[];
  componentResults: LabObjectiveResult[];
  assemblyResults: LabObjectiveResult[];
  simulationResult: LabObjectiveResult;
  finalVerificationResult: LabObjectiveResult;
  progressPercent: number;
  eligibleForCompletion: boolean;
  canCelebrate: boolean;
  xpEligible: boolean;
  xpReward: number;
  nextAction: {
    hint: 'inventory' | 'wire' | 'code' | 'run' | 'verify';
    label: string;
    detail: string;
  };
}

const REGISTRY = new Map<string, LabCompletionConfig>();

export function registerLabCompletionConfig(config: LabCompletionConfig): void {
  REGISTRY.set(config.labId, config);
}

export function getLabCompletionConfig(labId: string): LabCompletionConfig | undefined {
  return REGISTRY.get(labId);
}

export function listRegisteredLabIds(): string[] {
  return Array.from(REGISTRY.keys());
}

/** Single source of truth for compatible component families shared by steps, validation, and NEXO */
export const COMPONENT_TYPE_GROUPS: Record<string, ComponentTypeId[]> = {
  chassis_aluminum: ['chassis_aluminum', 'chassis_acrylic'],
  chassis_acrylic: ['chassis_aluminum', 'chassis_acrylic'],
  tt_gear_motor: ['tt_gear_motor', 'dc_motor'],
  dc_motor: ['dc_motor', 'tt_gear_motor'],
  robot_wheel: ['robot_wheel', 'omni_wheel', 'mecanum_wheel'],
  caster_wheel: ['caster_wheel', 'ball_caster'],
  revolute_joint: ['revolute_joint', 'prismatic_joint'],
  led_red: ['led_red', 'led_green', 'led_yellow', 'led_rgb'],
  resistor_220: ['resistor_100', 'resistor_220', 'resistor_330', 'resistor_1k'],
};

export function resolveStepAcceptedTypes(step: GuidedStep): ComponentTypeId[] {
  if (step.acceptTypes && step.acceptTypes.length > 0) return step.acceptTypes;
  const arg = String(step.checkArg ?? step.targetTypeId ?? step.highlightInventoryId ?? '');
  if (!arg) return [];
  return COMPONENT_TYPE_GROUPS[arg] ?? [arg as ComponentTypeId];
}

export function getStepProgressCounts(
  step: GuidedStep,
  components: PlacedComponent[],
  wires: WireConnection[]
): { current: number; needed: number; acceptedTypes: ComponentTypeId[]; label: string } {
  if (step.checkType === 'component_placed' || step.checkType === 'inventory_selected') {
    const targetId = String(step.checkArg ?? step.targetTypeId ?? step.highlightInventoryId ?? '');
    const acceptedTypes = resolveStepAcceptedTypes(step);
    const needed = step.minCount ?? (step.id === 'm5l1-s1' ? 2 : 1);
    const current = components.filter((c) => acceptedTypes.includes(c.typeId)).length;
    const spec = targetId in COMPONENT_CATALOG ? COMPONENT_CATALOG[targetId as ComponentTypeId] : null;
    const label =
      step.id === 'm5l1-s1' || (acceptedTypes.includes('tt_gear_motor') && acceptedTypes.includes('dc_motor'))
        ? 'drive motor'
        : step.id === 'm5l1-s2' || (acceptedTypes.includes('robot_wheel') && acceptedTypes.length > 1)
          ? 'drive wheel'
          : step.id === 'm5l1-s3' || (acceptedTypes.includes('caster_wheel') && acceptedTypes.length > 1)
            ? 'caster wheel'
            : acceptedTypes.length > 1 && targetId === 'led_red'
              ? 'LED'
              : acceptedTypes.length > 1 && targetId === 'resistor_220'
                ? 'resistor'
                : spec?.shortName ?? targetId;
    return { current, needed, acceptedTypes, label };
  }
  if (step.checkType === 'wire_count') {
    const needed = Number(step.checkArg ?? 1);
    const intact = countIntactInterCompWires(wires, components);
    return { current: intact, needed, acceptedTypes: [], label: 'wire' };
  }
  return { current: 0, needed: 1, acceptedTypes: [], label: step.title };
}

/** Shared helper to evaluate a GuidedStep against real live workbench state */
export function evaluateGuidedStepState(
  step: GuidedStep,
  ctx: LabEvaluationContext
): { passed: boolean; detail: string } {
  const { components, wires, sim, mcu, codeRan, multimeterReadCount, repairedFault, manualAckMap } = ctx;
  switch (step.checkType) {
    case 'component_placed': {
      const { current, needed, label } = getStepProgressCounts(step, components, wires);
      const plural = needed > 1 ? 's' : '';
      return {
        passed: current >= needed,
        detail:
          current >= needed
            ? `${current}/${needed} ${label}${plural} placed.`
            : `Place ${needed} ${label}${plural} (${current}/${needed} placed).`,
      };
    }
    case 'inventory_selected': {
      const { current, label } = getStepProgressCounts(step, components, wires);
      const present = current >= 1;
      return {
        passed: present,
        detail: present ? `Required ${label} selected and placed.` : `Select a ${label} from inventory.`,
      };
    }
    case 'wire_count': {
      const needed = Number(step.checkArg ?? 1);
      const intact = countIntactInterCompWires(wires, components);
      const brokenCount = wires.filter((w) => w.broken).length;
      return {
        passed: intact >= needed && !sim.shortCircuitDetected,
        detail: sim.shortCircuitDetected
          ? 'Short circuit detected — resolve before completing wiring step.'
          : intact >= needed
            ? `${intact}/${needed} intact connections wired.`
            : brokenCount > 0
              ? `Repair ${brokenCount} broken wire(s) and connect ${needed - intact} more (${intact}/${needed}).`
              : `Connect ${needed - intact} more intact wire(s) between distinct components (${intact}/${needed}).`,
      };
    }
    case 'wire_between_types': {
      const raw = String(step.checkArg ?? '');
      const [typeA, typeB] = raw.split(':');
      if (!typeA || !typeB) {
        const intact = countIntactInterCompWires(wires, components);
        return { passed: intact >= 1 && !sim.shortCircuitDetected, detail: intact >= 1 ? 'Intact connection present.' : 'Add the required jumper wire.' };
      }
      const match = hasIntactLinkBetween(
        components,
        wires,
        (c) => c.typeId === typeA,
        (c) => c.typeId === typeB
      );
      return {
        passed: match && !sim.shortCircuitDetected,
        detail: match ? `Connection between ${typeA} and ${typeB} verified.` : `Wire ${typeA} to ${typeB} with an intact jumper.`,
      };
    }
    case 'simulation_running':
      return {
        passed: sim.running && !sim.shortCircuitDetected,
        detail: sim.shortCircuitDetected
          ? 'Simulation fault: short circuit detected.'
          : sim.running
            ? 'Live simulation active.'
            : 'Click Run Simulation to verify circuit behavior.',
      };
    case 'led_lit': {
      const lit = components.some(
        (c) => c.typeId.startsWith('led_') && (sim.componentStates[c.instanceId]?.litIntensity ?? 0) > 0.1
      );
      return {
        passed: sim.running && lit && !sim.shortCircuitDetected,
        detail: lit && sim.running ? 'LED illuminated safely.' : 'Verify LED polarity, resistor, and run simulation.',
      };
    }
    case 'multimeter_used':
      return {
        passed: multimeterReadCount >= 1,
        detail: multimeterReadCount >= 1 ? `Multimeter measurement captured (${multimeterReadCount}).` : 'Use Probe tool on two terminals.',
      };
    case 'fault_repaired': {
      const brokenLeft = wires.some((w) => w.broken) || components.some((c) => c.faulty);
      return {
        passed: Boolean(repairedFault && !brokenLeft),
        detail: !brokenLeft && repairedFault ? 'Faulty connection repaired.' : 'Locate and repair the open-circuit break.',
      };
    }
    case 'code_ran': {
      const ok = Boolean(codeRan && mcu?.compiled && !mcu.compileError);
      return {
        passed: ok,
        detail: mcu?.compileError ? `Compile error: ${mcu.compileError}` : ok ? 'Firmware compiled and running.' : 'Open Code Editor and click Run Code.',
      };
    }
    case 'pwm_active': {
      const pwmOk = Boolean(codeRan && mcu && Object.values(mcu.pinPwm).some((v) => v > 10 && v < 250));
      return {
        passed: pwmOk,
        detail: pwmOk ? 'PWM duty cycle verified (10–250).' : 'Run analogWrite() with a duty cycle between 10 and 250.',
      };
    }
    case 'adc_read': {
      const hasSerial = Boolean(mcu && mcu.serialLines.some((l) => /\d/.test(l)));
      return {
        passed: hasSerial,
        detail: hasSerial ? 'ADC telemetry captured on Serial Monitor.' : 'Run analogRead() + Serial.println() to capture values.',
      };
    }
    case 'manual_ack':
      return {
        passed: Boolean(manualAckMap?.[step.id]),
        detail: manualAckMap?.[step.id] ? 'Step acknowledged.' : 'Review and confirm this step.',
      };
    default:
      return { passed: false, detail: 'Step requirement not yet satisfied.' };
  }
}

/** Build a config dynamically from a PracticalActivity or MiniProject if not explicitly overridden */
export function buildConfigFromGuidedSteps(params: {
  labId: string;
  kind: 'practical' | 'project' | 'environment';
  category: LabDomainCategory;
  title: string;
  xpReward: number;
  guidedSteps: GuidedStep[];
  requiresCode?: boolean;
  requiredComponents?: LabComponentRequirement[];
  assemblyConditions?: LabAssemblyRequirement[];
  validationRules?: (ctx: LabEvaluationContext) => ValidationRuleResult[];
  requiredSimulation?: Partial<LabSimulationRequirement>;
}): LabCompletionConfig {
  const stepReqs: LabStepRequirement[] = params.guidedSteps.map((s) => ({
    id: s.id,
    title: s.title,
    optional: s.optional ?? false,
    evaluate: (ctx) => evaluateGuidedStepState(s, ctx),
  }));

  const defaultValidation = (ctx: LabEvaluationContext): ValidationRuleResult[] => {
    if (params.kind === 'practical') return evaluatePracticalRules(params.labId, ctx);
    if (params.kind === 'project') return evaluateProjectRules(params.labId, ctx);
    return [];
  };

  return {
    labId: params.labId,
    kind: params.kind,
    category: params.category,
    title: params.title,
    xpReward: params.xpReward,
    requiredSteps: stepReqs,
    requiredComponents: params.requiredComponents ?? [],
    assemblyConditions: params.assemblyConditions ?? [
      {
        id: `${params.labId}-no-short`,
        label: 'No short circuits or wiring faults',
        evaluate: (ctx) => ({
          passed: !ctx.sim.shortCircuitDetected,
          detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected — inspect power and ground wiring.' : 'No short circuits detected.',
        }),
      },
    ],
    validationRules: params.validationRules ?? defaultValidation,
    requiredSimulation: {
      id: `${params.labId}-sim`,
      label: params.requiresCode ? 'Simulation & firmware running cleanly' : 'Live simulation verification passed',
      requireRunning: params.requiredSimulation?.requireRunning ?? true,
      requireNoShort: params.requiredSimulation?.requireNoShort ?? true,
      requireCodeRan: params.requiredSimulation?.requireCodeRan ?? Boolean(params.requiresCode),
      requireNoCompileError: params.requiredSimulation?.requireNoCompileError ?? Boolean(params.requiresCode),
      customCheck: params.requiredSimulation?.customCheck,
    },
  };
}

/**
 * Register all 8 named Virtual Lab families, all core Practical Labs (M01–M06),
 * all core Mini Projects (M01–M06), and all 8 Common 3D Lab Environments.
 * Future labs simply call `registerLabCompletionConfig(...)`.
 */
function seedCoreLabConfigs() {
  const mkPractical = (
    labId: string,
    category: LabDomainCategory,
    title: string,
    xpReward: number,
    requiredComponents: LabComponentRequirement[],
    assemblyConditions: LabAssemblyRequirement[],
    requiredSimulation: LabSimulationRequirement
  ) => {
    registerLabCompletionConfig({
      labId,
      kind: 'practical',
      category,
      title,
      xpReward,
      requiredSteps: [], // Merged with active PracticalActivity.guidedSteps at evaluation time
      requiredComponents,
      assemblyConditions,
      validationRules: (ctx) => evaluatePracticalRules(labId, ctx),
      requiredSimulation,
    });
  };

  // ---- Module 01: Electronics Lab ----
  mkPractical(
    'm1-lab-01',
    'Electronics Lab',
    'Build & Validate a Safe LED Circuit',
    100,
    [
      { id: 'c-bb', label: 'Breadboard', typeIds: ['breadboard'], minCount: 1 },
      { id: 'c-led', label: 'LED', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow'], minCount: 1 },
      { id: 'c-res', label: 'Current-limiting resistor', typeIds: ['resistor_100', 'resistor_220', 'resistor_330', 'resistor_1k'], minCount: 1 },
      { id: 'c-psu', label: 'Power supply or MCU', typeIds: ['supply_5v', 'supply_3v3', 'battery_9v', 'arduino_uno', 'esp32_devkit'], minCount: 1 },
    ],
    [
      {
        id: 'a-no-short',
        label: 'Safe wiring without short circuits',
        evaluate: (ctx) => {
          const intact = countIntactInterCompWires(ctx.wires, ctx.components);
          return {
            passed: !ctx.sim.shortCircuitDetected && intact >= 3,
            detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected!' : `${intact} intact wire(s) connected (≥3 required).`,
          };
        },
      },
    ],
    {
      id: 'sim-m1l1',
      label: 'Live simulation illuminates LED safely',
      requireRunning: true,
      requireNoShort: true,
      customCheck: (ctx) => {
        const lit = ctx.components.some((c) => c.typeId.startsWith('led_') && (ctx.sim.componentStates[c.instanceId]?.litIntensity ?? 0) > 0.1);
        const over = ctx.components.some((c) => c.typeId.startsWith('led_') && ctx.sim.componentStates[c.instanceId]?.overCurrent);
        return {
          passed: lit && !over,
          detail: over ? 'LED over-current detected!' : lit ? 'LED active within safe current.' : 'Complete series path and run simulation to light the LED.',
        };
      },
    }
  );

  mkPractical(
    'm1-lab-02',
    'Electronics Lab',
    'Measure Series & Parallel Resistance',
    110,
    [{ id: 'c-res2', label: 'At least 2 resistors', typeIds: ['resistor_100', 'resistor_220', 'resistor_330', 'resistor_1k'], minCount: 2 }],
    [
      {
        id: 'a-net',
        label: 'Resistor network wired (≥3 wires, no shorts)',
        evaluate: (ctx) => {
          const intact = countIntactInterCompWires(ctx.wires, ctx.components);
          return {
            passed: intact >= 3 && !ctx.sim.shortCircuitDetected,
            detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected!' : `${intact} intact wire(s) connected.`,
          };
        },
      },
    ],
    { id: 'sim-m1l2', label: 'Live current flow & multimeter reading verified', requireRunning: true, requireNoShort: true, customCheck: (ctx) => ({ passed: ctx.sim.totalCurrentMa > 0.2 && ctx.multimeterReadCount >= 1, detail: ctx.multimeterReadCount >= 1 ? `Measured ${ctx.sim.totalCurrentMa.toFixed(1)} mA.` : 'Probe two nodes with the Multimeter while running.' }) }
  );

  mkPractical(
    'm1-lab-03',
    'Electronics Lab',
    'Diagnose & Repair an Open-Circuit Fault',
    120,
    [{ id: 'c-led', label: 'LED under test', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow'], minCount: 1 }],
    [
      {
        id: 'a-repair',
        label: 'Broken wire/fault repaired',
        evaluate: (ctx) => {
          const broken = ctx.wires.some((w) => w.broken) || ctx.components.some((c) => c.faulty);
          return { passed: !broken && ctx.repairedFault, detail: broken ? 'Faulty dashed wire or component still present.' : 'Continuity restored.' };
        },
      },
    ],
    { id: 'sim-m1l3', label: 'Restored circuit energized cleanly', requireRunning: true, requireNoShort: true }
  );

  // ---- Module 02: MCU Lab ----
  mkPractical(
    'm2-lab-01',
    'MCU Lab',
    'Digital GPIO Output Control',
    120,
    [
      { id: 'c-mcu', label: 'Arduino UNO or ESP32', typeIds: ['arduino_uno', 'esp32_devkit'], minCount: 1 },
      { id: 'c-led', label: 'Output LED', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow'], minCount: 1 },
      { id: 'c-res', label: 'Protective resistor', typeIds: ['resistor_100', 'resistor_220', 'resistor_330', 'resistor_1k'], minCount: 1 },
    ],
    [{ id: 'a-m2l1', label: 'GPIO branch wired (≥3 intact wires)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m2l1', label: 'GPIO firmware compiled & executing', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm2-lab-02',
    'MCU Lab',
    'PWM Brightness Control',
    130,
    [
      { id: 'c-mcu', label: 'Microcontroller', typeIds: ['arduino_uno', 'esp32_devkit'], minCount: 1 },
      { id: 'c-led', label: 'LED', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow'], minCount: 1 },
    ],
    [{ id: 'a-m2l2', label: 'PWM branch wired cleanly', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m2l2', label: 'PWM duty cycle (10–250) running live', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true, customCheck: (ctx) => ({ passed: Boolean(ctx.mcu && Object.values(ctx.mcu.pinPwm).some((v) => v > 10 && v < 250)), detail: 'Use analogWrite(pin, 10..250) and run.' }) }
  );

  mkPractical(
    'm2-lab-03',
    'MCU Lab',
    'Analog Sensor ADC Telemetry',
    130,
    [
      { id: 'c-mcu', label: 'Microcontroller', typeIds: ['arduino_uno', 'esp32_devkit'], minCount: 1 },
      { id: 'c-sen', label: 'Analog sensor or potentiometer', typeIds: ['analog_sensor', 'potentiometer'], minCount: 1 },
    ],
    [{ id: 'a-m2l3', label: 'ADC sensor wired (≥3 intact wires)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m2l3', label: 'Live ADC values printed to Serial Monitor', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true, customCheck: (ctx) => ({ passed: Boolean(ctx.mcu && ctx.mcu.serialLines.some((l) => /\d/.test(l))), detail: 'Call analogRead() + Serial.println() and run.' }) }
  );

  // ---- Module 03: Sensor Lab ----
  mkPractical(
    'm3-lab-01',
    'Sensor Lab',
    'Ultrasonic Distance Sensing',
    120,
    [
      { id: 'c-mcu', label: 'Arduino UNO or ESP32', typeIds: ['arduino_uno', 'esp32_devkit'], minCount: 1 },
      { id: 'c-us', label: 'HC-SR04 Ultrasonic Sensor', typeIds: ['hc_sr04'], minCount: 1 },
    ],
    [{ id: 'a-m3l1', label: 'Power, ground & trigger/echo wired (≥3 intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m3l1', label: 'Ultrasonic firmware running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm3-lab-02',
    'Sensor Lab',
    'Environmental Sensor Calibration',
    120,
    [{ id: 'c-env', label: 'DHT11 or DHT22 Sensor', typeIds: ['dht11_sensor', 'dht22_sensor'], minCount: 1 }],
    [{ id: 'a-m3l2', label: 'Sensor bus wired (≥3 intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m3l2', label: 'Calibration sketch running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm3-lab-03',
    'Sensor Lab',
    'Automated Motion & Light Alert',
    120,
    [
      { id: 'c-s', label: 'PIR or Light Sensor', typeIds: ['pir_sensor', 'analog_sensor', 'digital_sensor'], minCount: 1 },
      { id: 'c-o', label: 'LED or Buzzer Alert', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow', 'buzzer'], minCount: 1 },
    ],
    [{ id: 'a-m3l3', label: 'Alert circuit wired (≥4 intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 4 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m3l3', label: 'Alert logic running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  // ---- Module 04: Motor Control ----
  mkPractical(
    'm4-lab-01',
    'Motor Control',
    'DC Motor Speed & Direction (L298N)',
    120,
    [
      { id: 'c-drv', label: 'L298N Motor Driver', typeIds: ['l298n_driver'], minCount: 1 },
      { id: 'c-mot', label: 'DC Motor', typeIds: ['dc_motor'], minCount: 1 },
    ],
    [{ id: 'a-m4l1', label: 'Driver-to-motor & MCU harness (≥4 intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 4 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m4l1', label: 'Motor PWM sketch running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm4-lab-02',
    'Motor Control',
    'SG90 Servo Precision Positioning',
    120,
    [
      { id: 'c-mcu', label: 'Microcontroller', typeIds: ['arduino_uno', 'esp32_devkit'], minCount: 1 },
      { id: 'c-srv', label: 'SG90 Servo Motor', typeIds: ['servo_sg90'], minCount: 1 },
    ],
    [{ id: 'a-m4l2', label: '3 servo wires connected (intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m4l2', label: 'Servo sweep sketch running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm4-lab-03',
    'Motor Control',
    '28BYJ-48 Stepper Sequence Control',
    120,
    [
      { id: 'c-drv', label: 'L298N Driver', typeIds: ['l298n_driver'], minCount: 1 },
      { id: 'c-stp', label: '28BYJ-48 Stepper Motor', typeIds: ['stepper_28byj'], minCount: 1 },
    ],
    [{ id: 'a-m4l3', label: '4 coil & logic wires connected (intact)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 4 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m4l3', label: 'Four-phase coil sequence active', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  // ---- Module 05: Robot Builder ----
  mkPractical(
    'm5-lab-01',
    'Robot Builder',
    'Assemble a Mobile Chassis',
    120,
    [
      { id: 'c-ch', label: 'Robot chassis deck', typeIds: ['chassis_aluminum', 'chassis_acrylic'], minCount: 1 },
      { id: 'c-mot', label: '2 matched drive motors', typeIds: ['tt_gear_motor', 'dc_motor'], minCount: 2 },
      { id: 'c-whl', label: 'Drive wheel(s)', typeIds: ['robot_wheel', 'omni_wheel', 'mecanum_wheel'], minCount: 1 },
      { id: 'c-cas', label: 'Caster wheel', typeIds: ['caster_wheel', 'ball_caster'], minCount: 1 },
    ],
    [
      {
        id: 'a-m5l1-bal',
        label: 'Mechanical layout clear (no electrical shorts)',
        evaluate: (ctx) => ({
          passed: !ctx.sim.shortCircuitDetected,
          detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected in layout.' : 'Chassis layout free of shorts.',
        }),
      },
    ],
    {
      id: 'sim-m5l1',
      label: 'Run layout simulation check',
      requireRunning: true,
      requireNoShort: true,
    }
  );

  mkPractical(
    'm5-lab-02',
    'Robot Builder',
    'Compare Gear Ratios',
    120,
    [
      { id: 'c-pin', label: '12T Pinion Gear', typeIds: ['spur_gear_small'], minCount: 1 },
      { id: 'c-spr', label: '36T Spur Gear', typeIds: ['spur_gear_large'], minCount: 1 },
      { id: 'c-box', label: 'Compound Gearbox', typeIds: ['compound_gearbox'], minCount: 1 },
    ],
    [{ id: 'a-m5l2', label: 'Gear train layout clear', evaluate: (ctx) => ({ passed: !ctx.sim.shortCircuitDetected, detail: 'Mechanical clearances checked.' }) }],
    { id: 'sim-m5l2', label: 'Run mechanical simulation check', requireRunning: true, requireNoShort: true }
  );

  mkPractical(
    'm5-lab-03',
    'Robot Builder',
    'Build a Multi-DOF Robotic Arm',
    120,
    [
      { id: 'c-arm', label: '6-DOF Robotic Arm', typeIds: ['robot_arm_6dof'], minCount: 1 },
      { id: 'c-jnt', label: 'Revolute or Prismatic Joint', typeIds: ['revolute_joint', 'prismatic_joint'], minCount: 1 },
      { id: 'c-grp', label: 'End-Effector Gripper', typeIds: ['end_effector_gripper'], minCount: 1 },
    ],
    [{ id: 'a-m5l3', label: 'Arm assembly layout clear', evaluate: (ctx) => ({ passed: !ctx.sim.shortCircuitDetected, detail: 'Joint chain layout valid.' }) }],
    { id: 'sim-m5l3', label: 'Run arm simulation check', requireRunning: true, requireNoShort: true }
  );

  // ---- Module 06: Obstacle Avoidance / Robotics Programming ----
  mkPractical(
    'm6-lab-01',
    'Obstacle Avoidance',
    'Sensor Input Programming Lab',
    120,
    [
      { id: 'c-mcu', label: 'Microcontroller', typeIds: ['arduino_uno', 'arduino_nano', 'esp32_devkit'], minCount: 1 },
      { id: 'c-sen', label: 'Perception sensor', typeIds: ['hc_sr04', 'line_sensor_array', 'ir_obstacle_module', 'pir_sensor', 'dht22_sensor'], minCount: 1 },
    ],
    [{ id: 'a-m6l1', label: 'Sensor wired (≥3 intact wires)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m6l1', label: 'Sensor firmware executing cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm6-lab-02',
    'Obstacle Avoidance',
    'Autonomous Robot Movement Loop',
    120,
    [
      { id: 'c-bot', label: 'Mobile Robot Base', typeIds: ['mobile_robot_base'], minCount: 1 },
      { id: 'c-drv', label: 'Motor Driver (L298N/L293D)', typeIds: ['l298n_driver', 'l293d_ic'], minCount: 1 },
    ],
    [{ id: 'a-m6l2', label: 'Motor harness wired (≥4 intact wires)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 4 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m6l2', label: 'Movement firmware executing cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  mkPractical(
    'm6-lab-03',
    'Obstacle Avoidance',
    'Debug Control Loop Firmware',
    120,
    [{ id: 'c-mcu', label: 'Microcontroller', typeIds: ['arduino_uno', 'arduino_nano', 'esp32_devkit'], minCount: 1 }],
    [{ id: 'a-m6l3', label: 'Status circuit wired (≥3 intact wires)', evaluate: (ctx) => { const n = countIntactInterCompWires(ctx.wires, ctx.components); return { passed: n >= 3 && !ctx.sim.shortCircuitDetected, detail: `${n} intact wire(s) connected.` }; } }],
    { id: 'sim-m6l3', label: 'Debugged sketch running cleanly', requireRunning: true, requireNoShort: true, requireCodeRan: true, requireNoCompileError: true }
  );

  // ---- Common 3D Lab Environments (distinct engineering objectives for all 8 environments!) ----
  const envDefs: Array<{
    envId: string;
    category: LabDomainCategory;
    title: string;
    components: LabComponentRequirement[];
    minWires: number;
    requireCode: boolean;
  }> = [
    {
      envId: 'common-lab-virtual-electronics-lab',
      category: 'Electronics Lab',
      title: 'Virtual Electronics Lab',
      components: [
        { id: 'e-bb', label: 'Breadboard', typeIds: ['breadboard'], minCount: 1 },
        { id: 'e-res', label: 'Resistor', typeIds: ['resistor_100', 'resistor_220', 'resistor_330', 'resistor_1k'], minCount: 1 },
        { id: 'e-led', label: 'LED indicator', typeIds: ['led_red', 'led_green', 'led_rgb', 'led_yellow'], minCount: 1 },
      ],
      minWires: 3,
      requireCode: false,
    },
    {
      envId: 'common-lab-microcontroller-programming-lab',
      category: 'MCU Lab',
      title: 'Microcontroller Programming Lab',
      components: [{ id: 'e-mcu', label: 'Microcontroller board', typeIds: ['arduino_uno', 'arduino_mega', 'esp32_devkit', 'nodemcu_esp8266', 'rpi_pico', 'stm32_bluepill'], minCount: 1 }],
      minWires: 2,
      requireCode: true,
    },
    {
      envId: 'common-lab-3d-robot-builder-lab',
      category: 'Robot Builder',
      title: '3D Robot Builder Lab',
      components: [
        { id: 'e-ch', label: 'Robot chassis or mobile base', typeIds: ['chassis_aluminum', 'chassis_acrylic', 'mobile_robot_base'], minCount: 1 },
        { id: 'e-mot', label: 'Drive motor(s)', typeIds: ['tt_gear_motor', 'dc_motor'], minCount: 1 },
        { id: 'e-whl', label: 'Wheel(s)', typeIds: ['robot_wheel', 'omni_wheel', 'mecanum_wheel'], minCount: 1 },
      ],
      minWires: 0,
      requireCode: false,
    },
    {
      envId: 'common-lab-robotic-arm-control-lab',
      category: 'Motor Control',
      title: 'Robotic Arm Control Lab',
      components: [{ id: 'e-act', label: 'Servo or 6-DOF Arm', typeIds: ['servo_sg90', 'continuous_servo', 'robot_arm_6dof'], minCount: 1 }],
      minWires: 2,
      requireCode: true,
    },
    {
      envId: 'common-lab-iot-connectivity-lab',
      category: 'IoT Cloud',
      title: 'IoT Connectivity Lab',
      components: [
        { id: 'e-iot', label: 'Wi-Fi / IoT controller (ESP32/ESP8266/Pi)', typeIds: ['esp32_devkit', 'nodemcu_esp8266', 'rpi_4'], minCount: 1 },
        { id: 'e-sen', label: 'Telemetry sensor', typeIds: ['dht11_sensor', 'dht22_sensor', 'hc_sr04', 'pir_sensor', 'analog_sensor', 'mpu6050_imu'], minCount: 1 },
      ],
      minWires: 3,
      requireCode: true,
    },
    {
      envId: 'common-lab-smart-home-lab',
      category: 'Smart Home',
      title: 'Smart Home Lab',
      components: [
        { id: 'e-sh-mcu', label: 'Smart controller', typeIds: ['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno'], minCount: 1 },
        { id: 'e-sh-sen', label: 'Climate or motion sensor', typeIds: ['dht11_sensor', 'dht22_sensor', 'pir_sensor', 'analog_sensor'], minCount: 1 },
        { id: 'e-sh-out', label: 'Relay, LED or Buzzer actuator', typeIds: ['relay_module_5v', 'led_red', 'led_green', 'led_yellow', 'buzzer'], minCount: 1 },
      ],
      minWires: 3,
      requireCode: true,
    },
    {
      envId: 'common-lab-autonomous-navigation-lab',
      category: 'Obstacle Avoidance',
      title: 'Autonomous Navigation Lab',
      components: [
        { id: 'e-an-drv', label: 'Motor driver', typeIds: ['l298n_driver', 'l293d_ic', 'tb6612fng_driver'], minCount: 1 },
        { id: 'e-an-sen', label: 'Distance or line sensor', typeIds: ['hc_sr04', 'ir_obstacle_module', 'line_sensor_array'], minCount: 1 },
      ],
      minWires: 3,
      requireCode: true,
    },
    {
      envId: 'common-lab-industrial-digital-twin-lab',
      category: 'Digital Twin',
      title: 'Industrial Digital Twin Lab',
      components: [
        { id: 'e-dt-mcu', label: 'Controller board', typeIds: ['arduino_uno', 'esp32_devkit', 'stm32_bluepill', 'rpi_4'], minCount: 1 },
        { id: 'e-dt-sen', label: 'Monitoring sensor or instrument', typeIds: ['dht22_sensor', 'mpu6050_imu', 'hc_sr04', 'rotary_encoder'], minCount: 1 },
      ],
      minWires: 2,
      requireCode: true,
    },
  ];

  for (const def of envDefs) {
    registerLabCompletionConfig({
      labId: def.envId,
      kind: 'environment',
      category: def.category,
      title: def.title,
      xpReward: 0, // Common sandboxes award zero completion XP
      requiredSteps: def.components.map((c) => ({
        id: `${def.envId}-step-${c.id}`,
        title: `Place ${c.label}`,
        evaluate: (ctx) => {
          const count = ctx.components.filter((p) => c.typeIds.includes(p.typeId)).length;
          return {
            passed: count >= c.minCount,
            detail: count >= c.minCount ? `${c.label} placed (${count}/${c.minCount}).` : `Place ${c.label} from inventory.`,
          };
        },
      })),
      requiredComponents: def.components,
      assemblyConditions: [
        {
          id: `${def.envId}-wire`,
          label: def.minWires > 0 ? `Connect ≥${def.minWires} wire(s) without short circuits` : 'No short circuits in assembly',
          evaluate: (ctx) => {
            const n = countIntactInterCompWires(ctx.wires, ctx.components);
            return {
              passed: !ctx.sim.shortCircuitDetected && n >= def.minWires,
              detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected!' : `${n}/${def.minWires} intact wire(s) connected.`,
            };
          },
        },
      ],
      validationRules: (ctx) => {
        const compRules: ValidationRuleResult[] = def.components.map((c) => {
          const count = ctx.components.filter((p) => c.typeIds.includes(p.typeId)).length;
          return {
            id: `v-${c.id}`,
            label: `${c.label} present`,
            passed: count >= c.minCount,
            detail: count >= c.minCount ? `${count} placed.` : `Add ${c.label} to the workbench.`,
          };
        });
        if (def.minWires > 0) {
          const n = countIntactInterCompWires(ctx.wires, ctx.components);
          compRules.push({
            id: `v-${def.envId}-wire`,
            label: `Wiring complete (≥${def.minWires} intact wires, no shorts)`,
            passed: n >= def.minWires && !ctx.sim.shortCircuitDetected,
            detail: ctx.sim.shortCircuitDetected ? 'Short circuit detected!' : `${n} intact wire(s) connected.`,
          });
        }
        return compRules;
      },
      requiredSimulation: {
        id: `sim-${def.envId}`,
        label: def.requireCode ? 'Firmware compiled & simulation running' : 'Simulation running cleanly',
        requireRunning: true,
        requireNoShort: true,
        requireCodeRan: def.requireCode,
        requireNoCompileError: def.requireCode,
      },
    });
  }
}

seedCoreLabConfigs();

/**
 * Primary evaluation entry point — used by WorkbenchView, tests, and any future lab.
 */
export function evaluateLabCompletion(
  config: LabCompletionConfig,
  ctx: LabEvaluationContext,
  guidedStepsOverride?: GuidedStep[]
): LabCompletionEvaluation {
  // Merge configured step requirements with any dynamic GuidedStep list from curriculum data
  const activeStepReqs: LabStepRequirement[] =
    guidedStepsOverride && guidedStepsOverride.length > 0
      ? guidedStepsOverride.map((s) => ({
          id: s.id,
          title: s.title,
          optional: Boolean(s.optional),
          evaluate: (evalCtx) => evaluateGuidedStepState(s, evalCtx),
        }))
      : config.requiredSteps;

  // 1. Evaluate steps
  const stepResults: LabObjectiveResult[] = activeStepReqs.map((s) => {
    const res = s.evaluate(ctx);
    return {
      id: s.id,
      category: 'step',
      label: s.title,
      optional: Boolean(s.optional),
      passed: res.passed,
      detail: res.detail,
    };
  });

  // 2. Evaluate required components
  const componentResults: LabObjectiveResult[] = config.requiredComponents.map((c) => {
    const count = ctx.components.filter((p) => c.typeIds.includes(p.typeId)).length;
    const passed = count >= c.minCount;
    return {
      id: c.id,
      category: 'component',
      label: c.label,
      optional: Boolean(c.optional),
      passed,
      detail: passed ? `${count}/${c.minCount} placed.` : `Missing required component (${count}/${c.minCount}).`,
    };
  });

  // 3. Evaluate assembly conditions
  const assemblyResults: LabObjectiveResult[] = config.assemblyConditions.map((a) => {
    const res = a.evaluate(ctx);
    return {
      id: a.id,
      category: 'assembly',
      label: a.label,
      optional: Boolean(a.optional),
      passed: res.passed,
      detail: res.detail,
    };
  });

  // 4. Evaluate mandatory live validation rules
  const validationRules = config.validationRules(ctx);
  const validationObjectiveResults: LabObjectiveResult[] = validationRules.map((r) => ({
    id: r.id,
    category: 'validation',
    label: r.label,
    optional: false,
    passed: Boolean(r.passed),
    detail: r.detail,
  }));
  const failedValidations = validationRules.filter((r) => !r.passed);

  // 5. Evaluate mandatory simulation requirement
  const simReq = config.requiredSimulation;
  const simFails: string[] = [];
  if (simReq.requireNoShort !== false && ctx.sim.shortCircuitDetected) {
    simFails.push('Short circuit detected in simulation.');
  }
  if (simReq.requireRunning && !ctx.sim.running) {
    simFails.push('Run the simulation to verify live behavior.');
  }
  if (simReq.requireCodeRan && !ctx.codeRan) {
    simFails.push('Compile & Run your code before completing.');
  }
  if (simReq.requireNoCompileError && ctx.mcu?.compileError) {
    simFails.push(`Code compile error: ${ctx.mcu.compileError}`);
  }
  let simCustomDetail = '';
  if (simReq.customCheck) {
    const custom = simReq.customCheck(ctx);
    if (!custom.passed) simFails.push(custom.detail);
    else simCustomDetail = custom.detail;
  }
  const simulationResult: LabObjectiveResult = {
    id: simReq.id,
    category: 'simulation',
    label: simReq.label,
    optional: false,
    passed: simFails.length === 0,
    detail: simFails.length > 0 ? simFails[0] : simCustomDetail || 'Simulation verified cleanly.',
  };

  // Deduplicate objective counting:
  // Mandatory progress counts all mandatory step + validation + simulation objectives cleanly
  // (plus component/assembly only when no validation rule already covers them, OR strictly all mandatory items).
  const reqSteps = stepResults.filter((s) => !s.optional);
  const reqComps = componentResults.filter((c) => !c.optional);
  const reqAsm = assemblyResults.filter((a) => !a.optional);

  const allStepsPassed = reqSteps.every((s) => s.passed);
  const allComponentsPassed = reqComps.every((c) => c.passed);
  const allAssemblyPassed = reqAsm.every((a) => a.passed);
  const allValidationsPassed = failedValidations.length === 0;
  const simulationPassed = simulationResult.passed;

  // 6. Mandatory final verification gate
  const finalCustom = config.finalVerification
    ? config.finalVerification(ctx, {
        allStepsPassed,
        allComponentsPassed,
        allAssemblyPassed,
        allValidationsPassed,
        simulationPassed,
      })
    : null;
  const finalPassed =
    allStepsPassed &&
    allComponentsPassed &&
    allAssemblyPassed &&
    allValidationsPassed &&
    simulationPassed &&
    (finalCustom ? finalCustom.passed : true);

  const finalVerificationResult: LabObjectiveResult = {
    id: `${config.labId}-final-verify`,
    category: 'final',
    label: 'Final lab verification',
    optional: false,
    passed: finalPassed,
    detail: finalPassed
      ? finalCustom?.detail ?? 'All mandatory requirements passed.'
      : finalCustom && !finalCustom.passed
        ? finalCustom.detail
        : 'Complete every pending mission step, validation rule, and simulation check.',
  };

  // Strict progress percentage calculation:
  // - Optional activities NEVER inflate denominator or numerator.
  // - If mission steps exist, progress tracks mandatory mission steps cleanly when
  //   any step is pending (so 1/3 steps done = 33%, 4/5 steps done = 80% — exact match!).
  //   Once all steps pass, remaining validation/simulation checks push from e.g. 80% -> 99%.
  //   Only final verified COMPLETED state reaches 100%!
  const allMandatoryForList: LabObjectiveResult[] = [
    ...reqSteps,
    ...validationObjectiveResults,
    simulationResult,
  ];
  // If a lab has no steps and no validation rules, fall back to components + assembly + sim
  const countedMandatory: LabObjectiveResult[] =
    reqSteps.length > 0 || validationObjectiveResults.length > 0
      ? allMandatoryForList
      : [...reqComps, ...reqAsm, simulationResult];

  const completedObjectives = countedMandatory.filter((o) => o.passed);
  const pendingObjectives = countedMandatory.filter((o) => !o.passed);
  const optionalObjectives = [...stepResults, ...componentResults, ...assemblyResults].filter((o) => o.optional);

  const completedStepsCount = reqSteps.filter((s) => s.passed).length;
  const completedStepIds = stepResults.filter((s) => s.passed).map((s) => s.id);
  const pendingStepIds = reqSteps.filter((s) => !s.passed).map((s) => s.id);

  let progressPercent = 0;
  if (ctx.alreadyCompleted || (ctx.isFinalVerified && finalPassed)) {
    progressPercent = 100;
  } else if (reqSteps.length > 0 && !allStepsPassed) {
    // Strictly reflect real mission checklist ratio (e.g. 1/3 = 33%, 4/5 = 80%)
    progressPercent = Math.min(99, Math.round((completedStepsCount / reqSteps.length) * 100));
  } else if (countedMandatory.length > 0) {
    progressPercent = Math.min(99, Math.round((completedObjectives.length / countedMandatory.length) * 100));
  }

  // Strict 5-state machine: NOT_STARTED | IN_PROGRESS | VALIDATING | READY_TO_COMPLETE | COMPLETED
  const hasProgress =
    Boolean(ctx.hasInteracted) ||
    Boolean(ctx.sim.running) ||
    Boolean(ctx.codeRan) ||
    ctx.multimeterReadCount > 0 ||
    ctx.repairedFault ||
    completedStepsCount > 0 ||
    ctx.wires.length > (ctx.initialWireCount ?? 0) ||
    ctx.components.length > (ctx.initialComponentCount ?? 0);

  let status: LabCompletionStatus = 'NOT_STARTED';
  if (ctx.alreadyCompleted || (ctx.isFinalVerified && finalPassed)) {
    status = 'COMPLETED';
  } else if (ctx.isValidating) {
    status = 'VALIDATING';
  } else if (finalPassed) {
    status = 'READY_TO_COMPLETE';
  } else if (hasProgress) {
    status = 'IN_PROGRESS';
  }

  // Determine clear next action
  let nextAction: LabCompletionEvaluation['nextAction'] = {
    hint: 'verify',
    label: 'Verify & Complete Lab',
    detail: 'Every mandatory requirement passed. Run final verification to complete the lab.',
  };
  if (!allComponentsPassed) {
    const first = reqComps.find((c) => !c.passed)!;
    nextAction = { hint: 'inventory', label: 'Open Component Inventory', detail: first.detail };
  } else if (!allStepsPassed) {
    const first = reqSteps.find((s) => !s.passed)!;
    const hint = /wire|connect|harness/i.test(first.label + ' ' + first.detail)
      ? 'wire'
      : /code|sketch|compile|pwm|adc|firmware/i.test(first.label + ' ' + first.detail)
        ? 'code'
        : /run|sim/i.test(first.label + ' ' + first.detail)
          ? 'run'
          : 'inventory';
    nextAction = { hint, label: first.label, detail: first.detail };
  } else if (!allAssemblyPassed) {
    const first = reqAsm.find((a) => !a.passed)!;
    nextAction = { hint: 'wire', label: 'Fix Wiring / Assembly', detail: first.detail };
  } else if (!allValidationsPassed) {
    const first = failedValidations[0];
    const hint = /code|compile|pwm|serial|adc/i.test(first.label + ' ' + first.detail)
      ? 'code'
      : /wire|short|polarity|repair/i.test(first.label + ' ' + first.detail)
        ? 'wire'
        : /run|sim|lit|output/i.test(first.label + ' ' + first.detail)
          ? 'run'
          : 'inventory';
    nextAction = { hint, label: first.label, detail: first.detail };
  } else if (!simulationPassed) {
    nextAction = {
      hint: simReq.requireCodeRan && !ctx.codeRan ? 'code' : 'run',
      label: simReq.requireCodeRan && !ctx.codeRan ? 'Open Code Editor & Run' : 'Run Simulation',
      detail: simulationResult.detail,
    };
  }

  return {
    labId: config.labId,
    kind: config.kind,
    category: config.category,
    status,
    totalRequiredObjectives: countedMandatory.length,
    completedObjectivesCount: completedObjectives.length,
    pendingObjectivesCount: pendingObjectives.length,
    totalSteps: reqSteps.length,
    completedStepsCount,
    completedStepIds,
    pendingStepIds,
    completedObjectives,
    pendingObjectives,
    optionalObjectives,
    failedValidations,
    validationRules,
    stepResults,
    componentResults,
    assemblyResults,
    simulationResult,
    finalVerificationResult,
    progressPercent,
    eligibleForCompletion: finalPassed,
    canCelebrate: finalPassed && Boolean(ctx.isFinalVerified) && !ctx.alreadyCompleted,
    xpEligible: false,
    xpReward: 0,
    nextAction,
  };
}

/**
 * Convenience helper to resolve a registered config by labId, or dynamically build
 * a standardized config for any newly added lab so future labs inherit the engine automatically.
 */
export function resolveOrBuildLabConfig(params: {
  labId: string;
  kind: 'practical' | 'project' | 'environment';
  title: string;
  xpReward: number;
  guidedSteps: GuidedStep[];
  requiresCode?: boolean;
}): LabCompletionConfig {
  const existing = getLabCompletionConfig(params.labId);
  if (existing) {
    return {
      ...existing,
      xpReward: params.xpReward ?? existing.xpReward,
    };
  }
  return buildConfigFromGuidedSteps({
    labId: params.labId,
    kind: params.kind,
    category: 'Custom',
    title: params.title,
    xpReward: params.xpReward,
    guidedSteps: params.guidedSteps,
    requiresCode: params.requiresCode,
  });
}

export function createEmptySimResult(): CircuitSimulationResult {
  return {
    valid: true,
    running: false,
    nodeVoltages: {},
    netByTerminal: {},
    branchCurrentsMa: {},
    componentStates: {},
    totalCurrentMa: 0,
    totalPowerMw: 0,
    sourceVoltage: 0,
    equivalentResistanceOhms: null,
    errors: [],
    warnings: [],
    shortCircuitDetected: false,
    openCircuitDetected: false,
    mcuPinVoltages: {},
    assumptions: [],
  };
}

export function createDefaultMultimeterState(): MultimeterProbeState {
  return {
    mode: 'V_DC',
    reading: null,
    unit: 'V',
    displayText: '---',
    note: '',
  };
}

export type { McuRuntimeState, PlacedComponent, WireConnection };
