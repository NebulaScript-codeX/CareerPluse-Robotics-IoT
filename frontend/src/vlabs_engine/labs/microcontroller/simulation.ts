import type { LabAlert, TelemetryMetric } from '../../core/types';

export type BoardType = 'uno' | 'esp32';

export interface McuRuntime {
  board: BoardType;
  running: boolean;
  code: string;
  pinModes: Record<number, 'INPUT' | 'OUTPUT'>;
  pinDigital: Record<number, number>; // 0 | 1
  pinPwm: Record<number, number>; // 0..255
  servoAngle: number; // 0..180
  buttonPressed: boolean;
  distanceCm: number; // ultrasonic / A0 sensor input
  potValue: number; // 0..100%
  serialLogs: string[];
  errors: { line: number; message: string }[];
  tickCount: number;
  everBlinkD13: boolean;
  everBlinkD9: boolean;
  everAlertD11: boolean;
  everServoHigh: boolean;
  serialHasAlert: boolean;
}

export const MCU_PRESETS: Record<string, { label: string; board?: BoardType; code: string }> = {
  blink: {
    label: 'Dual LED Blink',
    board: 'uno',
    code: `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(9, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  digitalWrite(9, LOW);
  Serial.println("LED13=HIGH LED9=LOW");
  delay(400);
  digitalWrite(13, LOW);
  digitalWrite(9, HIGH);
  Serial.println("LED13=LOW LED9=HIGH");
  delay(400);
}`,
  },
  button_servo: {
    label: 'Button + Servo',
    board: 'uno',
    code: `void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(10, OUTPUT);
}

void loop() {
  int btn = digitalRead(2);
  if (btn == HIGH) {
    digitalWrite(10, HIGH);
    servo.write(135);
    Serial.println("BUTTON=PRESSED SERVO=135");
  } else {
    digitalWrite(10, LOW);
    servo.write(20);
    Serial.println("BUTTON=IDLE SERVO=20");
  }
}`,
  },
  ultrasonic_alert: {
    label: 'Ultrasonic Alert (ESP32)',
    board: 'esp32',
    code: `void setup() {
  Serial.begin(115200);
  pinMode(11, OUTPUT);
  pinMode(10, OUTPUT);
}

void loop() {
  int raw = analogRead(A0);
  if (raw < 720) {
    digitalWrite(11, HIGH);
    digitalWrite(10, LOW);
    Serial.println("PROXIMITY ALERT < 35cm");
  } else {
    digitalWrite(11, LOW);
    digitalWrite(10, HIGH);
    Serial.println("PATH CLEAR");
  }
}`,
  },
};

export const INITIAL_MCU_RUNTIME: McuRuntime = {
  board: 'uno',
  running: false,
  code: MCU_PRESETS.blink.code,
  pinModes: {},
  pinDigital: { 13: 0, 11: 0, 10: 0, 9: 0, 6: 0, 2: 0 },
  pinPwm: { 9: 0, 10: 0, 11: 0 },
  servoAngle: 20,
  buttonPressed: false,
  distanceCm: 65,
  potValue: 40,
  serialLogs: ['[BOOT] Ready. Press Compile & Run to execute supported subset.'],
  errors: [],
  tickCount: 0,
  everBlinkD13: false,
  everBlinkD9: false,
  everAlertD11: false,
  everServoHigh: false,
  serialHasAlert: false,
};

interface ParsedCmd {
  line: number;
  raw: string;
}

/**
 * Deterministic safe parser & validator for supported Arduino C++ subset.
 * Explicitly validates syntax (braces, semicolons) and pinMode configuration.
 */
export function compileMcuCode(code: string): {
  setupCmds: ParsedCmd[];
  loopCmds: ParsedCmd[];
  errors: { line: number; message: string }[];
} {
  const errors: { line: number; message: string }[] = [];
  const lines = code.split('\n');

  let braceDepth = 0;
  let section: 'none' | 'setup' | 'loop' = 'none';
  const setupCmds: ParsedCmd[] = [];
  const loopCmds: ParsedCmd[] = [];

  lines.forEach((rawLine, idx) => {
    const lineNo = idx + 1;
    const cleaned = rawLine.replace(/\/\/.*$/, '').trim();
    if (!cleaned) return;

    if (/void\s+setup\s*\(\s*\)/.test(cleaned)) {
      section = 'setup';
      if (cleaned.includes('{')) braceDepth++;
      return;
    }
    if (/void\s+loop\s*\(\s*\)/.test(cleaned)) {
      section = 'loop';
      if (cleaned.includes('{')) braceDepth++;
      return;
    }

    const opens = (cleaned.match(/\{/g) || []).length;
    const closes = (cleaned.match(/\}/g) || []).length;

    const isControl =
      /^(if|else|for|while)\b/.test(cleaned) || cleaned === '{' || cleaned === '}' || cleaned === '} else {';

    if (!isControl && !cleaned.endsWith(';') && !cleaned.endsWith('{') && !cleaned.endsWith('}')) {
      errors.push({ line: lineNo, message: 'Missing trailing semicolon (;).' });
    }

    if (section === 'setup') setupCmds.push({ line: lineNo, raw: cleaned });
    else if (section === 'loop') loopCmds.push({ line: lineNo, raw: cleaned });

    braceDepth += opens - closes;
  });

  if (braceDepth !== 0) {
    errors.push({ line: lines.length, message: 'Unbalanced curly braces { }.' });
  }
  if (loopCmds.length === 0) {
    errors.push({ line: 1, message: 'Missing void loop() body.' });
  }

  return { setupCmds, loopCmds, errors };
}

function evalExpr(expr: string, vars: Record<string, number>, rt: McuRuntime): number {
  const e = expr.trim();
  if (e === 'HIGH' || e === 'true') return 1;
  if (e === 'LOW' || e === 'false') return 0;
  if (/^digitalRead\s*\(\s*2\s*\)$/.test(e)) return rt.buttonPressed ? 1 : 0;
  if (/^analogRead\s*\(\s*A0\s*\)$/.test(e)) {
    const maxAdc = rt.board === 'esp32' ? 4095 : 1023;
    return Math.round((Math.min(200, Math.max(0, rt.distanceCm)) / 200) * maxAdc);
  }
  if (/^analogRead\s*\(\s*A1\s*\)$/.test(e)) {
    const maxAdc = rt.board === 'esp32' ? 4095 : 1023;
    return Math.round((rt.potValue / 100) * maxAdc);
  }
  if (e in vars) return vars[e];
  const n = Number(e);
  return Number.isFinite(n) ? n : 0;
}

function evalCondition(cond: string, vars: Record<string, number>, rt: McuRuntime): boolean {
  const m = cond.match(/^(.+?)\s*(==|!=|<=|>=|<|>)\s*(.+)$/);
  if (!m) return evalExpr(cond, vars, rt) !== 0;
  const lhs = evalExpr(m[1], vars, rt);
  const rhs = evalExpr(m[3], vars, rt);
  switch (m[2]) {
    case '==':
      return lhs === rhs;
    case '!=':
      return lhs !== rhs;
    case '<':
      return lhs < rhs;
    case '>':
      return lhs > rhs;
    case '<=':
      return lhs <= rhs;
    case '>=':
      return lhs >= rhs;
    default:
      return false;
  }
}

export function stepMcuCycle(rt: McuRuntime): McuRuntime {
  const compiled = compileMcuCode(rt.code);
  if (compiled.errors.length > 0) {
    return {
      ...rt,
      running: false,
      errors: compiled.errors,
      serialLogs: [
        ...rt.serialLogs.slice(-18),
        `[ERR] Line ${compiled.errors[0].line}: ${compiled.errors[0].message}`,
      ],
    };
  }

  const pinModes: Record<number, 'INPUT' | 'OUTPUT'> = { ...rt.pinModes };
  const pinDigital = { ...rt.pinDigital };
  const pinPwm = { ...rt.pinPwm };
  let servoAngle = rt.servoAngle;
  const logs = [...rt.serialLogs];
  const vars: Record<string, number> = {};
  const errors: { line: number; message: string }[] = [];

  let everBlinkD13 = rt.everBlinkD13;
  let everBlinkD9 = rt.everBlinkD9;
  let everAlertD11 = rt.everAlertD11;
  let everServoHigh = rt.everServoHigh;
  let serialHasAlert = rt.serialHasAlert;

  const execSingle = (cmd: ParsedCmd, phase: number) => {
    const s = cmd.raw;

    const pm = s.match(/^pinMode\s*\(\s*(\d+)\s*,\s*(INPUT|OUTPUT)\s*\)\s*;$/);
    if (pm) {
      pinModes[Number(pm[1])] = pm[2] as 'INPUT' | 'OUTPUT';
      return;
    }

    const vDecl = s.match(/^(?:int|float|long)\s+([a-zA-Z_]\w*)\s*=\s*(.+?)\s*;$/);
    if (vDecl) {
      vars[vDecl[1]] = evalExpr(vDecl[2], vars, rt);
      return;
    }

    const dw = s.match(/^digitalWrite\s*\(\s*(\d+)\s*,\s*(.+?)\s*\)\s*;$/);
    if (dw) {
      const pin = Number(dw[1]);
      if (pinModes[pin] !== 'OUTPUT') {
        errors.push({ line: cmd.line, message: `Pin ${pin} is not configured as OUTPUT.` });
        return;
      }
      const val = evalExpr(dw[2], vars, rt) ? 1 : 0;
      pinDigital[pin] = val;
      pinPwm[pin] = val ? 255 : 0;
      if (pin === 13 && val === 1) everBlinkD13 = true;
      if (pin === 9 && val === 1) everBlinkD9 = true;
      if (pin === 11 && val === 1) everAlertD11 = true;
      return;
    }

    const aw = s.match(/^analogWrite\s*\(\s*(\d+)\s*,\s*(.+?)\s*\)\s*;$/);
    if (aw) {
      const pin = Number(aw[1]);
      const val = Math.max(0, Math.min(255, Math.round(evalExpr(aw[2], vars, rt))));
      pinPwm[pin] = val;
      pinDigital[pin] = val > 20 ? 1 : 0;
      return;
    }

    const sv = s.match(/^servo\.write\s*\(\s*(.+?)\s*\)\s*;$/);
    if (sv) {
      const deg = Math.max(0, Math.min(180, Math.round(evalExpr(sv[1], vars, rt))));
      servoAngle = deg;
      if (deg >= 110) everServoHigh = true;
      return;
    }

    const sp = s.match(/^Serial\.println\s*\(\s*"([^"]*)"\s*\)\s*;$/);
    if (sp) {
      if (phase === 0 || rt.tickCount % 2 === 1) {
        logs.push(`[${String(rt.tickCount).padStart(3, '0')}] ${sp[1]}`);
        if (/alert|prox/i.test(sp[1])) serialHasAlert = true;
      }
    }
  };

  // Run setup once
  compiled.setupCmds.forEach((c) => execSingle(c, 0));

  // Split loop into alternating phases around delay(...) if present, with if/else branch support
  const hasDelay = compiled.loopCmds.some((c) => /^delay\s*\(/.test(c.raw));
  const phaseToRun = hasDelay ? rt.tickCount % 2 : 0;
  let currentDelayPhase = 0;
  let branchActive: boolean | null = null;

  for (const c of compiled.loopCmds) {
    if (c.raw === '}') {
      branchActive = null;
      continue;
    }
    if (/^\}\s*else\s*\{$/.test(c.raw)) {
      branchActive = branchActive === null ? true : !branchActive;
      continue;
    }
    const ifMatch = c.raw.match(/^if\s*\((.+)\)\s*\{$/);
    if (ifMatch) {
      branchActive = evalCondition(ifMatch[1], vars, rt);
      continue;
    }
    if (/^delay\s*\(/.test(c.raw)) {
      currentDelayPhase++;
      continue;
    }
    if (hasDelay && currentDelayPhase !== phaseToRun) continue;
    if (branchActive === false) continue;

    execSingle(c, phaseToRun);
  }

  return {
    ...rt,
    pinModes,
    pinDigital,
    pinPwm,
    servoAngle,
    errors,
    serialLogs: logs.slice(-20),
    tickCount: rt.tickCount + 1,
    everBlinkD13,
    everBlinkD9,
    everAlertD11,
    everServoHigh,
    serialHasAlert,
  };
}

export function getMcuTelemetry(rt: McuRuntime): {
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const maxAdc = rt.board === 'esp32' ? 4095 : 1023;
  const rawAdc = Math.round((Math.min(200, rt.distanceCm) / 200) * maxAdc);
  const alerts: LabAlert[] = [];

  if (rt.errors.length > 0) {
    alerts.push({
      id: 'err',
      severity: 'error',
      title: `Line ${rt.errors[0].line} Error`,
      detail: rt.errors[0].message,
    });
  } else if (rt.running) {
    alerts.push({
      id: 'run',
      severity: 'info',
      title: `Running ${rt.board === 'esp32' ? 'ESP32' : 'Uno'} Subset`,
      detail: 'Behavioral interpreter executing setup() / loop() safely in browser.',
    });
  }

  return {
    telemetry: [
      { label: 'Logic Level', value: rt.board === 'esp32' ? '3.3' : '5.0', unit: 'V', state: 'neutral' },
      { label: 'A0 ADC Raw', value: String(rawAdc), state: 'neutral' },
      { label: 'D13 / D9', value: `${rt.pinDigital[13] ?? 0}/${rt.pinDigital[9] ?? 0}`, state: rt.pinDigital[13] || rt.pinDigital[9] ? 'nominal' : 'neutral' },
      { label: 'Servo D6', value: `${rt.servoAngle}°`, state: rt.servoAngle >= 110 ? 'nominal' : 'neutral' },
      { label: 'Cycle', value: String(rt.tickCount), state: rt.running ? 'nominal' : 'neutral' },
    ],
    alerts,
  };
}

export function validateMcuMission(
  missionIndex: number,
  rt: McuRuntime
): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok = rt.errors.length === 0 && rt.everBlinkD13 && rt.everBlinkD9 && rt.serialLogs.length >= 2;
    return { passed: ok, statusText: ok ? 'VERIFIED' : 'Run Blink Program' };
  }
  if (missionIndex === 1) {
    const ok = rt.errors.length === 0 && rt.buttonPressed && rt.everServoHigh && rt.pinDigital[10] === 1;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `Servo ${rt.servoAngle}°` };
  }
  const ok =
    rt.errors.length === 0 &&
    rt.board === 'esp32' &&
    rt.distanceCm < 35 &&
    rt.everAlertD11 &&
    rt.serialHasAlert;
  return { passed: ok, statusText: ok ? 'VERIFIED' : `${rt.board.toUpperCase()} · ${rt.distanceCm}cm` };
}
