/**
 * SAFE, DETERMINISTIC client-side Python & MicroPython-subset behavioural runtime.
 * Strictly avoids eval(), new Function(), and any arbitrary code execution.
 * Clearly scoped as an educational robotics simulator runtime (not CPython or real flashing).
 */

export type RobotCommandType = 'forward' | 'reverse' | 'left' | 'right' | 'stop' | 'set_motors' | 'sleep';

export interface RobotCommand {
  type: RobotCommandType;
  speed?: number; // 0..100
  leftSpeed?: number; // -100..100
  rightSpeed?: number; // -100..100
  durationMs?: number;
  line: number;
}

export interface LiveSensorInputs {
  distanceCm: number;
  temperatureC: number;
  humidityPct: number;
  lightLux: number;
  motionDetected: boolean;
  linePattern: [number, number, number, number, number]; // 1 = black line
  adcValue: number; // 0..4095
}

export interface PythonRunResult {
  ok: boolean;
  stdout: string[];
  errors: { line: number; kind: 'SyntaxError' | 'NameError' | 'RuntimeError' | 'ZeroDivisionError' | 'ValueError'; message: string }[];
  variables: Record<string, string | number | boolean | unknown[] | Record<string, unknown>>;
  trace: { line: number; code: string; note?: string }[];
  robotCommands: RobotCommand[];
  pinStates: Record<number, number>; // digital 0/1
  pwmDuty: Record<number, number>; // 0..1023
  ledState: boolean;
  runtimeLabel: string;
}

const MAX_STEPS = 400;

interface RuntimeArray extends Array<RuntimeVal> {}
interface RuntimeDict {
  [key: string]: RuntimeVal;
}
type RuntimeVal = number | string | boolean | RuntimeArray | RuntimeDict;

function formatVal(v: RuntimeVal): string {
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (Array.isArray(v)) return `[${v.map(formatVal).join(', ')}]`;
  if (v && typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function splitTopLevel(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inStr: string | null = null;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      cur += ch;
      if (ch === inStr && s[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === sep && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim().length > 0) out.push(cur.trim());
  return out;
}

function stripInlineComment(raw: string): string {
  let inStr: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      if (ch === inStr && raw[i - 1] !== '\\') inStr = null;
    } else if (ch === '"' || ch === "'") {
      inStr = ch;
    } else if (ch === '#') {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw.trimEnd();
}

export function executeSafePythonRobotics(
  source: string,
  sensors: LiveSensorInputs,
  mode: 'python' | 'micropython' = 'python'
): PythonRunResult {
  const stdout: string[] = [];
  const errors: PythonRunResult['errors'] = [];
  const vars: Record<string, RuntimeVal> = {};
  const trace: PythonRunResult['trace'] = [];
  const robotCommands: RobotCommand[] = [];
  const pinStates: Record<number, number> = {};
  const pwmDuty: Record<number, number> = {};
  const pinObjects: Record<string, number> = {};
  const pwmObjects: Record<string, number> = {};
  const functions: Record<string, { params: string[]; body: { indent: number; lineNo: number; text: string }[] }> = {};
  let ledState = false;
  let steps = 0;

  const rawLines = source.split('\n');
  const lines = rawLines.map((raw, idx) => {
    const withoutComment = stripInlineComment(raw);
    const trimmed = withoutComment.trim();
    const indent = withoutComment.length - withoutComment.trimStart().length;
    return { indent, lineNo: idx + 1, text: trimmed };
  });

  const evalExpr = (exprRaw: string, lineNo: number): RuntimeVal => {
    const expr = exprRaw.trim();
    if (!expr) return '';

    // String literal
    if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
      return expr.slice(1, -1);
    }
    // f-string support: f"Distance: {dist} cm"
    if ((expr.startsWith('f"') && expr.endsWith('"')) || (expr.startsWith("f'") && expr.endsWith("'"))) {
      return expr.slice(2, -1).replace(/\{([^}]+)\}/g, (_, inner) => formatVal(evalExpr(inner, lineNo)));
    }
    // Booleans / Numbers
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

    // List literal
    if (expr.startsWith('[') && expr.endsWith(']')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      return splitTopLevel(inner, ',').map((p) => evalExpr(p, lineNo));
    }

    // Dict literal
    if (expr.startsWith('{') && expr.endsWith('}')) {
      const inner = expr.slice(1, -1).trim();
      const obj: Record<string, RuntimeVal> = {};
      if (inner) {
        for (const pair of splitTopLevel(inner, ',')) {
          const kv = splitTopLevel(pair, ':');
          if (kv.length === 2) {
            obj[String(evalExpr(kv[0], lineNo))] = evalExpr(kv[1], lineNo);
          }
        }
      }
      return obj;
    }

    // Robot & sensor built-in calls
    if (expr === 'robot.read_distance()' || expr === 'read_distance()') return sensors.distanceCm;
    if (expr === 'robot.read_temp()' || expr === 'read_temp()') return sensors.temperatureC;
    if (expr === 'robot.read_humidity()' || expr === 'read_humidity()') return sensors.humidityPct;
    if (expr === 'robot.read_light()' || expr === 'read_light()') return sensors.lightLux;
    if (expr === 'robot.read_motion()' || expr === 'read_motion()') return sensors.motionDetected;
    if (expr === 'robot.read_line()' || expr === 'read_line()') return [...sensors.linePattern];

    // MicroPython Pin / PWM / ADC constructors
    const pinCall = /^Pin\((\d+)(?:\s*,\s*([A-Za-z0-9_.]+))?\)$/.exec(expr);
    if (pinCall) {
      const pNum = Number(pinCall[1]);
      if (pinStates[pNum] === undefined) pinStates[pNum] = 0;
      return `__PIN__:${pNum}`;
    }
    const pwmCall = /^PWM\((.+?)\)$/.exec(expr);
    if (pwmCall) {
      const pVal = String(evalExpr(pwmCall[1], lineNo));
      const pNum = pVal.startsWith('__PIN__:') ? Number(pVal.split(':')[1]) : Number(pinObjects[pwmCall[1].trim()] ?? 2);
      pwmDuty[pNum] = pwmDuty[pNum] ?? 0;
      return `__PWM__:${pNum}`;
    }
    const adcCall = /^ADC\((.+?)\)$/.exec(expr);
    if (adcCall) return `__ADC__:34`;
    const adcRead = /^([A-Za-z_]\w*)\.read\(\)$/.exec(expr);
    if (adcRead) return sensors.adcValue;
    const pinVal = /^([A-Za-z_]\w*)\.value\(\)$/.exec(expr);
    if (pinVal && pinObjects[pinVal[1]] !== undefined) {
      return pinStates[pinObjects[pinVal[1]]] ?? 0;
    }

    // Boolean or / and
    const orParts = splitByKeyword(expr, 'or');
    if (orParts.length > 1) return orParts.some((p) => Boolean(evalExpr(p, lineNo)));
    const andParts = splitByKeyword(expr, 'and');
    if (andParts.length > 1) return andParts.every((p) => Boolean(evalExpr(p, lineNo)));
    if (expr.startsWith('not ')) return !Boolean(evalExpr(expr.slice(4), lineNo));

    // Comparisons
    for (const op of ['==', '!=', '<=', '>=', '<', '>']) {
      const parts = splitTopLevelOp(expr, op);
      if (parts) {
        const l = evalExpr(parts[0], lineNo);
        const r = evalExpr(parts[1], lineNo);
        if (op === '==') return l === r;
        if (op === '!=') return l !== r;
        if (op === '<=') return Number(l) <= Number(r);
        if (op === '>=') return Number(l) >= Number(r);
        if (op === '<') return Number(l) < Number(r);
        if (op === '>') return Number(l) > Number(r);
      }
    }

    // Arithmetic + / -
    const addSplit = splitTopLevelAddSub(expr);
    if (addSplit) {
      const l = evalExpr(addSplit.left, lineNo);
      const r = evalExpr(addSplit.right, lineNo);
      if (addSplit.op === '+') {
        if (typeof l === 'string' || typeof r === 'string') return String(l) + String(r);
        return Number(l) + Number(r);
      }
      return Number(l) - Number(r);
    }

    // Arithmetic * /
    const mulSplit = splitTopLevelMulDiv(expr);
    if (mulSplit) {
      const l = Number(evalExpr(mulSplit.left, lineNo));
      const r = Number(evalExpr(mulSplit.right, lineNo));
      if (mulSplit.op === '*') return l * r;
      if (r === 0) {
        errors.push({ line: lineNo, kind: 'ZeroDivisionError', message: 'Division by zero.' });
        return 0;
      }
      return l / r;
    }

    // Parenthesized expression
    if (expr.startsWith('(') && expr.endsWith(')')) {
      return evalExpr(expr.slice(1, -1), lineNo);
    }

    // Common built-in functions
    const fnMatch = /^([A-Za-z_]\w*)\((.*)\)$/.exec(expr);
    if (fnMatch) {
      const fn = fnMatch[1];
      const args = fnMatch[2].trim() ? splitTopLevel(fnMatch[2], ',').map((a) => evalExpr(a, lineNo)) : [];
      if (fn === 'len') return Array.isArray(args[0]) ? args[0].length : String(args[0] ?? '').length;
      if (fn === 'abs') return Math.abs(Number(args[0] ?? 0));
      if (fn === 'min') return Math.min(...args.map(Number));
      if (fn === 'max') return Math.max(...args.map(Number));
      if (fn === 'round') return Number(Number(args[0] ?? 0).toFixed(Number(args[1] ?? 0)));
      if (fn === 'int') return Math.trunc(Number(args[0] ?? 0));
      if (fn === 'float') return Number(args[0] ?? 0);
      if (fn === 'str') return formatVal(args[0] ?? '');
      if (fn === 'sum' && Array.isArray(args[0])) return args[0].reduce((a: number, b) => a + Number(b), 0);
      if (functions[fn]) {
        const savedVars = { ...vars };
        functions[fn].params.forEach((p, idx) => {
          vars[p] = args[idx] ?? 0;
        });
        execBlock(functions[fn].body);
        const ret = vars['__return__'] ?? 0;
        for (const k of Object.keys(vars)) delete vars[k];
        Object.assign(vars, savedVars);
        return ret;
      }
    }

    // Indexing list[i] or dict["k"]
    const idxMatch = /^([A-Za-z_]\w*)\[(.+)\]$/.exec(expr);
    if (idxMatch && vars[idxMatch[1]] !== undefined) {
      const col = vars[idxMatch[1]];
      const key = evalExpr(idxMatch[2], lineNo);
      if (Array.isArray(col)) return col[Number(key)] ?? 0;
      if (col && typeof col === 'object') return (col as Record<string, RuntimeVal>)[String(key)] ?? '';
    }

    // Variable lookup
    if (expr in vars) return vars[expr];

    // Numeric constant fallthrough
    if (/^[A-Za-z_]\w*$/.test(expr)) {
      errors.push({ line: lineNo, kind: 'NameError', message: `Name '${expr}' is not defined.` });
      return 0;
    }

    errors.push({ line: lineNo, kind: 'SyntaxError', message: `Unsupported expression: ${expr}` });
    return 0;
  };

  const execBlock = (block: { indent: number; lineNo: number; text: string }[]) => {
    let i = 0;
    while (i < block.length && errors.length === 0) {
      const stmt = block[i];
      if (!stmt.text) {
        i++;
        continue;
      }
      if (++steps > MAX_STEPS) {
        errors.push({ line: stmt.lineNo, kind: 'RuntimeError', message: 'Execution stopped: maximum loop step limit (400) reached.' });
        return;
      }
      trace.push({ line: stmt.lineNo, code: stmt.text });

      // Skip imports cleanly (simulated stdlib)
      if (stmt.text.startsWith('import ') || stmt.text.startsWith('from ')) {
        i++;
        continue;
      }

      // pass
      if (stmt.text === 'pass') {
        i++;
        continue;
      }

      // return
      if (stmt.text.startsWith('return')) {
        vars['__return__'] = evalExpr(stmt.text.slice(6).trim(), stmt.lineNo);
        return;
      }

      // def function(...)
      if (stmt.text.startsWith('def ')) {
        const m = /^def\s+([A-Za-z_]\w*)\(([^)]*)\)\s*:$/.exec(stmt.text);
        if (!m) {
          errors.push({ line: stmt.lineNo, kind: 'SyntaxError', message: 'Invalid function definition syntax.' });
          return;
        }
        const params = m[2].trim() ? m[2].split(',').map((p) => p.trim()) : [];
        const body: typeof block = [];
        let j = i + 1;
        while (j < block.length && (block[j].indent > stmt.indent || !block[j].text)) {
          body.push(block[j]);
          j++;
        }
        functions[m[1]] = { params, body };
        i = j;
        continue;
      }

      // if / elif / else chain
      if (stmt.text.startsWith('if ') && stmt.text.endsWith(':')) {
        const branches: { cond: string | null; body: typeof block }[] = [];
        let j = i;
        while (j < block.length) {
          const cur = block[j];
          if (cur.indent !== stmt.indent) break;
          let cond: string | null = null;
          if (j === i && cur.text.startsWith('if ') && cur.text.endsWith(':')) {
            cond = cur.text.slice(3, -1).trim();
          } else if (cur.text.startsWith('elif ') && cur.text.endsWith(':')) {
            cond = cur.text.slice(5, -1).trim();
          } else if (cur.text === 'else:') {
            cond = null;
          } else {
            break;
          }
          const body: typeof block = [];
          let k = j + 1;
          while (k < block.length && (block[k].indent > stmt.indent || !block[k].text)) {
            body.push(block[k]);
            k++;
          }
          branches.push({ cond, body });
          j = k;
          if (cond === null) break;
        }
        for (const b of branches) {
          if (b.cond === null || Boolean(evalExpr(b.cond, stmt.lineNo))) {
            execBlock(b.body);
            break;
          }
        }
        i = j;
        continue;
      }

      // for x in range(...)
      if (stmt.text.startsWith('for ') && stmt.text.endsWith(':')) {
        const mRange = /^for\s+([A-Za-z_]\w*)\s+in\s+range\(([^)]+)\)\s*:$/.exec(stmt.text);
        const body: typeof block = [];
        let j = i + 1;
        while (j < block.length && (block[j].indent > stmt.indent || !block[j].text)) {
          body.push(block[j]);
          j++;
        }
        if (mRange) {
          const args = splitTopLevel(mRange[2], ',').map((a) => Number(evalExpr(a, stmt.lineNo)));
          const start = args.length >= 2 ? args[0] : 0;
          const stop = args.length >= 2 ? args[1] : args[0];
          const step = args.length >= 3 ? args[2] : 1;
          for (let v = start; step > 0 ? v < stop : v > stop; v += step) {
            vars[mRange[1]] = v;
            execBlock(body);
            if (errors.length > 0) break;
          }
        } else {
          errors.push({ line: stmt.lineNo, kind: 'SyntaxError', message: 'Use `for i in range(...)` in this simulator.' });
        }
        i = j;
        continue;
      }

      // while loop (safety capped)
      if (stmt.text.startsWith('while ') && stmt.text.endsWith(':')) {
        const cond = stmt.text.slice(6, -1).trim();
        const body: typeof block = [];
        let j = i + 1;
        while (j < block.length && (block[j].indent > stmt.indent || !block[j].text)) {
          body.push(block[j]);
          j++;
        }
        let iter = 0;
        while (Boolean(evalExpr(cond, stmt.lineNo)) && iter++ < 25 && errors.length === 0) {
          execBlock(body);
        }
        i = j;
        continue;
      }

      // try / except (simplified safe handler)
      if (stmt.text === 'try:') {
        const tryBody: typeof block = [];
        let j = i + 1;
        while (j < block.length && (block[j].indent > stmt.indent || !block[j].text)) {
          tryBody.push(block[j]);
          j++;
        }
        let exceptBody: typeof block = [];
        if (j < block.length && block[j].indent === stmt.indent && block[j].text.startsWith('except')) {
          let k = j + 1;
          while (k < block.length && (block[k].indent > stmt.indent || !block[k].text)) {
            exceptBody.push(block[k]);
            k++;
          }
          j = k;
        }
        const errBefore = errors.length;
        execBlock(tryBody);
        if (errors.length > errBefore) {
          errors.splice(errBefore);
          execBlock(exceptBody);
        }
        i = j;
        continue;
      }

      // print(...)
      const printM = /^print\((.*)\)$/.exec(stmt.text);
      if (printM) {
        const parts = printM[1].trim() ? splitTopLevel(printM[1], ',').map((p) => formatVal(evalExpr(p, stmt.lineNo))) : [];
        stdout.push(parts.join(' '));
        i++;
        continue;
      }

      // Robot control calls
      const robotCall = /^(?:robot\.)?(forward|reverse|backward|left|right|stop|set_motors|set_led)\((.*)\)$/.exec(stmt.text);
      if (robotCall) {
        const cmd = robotCall[1];
        const args = robotCall[2].trim() ? splitTopLevel(robotCall[2], ',').map((a) => evalExpr(a, stmt.lineNo)) : [];
        if (cmd === 'forward') {
          robotCommands.push({ type: 'forward', speed: Number(args[0] ?? 65), durationMs: Number(args[1] ?? 1000), line: stmt.lineNo });
        } else if (cmd === 'reverse' || cmd === 'backward') {
          robotCommands.push({ type: 'reverse', speed: Number(args[0] ?? 60), durationMs: Number(args[1] ?? 800), line: stmt.lineNo });
        } else if (cmd === 'left') {
          robotCommands.push({ type: 'left', speed: Number(args[0] ?? 55), durationMs: Number(args[1] ?? 600), line: stmt.lineNo });
        } else if (cmd === 'right') {
          robotCommands.push({ type: 'right', speed: Number(args[0] ?? 55), durationMs: Number(args[1] ?? 600), line: stmt.lineNo });
        } else if (cmd === 'stop') {
          robotCommands.push({ type: 'stop', speed: 0, durationMs: 0, line: stmt.lineNo });
        } else if (cmd === 'set_motors') {
          robotCommands.push({
            type: 'set_motors',
            leftSpeed: Math.max(-100, Math.min(100, Number(args[0] ?? 0))),
            rightSpeed: Math.max(-100, Math.min(100, Number(args[1] ?? 0))),
            durationMs: Number(args[2] ?? 600),
            line: stmt.lineNo,
          });
        } else if (cmd === 'set_led') {
          ledState = Boolean(args[0]);
        }
        i++;
        continue;
      }

      // MicroPython Pin/PWM methods
      const pinSet = /^([A-Za-z_]\w*)\.(value|on|off|duty)\((.*)\)$/.exec(stmt.text);
      if (pinSet) {
        const objName = pinSet[1];
        const method = pinSet[2];
        const pinNum = pinObjects[objName] ?? pwmObjects[objName] ?? 2;
        if (method === 'on') {
          pinStates[pinNum] = 1;
          ledState = true;
        } else if (method === 'off') {
          pinStates[pinNum] = 0;
          ledState = false;
        } else if (method === 'value') {
          const v = Number(evalExpr(pinSet[3], stmt.lineNo)) ? 1 : 0;
          pinStates[pinNum] = v;
          ledState = v === 1;
        } else if (method === 'duty') {
          const d = Math.max(0, Math.min(1023, Number(evalExpr(pinSet[3], stmt.lineNo))));
          pwmDuty[pinNum] = d;
          ledState = d > 40;
        }
        i++;
        continue;
      }

      // sleep / time.sleep_ms
      const sleepM = /^(?:time\.)?(sleep|sleep_ms)\((.+)\)$/.exec(stmt.text);
      if (sleepM) {
        const val = Number(evalExpr(sleepM[2], stmt.lineNo));
        robotCommands.push({ type: 'sleep', durationMs: sleepM[1] === 'sleep_ms' ? val : val * 1000, line: stmt.lineNo });
        i++;
        continue;
      }

      // Compound assignment (+=, -=)
      const compM = /^([A-Za-z_]\w*)\s*(\+=|-=)\s*(.+)$/.exec(stmt.text);
      if (compM) {
        const cur = Number(vars[compM[1]] ?? 0);
        const rhs = Number(evalExpr(compM[3], stmt.lineNo));
        vars[compM[1]] = compM[2] === '+=' ? cur + rhs : cur - rhs;
        i++;
        continue;
      }

      // Assignment (=)
      const assignM = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(stmt.text);
      if (assignM) {
        const name = assignM[1];
        const val = evalExpr(assignM[2], stmt.lineNo);
        if (typeof val === 'string' && val.startsWith('__PIN__:')) {
          pinObjects[name] = Number(val.split(':')[1]);
          vars[name] = `Pin(${pinObjects[name]})`;
        } else if (typeof val === 'string' && val.startsWith('__PWM__:')) {
          pwmObjects[name] = Number(val.split(':')[1]);
          vars[name] = `PWM(Pin(${pwmObjects[name]}))`;
        } else if (typeof val === 'string' && val.startsWith('__ADC__:')) {
          vars[name] = 'ADC(Pin(34))';
        } else {
          vars[name] = val;
        }
        i++;
        continue;
      }

      // Standalone user function call
      const callM = /^([A-Za-z_]\w*)\((.*)\)$/.exec(stmt.text);
      if (callM && functions[callM[1]]) {
        evalExpr(stmt.text, stmt.lineNo);
        i++;
        continue;
      }

      errors.push({ line: stmt.lineNo, kind: 'SyntaxError', message: `Unsupported or invalid statement: "${stmt.text}"` });
      i++;
    }
  };

  execBlock(lines);

  return {
    ok: errors.length === 0,
    stdout,
    errors,
    variables: vars,
    trace,
    robotCommands,
    pinStates,
    pwmDuty,
    ledState,
    runtimeLabel:
      mode === 'micropython'
        ? 'Simulated ESP32 MicroPython Runtime (safe client-side subset)'
        : 'Simulated Robotics Python Runtime (safe client-side subset)',
  };
}

function splitByKeyword(expr: string, kw: 'and' | 'or'): string[] {
  const token = ` ${kw} `;
  const out: string[] = [];
  let depth = 0;
  let inStr: string | null = null;
  let last = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (inStr) {
      if (ch === inStr && expr[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && expr.slice(i, i + token.length) === token) {
      out.push(expr.slice(last, i).trim());
      last = i + token.length;
      i += token.length - 1;
    }
  }
  out.push(expr.slice(last).trim());
  return out;
}

function splitTopLevelOp(expr: string, op: string): [string, string] | null {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = 0; i <= expr.length - op.length; i++) {
    const ch = expr[i];
    if (inStr) {
      if (ch === inStr && expr[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && expr.slice(i, i + op.length) === op) {
      // Avoid matching '=' inside '==', '!=', '<=', '>='
      if ((op === '<' || op === '>') && expr[i + 1] === '=') continue;
      return [expr.slice(0, i).trim(), expr.slice(i + op.length).trim()];
    }
  }
  return null;
}

function splitTopLevelAddSub(expr: string): { left: string; right: string; op: '+' | '-' } | null {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = expr.length - 1; i > 0; i--) {
    const ch = expr[i];
    if (inStr) {
      if (ch === inStr && expr[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === ')' || ch === ']') depth++;
    else if (ch === '(' || ch === '[') depth--;
    else if (depth === 0 && (ch === '+' || ch === '-')) {
      const prev = expr.slice(0, i).trim();
      if (!prev || /[+\-*/(<>=,]$/.test(prev)) continue;
      return { left: prev, right: expr.slice(i + 1).trim(), op: ch };
    }
  }
  return null;
}

function splitTopLevelMulDiv(expr: string): { left: string; right: string; op: '*' | '/' } | null {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = expr.length - 1; i > 0; i--) {
    const ch = expr[i];
    if (inStr) {
      if (ch === inStr && expr[i - 1] !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === ')' || ch === ']') depth++;
    else if (ch === '(' || ch === '[') depth--;
    else if (depth === 0 && (ch === '*' || ch === '/')) {
      return { left: expr.slice(0, i).trim(), right: expr.slice(i + 1).trim(), op: ch };
    }
  }
  return null;
}
