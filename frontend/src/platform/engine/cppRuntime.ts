import type { FirmwareLanguage, McuRuntimeState, SimulatedMqttEvent } from '../types/platform';

/**
 * CareerPluse Safe Zero-eval() Arduino / Embedded C++ / ESP32 Firmware Runtime.
 *
 * Clearly scoped as an educational in-browser firmware simulation layer (NOT native
 * avr-gcc/xtensa binary flashing). Strictly avoids eval() and new Function().
 *
 * Supported C++ / Arduino / ESP32 subset:
 *   - #include (standard + WiFi/PubSubClient/Servo/DHT/Wire/SPI recognized)
 *   - #define constants
 *   - Types: const char*, char[], int, long, unsigned long, short, byte,
 *     uint8_t/16_t/32_t, int32_t, size_t, float, double, bool, boolean, String,
 *     static, volatile, constexpr, Servo, WiFiClient, PubSubClient
 *   - Full line-accurate tokenizer, recursive-descent parser & cooperative AST interpreter
 *   - Real cooperative delay(ms) inside loop() so HIGH -> delay(1000) -> LOW -> delay(1000)
 *     actually blinks virtual LEDs in real time!
 *   - User-defined functions, if/else if/else, for, while, do..while, switch/case, arrays
 *   - pinMode, digitalWrite, digitalRead, analogRead, analogWrite, tone, noTone
 *   - Serial.begin, Serial.print, Serial.println, Serial.printf, Serial.available, Serial.read
 *   - Servo (attach, write, read)
 *   - WiFi (begin, status, localIP, RSSI, disconnect) & PubSubClient/MQTT (setServer, connect,
 *     connected, publish, subscribe, loop, disconnect)
 *   - Automatic extraction of Serial MQTT frames ("MQTT CONNECT ...", "PUB <topic> [QoS1] {...}")
 *     into state.mqttEvents for live broker console visibility.
 */

export interface CompileResult {
  ok: boolean;
  error: string | null;
  errorLine: number | null;
  warnings: { line: number; message: string }[];
  executable: CompiledProgram | null;
}

export interface CompiledProgram {
  raw: string;
  defines: Record<string, RuntimeValue>;
  globals: Stmt[];
  functions: Record<string, FuncDecl>;
  warnings: { line: number; message: string }[];
}

type RuntimeValue = number | string | boolean | null | RuntimeValue[] | RuntimeObject;

interface RuntimeObject {
  __type: 'servo' | 'wifi_client' | 'mqtt_client';
  pin?: number;
  angle?: number;
  broker?: string;
  port?: number;
  clientId?: string;
  connected?: boolean;
  subscriptions?: string[];
}

class RuntimeDiagnosticError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

class DelaySignal {
  ms: number;
  constructor(ms: number) {
    this.ms = ms;
  }
}

class ReturnSignal {
  value: RuntimeValue;
  constructor(value: RuntimeValue) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

// ── Tokenizer ────────────────────────────────────────────────────────────────

type TokKind = 'ident' | 'number' | 'string' | 'char' | 'op' | 'punct' | 'eof';

interface Token {
  kind: TokKind;
  value: string;
  line: number;
}

const KNOWN_LIBRARIES = new Set([
  'Arduino.h',
  'WiFi.h',
  'ESP8266WiFi.h',
  'PubSubClient.h',
  'Servo.h',
  'Wire.h',
  'SPI.h',
  'DHT.h',
  'ArduinoJson.h',
  'HTTPClient.h',
  'WebSocketsClient.h',
  'BLEDevice.h',
  'stdint.h',
  'stdio.h',
  'stdlib.h',
  'string.h',
  'math.h',
]);

const TYPE_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'short',
  'byte',
  'word',
  'char',
  'float',
  'double',
  'bool',
  'boolean',
  'String',
  'unsigned',
  'signed',
  'uint8_t',
  'uint16_t',
  'uint32_t',
  'int8_t',
  'int16_t',
  'int32_t',
  'size_t',
  'auto',
  'Servo',
  'WiFiClient',
  'PubSubClient',
  'DHT',
]);

const QUALIFIERS = new Set(['const', 'constexpr', 'static', 'volatile', 'extern', 'inline', 'PROGMEM']);

const MULTI_CHAR_OPS = ['<<=', '>>=', '===', '!==', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->', '::'];

function preprocess(source: string): {
  cleaned: string;
  defines: Record<string, string>;
  warnings: { line: number; message: string }[];
} {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const defines: Record<string, string> = {};
  const warnings: { line: number; message: string }[] = [];
  const outLines: string[] = [];
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    let raw = lines[i];

    // Strip block comments preserving newlines
    let processed = '';
    let inStr: string | null = null;
    for (let j = 0; j < raw.length; j++) {
      const ch = raw[j];
      const next = raw[j + 1];
      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false;
          j++;
        }
        continue;
      }
      if (inStr) {
        processed += ch;
        if (ch === '\\' && j + 1 < raw.length) {
          processed += raw[j + 1];
          j++;
        } else if (ch === inStr) {
          inStr = null;
        }
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        j++;
        continue;
      }
      if (ch === '/' && next === '/') {
        break;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
      }
      processed += ch;
    }

    const trimmed = processed.trim();
    if (trimmed.startsWith('#include')) {
      const m = /#include\s*[<"]([^>"]+)[>"]/.exec(trimmed);
      if (m && !KNOWN_LIBRARIES.has(m[1])) {
        warnings.push({
          line: lineNo,
          message: `Library <${m[1]}> is not emulated in the browser runtime; calls to it may be ignored or fail.`,
        });
      }
      outLines.push('');
      continue;
    }
    if (trimmed.startsWith('#define')) {
      const m = /^#define\s+(\w+)\s+(.+)$/.exec(trimmed);
      if (m) defines[m[1]] = m[2].trim();
      outLines.push('');
      continue;
    }
    if (trimmed.startsWith('#')) {
      outLines.push('');
      continue;
    }
    outLines.push(processed);
  }

  return { cleaned: outLines.join('\n'), defines, warnings };
}

function decodeEscape(ch: string): string {
  if (ch === 'n') return '\n';
  if (ch === 't') return '\t';
  if (ch === 'r') return '\r';
  if (ch === '\\') return '\\';
  if (ch === '"') return '"';
  if (ch === "'") return "'";
  if (ch === '0') return '\0';
  return ch;
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let line = 1;
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"') {
      const startLine = line;
      let val = '';
      i++;
      let closed = false;
      while (i < src.length) {
        if (src[i] === '\n') {
          break;
        }
        if (src[i] === '\\' && i + 1 < src.length) {
          val += decodeEscape(src[i + 1]);
          i += 2;
          continue;
        }
        if (src[i] === '"') {
          closed = true;
          i++;
          break;
        }
        val += src[i++];
      }
      if (!closed) {
        throw new RuntimeDiagnosticError('Unterminated string literal (missing closing ")', startLine);
      }
      tokens.push({ kind: 'string', value: val, line: startLine });
      continue;
    }
    if (ch === "'") {
      const startLine = line;
      let val = '';
      i++;
      while (i < src.length && src[i] !== "'" && src[i] !== '\n') {
        if (src[i] === '\\' && i + 1 < src.length) {
          val += decodeEscape(src[i + 1]);
          i += 2;
        } else {
          val += src[i++];
        }
      }
      if (src[i] !== "'") {
        throw new RuntimeDiagnosticError("Unterminated character literal (missing closing ')", startLine);
      }
      i++;
      tokens.push({ kind: 'char', value: val, line: startLine });
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const startLine = line;
      let raw = '';
      if (ch === '0' && (src[i + 1] === 'x' || src[i + 1] === 'X')) {
        raw = src.slice(i, i + 2);
        i += 2;
        while (i < src.length && /[0-9a-fA-F]/.test(src[i])) raw += src[i++];
      } else if (ch === '0' && (src[i + 1] === 'b' || src[i + 1] === 'B')) {
        raw = src.slice(i, i + 2);
        i += 2;
        while (i < src.length && /[01]/.test(src[i])) raw += src[i++];
      } else {
        while (i < src.length && /[0-9.]/.test(src[i])) raw += src[i++];
        if ((src[i] === 'e' || src[i] === 'E') && /[0-9+-]/.test(src[i + 1] ?? '')) {
          raw += src[i++];
          if (src[i] === '+' || src[i] === '-') raw += src[i++];
          while (i < src.length && /[0-9]/.test(src[i])) raw += src[i++];
        }
      }
      // Consume C++ numeric suffixes like f, F, u, U, l, L, UL
      while (i < src.length && /[fFuUlL]/.test(src[i])) i++;
      tokens.push({ kind: 'number', value: raw, line: startLine });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      const startLine = line;
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
      tokens.push({ kind: 'ident', value: id, line: startLine });
      continue;
    }

    let matchedOp = '';
    for (const op of MULTI_CHAR_OPS) {
      if (src.startsWith(op, i)) {
        matchedOp = op;
        break;
      }
    }
    if (matchedOp) {
      tokens.push({ kind: 'op', value: matchedOp, line });
      i += matchedOp.length;
      continue;
    }

    if ('+-*/%=<>!&|^~?:'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch, line });
      i++;
      continue;
    }

    if ('(){}[],;.'.includes(ch)) {
      tokens.push({ kind: 'punct', value: ch, line });
      i++;
      continue;
    }

    throw new RuntimeDiagnosticError(`Unexpected character '${ch}'`, line);
  }

  tokens.push({ kind: 'eof', value: '', line });
  return tokens;
}

// ── AST Types ────────────────────────────────────────────────────────────────

type Expr =
  | { kind: 'lit'; value: RuntimeValue; line: number }
  | { kind: 'ident'; name: string; line: number }
  | { kind: 'array'; items: Expr[]; line: number }
  | { kind: 'member'; obj: Expr; prop: string; line: number }
  | { kind: 'index'; obj: Expr; idx: Expr; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'unary'; op: string; arg: Expr; prefix: boolean; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'assign'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'ternary'; cond: Expr; thenExpr: Expr; elseExpr: Expr; line: number }
  | { kind: 'cast'; targetType: string; arg: Expr; line: number };

interface FuncParam {
  typeName: string;
  name: string;
}

interface FuncDecl {
  name: string;
  returnType: string;
  params: FuncParam[];
  body: Stmt[];
  line: number;
}

type Stmt =
  | { kind: 'empty'; line: number }
  | { kind: 'var'; name: string; typeName: string; isConst: boolean; init: Expr | null; arraySize?: Expr | null; ctorArgs?: Expr[]; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'block'; body: Stmt[]; line: number }
  | { kind: 'if'; cond: Expr; thenBranch: Stmt; elseBranch: Stmt | null; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt; line: number }
  | { kind: 'do_while'; body: Stmt; cond: Expr; line: number }
  | { kind: 'for'; init: Stmt | null; cond: Expr | null; update: Expr | null; body: Stmt; line: number }
  | { kind: 'switch'; disc: Expr; cases: { value: Expr | null; body: Stmt[]; line: number }[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number };

// ── Recursive Descent Parser ─────────────────────────────────────────────────

class CppParser {
  private tokens: Token[];
  private pos = 0;
  public functions: Record<string, FuncDecl> = {};
  public globals: Stmt[] = [];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] ?? this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    const t = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  private match(kind: TokKind, value?: string): Token | null {
    const t = this.peek();
    if (t.kind === kind && (value === undefined || t.value === value)) {
      return this.advance();
    }
    return null;
  }

  private expect(kind: TokKind, value?: string, hint?: string): Token {
    const t = this.peek();
    if (t.kind === kind && (value === undefined || t.value === value)) {
      return this.advance();
    }
    const got = t.kind === 'eof' ? 'end of file' : `'${t.value}'`;
    const want = value ? `'${value}'` : kind;
    throw new RuntimeDiagnosticError(hint ?? `Expected ${want} but found ${got}`, t.line);
  }

  private isTypeStart(idx = 0): boolean {
    const t = this.peek(idx);
    if (t.kind !== 'ident') return false;
    if (QUALIFIERS.has(t.value)) return true;
    if (TYPE_KEYWORDS.has(t.value)) return true;
    return false;
  }

  private parseTypeHeader(): { isConst: boolean; typeName: string; line: number } {
    const startLine = this.peek().line;
    let isConst = false;
    const parts: string[] = [];

    while (this.peek().kind === 'ident') {
      const v = this.peek().value;
      if (QUALIFIERS.has(v)) {
        if (v === 'const' || v === 'constexpr') isConst = true;
        this.advance();
        continue;
      }
      if (TYPE_KEYWORDS.has(v)) {
        parts.push(v);
        this.advance();
        continue;
      }
      break;
    }

    // Handle pointer (*) and reference (&) modifiers plus post-pointer qualifiers e.g. const char* const, int * volatile
    while (
      (this.peek().kind === 'op' && (this.peek().value === '*' || this.peek().value === '&')) ||
      (this.peek().kind === 'ident' && QUALIFIERS.has(this.peek().value))
    ) {
      const tok = this.advance();
      if (tok.kind === 'ident' && (tok.value === 'const' || tok.value === 'constexpr')) {
        isConst = true;
      } else if (tok.kind === 'op') {
        parts.push(tok.value);
      }
    }

    if (parts.length === 0) {
      parts.push('var');
    }

    return { isConst, typeName: parts.join(' '), line: startLine };
  }

  private looksLikeFuncDecl(): boolean {
    let idx = 0;
    while (this.peek(idx).kind === 'ident' && (QUALIFIERS.has(this.peek(idx).value) || TYPE_KEYWORDS.has(this.peek(idx).value))) {
      idx++;
    }
    if (idx === 0) return false;
    while (
      (this.peek(idx).kind === 'op' && (this.peek(idx).value === '*' || this.peek(idx).value === '&')) ||
      (this.peek(idx).kind === 'ident' && QUALIFIERS.has(this.peek(idx).value))
    ) idx++;
    if (this.peek(idx).kind !== 'ident') return false;
    if (this.peek(idx + 1).kind !== 'punct' || this.peek(idx + 1).value !== '(') return false;
    // Scan past matching ')' to check if followed by '{' or ';' (prototype vs object constructor)
    let depth = 0;
    let scan = idx + 1;
    while (scan < this.tokens.length && this.tokens[scan].kind !== 'eof') {
      const tok = this.tokens[scan];
      if (tok.kind === 'punct' && tok.value === '(') depth++;
      else if (tok.kind === 'punct' && tok.value === ')') {
        depth--;
        if (depth === 0) {
          const after = this.tokens[scan + 1];
          if (!after || after.kind !== 'punct') return false;
          if (after.value === '{') return true;
          if (after.value === ';') {
            // Distinguish constructor calls like `PubSubClient client(espClient);` from prototypes `int foo(int x);`
            const headType = this.peek(0).value;
            const CONSTRUCTOR_TYPES = new Set(['PubSubClient', 'WiFiClient', 'Servo', 'DHT', 'LiquidCrystal', 'SoftwareSerial']);
            if (CONSTRUCTOR_TYPES.has(headType)) return false;
            const firstArg = this.tokens[idx + 2];
            if (firstArg && (firstArg.kind === 'number' || firstArg.kind === 'string')) return false;
            return true;
          }
          return false;
        }
      }
      scan++;
    }
    return false;
  }

  public parseProgram(): void {
    while (this.peek().kind !== 'eof') {
      if (this.match('punct', ';')) continue;
      if (this.looksLikeFuncDecl()) {
        const fn = this.parseFuncDecl();
        if (fn) this.functions[fn.name] = fn;
      } else if (this.isTypeStart()) {
        const decls = this.parseVarDecls(true);
        this.globals.push(...decls);
      } else {
        const t = this.peek();
        throw new RuntimeDiagnosticError(
          `Unexpected token '${t.value}' at top level. Wrap executable statements inside setup() or loop().`,
          t.line
        );
      }
    }
  }

  private parseFuncDecl(): FuncDecl | null {
    const header = this.parseTypeHeader();
    const nameTok = this.expect('ident', undefined, 'Expected function name');
    this.expect('punct', '(');
    const params: FuncParam[] = [];
    if (!this.match('punct', ')')) {
      do {
        if (this.peek().kind === 'ident' && this.peek().value === 'void' && this.peek(1).value === ')') {
          this.advance();
          break;
        }
        const pt = this.parseTypeHeader();
        const pn = this.match('ident');
        if (this.match('punct', '[')) {
          while (!this.match('punct', ']') && this.peek().kind !== 'eof') this.advance();
        }
        params.push({ typeName: pt.typeName, name: pn?.value ?? '' });
      } while (this.match('punct', ','));
      this.expect('punct', ')');
    }
    // Ignore forward declaration prototypes ending with ';'
    if (this.match('punct', ';')) {
      return null;
    }
    const body = this.parseBlock();
    return {
      name: nameTok.value,
      returnType: header.typeName,
      params,
      body,
      line: header.line,
    };
  }

  private parseBlock(): Stmt[] {
    this.expect('punct', '{', "Expected '{' to open code block");
    const stmts: Stmt[] = [];
    while (this.peek().kind !== 'eof' && !(this.peek().kind === 'punct' && this.peek().value === '}')) {
      stmts.push(this.parseStmt());
    }
    this.expect('punct', '}', "Missing closing '}'");
    return stmts;
  }

  private parseVarDecls(expectSemi: boolean): Stmt[] {
    const header = this.parseTypeHeader();
    const out: Stmt[] = [];

    do {
      // Allow leading * or & before name (e.g. char *a, *b)
      while (this.peek().kind === 'op' && (this.peek().value === '*' || this.peek().value === '&')) this.advance();
      const nameTok = this.expect('ident', undefined, `Expected variable name after '${header.typeName}'`);
      let arraySize: Expr | null = null;
      if (this.match('punct', '[')) {
        if (!(this.peek().kind === 'punct' && this.peek().value === ']')) {
          arraySize = this.parseExpr();
        }
        this.expect('punct', ']');
      }
      // Allow trailing storage qualifiers like PROGMEM after array brackets: const char msg[] PROGMEM = "hi";
      while (this.peek().kind === 'ident' && QUALIFIERS.has(this.peek().value)) {
        this.advance();
      }
      let init: Expr | null = null;
      let ctorArgs: Expr[] | undefined;
      if (this.match('op', '=')) {
        if (this.peek().kind === 'punct' && this.peek().value === '{') {
          init = this.parseBraceArray();
        } else {
          init = this.parseExpr();
        }
      } else if (this.match('punct', '(')) {
        // Object constructor syntax e.g. PubSubClient client(espClient);
        ctorArgs = [];
        if (!this.match('punct', ')')) {
          do {
            ctorArgs.push(this.parseExpr());
          } while (this.match('punct', ','));
          this.expect('punct', ')');
        }
      }
      out.push({
        kind: 'var',
        name: nameTok.value,
        typeName: header.typeName,
        isConst: header.isConst,
        init,
        arraySize,
        ctorArgs,
        line: header.line,
      });
    } while (this.match('punct', ','));

    if (expectSemi) {
      this.expect('punct', ';', `Missing semicolon ';' after declaration of '${out[out.length - 1]?.kind === 'var' ? (out[out.length - 1] as { name: string }).name : 'variable'}'`);
    }
    return out;
  }

  private parseBraceArray(): Expr {
    const start = this.expect('punct', '{');
    const items: Expr[] = [];
    if (!this.match('punct', '}')) {
      do {
        if (this.peek().kind === 'punct' && this.peek().value === '}') break;
        items.push(this.parseExpr());
      } while (this.match('punct', ','));
      this.expect('punct', '}');
    }
    return { kind: 'array', items, line: start.line };
  }

  private parseStmt(): Stmt {
    const t = this.peek();
    if (this.match('punct', ';')) return { kind: 'empty', line: t.line };
    if (t.kind === 'punct' && t.value === '{') {
      return { kind: 'block', body: this.parseBlock(), line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'if') {
      this.advance();
      this.expect('punct', '(');
      const cond = this.parseExpr();
      this.expect('punct', ')');
      const thenBranch = this.parseStmt();
      let elseBranch: Stmt | null = null;
      if (this.peek().kind === 'ident' && this.peek().value === 'else') {
        this.advance();
        elseBranch = this.parseStmt();
      }
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'while') {
      this.advance();
      this.expect('punct', '(');
      const cond = this.parseExpr();
      this.expect('punct', ')');
      const body = this.parseStmt();
      return { kind: 'while', cond, body, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'do') {
      this.advance();
      const body = this.parseStmt();
      this.expect('ident', 'while', "Expected 'while' after do-block");
      this.expect('punct', '(');
      const cond = this.parseExpr();
      this.expect('punct', ')');
      this.expect('punct', ';', "Missing ';' after do-while condition");
      return { kind: 'do_while', body, cond, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'for') {
      this.advance();
      this.expect('punct', '(');
      let init: Stmt | null = null;
      if (!this.match('punct', ';')) {
        if (this.isTypeStart()) {
          const decls = this.parseVarDecls(true);
          init = decls.length === 1 ? decls[0] : { kind: 'block', body: decls, line: t.line };
        } else {
          init = { kind: 'expr', expr: this.parseExpr(), line: this.peek().line };
          this.expect('punct', ';');
        }
      }
      let cond: Expr | null = null;
      if (!this.match('punct', ';')) {
        cond = this.parseExpr();
        this.expect('punct', ';');
      }
      let update: Expr | null = null;
      if (!this.match('punct', ')')) {
        update = this.parseExpr();
        this.expect('punct', ')');
      }
      const body = this.parseStmt();
      return { kind: 'for', init, cond, update, body, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'switch') {
      this.advance();
      this.expect('punct', '(');
      const disc = this.parseExpr();
      this.expect('punct', ')');
      this.expect('punct', '{');
      const cases: { value: Expr | null; body: Stmt[]; line: number }[] = [];
      while (this.peek().kind !== 'eof' && !(this.peek().kind === 'punct' && this.peek().value === '}')) {
        if (this.peek().kind === 'ident' && this.peek().value === 'case') {
          const ct = this.advance();
          const val = this.parseExpr();
          this.expect('op', ':');
          const body: Stmt[] = [];
          while (
            this.peek().kind !== 'eof' &&
            !(this.peek().kind === 'punct' && this.peek().value === '}') &&
            !(this.peek().kind === 'ident' && (this.peek().value === 'case' || this.peek().value === 'default'))
          ) {
            body.push(this.parseStmt());
          }
          cases.push({ value: val, body, line: ct.line });
        } else if (this.peek().kind === 'ident' && this.peek().value === 'default') {
          const dt = this.advance();
          this.expect('op', ':');
          const body: Stmt[] = [];
          while (
            this.peek().kind !== 'eof' &&
            !(this.peek().kind === 'punct' && this.peek().value === '}') &&
            !(this.peek().kind === 'ident' && (this.peek().value === 'case' || this.peek().value === 'default'))
          ) {
            body.push(this.parseStmt());
          }
          cases.push({ value: null, body, line: dt.line });
        } else {
          throw new RuntimeDiagnosticError("Expected 'case' or 'default' inside switch block", this.peek().line);
        }
      }
      this.expect('punct', '}');
      return { kind: 'switch', disc, cases, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'return') {
      this.advance();
      let value: Expr | null = null;
      if (!this.match('punct', ';')) {
        value = this.parseExpr();
        this.expect('punct', ';', "Missing ';' after return statement");
      }
      return { kind: 'return', value, line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'break') {
      this.advance();
      this.expect('punct', ';', "Missing ';' after break");
      return { kind: 'break', line: t.line };
    }
    if (t.kind === 'ident' && t.value === 'continue') {
      this.advance();
      this.expect('punct', ';', "Missing ';' after continue");
      return { kind: 'continue', line: t.line };
    }
    if (this.isTypeStart()) {
      const decls = this.parseVarDecls(true);
      return decls.length === 1 ? decls[0] : { kind: 'block', body: decls, line: t.line };
    }
    const expr = this.parseExpr();
    this.expect('punct', ';', `Missing semicolon ';' on line ${expr.line}`);
    return { kind: 'expr', expr, line: expr.line };
  }

  private parseExpr(): Expr {
    return this.parseAssign();
  }

  private parseAssign(): Expr {
    const left = this.parseTernary();
    const t = this.peek();
    if (t.kind === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(t.value)) {
      this.advance();
      const right = this.parseAssign();
      return { kind: 'assign', op: t.value, left, right, line: t.line };
    }
    return left;
  }

  private parseTernary(): Expr {
    const cond = this.parseLogicalOr();
    if (this.match('op', '?')) {
      const thenExpr = this.parseExpr();
      this.expect('op', ':');
      const elseExpr = this.parseTernary();
      return { kind: 'ternary', cond, thenExpr, elseExpr, line: cond.line };
    }
    return cond;
  }

  private parseBinary(next: () => Expr, ops: string[]): Expr {
    let left = next();
    while (this.peek().kind === 'op' && ops.includes(this.peek().value)) {
      const op = this.advance().value;
      const right = next();
      left = { kind: 'binary', op, left, right, line: left.line };
    }
    return left;
  }

  private parseLogicalOr(): Expr { return this.parseBinary(() => this.parseLogicalAnd(), ['||']); }
  private parseLogicalAnd(): Expr { return this.parseBinary(() => this.parseBitOr(), ['&&']); }
  private parseBitOr(): Expr { return this.parseBinary(() => this.parseBitXor(), ['|']); }
  private parseBitXor(): Expr { return this.parseBinary(() => this.parseBitAnd(), ['^']); }
  private parseBitAnd(): Expr { return this.parseBinary(() => this.parseEquality(), ['&']); }
  private parseEquality(): Expr { return this.parseBinary(() => this.parseRel(), ['==', '!=']); }
  private parseRel(): Expr { return this.parseBinary(() => this.parseShift(), ['<', '<=', '>', '>=']); }
  private parseShift(): Expr { return this.parseBinary(() => this.parseAdd(), ['<<', '>>']); }
  private parseAdd(): Expr { return this.parseBinary(() => this.parseMul(), ['+', '-']); }
  private parseMul(): Expr { return this.parseBinary(() => this.parseUnary(), ['*', '/', '%']); }

  private parseUnary(): Expr {
    const t = this.peek();
    // C-style cast e.g. (float)raw
    if (t.kind === 'punct' && t.value === '(' && this.peek(1).kind === 'ident' && TYPE_KEYWORDS.has(this.peek(1).value) && this.peek(2).value === ')') {
      this.advance();
      const targetType = this.advance().value;
      this.advance();
      return { kind: 'cast', targetType, arg: this.parseUnary(), line: t.line };
    }
    if (t.kind === 'op' && ['!', '-', '+', '~', '++', '--', '*'].includes(t.value)) {
      this.advance();
      return { kind: 'unary', op: t.value, arg: this.parseUnary(), prefix: true, line: t.line };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('punct', '(')) {
        const args: Expr[] = [];
        if (!this.match('punct', ')')) {
          do {
            args.push(this.parseExpr());
          } while (this.match('punct', ','));
          this.expect('punct', ')');
        }
        expr = { kind: 'call', callee: expr, args, line: expr.line };
      } else if (this.match('punct', '.')) {
        const prop = this.expect('ident', undefined, 'Expected property/method name after "."');
        expr = { kind: 'member', obj: expr, prop: prop.value, line: prop.line };
      } else if (this.match('op', '->')) {
        const prop = this.expect('ident', undefined, 'Expected property/method name after "->"');
        expr = { kind: 'member', obj: expr, prop: prop.value, line: prop.line };
      } else if (this.match('punct', '[')) {
        const idx = this.parseExpr();
        this.expect('punct', ']');
        expr = { kind: 'index', obj: expr, idx, line: expr.line };
      } else if (this.peek().kind === 'op' && (this.peek().value === '++' || this.peek().value === '--')) {
        const op = this.advance().value;
        expr = { kind: 'unary', op, arg: expr, prefix: false, line: expr.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (t.kind === 'number') {
      this.advance();
      const num = t.value.startsWith('0b') || t.value.startsWith('0B')
        ? parseInt(t.value.slice(2), 2)
        : Number(t.value);
      return { kind: 'lit', value: Number.isFinite(num) ? num : 0, line: t.line };
    }
    if (t.kind === 'string') {
      this.advance();
      // Support adjacent C++ string literal concatenation: "a" "b"
      let val = t.value;
      while (this.peek().kind === 'string') val += this.advance().value;
      return { kind: 'lit', value: val, line: t.line };
    }
    if (t.kind === 'char') {
      this.advance();
      return { kind: 'lit', value: t.value.charCodeAt(0) || 0, line: t.line };
    }
    if (t.kind === 'ident') {
      this.advance();
      if (t.value === 'true') return { kind: 'lit', value: true, line: t.line };
      if (t.value === 'false') return { kind: 'lit', value: false, line: t.line };
      if (t.value === 'nullptr' || t.value === 'NULL') return { kind: 'lit', value: null, line: t.line };
      // Support F("...") flash string macro transparently
      if (t.value === 'F' && this.match('punct', '(')) {
        const inner = this.parseExpr();
        this.expect('punct', ')');
        return inner;
      }
      return { kind: 'ident', name: t.value, line: t.line };
    }
    if (this.match('punct', '(')) {
      const expr = this.parseExpr();
      this.expect('punct', ')');
      return expr;
    }
    throw new RuntimeDiagnosticError(`Unexpected token '${t.value || 'end of file'}' in expression`, t.line);
  }
}

// ── Public Compile API ───────────────────────────────────────────────────────

export function createInitialMcuState(
  boardType: 'arduino_uno' | 'esp32_devkit',
  language: FirmwareLanguage = boardType === 'esp32_devkit' ? 'esp32_cpp' : 'arduino_cpp'
): McuRuntimeState {
  return {
    running: false,
    compiled: false,
    compileError: null,
    compileErrorLine: null,
    warnings: [],
    pinModes: {},
    pinDigital: {},
    pinPwm: {},
    pinVoltage: {},
    servoAngles: {},
    serialLines: [],
    millisElapsed: 0,
    loopIterations: 0,
    boardType,
    logicVoltage: boardType === 'esp32_devkit' ? 3.3 : 5.0,
    language,
    runtimeLabel:
      language === 'micropython'
        ? 'MicroPython Simulator'
        : language === 'javascript'
          ? 'JS IoT Script Simulator'
          : boardType === 'esp32_devkit'
            ? 'ESP32 C++ Firmware Simulator'
            : 'Arduino C++ Firmware Simulator',
    wifiStatus: { connected: false },
    mqttEvents: [],
  };
}

function evalStaticDefine(raw: string): RuntimeValue {
  const trimmed = raw.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^0x[0-9a-fA-F]+$/i.test(trimmed)) return parseInt(trimmed, 16);
  const num = Number(trimmed.replace(/[fFuUlL]+$/, ''));
  return Number.isFinite(num) ? num : trimmed;
}

export function compileArduinoCode(source: string): CompileResult {
  if (!source.trim()) {
    return {
      ok: false,
      error: 'Sketch is empty. Define void setup() { ... } and void loop() { ... }.',
      errorLine: 1,
      warnings: [],
      executable: null,
    };
  }

  try {
    const pre = preprocess(source);
    const tokens = tokenize(pre.cleaned);
    const parser = new CppParser(tokens);
    parser.parseProgram();

    if (!parser.functions['setup']) {
      return {
        ok: false,
        error: 'Missing required function: void setup() { ... }',
        errorLine: 1,
        warnings: pre.warnings,
        executable: null,
      };
    }
    if (!parser.functions['loop']) {
      return {
        ok: false,
        error: 'Missing required function: void loop() { ... }',
        errorLine: 1,
        warnings: pre.warnings,
        executable: null,
      };
    }

    const defines: Record<string, RuntimeValue> = {};
    for (const [k, v] of Object.entries(pre.defines)) {
      defines[k] = evalStaticDefine(v);
    }

    return {
      ok: true,
      error: null,
      errorLine: null,
      warnings: pre.warnings,
      executable: {
        raw: source,
        defines,
        globals: parser.globals,
        functions: parser.functions,
        warnings: pre.warnings,
      },
    };
  } catch (err) {
    if (err instanceof RuntimeDiagnosticError) {
      return { ok: false, error: err.message, errorLine: err.line, warnings: [], executable: null };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'C++ compilation error',
      errorLine: 1,
      warnings: [],
      executable: null,
    };
  }
}

// ── Cooperative AST Interpreter ──────────────────────────────────────────────

interface Scope {
  vars: Map<string, RuntimeValue>;
  parent: Scope | null;
}

export class ArduinoSketchRunner {
  public state: McuRuntimeState;
  private program: CompiledProgram | null = null;
  private globalScope: Scope = { vars: new Map(), parent: null };
  private readVoltageFn: (pinNumber: number) => number;
  private delayRemainingMs = 0;
  private loopStmtIdx = 0;
  private currentLineBuffer = '';
  private active = false;
  private guardCounter = 0;
  private lastPublishedTopic = 'sensors/lab01/temp';

  constructor(boardType: 'arduino_uno' | 'esp32_devkit', readVoltageFn: (pinNumber: number) => number) {
    this.state = createInitialMcuState(boardType);
    this.readVoltageFn = readVoltageFn;
  }

  private isValidPin(pin: number): boolean {
    if (this.state.boardType === 'esp32_devkit') {
      return (pin >= 0 && pin <= 39) || (pin >= 100 && pin <= 105);
    }
    return (pin >= 0 && pin <= 13) || (pin >= 100 && pin <= 105);
  }

  private pushMqttEvent(ev: Omit<SimulatedMqttEvent, 'id' | 'time'>): void {
    const entry: SimulatedMqttEvent = {
      ...ev,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: new Date().toLocaleTimeString(),
    };
    this.state.mqttEvents = [...(this.state.mqttEvents ?? []), entry].slice(-40);
  }

  private sniffSerialMqtt(line: string): void {
    const t = line.trim();
    if (/^MQTT[_ ]CONNECT/i.test(t)) {
      const bm = /broker=([^\s]+)/i.exec(t);
      const cm = /client=([^\s]+)/i.exec(t);
      this.pushMqttEvent({
        kind: 'connect',
        broker: bm?.[1] ?? 'local:1883',
        clientId: cm?.[1] ?? 'mcu-node',
      });
      return;
    }
    if (/^SUB\s+/i.test(t)) {
      const sm = /^SUB\s+([^\s]+)/i.exec(t);
      if (sm) this.pushMqttEvent({ kind: 'subscribe', topic: sm[1] });
      return;
    }
    const pm = /^(?:PUB|PUBLISH|MSG)\s+([^\s]+)(?:\s+\[QoS([012])\])?\s*(.*)$/i.exec(t);
    if (pm) {
      this.lastPublishedTopic = pm[1];
      this.pushMqttEvent({
        kind: 'publish',
        topic: pm[1],
        qos: (pm[2] ? Number(pm[2]) : 0) as 0 | 1 | 2,
        payload: pm[3]?.trim() || '{}',
      });
    }
  }

  private pushSerial(val: RuntimeValue, newline: boolean): void {
    const str = val === undefined || val === null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    this.currentLineBuffer += str;
    if (newline || this.currentLineBuffer.includes('\n')) {
      const parts = this.currentLineBuffer.split('\n');
      const complete = newline ? parts : parts.slice(0, -1);
      this.currentLineBuffer = newline ? '' : parts[parts.length - 1];
      for (const p of complete) {
        this.state.serialLines.push(p);
        this.sniffSerialMqtt(p);
      }
      if (this.state.serialLines.length > 160) {
        this.state.serialLines = this.state.serialLines.slice(-160);
      }
    }
  }

  private initConstants(scope: Scope): void {
    const isEsp = this.state.boardType === 'esp32_devkit';
    const builtins: Record<string, RuntimeValue> = {
      HIGH: 1,
      LOW: 0,
      INPUT: 'INPUT',
      INPUT_PULLUP: 'INPUT_PULLUP',
      OUTPUT: 'OUTPUT',
      LED_BUILTIN: isEsp ? 2 : 13,
      A0: isEsp ? 34 : 100,
      A1: isEsp ? 35 : 101,
      A2: isEsp ? 32 : 102,
      A3: 103,
      A4: 104,
      A5: 105,
      WL_CONNECTED: 3,
      WL_DISCONNECTED: 6,
      PI: Math.PI,
      DEC: 10,
      HEX: 16,
      BIN: 2,
    };
    for (const [k, v] of Object.entries(builtins)) scope.vars.set(k, v);
  }

  private lookup(scope: Scope, name: string): { found: boolean; value: RuntimeValue; owner?: Scope } {
    let cur: Scope | null = scope;
    while (cur) {
      if (cur.vars.has(name)) {
        return { found: true, value: cur.vars.get(name) ?? null, owner: cur };
      }
      cur = cur.parent;
    }
    return { found: false, value: null };
  }

  private toNum(v: RuntimeValue): number {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    }
    return 0;
  }

  private toBool(v: RuntimeValue): boolean {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    if (typeof v === 'string') return v.length > 0;
    if (v === null) return false;
    return true;
  }

  private isObj(v: RuntimeValue): v is RuntimeObject {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v) && '__type' in v);
  }

  private normalizePin(v: RuntimeValue): number {
    if (typeof v === 'string') {
      const u = v.toUpperCase();
      if (u === 'A0') return this.state.boardType === 'esp32_devkit' ? 34 : 100;
      if (u === 'A1') return this.state.boardType === 'esp32_devkit' ? 35 : 101;
      if (u === 'A2') return this.state.boardType === 'esp32_devkit' ? 32 : 102;
    }
    return Math.round(this.toNum(v));
  }

  public compileAndStart(source: string): McuRuntimeState {
    const compiled = compileArduinoCode(source);
    if (!compiled.ok || !compiled.executable) {
      this.state = {
        ...createInitialMcuState(this.state.boardType),
        compiled: false,
        running: false,
        compileError: compiled.error,
        compileErrorLine: compiled.errorLine,
        warnings: compiled.warnings,
      };
      this.active = false;
      this.program = null;
      return this.snapshot();
    }

    this.program = compiled.executable;
    this.state = createInitialMcuState(this.state.boardType);
    this.state.compiled = true;
    this.state.running = true;
    this.state.warnings = compiled.warnings;
    this.delayRemainingMs = 0;
    this.loopStmtIdx = 0;
    this.currentLineBuffer = '';
    this.guardCounter = 0;
    this.globalScope = { vars: new Map(), parent: null };
    this.initConstants(this.globalScope);
    for (const [k, v] of Object.entries(compiled.executable.defines)) {
      this.globalScope.vars.set(k, v);
    }

    try {
      for (const g of compiled.executable.globals) {
        this.execStmt(g, this.globalScope, true);
      }
      const setupFn = compiled.executable.functions['setup'];
      if (setupFn) {
        this.execBlock(setupFn.body, { vars: new Map(), parent: this.globalScope }, false);
      }
      this.active = true;
      // Execute initial slice of loop() right up to first delay() so LEDs/Serial respond immediately!
      this.runLoopSlice();
    } catch (err) {
      if (err instanceof DelaySignal) {
        this.delayRemainingMs = Math.max(0, Math.min(5000, err.ms));
        this.active = true;
      } else {
        this.state.running = false;
        this.state.compiled = false;
        this.state.compileError = err instanceof Error ? err.message : 'Firmware runtime error';
        this.state.compileErrorLine = err instanceof RuntimeDiagnosticError ? err.line : null;
        this.active = false;
      }
    }

    return this.snapshot();
  }

  private runLoopSlice(): void {
    const loopFn = this.program?.functions['loop'];
    if (!loopFn || loopFn.body.length === 0) return;
    this.guardCounter = 0;
    const loopScope: Scope = { vars: new Map(), parent: this.globalScope };

    if (this.loopStmtIdx >= loopFn.body.length) {
      this.loopStmtIdx = 0;
      this.state.loopIterations++;
    }

    while (this.loopStmtIdx < loopFn.body.length) {
      const stmt = loopFn.body[this.loopStmtIdx];
      this.loopStmtIdx++;
      try {
        this.execStmt(stmt, loopScope, true);
      } catch (err) {
        if (err instanceof DelaySignal) {
          this.delayRemainingMs += Math.max(0, Math.min(5000, err.ms));
          if (this.loopStmtIdx >= loopFn.body.length) {
            this.loopStmtIdx = 0;
            this.state.loopIterations++;
          }
          return;
        }
        throw err;
      }
    }

    this.loopStmtIdx = 0;
    this.state.loopIterations++;
  }

  public tick(dtMs: number): McuRuntimeState {
    if (!this.active || !this.program) return this.snapshot();
    this.state.millisElapsed += dtMs;
    if (this.delayRemainingMs > 0) {
      this.delayRemainingMs = Math.max(0, this.delayRemainingMs - dtMs);
      if (this.delayRemainingMs > 0) return this.snapshot();
    }
    try {
      this.runLoopSlice();
    } catch (err) {
      this.state.compileError = err instanceof Error ? err.message : 'Runtime error';
      this.state.compileErrorLine = err instanceof RuntimeDiagnosticError ? err.line : null;
      this.state.running = false;
      this.active = false;
    }
    return this.snapshot();
  }

  private execBlock(stmts: Stmt[], scope: Scope, allowYield: boolean): void {
    for (const s of stmts) {
      this.execStmt(s, scope, allowYield);
    }
  }

  private execStmt(s: Stmt, scope: Scope, allowYield: boolean): void {
    this.guardCounter++;
    if (this.guardCounter > 4000) {
      throw new RuntimeDiagnosticError('Loop guard triggered (infinite loop prevented).', s.line);
    }

    switch (s.kind) {
      case 'empty':
        return;
      case 'var': {
        let val: RuntimeValue = 0;
        if (s.typeName === 'Servo') {
          val = { __type: 'servo', angle: 90 };
        } else if (s.typeName === 'WiFiClient') {
          val = { __type: 'wifi_client', connected: false };
        } else if (s.typeName === 'PubSubClient') {
          val = { __type: 'mqtt_client', connected: false, broker: 'local', port: 1883, subscriptions: [] };
        } else if (s.init) {
          val = this.evalExpr(s.init, scope);
        } else if (s.arraySize) {
          const n = Math.max(0, Math.min(256, Math.round(this.toNum(this.evalExpr(s.arraySize, scope)))));
          val = new Array<RuntimeValue>(n).fill(0);
        } else if (s.typeName.includes('String') || s.typeName.includes('char *') || s.typeName.includes('char*')) {
          val = '';
        } else if (s.typeName === 'bool' || s.typeName === 'boolean') {
          val = false;
        }
        scope.vars.set(s.name, val);
        return;
      }
      case 'expr':
        this.evalExpr(s.expr, scope);
        return;
      case 'block':
        this.execBlock(s.body, { vars: new Map(), parent: scope }, allowYield);
        return;
      case 'if': {
        if (this.toBool(this.evalExpr(s.cond, scope))) {
          this.execStmt(s.thenBranch, scope, false);
        } else if (s.elseBranch) {
          this.execStmt(s.elseBranch, scope, false);
        }
        return;
      }
      case 'while': {
        while (this.toBool(this.evalExpr(s.cond, scope))) {
          this.guardCounter++;
          if (this.guardCounter > 4000) throw new RuntimeDiagnosticError('While loop guard triggered.', s.line);
          try {
            this.execStmt(s.body, scope, false);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        }
        return;
      }
      case 'do_while': {
        do {
          this.guardCounter++;
          if (this.guardCounter > 4000) throw new RuntimeDiagnosticError('Do-while loop guard triggered.', s.line);
          try {
            this.execStmt(s.body, scope, false);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) continue;
            throw e;
          }
        } while (this.toBool(this.evalExpr(s.cond, scope)));
        return;
      }
      case 'for': {
        const fs: Scope = { vars: new Map(), parent: scope };
        if (s.init) this.execStmt(s.init, fs, false);
        while (!s.cond || this.toBool(this.evalExpr(s.cond, fs))) {
          this.guardCounter++;
          if (this.guardCounter > 4000) throw new RuntimeDiagnosticError('For loop guard triggered.', s.line);
          try {
            this.execStmt(s.body, fs, false);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (e instanceof ContinueSignal) {
              if (s.update) this.evalExpr(s.update, fs);
              continue;
            }
            throw e;
          }
          if (s.update) this.evalExpr(s.update, fs);
        }
        return;
      }
      case 'switch': {
        const discVal = this.evalExpr(s.disc, scope);
        let matched = false;
        const defaultCase = s.cases.find((c) => c.value === null);
        try {
          for (const c of s.cases) {
            if (c.value !== null && this.evalExpr(c.value, scope) === discVal) matched = true;
            if (matched) this.execBlock(c.body, scope, false);
          }
          if (!matched && defaultCase) this.execBlock(defaultCase.body, scope, false);
        } catch (e) {
          if (!(e instanceof BreakSignal)) throw e;
        }
        return;
      }
      case 'return':
        throw new ReturnSignal(s.value ? this.evalExpr(s.value, scope) : null);
      case 'break':
        throw new BreakSignal();
      case 'continue':
        throw new ContinueSignal();
    }
  }

  private evalExpr(e: Expr, scope: Scope): RuntimeValue {
    switch (e.kind) {
      case 'lit':
        return e.value;
      case 'ident': {
        const res = this.lookup(scope, e.name);
        if (!res.found) {
          throw new RuntimeDiagnosticError(`Undefined identifier '${e.name}'`, e.line);
        }
        return res.value;
      }
      case 'array':
        return e.items.map((item) => this.evalExpr(item, scope));
      case 'cast': {
        const v = this.evalExpr(e.arg, scope);
        if (e.targetType === 'int' || e.targetType === 'long' || e.targetType === 'uint8_t' || e.targetType === 'byte') {
          return Math.trunc(this.toNum(v));
        }
        if (e.targetType === 'float' || e.targetType === 'double') return this.toNum(v);
        if (e.targetType === 'String') return String(v ?? '');
        if (e.targetType === 'bool' || e.targetType === 'boolean') return this.toBool(v);
        return v;
      }
      case 'unary': {
        if (e.op === '++' || e.op === '--') {
          const delta = e.op === '++' ? 1 : -1;
          if (e.arg.kind === 'ident') {
            const res = this.lookup(scope, e.arg.name);
            if (!res.found || !res.owner) throw new RuntimeDiagnosticError(`Undefined variable '${e.arg.name}'`, e.line);
            const cur = this.toNum(res.value);
            res.owner.vars.set(e.arg.name, cur + delta);
            return e.prefix ? cur + delta : cur;
          }
        }
        const v = this.evalExpr(e.arg, scope);
        if (e.op === '-') return -this.toNum(v);
        if (e.op === '+') return this.toNum(v);
        if (e.op === '!') return !this.toBool(v);
        if (e.op === '~') return ~Math.trunc(this.toNum(v));
        return v;
      }
      case 'binary': {
        if (e.op === '&&') return this.toBool(this.evalExpr(e.left, scope)) && this.toBool(this.evalExpr(e.right, scope));
        if (e.op === '||') return this.toBool(this.evalExpr(e.left, scope)) || this.toBool(this.evalExpr(e.right, scope));
        const l = this.evalExpr(e.left, scope);
        const r = this.evalExpr(e.right, scope);
        switch (e.op) {
          case '+':
            return typeof l === 'string' || typeof r === 'string' ? `${l ?? ''}${r ?? ''}` : this.toNum(l) + this.toNum(r);
          case '-': return this.toNum(l) - this.toNum(r);
          case '*': return this.toNum(l) * this.toNum(r);
          case '/': {
            const denom = this.toNum(r);
            return denom === 0 ? 0 : this.toNum(l) / denom;
          }
          case '%': return this.toNum(l) % (this.toNum(r) || 1);
          case '==': return l === r || (typeof l !== 'string' && typeof r !== 'string' && this.toNum(l) === this.toNum(r));
          case '!=': return l !== r;
          case '<': return this.toNum(l) < this.toNum(r);
          case '<=': return this.toNum(l) <= this.toNum(r);
          case '>': return this.toNum(l) > this.toNum(r);
          case '>=': return this.toNum(l) >= this.toNum(r);
          case '&': return Math.trunc(this.toNum(l)) & Math.trunc(this.toNum(r));
          case '|': return Math.trunc(this.toNum(l)) | Math.trunc(this.toNum(r));
          case '^': return Math.trunc(this.toNum(l)) ^ Math.trunc(this.toNum(r));
          case '<<': return Math.trunc(this.toNum(l)) << Math.trunc(this.toNum(r));
          case '>>': return Math.trunc(this.toNum(l)) >> Math.trunc(this.toNum(r));
        }
        return 0;
      }
      case 'ternary':
        return this.toBool(this.evalExpr(e.cond, scope))
          ? this.evalExpr(e.thenExpr, scope)
          : this.evalExpr(e.elseExpr, scope);
      case 'assign': {
        const rhs = this.evalExpr(e.right, scope);
        if (e.left.kind === 'ident') {
          const res = this.lookup(scope, e.left.name);
          if (!res.found || !res.owner) throw new RuntimeDiagnosticError(`Undefined variable '${e.left.name}'`, e.line);
          const next = e.op === '=' ? rhs : this.applyCompound(e.op, res.value, rhs);
          res.owner.vars.set(e.left.name, next);
          return next;
        }
        if (e.left.kind === 'index') {
          const arr = this.evalExpr(e.left.obj, scope);
          const idx = Math.trunc(this.toNum(this.evalExpr(e.left.idx, scope)));
          if (Array.isArray(arr) && idx >= 0 && idx < 256) {
            const next = e.op === '=' ? rhs : this.applyCompound(e.op, arr[idx], rhs);
            arr[idx] = next;
            return next;
          }
        }
        return rhs;
      }
      case 'index': {
        const obj = this.evalExpr(e.obj, scope);
        const idx = Math.trunc(this.toNum(this.evalExpr(e.idx, scope)));
        if (Array.isArray(obj)) return obj[idx] ?? 0;
        if (typeof obj === 'string') return obj[idx] ?? '';
        return 0;
      }
      case 'member':
        return null;
      case 'call':
        return this.evalCall(e.callee, e.args, scope, e.line);
    }
  }

  private applyCompound(op: string, left: RuntimeValue, right: RuntimeValue): RuntimeValue {
    if (op === '+=') return typeof left === 'string' || typeof right === 'string' ? `${left ?? ''}${right ?? ''}` : this.toNum(left) + this.toNum(right);
    if (op === '-=') return this.toNum(left) - this.toNum(right);
    if (op === '*=') return this.toNum(left) * this.toNum(right);
    if (op === '/=') return this.toNum(left) / (this.toNum(right) || 1);
    if (op === '%=') return this.toNum(left) % (this.toNum(right) || 1);
    if (op === '&=') return Math.trunc(this.toNum(left)) & Math.trunc(this.toNum(right));
    if (op === '|=') return Math.trunc(this.toNum(left)) | Math.trunc(this.toNum(right));
    if (op === '^=') return Math.trunc(this.toNum(left)) ^ Math.trunc(this.toNum(right));
    if (op === '<<=') return Math.trunc(this.toNum(left)) << Math.trunc(this.toNum(right));
    if (op === '>>=') return Math.trunc(this.toNum(left)) >> Math.trunc(this.toNum(right));
    return right;
  }

  private evalCall(callee: Expr, argExprs: Expr[], scope: Scope, line: number): RuntimeValue {
    const args = argExprs.map((a) => this.evalExpr(a, scope));

    // Member calls: Serial.println, WiFi.begin, client.publish, servo.write
    if (callee.kind === 'member') {
      if (callee.obj.kind === 'ident') {
        const objName = callee.obj.name;
        const prop = callee.prop;

        if (objName === 'Serial') {
          if (prop === 'begin') {
            this.pushSerial(`[Serial ready @ ${this.toNum(args[0] ?? 9600)} baud]`, true);
            return null;
          }
          if (prop === 'print' || prop === 'println') {
            const newline = prop === 'println';
            let text = '';
            if (args.length > 0 && args[0] !== null && args[0] !== undefined) {
              if (args.length >= 2 && typeof args[0] === 'number') {
                const fmt = Math.trunc(this.toNum(args[1]));
                if (fmt === 16) text = Math.trunc(args[0]).toString(16).toUpperCase();
                else if (fmt === 2) text = Math.trunc(args[0]).toString(2);
                else if (Number.isInteger(args[0]) && fmt === 10) text = String(args[0]);
                else text = args[0].toFixed(Math.max(0, Math.min(8, fmt)));
              } else {
                text = String(args[0]);
              }
            }
            this.pushSerial(text, newline);
            return null;
          }
          if (prop === 'printf') {
            let argIdx = 1;
            const fmt = String(args[0] ?? '').replace(/%%|%(-?\d+)?(?:\.(\d+))?([diuflxXsc])/g, (m, _w, prec, spec) => {
              if (m === '%%') return '%';
              const val = args[argIdx++];
              if (spec === 's' || spec === 'c') return String(val ?? '');
              if (spec === 'x') return Math.trunc(this.toNum(val)).toString(16);
              if (spec === 'X') return Math.trunc(this.toNum(val)).toString(16).toUpperCase();
              if (spec === 'f') return this.toNum(val).toFixed(prec !== undefined ? Math.max(0, Math.min(8, Number(prec))) : 2);
              return String(Math.trunc(this.toNum(val)));
            });
            this.pushSerial(fmt.replace(/\n$/, ''), true);
            return null;
          }
          if (prop === 'available') return 0;
          if (prop === 'read') return -1;
        }

        if (objName === 'WiFi') {
          if (prop === 'begin') {
            const ssid = String(args[0] ?? 'CareerPluse-IoT');
            this.state.wifiStatus = { connected: true, ssid, ip: '192.168.1.42', rssi: -56 };
            this.pushSerial(`[WiFi] Connected to "${ssid}" -> IP 192.168.1.42`, true);
            return 3;
          }
          if (prop === 'status') return this.state.wifiStatus?.connected ? 3 : 6;
          if (prop === 'localIP') return this.state.wifiStatus?.ip ?? '0.0.0.0';
          if (prop === 'RSSI') return this.state.wifiStatus?.rssi ?? -95;
          if (prop === 'disconnect') {
            this.state.wifiStatus = { connected: false };
            this.pushSerial('[WiFi] Disconnected', true);
            return true;
          }
        }

        const target = this.lookup(scope, objName);
        if (target.found && this.isObj(target.value)) {
          const inst = target.value;
          if (inst.__type === 'servo') {
            if (prop === 'attach') {
              inst.pin = this.normalizePin(args[0] ?? 9);
              this.state.servoAngles = { ...(this.state.servoAngles ?? {}), [inst.pin]: 90 };
              return inst.pin;
            }
            if (prop === 'write') {
              const angle = Math.max(0, Math.min(180, Math.round(this.toNum(args[0] ?? 90))));
              inst.angle = angle;
              if (inst.pin !== undefined) {
                this.state.servoAngles = { ...(this.state.servoAngles ?? {}), [inst.pin]: angle };
                this.state.pinPwm[inst.pin] = Math.round((angle / 180) * 255);
                this.state.pinVoltage[inst.pin] = Number(((angle / 180) * this.state.logicVoltage).toFixed(2));
              }
              return null;
            }
            if (prop === 'read') return inst.angle ?? 90;
          }

          if (inst.__type === 'mqtt_client') {
            if (prop === 'setServer') {
              inst.broker = String(args[0] ?? 'local');
              inst.port = Math.round(this.toNum(args[1] ?? 1883));
              return null;
            }
            if (prop === 'setCallback') return null;
            if (prop === 'connect') {
              inst.clientId = String(args[0] ?? 'esp32-client');
              inst.connected = true;
              this.pushMqttEvent({
                kind: 'connect',
                broker: `${inst.broker ?? 'local'}:${inst.port ?? 1883}`,
                clientId: inst.clientId,
              });
              this.pushSerial(`[MQTT] Connected to ${inst.broker ?? 'local'}:${inst.port ?? 1883} as ${inst.clientId}`, true);
              return true;
            }
            if (prop === 'connected') return Boolean(inst.connected);
            if (prop === 'subscribe') {
              const topic = String(args[0] ?? '#');
              inst.subscriptions = [...(inst.subscriptions ?? []), topic];
              this.pushMqttEvent({ kind: 'subscribe', topic });
              this.pushSerial(`[MQTT] Subscribed: ${topic}`, true);
              return true;
            }
            if (prop === 'publish') {
              if (!inst.connected) {
                this.pushSerial('[MQTT ERROR] Cannot publish while disconnected — call client.connect() first.', true);
                return false;
              }
              const topic = String(args[0] ?? this.lastPublishedTopic);
              const payload = String(args[1] ?? '{}');
              this.pushMqttEvent({ kind: 'publish', topic, payload, qos: 0 });
              this.pushSerial(`[MQTT] PUB ${topic} ${payload}`, true);
              return true;
            }
            if (prop === 'disconnect') {
              inst.connected = false;
              this.pushMqttEvent({ kind: 'disconnect', clientId: inst.clientId });
              return null;
            }
            if (prop === 'loop') return Boolean(inst.connected);
          }
        }

        // String helpers (e.g. s.length(), s.toInt())
        if (target.found && typeof target.value === 'string') {
          if (prop === 'length') return target.value.length;
          if (prop === 'toInt') return parseInt(target.value, 10) || 0;
          if (prop === 'toFloat') return parseFloat(target.value) || 0;
          if (prop === 'c_str') return target.value;
        }
      }
      return null;
    }

    if (callee.kind !== 'ident') return null;
    const fnName = callee.name;
    const logicV = this.state.logicVoltage;
    const maxAdc = this.state.boardType === 'esp32_devkit' ? 4095 : 1023;

    switch (fnName) {
      case 'pinMode': {
        const pin = this.normalizePin(args[0] ?? 0);
        if (!this.isValidPin(pin)) {
          throw new RuntimeDiagnosticError(
            `Invalid pin ${pin} for ${this.state.boardType === 'esp32_devkit' ? 'ESP32 (0–39)' : 'Arduino UNO (0–13, A0–A5)'}`,
            line
          );
        }
        const mode = String(args[1] ?? 'OUTPUT');
        if (mode === 'OUTPUT' || mode === 'INPUT' || mode === 'INPUT_PULLUP') {
          this.state.pinModes[pin] = mode;
        }
        return null;
      }
      case 'digitalWrite': {
        const pin = this.normalizePin(args[0] ?? 0);
        if (!this.isValidPin(pin)) {
          throw new RuntimeDiagnosticError(`Invalid pin ${pin} in digitalWrite()`, line);
        }
        const hi = this.toBool(args[1] ?? 0);
        this.state.pinDigital[pin] = hi ? 1 : 0;
        delete this.state.pinPwm[pin];
        this.state.pinVoltage[pin] = hi ? logicV : 0;
        return null;
      }
      case 'digitalRead': {
        const pin = this.normalizePin(args[0] ?? 0);
        return this.readVoltageFn(pin) >= logicV * 0.5 ? 1 : 0;
      }
      case 'analogRead': {
        const pin = this.normalizePin(args[0] ?? 100);
        const v = Math.min(logicV, Math.max(0, this.readVoltageFn(pin)));
        return Math.round((v / logicV) * maxAdc);
      }
      case 'analogWrite': {
        const pin = this.normalizePin(args[0] ?? 0);
        const clamped = Math.max(0, Math.min(255, Math.round(this.toNum(args[1] ?? 0))));
        this.state.pinModes[pin] = this.state.pinModes[pin] ?? 'OUTPUT';
        this.state.pinPwm[pin] = clamped;
        this.state.pinDigital[pin] = clamped > 127 ? 1 : 0;
        this.state.pinVoltage[pin] = Number(((clamped / 255) * logicV).toFixed(2));
        return null;
      }
      case 'tone': {
        const pin = this.normalizePin(args[0] ?? 8);
        this.state.pinPwm[pin] = 128;
        this.state.pinDigital[pin] = 1;
        this.state.pinVoltage[pin] = Number((logicV * 0.5).toFixed(2));
        return null;
      }
      case 'noTone': {
        const pin = this.normalizePin(args[0] ?? 8);
        delete this.state.pinPwm[pin];
        this.state.pinDigital[pin] = 0;
        this.state.pinVoltage[pin] = 0;
        return null;
      }
      case 'delay': {
        const ms = Math.max(0, Math.min(5000, this.toNum(args[0] ?? 0)));
        throw new DelaySignal(ms);
      }
      case 'delayMicroseconds':
        return null;
      case 'millis':
        return Math.round(this.state.millisElapsed);
      case 'micros':
        return Math.round(this.state.millisElapsed * 1000);
      case 'map': {
        const [x, inMin, inMax, outMin, outMax] = args.map((a) => this.toNum(a));
        return Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin || 1) + outMin);
      }
      case 'constrain': {
        const [x, a, b] = args.map((v) => this.toNum(v));
        return Math.max(a, Math.min(b, x));
      }
      case 'min': return Math.min(this.toNum(args[0] ?? 0), this.toNum(args[1] ?? 0));
      case 'max': return Math.max(this.toNum(args[0] ?? 0), this.toNum(args[1] ?? 0));
      case 'abs': return Math.abs(this.toNum(args[0] ?? 0));
      case 'pow': return Math.pow(this.toNum(args[0] ?? 0), this.toNum(args[1] ?? 1));
      case 'sqrt': return Math.sqrt(Math.max(0, this.toNum(args[0] ?? 0)));
      case 'sin': return Math.sin(this.toNum(args[0] ?? 0));
      case 'cos': return Math.cos(this.toNum(args[0] ?? 0));
      case 'random': {
        const a = this.toNum(args[0] ?? 100);
        const b = args[1] !== undefined ? this.toNum(args[1]) : undefined;
        return b !== undefined ? Math.floor(a + Math.random() * (b - a)) : Math.floor(Math.random() * a);
      }
      case 'String':
        return String(args[0] ?? '');
      case 'strlen':
        return String(args[0] ?? '').length;
      case 'sizeof':
        return Array.isArray(args[0]) ? args[0].length : 4;
    }

    // User-defined function
    const userFn = this.program?.functions[fnName];
    if (userFn) {
      const fnScope: Scope = { vars: new Map(), parent: this.globalScope };
      userFn.params.forEach((p, idx) => {
        if (p.name) fnScope.vars.set(p.name, args[idx] ?? 0);
      });
      try {
        this.execBlock(userFn.body, fnScope, false);
      } catch (e) {
        if (e instanceof ReturnSignal) return e.value;
        throw e;
      }
      return null;
    }

    throw new RuntimeDiagnosticError(
      `Unsupported or undefined function '${fnName}()'. Check spelling or view API Subset docs.`,
      line
    );
  }

  public stop(): McuRuntimeState {
    this.active = false;
    this.state.running = false;
    return this.snapshot();
  }

  public reset(): McuRuntimeState {
    this.active = false;
    this.program = null;
    this.delayRemainingMs = 0;
    this.loopStmtIdx = 0;
    this.state = createInitialMcuState(this.state.boardType, this.state.language);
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

export function formatCppCode(code: string): string {
  const lines = code.split('\n');
  let indent = 0;
  return lines
    .map((raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('}') || trimmed.startsWith(')')) {
        indent = Math.max(0, indent - 1);
      }
      const line = '  '.repeat(indent) + trimmed;
      if (trimmed.endsWith('{')) indent++;
      return line;
    })
    .join('\n');
}

export const SUPPORTED_CPP_DOCS = [
  { fn: 'const char* / int / float / bool / String', desc: 'Typed C++ variables, arrays, #define constants, and user functions.' },
  { fn: 'pinMode(pin, mode)', desc: 'Sets OUTPUT, INPUT, or INPUT_PULLUP on a digital pin.' },
  { fn: 'digitalWrite(pin, HIGH|LOW)', desc: 'Drives output pin voltage to logic HIGH (5V/3.3V) or 0V.' },
  { fn: 'digitalRead(pin)', desc: 'Reads real voltage on the pin from the circuit solver.' },
  { fn: 'analogWrite(pin, 0..255)', desc: 'Outputs PWM duty cycle affecting LED brightness & motors.' },
  { fn: 'analogRead(pin)', desc: 'Samples ADC voltage (0–1023 UNO, 0–4095 ESP32).' },
  { fn: 'delay(ms) / millis()', desc: 'Cooperative delay pausing loop() cleanly so LEDs blink realistically.' },
  { fn: 'Serial.begin/print/println()', desc: 'Streams telemetry logs directly into Serial Monitor.' },
  { fn: 'Servo (attach / write / read)', desc: 'Drives simulated servo angle and PWM output pin.' },
  { fn: 'WiFi & PubSubClient (MQTT)', desc: 'Simulated WiFi.begin(), client.connect(), subscribe(), and publish() with broker feed.' },
  { fn: 'map() / constrain() / math', desc: 'Math helpers for sensor scaling and control loops.' },
];
