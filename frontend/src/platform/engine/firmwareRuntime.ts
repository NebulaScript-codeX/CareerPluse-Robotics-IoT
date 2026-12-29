import type { FirmwareLanguage, McuRuntimeState, SimulatedMqttEvent } from '../types/platform';
import { ArduinoSketchRunner, createInitialMcuState } from './cppRuntime';
import { executeSafePythonRobotics, type LiveSensorInputs } from './pythonRoboticsRuntime';

export interface FirmwareLanguageMeta {
  id: FirmwareLanguage;
  label: string;
  shortLabel: string;
  ext: string;
  monacoLanguage: 'cpp' | 'python' | 'javascript';
  runtimeBadge: string;
  description: string;
}

export const LANGUAGE_META: Record<FirmwareLanguage, FirmwareLanguageMeta> = {
  arduino_cpp: {
    id: 'arduino_cpp',
    label: 'Arduino C++ (.ino)',
    shortLabel: 'Arduino C++',
    ext: '.ino',
    monacoLanguage: 'cpp',
    runtimeBadge: 'In-Browser C++ Firmware Simulator',
    description: 'Safe AST simulator for Arduino UNO/ESP32 setup()/loop(), GPIO, PWM, ADC, Serial, Servo, WiFi & MQTT.',
  },
  embedded_cpp: {
    id: 'embedded_cpp',
    label: 'Embedded C/C++ (.cpp)',
    shortLabel: 'Embedded C++',
    ext: '.cpp',
    monacoLanguage: 'cpp',
    runtimeBadge: 'In-Browser C/C++ Simulator',
    description: 'Deterministic embedded C/C++ subset simulator with typed vars, pointers-as-strings (const char*), loops & functions.',
  },
  esp32_cpp: {
    id: 'esp32_cpp',
    label: 'ESP32 Firmware (.ino)',
    shortLabel: 'ESP32 C++',
    ext: '.ino',
    monacoLanguage: 'cpp',
    runtimeBadge: 'In-Browser ESP32 Simulator (3.3V)',
    description: 'ESP32 DevKit simulation with 3.3V logic, 12-bit ADC, GPIO 0–39, WiFi, and PubSubClient MQTT broker events.',
  },
  micropython: {
    id: 'micropython',
    label: 'MicroPython (.py)',
    shortLabel: 'MicroPython',
    ext: '.py',
    monacoLanguage: 'python',
    runtimeBadge: 'In-Browser MicroPython Simulator',
    description: 'Safe zero-eval MicroPython subset supporting machine.Pin, PWM, ADC, time.sleep_ms, and print().',
  },
  javascript: {
    id: 'javascript',
    label: 'JavaScript IoT (.js)',
    shortLabel: 'JavaScript',
    ext: '.js',
    monacoLanguage: 'javascript',
    runtimeBadge: 'In-Browser JS IoT Script Simulator',
    description: 'Safe zero-eval IoT scripting subset for console.log(), GPIO helpers, and mqtt.publish()/subscribe().',
  },
};

export const FIRMWARE_LANGUAGES: FirmwareLanguage[] = [
  'arduino_cpp',
  'esp32_cpp',
  'embedded_cpp',
  'micropython',
  'javascript',
];

/**
 * Smart language detection based on source code markers and selected board.
 * Never guesses JS for C++ code containing `const char*`, `void setup()`, or `#include`.
 */
export function detectFirmwareLanguage(
  source: string,
  boardType: 'arduino_uno' | 'esp32_devkit' = 'arduino_uno'
): FirmwareLanguage {
  const s = source.trim();
  if (!s) return boardType === 'esp32_devkit' ? 'esp32_cpp' : 'arduino_cpp';

  // MicroPython / Python markers
  if (
    /^\s*(from\s+machine\s+import|import\s+machine|import\s+utime|import\s+time|def\s+\w+\s*\(.*\)\s*:)/m.test(s) ||
    (/\bPin\s*\(\s*\d+/.test(s) && /\bprint\s*\(/.test(s) && !/void\s+setup\s*\(/.test(s))
  ) {
    return 'micropython';
  }

  // Arduino / ESP32 / Embedded C++ markers
  if (
    /^\s*#\s*(include|define)\b/m.test(s) ||
    /\bvoid\s+(setup|loop)\s*\(\s*\)/.test(s) ||
    /\b(const\s+char\s*\*|uint\d+_t|int\s+main\s*\(|Serial\.(begin|print|println)|pinMode\s*\(|digitalWrite\s*\(|PubSubClient)\b/.test(s)
  ) {
    if (
      boardType === 'esp32_devkit' ||
      /#include\s*<WiFi\.h>|PubSubClient|WiFi\.begin|ESP32/i.test(s)
    ) {
      return 'esp32_cpp';
    }
    if (/\bint\s+main\s*\(/.test(s) && !/\bvoid\s+setup\s*\(/.test(s)) {
      return 'embedded_cpp';
    }
    return 'arduino_cpp';
  }

  // JavaScript IoT scripting markers
  if (
    /\b(console\.log|mqtt\.publish|mqtt\.connect|setInterval|export\s+|function\s+\w+\s*\()\b/.test(s) ||
    /\b(let|const)\s+[A-Za-z_]\w*\s*=\s*(?!.*void\s+setup)/.test(s)
  ) {
    // Double-check against C++ typed `const int` / `const float` / `const char*`
    if (/\bconst\s+(int|float|double|long|short|byte|bool|boolean|char|String|unsigned)\b/.test(s)) {
      return boardType === 'esp32_devkit' ? 'esp32_cpp' : 'arduino_cpp';
    }
    return 'javascript';
  }

  return boardType === 'esp32_devkit' ? 'esp32_cpp' : 'arduino_cpp';
}

// ── Safe Zero-eval() JavaScript IoT Scripting Subset Interpreter ─────────────

interface JsRunResult {
  ok: boolean;
  error: string | null;
  errorLine: number | null;
  warnings: { line: number; message: string }[];
  stdout: string[];
  pinModes: Record<number, 'INPUT' | 'INPUT_PULLUP' | 'OUTPUT'>;
  pinDigital: Record<number, 0 | 1>;
  pinPwm: Record<number, number>;
  pinVoltage: Record<number, number>;
  mqttEvents: SimulatedMqttEvent[];
  wifiConnected: boolean;
}

function splitJsArgs(raw: string): string[] {
  const out: string[] = [];
  let cur = '';
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      cur += ch;
      if (ch === quote && raw[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function stripJsComment(line: string): string {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '/' && line[i + 1] === '/') return line.slice(0, i);
  }
  return line;
}

function runSafeJsIotScript(
  source: string,
  boardType: 'arduino_uno' | 'esp32_devkit',
  readVoltageFn: (pin: number) => number
): JsRunResult {
  const logicV = boardType === 'esp32_devkit' ? 3.3 : 5.0;
  const maxAdc = boardType === 'esp32_devkit' ? 4095 : 1023;
  const vars = new Map<string, string | number | boolean>();
  const stdout: string[] = [];
  const warnings: { line: number; message: string }[] = [];
  const pinModes: Record<number, 'INPUT' | 'INPUT_PULLUP' | 'OUTPUT'> = {};
  const pinDigital: Record<number, 0 | 1> = {};
  const pinPwm: Record<number, number> = {};
  const pinVoltage: Record<number, number> = {};
  const mqttEvents: SimulatedMqttEvent[] = [];
  let wifiConnected = false;
  let broker = 'local:1883';

  const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const evalJsExpr = (raw: string, lineNo: number): string | number | boolean => {
    const expr = raw.trim();
    if (!expr) return '';
    if (expr === 'true' || expr === 'HIGH') return expr === 'HIGH' ? 1 : true;
    if (expr === 'false' || expr === 'LOW') return expr === 'LOW' ? 0 : false;
    if (expr === 'OUTPUT') return 'OUTPUT';
    if (expr === 'INPUT') return 'INPUT';
    if (expr === 'INPUT_PULLUP') return 'INPUT_PULLUP';
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

    // String literals (single, double, template without complex code)
    if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
      return expr.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\'/g, "'");
    }
    if (expr.startsWith('`') && expr.endsWith('`')) {
      return expr.slice(1, -1).replace(/\$\{([^}]+)\}/g, (_, inner) => String(evalJsExpr(inner, lineNo)));
    }

    // analogRead(pin)
    const arM = /^analogRead\((.+)\)$/.exec(expr);
    if (arM) {
      const p = Number(evalJsExpr(arM[1], lineNo));
      const v = Math.min(logicV, Math.max(0, readVoltageFn(p)));
      return Math.round((v / logicV) * maxAdc);
    }

    // digitalRead(pin)
    const drM = /^digitalRead\((.+)\)$/.exec(expr);
    if (drM) {
      const p = Number(evalJsExpr(drM[1], lineNo));
      return readVoltageFn(p) >= logicV * 0.5 ? 1 : 0;
    }

    // JSON.stringify({...}) simple support
    const jsonM = /^JSON\.stringify\((.+)\)$/.exec(expr);
    if (jsonM) {
      const inner = jsonM[1].trim();
      if (inner.startsWith('{') && inner.endsWith('}')) {
        const body = inner.slice(1, -1).trim();
        const obj: Record<string, string | number | boolean> = {};
        if (body) {
          for (const pair of splitJsArgs(body)) {
            const idx = pair.indexOf(':');
            if (idx > 0) {
              const k = pair.slice(0, idx).trim().replace(/^["']|["']$/g, '');
              obj[k] = evalJsExpr(pair.slice(idx + 1), lineNo);
            }
          }
        }
        return JSON.stringify(obj);
      }
      return JSON.stringify(evalJsExpr(inner, lineNo));
    }

    // String concatenation with +
    const plusParts: string[] = [];
    let cur = '';
    let depth = 0;
    let q: string | null = null;
    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i];
      if (q) {
        cur += ch;
        if (ch === q && expr[i - 1] !== '\\') q = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { q = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      if (ch === ')' || ch === ']' || ch === '}') depth--;
      if (ch === '+' && depth === 0) {
        plusParts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (plusParts.length > 0) {
      plusParts.push(cur.trim());
      const vals = plusParts.map((p) => evalJsExpr(p, lineNo));
      if (vals.some((v) => typeof v === 'string')) return vals.map(String).join('');
      return vals.reduce<number>((a, b) => a + Number(b), 0);
    }

    // Object literal kept as JSON string
    if (expr.startsWith('{') && expr.endsWith('}')) {
      return expr;
    }

    if (vars.has(expr)) return vars.get(expr)!;
    if (/^[A-Za-z_]\w*$/.test(expr)) {
      throw new Error(`Line ${lineNo}: Variable '${expr}' is not defined.`);
    }
    // Simple binary numeric math
    const mathM = /^(.+?)\s*([*/-])\s*(.+)$/.exec(expr);
    if (mathM) {
      const l = Number(evalJsExpr(mathM[1], lineNo));
      const r = Number(evalJsExpr(mathM[3], lineNo));
      if (mathM[2] === '*') return l * r;
      if (mathM[2] === '-') return l - r;
      if (r === 0) throw new Error(`Line ${lineNo}: Division by zero.`);
      return l / r;
    }

    return expr;
  };

  if (/\bvoid\s+(setup|loop)\s*\(/.test(source) || /\bconst\s+(char\s*\*|int|float|double|byte|bool)\b/.test(source)) {
    return {
      ok: false,
      error: 'Detected C++/Arduino syntax inside JavaScript mode. Switch the language selector to Arduino C++ (.ino) or ESP32 Firmware.',
      errorLine: 1,
      warnings,
      stdout,
      pinModes,
      pinDigital,
      pinPwm,
      pinVoltage,
      mqttEvents,
      wifiConnected,
    };
  }

  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const cleaned = stripJsComment(lines[i]).trim().replace(/;+$/, '').trim();
    if (!cleaned || cleaned === '{' || cleaned === '}') continue;

    try {
      // Security notice: ignore dangerous globals cleanly
      if (/\b(eval|Function|fetch|window|document|process|require)\s*\(/.test(cleaned)) {
        warnings.push({ line: lineNo, message: 'Restricted host API ignored in safe browser IoT simulator.' });
        continue;
      }

      // Variable declaration: const/let/var name = expr
      const declM = /^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(cleaned);
      if (declM) {
        vars.set(declM[1], evalJsExpr(declM[2], lineNo));
        continue;
      }

      // Reassignment: name = expr
      const assignM = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(cleaned);
      if (assignM) {
        vars.set(assignM[1], evalJsExpr(assignM[2], lineNo));
        continue;
      }

      // console.log(...)
      const logM = /^console\.(?:log|info|warn|error)\((.*)\)$/.exec(cleaned);
      if (logM) {
        const args = logM[1].trim() ? splitJsArgs(logM[1]).map((a) => String(evalJsExpr(a, lineNo))) : [];
        stdout.push(args.join(' '));
        continue;
      }

      // pinMode(pin, mode)
      const pmM = /^pinMode\((.*)\)$/.exec(cleaned);
      if (pmM) {
        const args = splitJsArgs(pmM[1]);
        const pin = Number(evalJsExpr(args[0], lineNo));
        const mode = String(evalJsExpr(args[1] ?? 'OUTPUT', lineNo));
        pinModes[pin] = mode === 'INPUT' || mode === 'INPUT_PULLUP' ? mode : 'OUTPUT';
        continue;
      }

      // digitalWrite(pin, val)
      const dwM = /^digitalWrite\((.*)\)$/.exec(cleaned);
      if (dwM) {
        const args = splitJsArgs(dwM[1]);
        const pin = Number(evalJsExpr(args[0], lineNo));
        const val = evalJsExpr(args[1] ?? 0, lineNo);
        const hi = val === 1 || val === true || val === 'HIGH';
        pinDigital[pin] = hi ? 1 : 0;
        pinVoltage[pin] = hi ? logicV : 0;
        delete pinPwm[pin];
        continue;
      }

      // analogWrite(pin, duty)
      const awM = /^analogWrite\((.*)\)$/.exec(cleaned);
      if (awM) {
        const args = splitJsArgs(awM[1]);
        const pin = Number(evalJsExpr(args[0], lineNo));
        const duty = Math.max(0, Math.min(255, Math.round(Number(evalJsExpr(args[1] ?? 0, lineNo)))));
        pinPwm[pin] = duty;
        pinDigital[pin] = duty > 127 ? 1 : 0;
        pinVoltage[pin] = Number(((duty / 255) * logicV).toFixed(2));
        continue;
      }

      // mqtt.connect(broker, clientId?)
      const mcM = /^mqtt\.connect\((.*)\)$/.exec(cleaned);
      if (mcM) {
        const args = mcM[1].trim() ? splitJsArgs(mcM[1]) : [];
        broker = String(evalJsExpr(args[0] ?? '"local:1883"', lineNo));
        const clientId = String(evalJsExpr(args[1] ?? '"js-iot-node"', lineNo));
        wifiConnected = true;
        mqttEvents.push({ id: makeId(), time: new Date().toLocaleTimeString(), kind: 'connect', broker, clientId });
        stdout.push(`[MQTT] Connected to ${broker} as ${clientId}`);
        continue;
      }

      // mqtt.subscribe(topic)
      const msM = /^mqtt\.subscribe\((.*)\)$/.exec(cleaned);
      if (msM) {
        const args = splitJsArgs(msM[1]);
        const topic = String(evalJsExpr(args[0] ?? '"#"', lineNo));
        mqttEvents.push({ id: makeId(), time: new Date().toLocaleTimeString(), kind: 'subscribe', topic, qos: 0, broker });
        stdout.push(`[MQTT] SUB ${topic}`);
        continue;
      }

      // mqtt.publish(topic, payload, qos?)
      const mpM = /^mqtt\.publish\((.*)\)$/.exec(cleaned);
      if (mpM) {
        const args = splitJsArgs(mpM[1]);
        const topic = String(evalJsExpr(args[0] ?? '"sensors/js/data"', lineNo));
        const payload = String(evalJsExpr(args[1] ?? '"{}"', lineNo));
        const qosRaw = args[2] !== undefined ? Number(evalJsExpr(args[2], lineNo)) : 0;
        const qos = (qosRaw === 1 || qosRaw === 2 ? qosRaw : 0) as 0 | 1 | 2;
        if (!wifiConnected) {
          wifiConnected = true;
          mqttEvents.push({ id: makeId(), time: new Date().toLocaleTimeString(), kind: 'connect', broker, clientId: 'js-iot-node' });
        }
        mqttEvents.push({ id: makeId(), time: new Date().toLocaleTimeString(), kind: 'publish', topic, payload, qos, broker });
        stdout.push(`[MQTT] PUB ${topic} [QoS${qos}] ${payload}`);
        continue;
      }

      // Skip harmless function/interval wrappers in line preview mode
      if (/^(function\s|setInterval\(|setTimeout\(|\/\/)/.test(cleaned)) {
        warnings.push({ line: lineNo, message: 'Async timers execute sequentially in this deterministic JS IoT preview.' });
        continue;
      }

      warnings.push({ line: lineNo, message: `Ignored unsupported JS statement: ${cleaned.slice(0, 48)}` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'JavaScript runtime error.';
      return {
        ok: false,
        error: msg.replace(/^Line \d+:\s*/, ''),
        errorLine: lineNo,
        warnings,
        stdout,
        pinModes,
        pinDigital,
        pinPwm,
        pinVoltage,
        mqttEvents,
        wifiConnected,
      };
    }
  }

  return {
    ok: true,
    error: null,
    errorLine: null,
    warnings,
    stdout,
    pinModes,
    pinDigital,
    pinPwm,
    pinVoltage,
    mqttEvents,
    wifiConnected,
  };
}

// ── Unified Multi-Language FirmwareRunner ────────────────────────────────────

export class FirmwareRunner {
  public state: McuRuntimeState;
  private language: FirmwareLanguage;
  private boardType: 'arduino_uno' | 'esp32_devkit';
  private readVoltageFn: (pinNumber: number) => number;
  private cppRunner: ArduinoSketchRunner | null = null;
  private source = '';
  private mpLoopMs = 0;

  constructor(
    boardType: 'arduino_uno' | 'esp32_devkit',
    language: FirmwareLanguage,
    readVoltageFn: (pinNumber: number) => number
  ) {
    this.boardType = boardType;
    this.language = language;
    this.readVoltageFn = readVoltageFn;
    this.state = createInitialMcuState(boardType, language);
  }

  private defaultSensors(): LiveSensorInputs {
    const rawAdcV = Math.max(0, Math.min(this.state.logicVoltage, this.readVoltageFn(100)));
    return {
      distanceCm: 28,
      temperatureC: 24.6,
      humidityPct: 54,
      lightLux: 420,
      motionDetected: false,
      linePattern: [0, 0, 1, 0, 0],
      adcValue: Math.round((rawAdcV / this.state.logicVoltage) * 4095),
    };
  }

  public compileAndStart(source: string): McuRuntimeState {
    this.source = source;
    const activeLang = this.language;

    // 1. C++ / Arduino / ESP32 -> Safe Zero-eval AST Runner
    if (activeLang === 'arduino_cpp' || activeLang === 'embedded_cpp' || activeLang === 'esp32_cpp') {
      const effectiveBoard = activeLang === 'esp32_cpp' ? 'esp32_devkit' : this.boardType;
      this.cppRunner = new ArduinoSketchRunner(effectiveBoard, this.readVoltageFn);
      const next = this.cppRunner.compileAndStart(source);
      this.state = {
        ...next,
        language: activeLang,
        runtimeLabel: LANGUAGE_META[activeLang].runtimeBadge,
      };
      return this.snapshot();
    }

    // 2. MicroPython -> Existing Safe Zero-eval Python Robotics Runtime
    if (activeLang === 'micropython') {
      this.cppRunner = null;
      const res = executeSafePythonRobotics(source, this.defaultSensors(), 'micropython');
      const logicV = this.boardType === 'esp32_devkit' ? 3.3 : 5.0;
      const base = createInitialMcuState(this.boardType, 'micropython');
      if (!res.ok && res.errors.length > 0) {
        const first = res.errors[0];
        this.state = {
          ...base,
          running: false,
          compiled: false,
          compileError: `${first.kind}: ${first.message}`,
          compileErrorLine: first.line,
          serialLines: res.stdout,
          runtimeLabel: LANGUAGE_META.micropython.runtimeBadge,
        };
        return this.snapshot();
      }
      const pinModes: McuRuntimeState['pinModes'] = {};
      const pinDigital: McuRuntimeState['pinDigital'] = {};
      const pinPwm: McuRuntimeState['pinPwm'] = {};
      const pinVoltage: McuRuntimeState['pinVoltage'] = {};

      for (const [k, v] of Object.entries(res.pinStates)) {
        const p = Number(k);
        pinModes[p] = 'OUTPUT';
        pinDigital[p] = v ? 1 : 0;
        pinVoltage[p] = v ? logicV : 0;
      }
      for (const [k, duty1023] of Object.entries(res.pwmDuty)) {
        const p = Number(k);
        const duty255 = Math.max(0, Math.min(255, Math.round((duty1023 / 1023) * 255)));
        pinModes[p] = 'OUTPUT';
        pinPwm[p] = duty255;
        pinDigital[p] = duty255 > 127 ? 1 : 0;
        pinVoltage[p] = Number(((duty255 / 255) * logicV).toFixed(2));
      }
      if (Object.keys(pinDigital).length === 0 && res.ledState) {
        pinModes[2] = 'OUTPUT';
        pinDigital[2] = 1;
        pinVoltage[2] = logicV;
      }

      this.state = {
        ...base,
        running: true,
        compiled: true,
        pinModes,
        pinDigital,
        pinPwm,
        pinVoltage,
        serialLines: res.stdout.length > 0 ? res.stdout : ['[MicroPython] Script executed (no stdout).'],
        loopIterations: 1,
        language: 'micropython',
        runtimeLabel: LANGUAGE_META.micropython.runtimeBadge,
      };
      this.mpLoopMs = 0;
      return this.snapshot();
    }

    // 3. JavaScript IoT Scripting -> Safe Zero-eval JS Subset Runtime
    this.cppRunner = null;
    const js = runSafeJsIotScript(source, this.boardType, this.readVoltageFn);
    const base = createInitialMcuState(this.boardType, 'javascript');
    if (!js.ok) {
      this.state = {
        ...base,
        running: false,
        compiled: false,
        compileError: js.error,
        compileErrorLine: js.errorLine,
        warnings: js.warnings,
        serialLines: js.stdout,
        runtimeLabel: LANGUAGE_META.javascript.runtimeBadge,
      };
      return this.snapshot();
    }

    this.state = {
      ...base,
      running: true,
      compiled: true,
      warnings: js.warnings,
      pinModes: js.pinModes,
      pinDigital: js.pinDigital,
      pinPwm: js.pinPwm,
      pinVoltage: js.pinVoltage,
      serialLines: js.stdout.length > 0 ? js.stdout : ['[JS IoT] Script executed (no console output).'],
      wifiStatus: js.wifiConnected ? { connected: true, ssid: 'Lab-IoT-WiFi', ip: '192.168.1.48', rssi: -52 } : { connected: false },
      mqttEvents: js.mqttEvents,
      loopIterations: 1,
      language: 'javascript',
      runtimeLabel: LANGUAGE_META.javascript.runtimeBadge,
    };
    return this.snapshot();
  }

  public tick(dtMs: number): McuRuntimeState {
    if (!this.state.running) return this.snapshot();

    if (this.cppRunner) {
      const next = this.cppRunner.tick(dtMs);
      this.state = {
        ...next,
        language: this.language,
        runtimeLabel: LANGUAGE_META[this.language].runtimeBadge,
      };
      return this.snapshot();
    }

    // MicroPython / JS advance elapsed timer cleanly without hammering stdout
    this.state.millisElapsed += dtMs;
    this.mpLoopMs += dtMs;
    if (this.language === 'micropython' && this.mpLoopMs >= 1000) {
      this.mpLoopMs = 0;
      const res = executeSafePythonRobotics(this.source, this.defaultSensors(), 'micropython');
      if (res.ok) {
        this.state.loopIterations += 1;
        const logicV = this.boardType === 'esp32_devkit' ? 3.3 : 5.0;
        for (const [k, v] of Object.entries(res.pinStates)) {
          const p = Number(k);
          this.state.pinDigital[p] = v ? 1 : 0;
          this.state.pinVoltage[p] = v ? logicV : 0;
        }
      }
    }
    return this.snapshot();
  }

  public stop(): McuRuntimeState {
    if (this.cppRunner) {
      const next = this.cppRunner.stop();
      this.state = { ...next, language: this.language, runtimeLabel: LANGUAGE_META[this.language].runtimeBadge };
      return this.snapshot();
    }
    this.state.running = false;
    return this.snapshot();
  }

  public reset(): McuRuntimeState {
    this.cppRunner = null;
    this.mpLoopMs = 0;
    this.state = createInitialMcuState(this.boardType, this.language);
    this.state.runtimeLabel = LANGUAGE_META[this.language].runtimeBadge;
    return this.snapshot();
  }

  public snapshot(): McuRuntimeState {
    return {
      ...this.state,
      warnings: [...(this.state.warnings ?? [])],
      pinModes: { ...this.state.pinModes },
      pinDigital: { ...this.state.pinDigital },
      pinPwm: { ...this.state.pinPwm },
      pinVoltage: { ...this.state.pinVoltage },
      servoAngles: { ...(this.state.servoAngles ?? {}) },
      serialLines: [...this.state.serialLines],
      wifiStatus: this.state.wifiStatus ? { ...this.state.wifiStatus } : undefined,
      mqttEvents: [...(this.state.mqttEvents ?? [])],
    };
  }
}
