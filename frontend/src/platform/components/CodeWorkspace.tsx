import { useState } from 'react';
import Editor from '@monaco-editor/react';
import { AlertTriangle, BookOpen, Code2, Play, Radio, RotateCcw, Square, Terminal, Wifi } from 'lucide-react';
import { formatCppCode, SUPPORTED_CPP_DOCS } from '../engine/cppRuntime';
import { FIRMWARE_LANGUAGES, LANGUAGE_META } from '../engine/firmwareRuntime';
import type { FirmwareLanguage, McuRuntimeState } from '../types/platform';

interface CodeWorkspaceProps {
  code: string;
  onChangeCode: (next: string) => void;
  defaultCode: string;
  mcuState: McuRuntimeState;
  onRunCode: () => void;
  onStopCode: () => void;
  onResetCode: () => void;
  language?: FirmwareLanguage;
  onChangeLanguage?: (lang: FirmwareLanguage) => void;
  compact?: boolean;
  nexoCodeBanner?: {
    title: string;
    highlightPins?: string[];
    missing?: string[];
  } | null;
  onRegisterRunAnchor?: (el: HTMLButtonElement | null) => void;
}

const CODE_EXAMPLES: { name: string; lang: FirmwareLanguage; code: string }[] = [
  {
    name: 'Blink D9',
    lang: 'arduino_cpp',
    code: `const int LED_PIN = 9;\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(LED_PIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_PIN, HIGH);\n  Serial.println("LED HIGH");\n  delay(1000);\n  digitalWrite(LED_PIN, LOW);\n  Serial.println("LED LOW");\n  delay(1000);\n}`,
  },
  {
    name: 'Serial Hello',
    lang: 'arduino_cpp',
    code: `void setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  Serial.println("Hello CareerPluse");\n  delay(1000);\n}`,
  },
  {
    name: 'MQTT Pub',
    lang: 'esp32_cpp',
    code: `// Lab 01 - MQTT Publisher Firmware\nconst char* TOPIC = "sensors/lab01/temp";\n\nvoid setup() {\n  Serial.begin(115200);\n  Serial.println("MQTT CONNECT broker=local:1883");\n}\n\nvoid loop() {\n  Serial.println("PUB sensors/lab01/temp [QoS1]");\n  delay(1000);\n}`,
  },
  {
    name: 'ESP32 PubSub',
    lang: 'esp32_cpp',
    code: `#include <WiFi.h>\n#include <PubSubClient.h>\n\nconst char* TOPIC = "factory/bay-1/temp";\nWiFiClient espClient;\nPubSubClient client(espClient);\n\nvoid setup() {\n  Serial.begin(115200);\n  WiFi.begin("Lab-IoT-WiFi", "sim-pass");\n  client.setServer("broker.local", 1883);\n  client.connect("esp32-node-01");\n  client.subscribe("factory/bay-1/cmd");\n}\n\nvoid loop() {\n  client.publish(TOPIC, "{\\"tempC\\":24.6}");\n  delay(1200);\n}`,
  },
  {
    name: 'PWM 50%',
    lang: 'arduino_cpp',
    code: `void setup() {\n  Serial.begin(9600);\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(9, 128);\n  Serial.println("PWM duty = 128 (50%)");\n  delay(800);\n}`,
  },
  {
    name: 'ADC A0',
    lang: 'arduino_cpp',
    code: `void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int raw = analogRead(A0);\n  float volts = (raw / 1023.0) * 5.0;\n  Serial.print("ADC="); Serial.print(raw);\n  Serial.print(" V="); Serial.println(volts);\n  delay(600);\n}`,
  },
  {
    name: 'MicroPython LED',
    lang: 'micropython',
    code: `from machine import Pin\n\nled = Pin(2, Pin.OUT)\nled.value(1)\nprint("MicroPython LED ON (GPIO2)")`,
  },
  {
    name: 'JS MQTT',
    lang: 'javascript',
    code: `const topic = "sensors/lab01/temp";\nmqtt.connect("local:1883", "js-node-01");\nmqtt.subscribe("sensors/lab01/#");\nmqtt.publish(topic, JSON.stringify({ tempC: 24.8, unit: "C" }), 1);\nconsole.log("Published to " + topic);`,
  },
];

export function CodeWorkspace({
  code,
  onChangeCode,
  defaultCode,
  mcuState,
  onRunCode,
  onStopCode,
  onResetCode,
  language,
  onChangeLanguage,
  compact = false,
  nexoCodeBanner,
  onRegisterRunAnchor,
}: CodeWorkspaceProps) {
  const [subTab, setSubTab] = useState<'editor' | 'serial' | 'docs'>('editor');
  const [monacoFailed, setMonacoFailed] = useState(false);

  const activeLanguage: FirmwareLanguage =
    language ??
    mcuState.language ??
    (mcuState.boardType === 'esp32_devkit' ? 'esp32_cpp' : 'arduino_cpp');
  const meta = LANGUAGE_META[activeLanguage];
  const isCpp = meta.monacoLanguage === 'cpp';
  const warnings = mcuState.warnings ?? [];
  const mqttCount = mcuState.mqttEvents?.length ?? 0;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSubTab('editor')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              subTab === 'editor' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code ({meta.ext})
          </button>
          <button
            onClick={() => setSubTab('serial')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              subTab === 'serial' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            Serial ({mcuState.serialLines.length})
          </button>
          <button
            onClick={() => setSubTab('docs')}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              subTab === 'docs' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            API Subset
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onChangeLanguage && (
            <select
              aria-label="Firmware language"
              value={activeLanguage}
              onChange={(e) => onChangeLanguage(e.target.value as FirmwareLanguage)}
              className="border border-[#DCDCD6] bg-white px-2 py-1 text-[10.5px] font-medium text-[#141414] focus:border-[#141414] focus:outline-none"
            >
              {FIRMWARE_LANGUAGES.map((id) => (
                <option key={id} value={id}>
                  {LANGUAGE_META[id].label}
                </option>
              ))}
            </select>
          )}
          {subTab === 'editor' && isCpp && (
            <button
              type="button"
              onClick={() => onChangeCode(formatCppCode(code))}
              className="shrink-0 whitespace-nowrap border border-[#DCDCD6] bg-white px-2 py-1 text-[11px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
            >
              Format
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onChangeCode(defaultCode);
              onResetCode();
            }}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap border border-[#DCDCD6] bg-white px-2 py-1 text-[11px] font-medium text-[#5C5C58] hover:bg-[#EEEEEB]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          {mcuState.running ? (
            <button
              type="button"
              onClick={onStopCode}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap bg-[#B42318] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#912018]"
            >
              <Square className="h-3 w-3" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              ref={onRegisterRunAnchor}
              onClick={onRunCode}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
            >
              <Play className="h-3 w-3" />
              Compile &amp; Run
            </button>
          )}
        </div>
      </div>

      {/* Honest runtime mode strip */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EEEEEB] bg-[#F5F5F1] px-3 py-1 text-[10px] text-[#5C5C58]">
        <span className="truncate font-mono">{mcuState.runtimeLabel ?? meta.runtimeBadge}</span>
        <div className="flex shrink-0 items-center gap-2 font-mono">
          {mcuState.wifiStatus?.connected && (
            <span className="inline-flex items-center gap-1 text-[#1D6E48]">
              <Wifi className="h-3 w-3" />
              {mcuState.wifiStatus.ip ?? 'Wi-Fi ON'}
            </span>
          )}
          {mqttCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[#0B74A6]">
              <Radio className="h-3 w-3" />
              MQTT: {mqttCount}
            </span>
          )}
        </div>
      </div>

      {/* Contextual NEXO Code Guidance Banner */}
      {nexoCodeBanner && (
        <div className="border-b border-[#BBE8FB] bg-[#F1FAFE] px-3 py-1.5 text-[10.5px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#141414]">NEXO: {nexoCodeBanner.title}</span>
            {nexoCodeBanner.highlightPins && nexoCodeBanner.highlightPins.length > 0 && (
              <span className="font-mono text-[9.5px] font-semibold text-[#0B74A6]">
                Pins: {nexoCodeBanner.highlightPins.join(', ')}
              </span>
            )}
          </div>
          {nexoCodeBanner.missing && nexoCodeBanner.missing.length > 0 && (
            <div className="mt-0.5 text-[10px] text-[#7A271A]">
              Check: {nexoCodeBanner.missing.join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* Compilation error banner */}
      {mcuState.compileError && (
        <div className="border-b border-[#F3C6C3] bg-[#FEF3F2] px-3 py-1.5 font-mono text-[11px] text-[#B42318]">
          Error{mcuState.compileErrorLine ? ` (line ${mcuState.compileErrorLine})` : ''}: {mcuState.compileError}
        </div>
      )}

      {/* Compiler / library warnings banner */}
      {!mcuState.compileError && warnings.length > 0 && (
        <div className="border-b border-[#F2E0A6] bg-[#FFFBEB] px-3 py-1.5 font-mono text-[10.5px] text-[#855B14]">
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="space-y-0.5">
              {warnings.slice(0, 3).map((w, idx) => (
                <div key={idx}>
                  Line {w.line}: {w.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      {subTab === 'editor' && (
        <div className="flex flex-1 flex-col min-h-0">
          <div className={`flex-1 ${compact ? 'min-h-[210px]' : 'min-h-[280px]'} border-b border-[#EEEEEB]`}>
            {!monacoFailed ? (
              <Editor
                height="100%"
                language={meta.monacoLanguage}
                value={code}
                onChange={(val) => onChangeCode(val ?? '')}
                theme="vs"
                onMount={(editor) => {
                  editor.updateOptions({
                    fontSize: 12,
                    fontFamily: '"IBM Plex Mono", monospace',
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: 'on',
                    tabSize: meta.monacoLanguage === 'python' ? 4 : 2,
                    padding: { top: 10, bottom: 10 },
                  });
                }}
                loading={
                  <textarea
                    value={code}
                    onChange={(e) => onChangeCode(e.target.value)}
                    spellCheck={false}
                    className="h-full w-full resize-none bg-[#FAFAF8] p-3 font-mono text-[12px] leading-relaxed text-[#141414] focus:outline-none"
                  />
                }
              />
            ) : (
              <textarea
                value={code}
                onChange={(e) => onChangeCode(e.target.value)}
                spellCheck={false}
                className="h-full w-full resize-none bg-[#FAFAF8] p-3 font-mono text-[12px] leading-relaxed text-[#141414] focus:outline-none"
              />
            )}
          </div>
          {/* Quick starter examples + editor fallback */}
          <div className="flex items-center justify-between gap-2 bg-[#FAFAF8] px-3 py-1.5 text-[10px] text-[#5C5C58]">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="shrink-0 font-medium">Examples:</span>
              {CODE_EXAMPLES.map((ex) => (
                <button
                  key={ex.name}
                  onClick={() => {
                    if (onChangeLanguage) onChangeLanguage(ex.lang);
                    onChangeCode(ex.code);
                  }}
                  className="shrink-0 border border-[#DCDCD6] bg-white px-2 py-0.5 text-[10px] text-[#141414] hover:bg-[#EEEEEB]"
                >
                  {ex.name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setMonacoFailed((v) => !v)}
              className="shrink-0 text-[10px] underline hover:text-[#141414]"
            >
              {monacoFailed ? 'Use Monaco' : 'Plain Editor'}
            </button>
          </div>
        </div>
      )}

      {subTab === 'serial' && (
        <div className="flex flex-1 flex-col min-h-0 bg-[#161719]">
          {(mcuState.wifiStatus?.connected || mqttCount > 0) && (
            <div className="flex flex-wrap items-center gap-3 border-b border-[#2C2F36] bg-[#1E2128] px-3 py-1.5 font-mono text-[10.5px]">
              {mcuState.wifiStatus?.connected && (
                <span className="text-[#4ADE80]">
                  WiFi: {mcuState.wifiStatus.ssid ?? 'connected'} ({mcuState.wifiStatus.ip ?? '192.168.1.48'})
                </span>
              )}
              {mqttCount > 0 && (
                <span className="text-[#38BDF8]">
                  MQTT Broker Events: {mqttCount} (synced to IoT Console)
                </span>
              )}
            </div>
          )}
          <div className="cp-scroll flex-1 overflow-y-auto p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB]">
            {mcuState.serialLines.length === 0 ? (
              <div className="text-[#8E939D]">
                Serial monitor idle. Write {meta.shortLabel} code and click Compile &amp; Run.
              </div>
            ) : (
              mcuState.serialLines.map((line, i) => (
                <div key={i} className="whitespace-pre-wrap">
                  <span className="mr-2 select-none text-[#646973] tabular-nums">
                    {String(i + 1).padStart(3, '0')}
                  </span>
                  {line}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'docs' && (
        <div className="cp-scroll flex-1 overflow-y-auto p-3 space-y-2">
          <div className="text-[11px] font-semibold text-[#141414]">
            {meta.label} — Educational Simulator Runtime
          </div>
          <p className="text-[11px] text-[#5C5C58]">{meta.description}</p>
          <p className="text-[10.5px] text-[#5C5C58]">
            Board context: {mcuState.boardType === 'esp32_devkit' ? 'ESP32 · 3.3V · 12-bit ADC · GPIO 0–39' : 'Arduino UNO · 5V · 10-bit ADC · D0–D13 / A0–A5'}.
            Zero eval() / no native compiler flashing.
          </p>
          <div className="divide-y divide-[#EEEEEB] border-y border-[#DCDCD6]">
            {SUPPORTED_CPP_DOCS.map((item) => (
              <div key={item.fn} className="py-2">
                <div className="font-mono text-[11px] font-semibold text-[#141414]">{item.fn}</div>
                <div className="text-[11px] text-[#5C5C58]">{item.desc}</div>
              </div>
            ))}
          </div>
          <div className="pt-1 text-[10.5px] text-[#5C5C58]">
            MicroPython (.py) routes to the safe Python robotics runtime (Pin, PWM, ADC, print). JavaScript (.js) routes to a safe IoT scripting subset (console.log, GPIO helpers, mqtt.publish).
          </div>
        </div>
      )}
    </div>
  );
}
