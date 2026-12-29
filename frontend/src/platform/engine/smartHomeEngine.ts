/**
 * Module 10 — Deterministic Smart Home Automation, Access Control & Energy Engine.
 * Evaluates IF-AND-THEN rules, detects conflicting rules, computes V/I/W/kWh,
 * and verifies RFID/PIN door access with full audit logs.
 */

export type RoomId = 'living' | 'kitchen' | 'bedroom' | 'entry';

export interface SmartAppliance {
  id: string;
  name: string;
  room: RoomId;
  kind: 'light' | 'fan' | 'ac' | 'tv' | 'plug' | 'curtain' | 'washer';
  on: boolean;
  level: number; // 0-100 (brightness / speed / curtain %)
  ratedWatts: number;
  powerFactor: number;
  voltageV: number;
  kwhUsed: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  priority: number;
  enabled: boolean;
  trigger: 'occupancy_detected' | 'occupancy_absent' | 'ambient_low' | 'temp_high' | 'door_unlocked';
  condition: 'always' | 'ambient_low' | 'ambient_bright' | 'temp_above_26' | 'night_mode';
  targetApplianceId: string;
  action: 'TURN_ON' | 'TURN_OFF' | 'DIM_50' | 'SET_SPEED_MAX';
}

export interface RuleConflict {
  ruleA: string;
  ruleB: string;
  applianceId: string;
  reason: string;
}

export interface AccessEvent {
  id: string;
  time: string;
  method: 'RFID' | 'PIN';
  credential: string;
  actor: string;
  result: 'ALLOWED' | 'DENIED';
}

export const AUTHORIZED_RFID_CARDS: Record<string, string> = {
  'A4:8F:21:0C': 'Homeowner Badge',
  'D1:44:7E:92': 'Lab Engineer Card',
};

export const VALID_DOOR_PIN = '2580';

export function computeAppliancePower(app: SmartAppliance): { watts: number; currentA: number } {
  if (!app.on) return { watts: 0, currentA: 0 };
  const scale = app.kind === 'light' || app.kind === 'fan' ? Math.max(0.15, app.level / 100) : 1;
  const watts = Number((app.ratedWatts * scale).toFixed(1));
  const denom = Math.max(1, app.voltageV * Math.max(0.4, app.powerFactor));
  const currentA = Number((watts / denom).toFixed(3));
  return { watts, currentA };
}

export function detectRuleConflicts(rules: AutomationRule[]): RuleConflict[] {
  const conflicts: RuleConflict[] = [];
  const enabled = rules.filter((r) => r.enabled);
  for (let i = 0; i < enabled.length; i++) {
    for (let j = i + 1; j < enabled.length; j++) {
      const a = enabled[i];
      const b = enabled[j];
      if (a.targetApplianceId !== b.targetApplianceId) continue;
      if (a.trigger === b.trigger && a.condition === b.condition && a.action !== b.action) {
        conflicts.push({
          ruleA: a.name,
          ruleB: b.name,
          applianceId: a.targetApplianceId,
          reason: `Same trigger (${a.trigger}) and condition (${a.condition}) issue conflicting actions (${a.action} vs ${b.action}).`,
        });
      }
    }
  }
  return conflicts;
}

export function evaluateAutomationRules(
  rules: AutomationRule[],
  appliances: SmartAppliance[],
  env: { occupancy: boolean; absentForSec: number; timeoutSec: number; ambientLux: number; tempC: number; nightMode: boolean; doorUnlocked: boolean }
): { nextAppliances: SmartAppliance[]; firedRules: string[] } {
  const firedRules: string[] = [];
  const ordered = [...rules].filter((r) => r.enabled).sort((a, b) => b.priority - a.priority);
  const byId = new Map(appliances.map((a) => [a.id, { ...a }]));

  for (const r of ordered) {
    const trigMatch =
      (r.trigger === 'occupancy_detected' && env.occupancy) ||
      (r.trigger === 'occupancy_absent' && !env.occupancy && env.absentForSec >= env.timeoutSec) ||
      (r.trigger === 'ambient_low' && env.ambientLux < 150) ||
      (r.trigger === 'temp_high' && env.tempC > 27) ||
      (r.trigger === 'door_unlocked' && env.doorUnlocked);
    const condMatch =
      r.condition === 'always' ||
      (r.condition === 'ambient_low' && env.ambientLux < 180) ||
      (r.condition === 'ambient_bright' && env.ambientLux >= 250) ||
      (r.condition === 'temp_above_26' && env.tempC > 26) ||
      (r.condition === 'night_mode' && env.nightMode);

    if (trigMatch && condMatch) {
      const target = byId.get(r.targetApplianceId);
      if (target) {
        if (r.action === 'TURN_ON') { target.on = true; if (target.level === 0) target.level = 100; }
        else if (r.action === 'TURN_OFF') { target.on = false; }
        else if (r.action === 'DIM_50') { target.on = true; target.level = 50; }
        else if (r.action === 'SET_SPEED_MAX') { target.on = true; target.level = 100; }
        firedRules.push(`${r.name} -> ${target.name}: ${r.action}`);
      }
    }
  }

  return { nextAppliances: Array.from(byId.values()), firedRules };
}

export function verifyAccessAttempt(method: 'RFID' | 'PIN', credential: string): AccessEvent {
  const clean = credential.trim().toUpperCase();
  if (method === 'RFID') {
    const actor = AUTHORIZED_RFID_CARDS[clean];
    return {
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      time: new Date().toLocaleTimeString(),
      method,
      credential: clean || '(empty)',
      actor: actor ?? 'Unknown Badge',
      result: actor ? 'ALLOWED' : 'DENIED',
    };
  }
  const ok = credential.trim() === VALID_DOOR_PIN;
  return {
    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    time: new Date().toLocaleTimeString(),
    method,
    credential: '••••',
    actor: ok ? 'Valid Keypad User' : 'Invalid PIN Entry',
    result: ok ? 'ALLOWED' : 'DENIED',
  };
}
