import type { LabAlert, TelemetryMetric } from '../../core/types';

export type AccessMode = 'resident' | 'guest' | 'away';

export interface AutomationRule {
  id: string;
  label: string;
  enabled: boolean;
  trigger: 'living_motion' | 'temp_high' | 'away_lock';
}

export interface SmartHomeState {
  livingLight: boolean;
  kitchenLight: boolean;
  bedroomLight: boolean;
  fanOn: boolean;
  hvacOn: boolean;
  ovenOn: boolean;
  doorLocked: boolean;
  accessMode: AccessMode;
  ambientTempC: number;
  livingMotionActive: boolean;
  energyKwh: number;
  powerHistory: number[];
  eventLog: string[];
  rules: AutomationRule[];
  motionTriggeredRule: boolean;
  hvacTriggeredRule: boolean;
}

export const INITIAL_SMART_HOME_STATE: SmartHomeState = {
  livingLight: false,
  kitchenLight: true,
  bedroomLight: false,
  fanOn: false,
  hvacOn: false,
  ovenOn: false,
  doorLocked: false,
  accessMode: 'resident',
  ambientTempC: 23.5,
  livingMotionActive: false,
  energyKwh: 0.42,
  powerHistory: Array(24).fill(180),
  eventLog: ['[INIT] Smart home controller online.'],
  rules: [
    { id: 'r-motion', label: 'Living Motion → Living Light ON', enabled: true, trigger: 'living_motion' },
    { id: 'r-temp', label: 'Temp > 26°C → HVAC & Fan ON', enabled: true, trigger: 'temp_high' },
    { id: 'r-away', label: 'Away Mode → Lock Door & Lights OFF', enabled: false, trigger: 'away_lock' },
  ],
  motionTriggeredRule: false,
  hvacTriggeredRule: false,
};

export function computeHomeWatts(s: SmartHomeState): number {
  let w = 45; // base standby router/hub/fridge
  if (s.livingLight) w += 55;
  if (s.kitchenLight) w += 65;
  if (s.bedroomLight) w += 45;
  if (s.fanOn) w += 75;
  if (s.hvacOn) w += 1150;
  if (s.ovenOn) w += 1800;
  return w;
}

export function getSmartHomeTelemetry(s: SmartHomeState): {
  watts: number;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const watts = computeHomeWatts(s);
  const alerts: LabAlert[] = [];
  if (s.accessMode === 'away' && !s.doorLocked) {
    alerts.push({
      id: 'unlocked',
      severity: 'warning',
      title: 'Entryway Unlocked',
      detail: 'Away Mode is active while Smart Door Lock remains OPEN.',
    });
  }
  if (watts > 1600) {
    alerts.push({
      id: 'load',
      severity: 'warning',
      title: 'High Electrical Load',
      detail: `Active draw is ${watts} W. Consider shutting down non-essential appliances.`,
    });
  }

  return {
    watts,
    telemetry: [
      { label: 'Power Draw', value: String(watts), unit: 'W', state: watts > 1500 ? 'warning' : watts <= 350 ? 'nominal' : 'neutral' },
      { label: 'Energy Used', value: s.energyKwh.toFixed(2), unit: 'kWh', state: 'neutral' },
      { label: 'Room Temp', value: s.ambientTempC.toFixed(1), unit: '°C', state: s.ambientTempC > 27 ? 'warning' : 'nominal' },
      { label: 'Smart Lock', value: s.doorLocked ? 'LOCKED' : 'OPEN', state: s.doorLocked ? 'nominal' : 'warning' },
      { label: 'Mode', value: s.accessMode.toUpperCase(), state: 'neutral' },
    ],
    alerts,
  };
}

export function validateSmartHomeMission(
  missionIndex: number,
  s: SmartHomeState,
  watts: number
): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok = s.motionTriggeredRule && s.livingLight;
    return { passed: ok, statusText: ok ? 'VERIFIED' : 'Trigger Living Motion' };
  }
  if (missionIndex === 1) {
    const ok = s.hvacTriggeredRule && s.ambientTempC > 27 && s.hvacOn && s.fanOn;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.ambientTempC.toFixed(1)}°C` };
  }
  const ok =
    s.accessMode === 'away' &&
    s.doorLocked &&
    !s.livingLight &&
    !s.kitchenLight &&
    !s.bedroomLight &&
    watts <= 350;
  return { passed: ok, statusText: ok ? 'VERIFIED' : `${watts} W / ≤350 W` };
}
