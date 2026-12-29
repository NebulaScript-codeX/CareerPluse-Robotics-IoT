import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Lightbulb,
  Info,
  Target,
  CheckCircle2,
  Cable,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Layers,
  Eye,
} from 'lucide-react';
import type { LabAlert, LabMeta, TelemetryMetric } from '../core/types';
import type { TerminalPin, WireConnection, WorkshopMode } from '../workshop/types';

export interface HintStepInfo {
  index: number;
  total: number;
  title: string;
  instruction: string;
  why: string;
  hint: string;
  targetLabel?: string;
  targetPins?: [string, string];
  expectedOutcome?: string;
  completed: boolean;
  status?: string;
  onPrev?: () => void;
  onNext?: () => void;
}

export interface HintModalProps {
  open: boolean;
  onClose: () => void;
  lab: LabMeta;
  activeStationId?: string;
  mode: WorkshopMode;
  missionTitle: string;
  missionTier: string;
  missionObjective: string;
  missionHint: string;
  stepInfo?: HintStepInfo;
  pins: TerminalPin[];
  wires: WireConnection[];
  activeTargetPins?: [string, string];
  needsTargetWire: boolean;
  targetWireLabel: string | null;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
  onOpenWiringTab?: () => void;
}

interface Hotspot {
  id: string;
  label: string;
  detail: string;
  badge?: string;
  accent?: string;
}

function DiagramShell({
  children,
  activeSpot,
  spots,
}: {
  children: React.ReactNode;
  activeSpot: Hotspot | null;
  spots: Hotspot[];
}) {
  return (
    <div className="flex flex-col">
      <div
        className="relative rounded-[4px] border border-[#d8dce3] bg-[#fafbfc] overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(#d8dce3 0.8px, transparent 0.8px)',
          backgroundSize: '14px 14px',
        }}
      >
        <div className="w-full flex items-center justify-center p-2.5 sm:p-3">
          {children}
        </div>
      </div>

      {/* Live interactive callout readout bar */}
      <div className="mt-2 min-h-[38px] px-3 py-1.5 rounded-[4px] border border-[#e3e6ec] bg-white flex items-center justify-between gap-3">
        {activeSpot ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: activeSpot.accent ?? '#0e7c86' }}
              />
              <span className="text-[11px] font-semibold text-[#14171d] shrink-0">
                {activeSpot.label}
              </span>
              <span className="text-[10.5px] text-[#4e5563] leading-snug">
                {activeSpot.detail}
              </span>
            </div>
            {activeSpot.badge && (
              <span className="font-mono-tech text-[9.5px] px-1.5 py-[1px] rounded-[2px] bg-[#f3f4f6] border border-[#d8dce3] text-[#4e5563] shrink-0">
                {activeSpot.badge}
              </span>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between w-full gap-2 text-[10.5px] text-[#737b8b]">
            <span>Click or hover any component on the blueprint to inspect its role and specification.</span>
            <span className="font-mono-tech text-[9.5px] shrink-0 hidden sm:inline">
              {spots.length} callouts
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function InteractiveNode({
  id,
  selectedId,
  onSelect,
  children,
}: {
  id: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}) {
  const active = selectedId === id;
  return (
    <g
      role="button"
      tabIndex={0}
      onClick={() => onSelect(id)}
      onMouseEnter={() => onSelect(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(id);
        }
      }}
      style={{ cursor: 'pointer', outline: 'none' }}
      opacity={selectedId && !active ? 0.62 : 1}
    >
      {children}
    </g>
  );
}

function useStepKey(stepInfo?: HintStepInfo) {
  return `${stepInfo?.index ?? -1}:${(stepInfo?.title ?? '').toLowerCase()}`;
}

function BlueprintDiagram({
  labId,
  activeStationId,
  stepInfo,
  activeTargetPins,
  wires,
}: {
  labId: string;
  activeStationId?: string;
  stepInfo?: HintStepInfo;
  activeTargetPins?: [string, string];
  wires: WireConnection[];
}) {
  const diagramId =
    activeStationId === 'motor-controller'
      ? 'motor-controller'
      : activeStationId === 'sensor-lab'
      ? 'sensor-lab'
      : labId;

  const stepText = `${stepInfo?.title ?? ''} ${stepInfo?.instruction ?? ''} ${stepInfo?.hint ?? ''}`.toLowerCase();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const stepKey = useStepKey(stepInfo);

  useEffect(() => {
    setSelectedId(null);
  }, [diagramId, stepKey]);

  const isLinked = (a: string, b: string) => {
    const key = [a, b].sort().join('__');
    return wires.some((w) => w.id === key && w.valid);
  };

  const renderByDiagram = () => {
    // 1. 3D Robot Builder
    if (diagramId === 'robot-builder') {
      const spots: Hotspot[] = [
        { id: 'chassis', label: 'Chassis Deck', detail: 'Structural aluminum frame anchoring motors, battery, and controller.', badge: 'BASE', accent: '#334155' },
        { id: 'motors', label: 'Drive Motors (L/R)', detail: 'Twin geared DC motors mounted to left/right front brackets.', badge: '2× DC', accent: '#0e7c86' },
        { id: 'wheels', label: 'Traction Wheels', detail: 'High-grip rubber wheels coupled directly onto motor output shafts.', badge: '65 mm', accent: '#14171d' },
        { id: 'battery', label: 'LiPo Battery Pack', detail: 'Supplies regulated power rail to MCU VIN and motor driver.', badge: '7.4–11.1 V', accent: '#c23030' },
        { id: 'mcu', label: 'Control Board', detail: 'Processes sensor echo pulses and commands motor PWM channels.', badge: 'LOGIC', accent: '#1b7f4b' },
        { id: 'ultrasonic', label: 'Ultrasonic Sensor', detail: 'Front-facing HC-SR04 mounted on forward deck for obstacle distance.', badge: 'D9/D10', accent: '#c5960a' },
      ];
      const autoSpot = stepText.includes('wheel')
        ? 'wheels'
        : stepText.includes('motor')
        ? 'motors'
        : stepText.includes('battery') || stepText.includes('power')
        ? 'battery'
        : stepText.includes('control') || stepText.includes('board')
        ? 'mcu'
        : stepText.includes('ultrasonic') || stepText.includes('sensor')
        ? 'ultrasonic'
        : 'chassis';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 210" className="w-full max-w-[560px] h-auto">
            {/* Dimension guides */}
            <line x1="140" y1="22" x2="420" y2="22" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
            <text x="280" y="16" textAnchor="middle" fontSize="9" fill="#737b8b" fontFamily="monospace">TOP-DOWN ASSEMBLY VIEW · FRONT ↑</text>

            {/* Wheels */}
            <InteractiveNode id="wheels" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="128" y="64" width="26" height="58" rx="4" fill={hi('wheels') ? '#14171d' : '#4e5563'} stroke={hi('wheels') ? '#c5960a' : '#14171d'} strokeWidth={hi('wheels') ? 2.5 : 1} />
              <rect x="406" y="64" width="26" height="58" rx="4" fill={hi('wheels') ? '#14171d' : '#4e5563'} stroke={hi('wheels') ? '#c5960a' : '#14171d'} strokeWidth={hi('wheels') ? 2.5 : 1} />
              <text x="116" y="96" textAnchor="end" fontSize="9" fill="#4e5563" fontFamily="monospace">L-WHL</text>
              <text x="444" y="96" textAnchor="start" fontSize="9" fill="#4e5563" fontFamily="monospace">R-WHL</text>
            </InteractiveNode>

            {/* Chassis Deck */}
            <InteractiveNode id="chassis" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="166" y="44" width="228" height="140" rx="8" fill={hi('chassis') ? '#eaedf1' : '#f3f4f6'} stroke={hi('chassis') ? '#c5960a' : '#64748b'} strokeWidth={hi('chassis') ? 2.5 : 1.5} />
              <circle cx="280" cy="170" r="9" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
              <text x="280" y="198" textAnchor="middle" fontSize="9" fill="#737b8b" fontFamily="monospace">CASTER</text>
            </InteractiveNode>

            {/* Motors */}
            <InteractiveNode id="motors" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="158" y="76" width="52" height="34" rx="3" fill={hi('motors') ? '#edf6f7' : '#ffffff'} stroke={hi('motors') ? '#0e7c86' : '#64748b'} strokeWidth={hi('motors') ? 2.2 : 1.2} />
              <rect x="350" y="76" width="52" height="34" rx="3" fill={hi('motors') ? '#edf6f7' : '#ffffff'} stroke={hi('motors') ? '#0e7c86' : '#64748b'} strokeWidth={hi('motors') ? 2.2 : 1.2} />
              <text x="184" y="96" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#14171d" fontFamily="monospace">M1</text>
              <text x="376" y="96" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#14171d" fontFamily="monospace">M2</text>
            </InteractiveNode>

            {/* Battery */}
            <InteractiveNode id="battery" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="224" y="128" width="112" height="32" rx="3" fill={hi('battery') ? '#fdf2f2' : '#ffffff'} stroke={hi('battery') ? '#c23030' : '#94a3b8'} strokeWidth={hi('battery') ? 2.2 : 1.2} />
              <text x="280" y="147" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">LiPo BAT+ / GND</text>
            </InteractiveNode>

            {/* MCU */}
            <InteractiveNode id="mcu" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="224" y="78" width="112" height="40" rx="3" fill={hi('mcu') ? '#eef6f1' : '#ffffff'} stroke={hi('mcu') ? '#1b7f4b' : '#64748b'} strokeWidth={hi('mcu') ? 2.2 : 1.2} />
              <text x="280" y="96" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">CONTROL BOARD</text>
              <text x="280" y="109" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">VIN · GND · D9/D10</text>
            </InteractiveNode>

            {/* Wiring links */}
            <line x1="280" y1="128" x2="280" y2="118" stroke={isLinked('BAT+', 'MCU_VIN') ? '#1b7f4b' : '#c5960a'} strokeWidth="2" strokeDasharray={isLinked('BAT+', 'MCU_VIN') ? undefined : '3 2'} />
            <line x1="280" y1="78" x2="280" y2="62" stroke={isLinked('MCU_D9', 'US_TRIG') ? '#1b7f4b' : '#0e7c86'} strokeWidth="2" strokeDasharray={isLinked('MCU_D9', 'US_TRIG') ? undefined : '3 2'} />

            {/* Ultrasonic Sensor */}
            <InteractiveNode id="ultrasonic" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="242" y="34" width="76" height="28" rx="3" fill={hi('ultrasonic') ? '#faf7f0' : '#ffffff'} stroke={hi('ultrasonic') ? '#c5960a' : '#64748b'} strokeWidth={hi('ultrasonic') ? 2.2 : 1.2} />
              <circle cx="262" cy="48" r="7" fill="none" stroke="#14171d" strokeWidth="1.5" />
              <circle cx="298" cy="48" r="7" fill="none" stroke="#14171d" strokeWidth="1.5" />
              <text x="330" y="51" fontSize="8.5" fill="#4e5563" fontFamily="monospace">HC-SR04</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 2. Motor Controller Station (embedded in Lab 01)
    if (diagramId === 'motor-controller') {
      const spots: Hotspot[] = [
        { id: 'psu', label: '12 V Power Supply', detail: 'Provides high-current motor power to L298N VS & common GND.', badge: '12 V DC', accent: '#c23030' },
        { id: 'mcu', label: 'MCU Logic Stage', detail: 'Drives ENA PWM (speed) and IN1/IN2 (H-bridge direction).', badge: '5 V LOGIC', accent: '#0e7c86' },
        { id: 'driver', label: 'L298N H-Bridge', detail: 'Switches polarity across OUT1/OUT2 to drive forward or reverse.', badge: 'DUAL H', accent: '#334155' },
        { id: 'motor', label: 'DC Motor A', detail: 'Target ≥ 100 RPM with safe torque margin to avoid stall.', badge: 'ACTUATOR', accent: '#1b7f4b' },
      ];
      const autoSpot = stepText.includes('supply') || stepText.includes('ground')
        ? 'psu'
        : stepText.includes('pwm') || stepText.includes('logic')
        ? 'mcu'
        : stepText.includes('rpm') || stepText.includes('output') || stepText.includes('spin')
        ? 'motor'
        : 'driver';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            <InteractiveNode id="mcu" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="26" y="34" width="126" height="92" rx="4" fill={hi('mcu') ? '#edf6f7' : '#ffffff'} stroke={hi('mcu') ? '#0e7c86' : '#94a3b8'} strokeWidth={hi('mcu') ? 2.2 : 1.3} />
              <text x="89" y="54" textAnchor="middle" fontSize="10" fontWeight="600" fill="#14171d" fontFamily="monospace">MCU LOGIC</text>
              <text x="142" y="76" textAnchor="end" fontSize="8.5" fill="#4e5563" fontFamily="monospace">ENA (PWM)</text>
              <text x="142" y="92" textAnchor="end" fontSize="8.5" fill="#4e5563" fontFamily="monospace">IN1 / IN2</text>
              <text x="142" y="110" textAnchor="end" fontSize="8.5" fill="#0e7c86" fontFamily="monospace">GND REF</text>
            </InteractiveNode>

            <InteractiveNode id="psu" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="218" y="138" width="124" height="38" rx="4" fill={hi('psu') ? '#fdf2f2' : '#ffffff'} stroke={hi('psu') ? '#c23030' : '#94a3b8'} strokeWidth={hi('psu') ? 2.2 : 1.3} />
              <text x="280" y="156" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">12V PSU</text>
              <text x="280" y="168" textAnchor="middle" fontSize="8" fill="#c23030" fontFamily="monospace">VS (+12V) · GND</text>
            </InteractiveNode>

            <InteractiveNode id="driver" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="210" y="28" width="140" height="86" rx="4" fill={hi('driver') ? '#eaedf1' : '#ffffff'} stroke={hi('driver') ? '#334155' : '#64748b'} strokeWidth={hi('driver') ? 2.2 : 1.4} />
              <text x="280" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#14171d" fontFamily="monospace">L298N H-BRIDGE</text>
              <rect x="242" y="60" width="76" height="38" rx="2" fill="#f7f8fa" stroke="#cbd5e1" strokeWidth="1" />
              <text x="280" y="83" textAnchor="middle" fontSize="8.5" fill="#4e5563" fontFamily="monospace">Q1–Q4 BRIDGE</text>
            </InteractiveNode>

            <InteractiveNode id="motor" selectedId={activeId} onSelect={setSelectedId}>
              <circle cx="468" cy="72" r="40" fill={hi('motor') ? '#eef6f1' : '#ffffff'} stroke={hi('motor') ? '#1b7f4b' : '#64748b'} strokeWidth={hi('motor') ? 2.2 : 1.4} />
              <circle cx="468" cy="72" r="10" fill="#14171d" />
              <text x="468" y="128" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">DC MOTOR A</text>
              <text x="468" y="140" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">OUT1 / OUT2</text>
            </InteractiveNode>

            {/* Signal lines */}
            <line x1="152" y1="73" x2="210" y2="73" stroke="#c5960a" strokeWidth="2" />
            <line x1="152" y1="89" x2="210" y2="89" stroke="#0e7c86" strokeWidth="2" />
            <path d="M152 108 L184 108 L184 157 L218 157" fill="none" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 2" />
            <line x1="262" y1="138" x2="262" y2="114" stroke="#c23030" strokeWidth="2" />
            <line x1="298" y1="138" x2="298" y2="114" stroke="#334155" strokeWidth="2" />
            <line x1="350" y1="62" x2="429" y2="62" stroke="#1b7f4b" strokeWidth="2" />
            <line x1="350" y1="82" x2="429" y2="82" stroke="#0e7c86" strokeWidth="2" />
          </svg>
        </DiagramShell>
      );
    }

    // 3. Electronics Lab
    if (diagramId === 'electronics') {
      const spots: Hotspot[] = [
        { id: 'psu', label: 'DC Bench Supply', detail: 'Provides adjustable voltage above LED forward drop (~2.0 V).', badge: '5 V–9 V', accent: '#c23030' },
        { id: 'r1', label: 'Resistor R1', detail: 'Limits loop current via I = (V_s − V_f) / R1 into the safe 10–22 mA band.', badge: '220–470 Ω', accent: '#c5960a' },
        { id: 'led', label: 'LED Load', detail: 'Anode (+) faces positive supply; reverse polarity blocks current.', badge: '10–22 mA', accent: '#1b7f4b' },
        { id: 'switch', label: 'Loop Switch', detail: 'Closes the series circuit so electrons return cleanly to GND.', badge: 'CLOSED', accent: '#0e7c86' },
      ];
      const autoSpot = stepText.includes('current') || stepText.includes('tune')
        ? 'r1'
        : stepText.includes('energize') || stepText.includes('switch')
        ? 'switch'
        : stepText.includes('wire')
        ? 'psu'
        : 'led';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            {/* Series loop rectangle */}
            <path d="M90 140 L90 54 L210 54 M296 54 L418 54 L418 76 M418 118 L418 140 L292 140 M220 140 L90 140" fill="none" stroke="#334155" strokeWidth="2" />

            {/* Supply */}
            <InteractiveNode id="psu" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="44" y="72" width="92" height="52" rx="4" fill={hi('psu') ? '#fdf2f2' : '#ffffff'} stroke={hi('psu') ? '#c23030' : '#64748b'} strokeWidth={hi('psu') ? 2.2 : 1.4} />
              <text x="90" y="94" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">DC SUPPLY</text>
              <text x="90" y="109" textAnchor="middle" fontSize="8.5" fill="#c23030" fontFamily="monospace">+Vs / GND</text>
            </InteractiveNode>

            {/* Resistor */}
            <InteractiveNode id="r1" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="210" y="40" width="86" height="28" rx="3" fill={hi('r1') ? '#faf7f0' : '#ffffff'} stroke={hi('r1') ? '#c5960a' : '#64748b'} strokeWidth={hi('r1') ? 2.2 : 1.4} />
              <polyline points="222,54 228,46 236,62 244,46 252,62 260,46 268,62 276,46 282,54" fill="none" stroke="#14171d" strokeWidth="1.6" />
              <text x="253" y="28" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">R1 LIMITER</text>
            </InteractiveNode>

            {/* LED */}
            <InteractiveNode id="led" selectedId={activeId} onSelect={setSelectedId}>
              <circle cx="418" cy="97" r="26" fill={hi('led') ? '#eef6f1' : '#ffffff'} stroke={hi('led') ? '#1b7f4b' : '#64748b'} strokeWidth={hi('led') ? 2.2 : 1.4} />
              <polygon points="408,87 428,87 418,105" fill="#1b7f4b" opacity={hi('led') ? 1 : 0.7} />
              <line x1="406" y1="106" x2="430" y2="106" stroke="#14171d" strokeWidth="2" />
              <text x="462" y="95" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">LED LOAD</text>
              <text x="462" y="108" fontSize="8" fill="#1b7f4b" fontFamily="monospace">A(+) → K(−)</text>
            </InteractiveNode>

            {/* Switch */}
            <InteractiveNode id="switch" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="218" y="124" width="76" height="32" rx="4" fill={hi('switch') ? '#edf6f7' : '#ffffff'} stroke={hi('switch') ? '#0e7c86' : '#64748b'} strokeWidth={hi('switch') ? 2.2 : 1.4} />
              <circle cx="234" cy="140" r="3" fill="#14171d" />
              <circle cx="278" cy="140" r="3" fill="#14171d" />
              <line x1="234" y1="140" x2="278" y2="140" stroke="#0e7c86" strokeWidth="2" />
              <text x="256" y="172" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">RETURN SWITCH</text>
            </InteractiveNode>

            {/* Safe current band callout */}
            <rect x="202" y="79" width="110" height="32" rx="3" fill="#ffffff" stroke="#d8dce3" />
            <text x="257" y="92" textAnchor="middle" fontSize="8" fill="#737b8b" fontFamily="monospace">OHM&apos;S LAW</text>
            <text x="257" y="104" textAnchor="middle" fontSize="9" fontWeight="600" fill="#0e7c86" fontFamily="monospace">I = (Vs − Vf) / R</text>
          </svg>
        </DiagramShell>
      );
    }

    // 4. Microcontroller Lab
    if (diagramId === 'microcontroller') {
      const spots: Hotspot[] = [
        { id: 'board', label: 'MCU Board', detail: 'Compiles C++/Arduino sketch and drives GPIO/PWM outputs at 5V/3.3V.', badge: 'UNO / ESP32', accent: '#1b7f4b' },
        { id: 'd9', label: 'D9 Output', detail: 'Drives status LED or PWM peripheral when pinMode(9, OUTPUT) runs.', badge: 'GPIO D9', accent: '#c5960a' },
        { id: 'periph', label: 'Servo / Button', detail: 'Bidirectional I/O pins for button inputs and servo angle sweeps.', badge: 'D2 / D6', accent: '#0e7c86' },
        { id: 'serial', label: 'Serial UART', detail: 'Streams telemetry logs to the docked Serial Monitor at 9600+ baud.', badge: 'TX / RX', accent: '#334155' },
      ];
      const autoSpot = stepText.includes('wire') || stepText.includes('gpio')
        ? 'd9'
        : stepText.includes('serial') || stepText.includes('inspect')
        ? 'serial'
        : stepText.includes('compile')
        ? 'periph'
        : 'board';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            <InteractiveNode id="board" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="190" y="34" width="160" height="122" rx="6" fill={hi('board') ? '#eef6f1' : '#ffffff'} stroke={hi('board') ? '#1b7f4b' : '#64748b'} strokeWidth={hi('board') ? 2.2 : 1.5} />
              <text x="270" y="60" textAnchor="middle" fontSize="11" fontWeight="700" fill="#14171d" fontFamily="monospace">MCU CORE</text>
              <rect x="235" y="74" width="70" height="44" rx="2" fill="#14171d" />
              <text x="270" y="100" textAnchor="middle" fontSize="8.5" fill="#ffffff" fontFamily="monospace">IC · FW</text>
              <text x="270" y="142" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">setup() → loop()</text>
            </InteractiveNode>

            <InteractiveNode id="d9" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="414" y="30" width="120" height="40" rx="4" fill={hi('d9') ? '#faf7f0' : '#ffffff'} stroke={hi('d9') ? '#c5960a' : '#94a3b8'} strokeWidth={hi('d9') ? 2.2 : 1.3} />
              <text x="474" y="48" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">D9 LED / PWM</text>
              <text x="474" y="61" textAnchor="middle" fontSize="8" fill="#8f6c05" fontFamily="monospace">digitalWrite / PWM</text>
            </InteractiveNode>
            <line x1="350" y1="50" x2="414" y2="50" stroke="#c5960a" strokeWidth="2" />

            <InteractiveNode id="periph" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="414" y="88" width="120" height="48" rx="4" fill={hi('periph') ? '#edf6f7' : '#ffffff'} stroke={hi('periph') ? '#0e7c86' : '#94a3b8'} strokeWidth={hi('periph') ? 2.2 : 1.3} />
              <text x="474" y="108" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">BTN · SERVO</text>
              <text x="474" y="122" textAnchor="middle" fontSize="8" fill="#0e7c86" fontFamily="monospace">EXT PERIPHERALS</text>
            </InteractiveNode>
            <line x1="350" y1="112" x2="414" y2="112" stroke="#0e7c86" strokeWidth="2" />

            <InteractiveNode id="serial" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="26" y="68" width="116" height="58" rx="4" fill={hi('serial') ? '#eaedf1' : '#ffffff'} stroke={hi('serial') ? '#334155' : '#94a3b8'} strokeWidth={hi('serial') ? 2.2 : 1.3} />
              <text x="84" y="92" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">SERIAL MON</text>
              <text x="84" y="106" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">UART · 9600 baud</text>
            </InteractiveNode>
            <line x1="142" y1="97" x2="190" y2="97" stroke="#334155" strokeWidth="2" strokeDasharray="3 2" />
          </svg>
        </DiagramShell>
      );
    }

    // 5. Autonomous Navigation
    if (diagramId === 'navigation') {
      const spots: Hotspot[] = [
        { id: 'rover', label: 'Autonomous Rover', detail: 'Follows planned A* waypoints using wired drive motors.', badge: 'START', accent: '#14171d' },
        { id: 'lidar', label: '5-Beam LiDAR Sweep', detail: 'Measures forward arc clearances to detect obstacles before collision.', badge: 'RAY 1–5', accent: '#0e7c86' },
        { id: 'obstacles', label: 'Arena Obstacles', detail: 'Forces dynamic A* replanning around blocked grid cells.', badge: 'BLOCKERS', accent: '#c5960a' },
        { id: 'goal', label: 'Goal Beacon', detail: 'Target cell verified when rover arrives collision-free.', badge: 'TARGET', accent: '#1b7f4b' },
      ];
      const autoSpot = stepText.includes('obstacle')
        ? 'obstacles'
        : stepText.includes('lidar') || stepText.includes('speed')
        ? 'lidar'
        : stepText.includes('launch') || stepText.includes('run')
        ? 'goal'
        : 'rover';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            <rect x="60" y="20" width="440" height="150" rx="4" fill="#ffffff" stroke="#d8dce3" strokeWidth="1.5" />
            {/* Planned A* path */}
            <path d="M112 128 Q195 128 232 90 T370 62 L442 62" fill="none" stroke="#0e7c86" strokeWidth="2.5" strokeDasharray="6 4" />

            {/* LiDAR cone */}
            <InteractiveNode id="lidar" selectedId={activeId} onSelect={setSelectedId}>
              <path d="M112 128 L190 76 L216 112 L200 156 Z" fill="#0e7c86" opacity={hi('lidar') ? 0.22 : 0.1} stroke={hi('lidar') ? '#0e7c86' : 'transparent'} strokeWidth="1.5" />
              <line x1="112" y1="128" x2="196" y2="92" stroke="#0e7c86" strokeWidth="1" opacity="0.7" />
              <line x1="112" y1="128" x2="210" y2="122" stroke="#0e7c86" strokeWidth="1" opacity="0.7" />
              <text x="166" y="70" fontSize="8" fill="#0e7c86" fontFamily="monospace">LiDAR FAN</text>
            </InteractiveNode>

            {/* Obstacles */}
            <InteractiveNode id="obstacles" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="244" y="106" width="54" height="42" rx="3" fill={hi('obstacles') ? '#faf7f0' : '#eaedf1'} stroke={hi('obstacles') ? '#c5960a' : '#64748b'} strokeWidth={hi('obstacles') ? 2.2 : 1.3} />
              <rect x="318" y="34" width="46" height="46" rx="3" fill={hi('obstacles') ? '#faf7f0' : '#eaedf1'} stroke={hi('obstacles') ? '#c5960a' : '#64748b'} strokeWidth={hi('obstacles') ? 2.2 : 1.3} />
              <text x="271" y="131" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">OBS-1</text>
              <text x="341" y="61" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">OBS-2</text>
            </InteractiveNode>

            {/* Rover */}
            <InteractiveNode id="rover" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="92" y="112" width="40" height="32" rx="4" fill={hi('rover') ? '#14171d' : '#334155'} stroke={hi('rover') ? '#c5960a' : '#14171d'} strokeWidth={hi('rover') ? 2.5 : 1} />
              <text x="112" y="131" textAnchor="middle" fontSize="8" fontWeight="600" fill="#ffffff" fontFamily="monospace">RVR</text>
            </InteractiveNode>

            {/* Goal */}
            <InteractiveNode id="goal" selectedId={activeId} onSelect={setSelectedId}>
              <circle cx="448" cy="62" r="20" fill={hi('goal') ? '#eef6f1' : '#ffffff'} stroke="#1b7f4b" strokeWidth={hi('goal') ? 2.6 : 1.6} />
              <circle cx="448" cy="62" r="7" fill="#1b7f4b" />
              <text x="448" y="96" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#1b7f4b" fontFamily="monospace">GOAL</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 6. Sensor Lab Station (embedded in Lab 04)
    if (diagramId === 'sensor-lab') {
      const spots: Hotspot[] = [
        { id: 'sensor', label: 'HC-SR04 / IR Module', detail: 'Emits 40 kHz acoustic ping or 940 nm IR pulse and captures echo.', badge: 'TX / RX', accent: '#334155' },
        { id: 'deadzone', label: 'Dead Zone (< 3 cm)', detail: 'Echo returns before receiver settles — keep target beyond 3 cm.', badge: '< 3 cm', accent: '#c23030' },
        { id: 'wave', label: 'Time-of-Flight Wave', detail: 'Distance (cm) = (echoTime µs × 0.0343) / 2.', badge: 'ToF ECHO', accent: '#0e7c86' },
        { id: 'target', label: 'Reflective Target', detail: 'Matte black absorbs 86% of IR; white/metallic surfaces reflect strongly.', badge: 'ALBEDO', accent: '#c5960a' },
      ];
      const autoSpot = stepText.includes('wire')
        ? 'sensor'
        : stepText.includes('ir') || stepText.includes('material')
        ? 'target'
        : stepText.includes('near') || stepText.includes('range')
        ? 'wave'
        : 'sensor';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 180" className="w-full max-w-[560px] h-auto">
            <InteractiveNode id="sensor" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="44" y="54" width="76" height="72" rx="4" fill={hi('sensor') ? '#eaedf1' : '#ffffff'} stroke={hi('sensor') ? '#334155' : '#64748b'} strokeWidth={hi('sensor') ? 2.2 : 1.4} />
              <circle cx="82" cy="76" r="10" fill="none" stroke="#14171d" strokeWidth="1.5" />
              <circle cx="82" cy="106" r="10" fill="none" stroke="#14171d" strokeWidth="1.5" />
              <text x="82" y="144" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">TRANSDUCER</text>
            </InteractiveNode>

            <InteractiveNode id="deadzone" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="122" y="42" width="44" height="96" fill="#c23030" opacity={hi('deadzone') ? 0.18 : 0.08} stroke="#c23030" strokeWidth="1" strokeDasharray="3 2" />
              <text x="144" y="34" textAnchor="middle" fontSize="7.5" fill="#c23030" fontFamily="monospace">&lt;3cm</text>
            </InteractiveNode>

            <InteractiveNode id="wave" selectedId={activeId} onSelect={setSelectedId}>
              {[200, 250, 300, 350, 400].map((x, idx) => (
                <path key={x} d={`M${x} ${64 - idx * 3} Q${x + 14} 90 ${x} ${116 + idx * 3}`} fill="none" stroke="#0e7c86" strokeWidth={hi('wave') ? 2.4 : 1.6} opacity={1 - idx * 0.12} />
              ))}
              <text x="295" y="156" textAnchor="middle" fontSize="8.5" fill="#0e7c86" fontFamily="monospace">d = (t_echo × 0.0343) / 2</text>
            </InteractiveNode>

            <InteractiveNode id="target" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="444" y="38" width="26" height="104" rx="2" fill={hi('target') ? '#faf7f0' : '#eaedf1'} stroke={hi('target') ? '#c5960a' : '#64748b'} strokeWidth={hi('target') ? 2.2 : 1.4} />
              <text x="457" y="158" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">TARGET</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 7. IoT Connectivity Lab
    if (diagramId === 'iot') {
      const spots: Hotspot[] = [
        { id: 'nodes', label: 'Field Nodes (A–C)', detail: 'Publish JSON sensor payloads (temp, vib, power) to the edge gateway.', badge: 'MQTT PUB', accent: '#c5960a' },
        { id: 'gateway', label: 'Edge Gateway', detail: 'Aggregates local sensor buses and buffers packets during outages.', badge: 'GW-LTE', accent: '#334155' },
        { id: 'broker', label: 'Cloud Broker', detail: 'Routes wildcard topics (factory/+/temp) and returns QoS PUBACKs.', badge: 'TLS 1.3', accent: '#0e7c86' },
      ];
      const autoSpot = stepText.includes('broker') || stepText.includes('gateway')
        ? 'gateway'
        : stepText.includes('payload') || stepText.includes('json')
        ? 'broker'
        : 'nodes';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            <InteractiveNode id="nodes" selectedId={activeId} onSelect={setSelectedId}>
              {[
                { y: 34, label: 'NODE A · TEMP', link: isLinked('NODE_1', 'GW_IN') },
                { y: 78, label: 'NODE B · VIB', link: isLinked('NODE_2', 'GW_IN') },
                { y: 122, label: 'NODE C · PWR', link: isLinked('NODE_3', 'GW_IN') },
              ].map((n) => (
                <g key={n.label}>
                  <line x1="158" y1={n.y + 18} x2="232" y2="96" stroke={n.link ? '#1b7f4b' : '#c5960a'} strokeWidth="2" strokeDasharray={n.link ? undefined : '4 3'} />
                  <rect x="34" y={n.y} width="124" height="36" rx="4" fill={hi('nodes') ? '#faf7f0' : '#ffffff'} stroke={hi('nodes') ? '#c5960a' : '#94a3b8'} strokeWidth={hi('nodes') ? 2.2 : 1.3} />
                  <text x="96" y={n.y + 22} textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">{n.label}</text>
                </g>
              ))}
            </InteractiveNode>

            <InteractiveNode id="gateway" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="232" y="58" width="106" height="76" rx="4" fill={hi('gateway') ? '#eaedf1' : '#ffffff'} stroke={hi('gateway') ? '#334155' : '#64748b'} strokeWidth={hi('gateway') ? 2.2 : 1.5} />
              <text x="285" y="92" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">EDGE GW</text>
              <text x="285" y="108" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">Wi-Fi / LTE</text>
            </InteractiveNode>

            <line x1="338" y1="96" x2="404" y2="96" stroke={isLinked('GW_OUT', 'BROKER_IN') ? '#1b7f4b' : '#c23030'} strokeWidth="2.5" strokeDasharray={isLinked('GW_OUT', 'BROKER_IN') ? undefined : '4 3'} />

            <InteractiveNode id="broker" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="404" y="50" width="126" height="92" rx="6" fill={hi('broker') ? '#edf6f7' : '#ffffff'} stroke={hi('broker') ? '#0e7c86' : '#64748b'} strokeWidth={hi('broker') ? 2.2 : 1.5} />
              <text x="467" y="84" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#14171d" fontFamily="monospace">MQTT BROKER</text>
              <text x="467" y="100" textAnchor="middle" fontSize="8" fill="#0e7c86" fontFamily="monospace">QoS 0 / 1 / 2</text>
              <text x="467" y="114" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">PUBACK / JSON</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 8. Smart Home Lab
    if (diagramId === 'smart-home') {
      const spots: Hotspot[] = [
        { id: 'living', label: 'Living Room + PIR', detail: 'PIR motion sensor triggers lighting and HVAC automation rules.', badge: 'ZONE 1', accent: '#0e7c86' },
        { id: 'hub', label: 'Smart Hub Panel', detail: 'Central rule engine routing sensor events to wired relay outputs.', badge: 'RULE BUS', accent: '#c5960a' },
        { id: 'kitchen', label: 'Kitchen Load Zone', detail: 'Monitors appliance power draw and prevents overload trips.', badge: 'ZONE 2', accent: '#334155' },
        { id: 'entry', label: 'Entry Deadbolt', detail: 'Locks automatically when Away/Lockdown security mode is engaged.', badge: 'SECURITY', accent: '#1b7f4b' },
      ];
      const autoSpot = stepText.includes('pir') || stepText.includes('motion')
        ? 'living'
        : stepText.includes('rule')
        ? 'hub'
        : stepText.includes('lock') || stepText.includes('away')
        ? 'entry'
        : 'living';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            {/* Floorplan frame */}
            <rect x="76" y="22" width="408" height="146" rx="4" fill="#ffffff" stroke="#64748b" strokeWidth="2" />

            <InteractiveNode id="living" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="78" y="24" width="188" height="142" fill={hi('living') ? '#edf6f7' : '#fafbfc'} stroke={hi('living') ? '#0e7c86' : '#d8dce3'} strokeWidth={hi('living') ? 2 : 1} />
              <text x="172" y="54" textAnchor="middle" fontSize="10" fontWeight="600" fill="#14171d" fontFamily="monospace">LIVING + PIR</text>
              <circle cx="172" cy="96" r="16" fill="#ffffff" stroke="#0e7c86" strokeWidth="1.5" />
              <text x="172" y="100" textAnchor="middle" fontSize="8" fill="#0e7c86" fontFamily="monospace">PIR</text>
            </InteractiveNode>

            <InteractiveNode id="kitchen" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="266" y="24" width="114" height="142" fill={hi('kitchen') ? '#eaedf1' : '#ffffff'} stroke={hi('kitchen') ? '#334155' : '#d8dce3'} strokeWidth={hi('kitchen') ? 2 : 1} />
              <text x="323" y="54" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">KITCHEN</text>
              <text x="323" y="96" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">AC LOAD</text>
            </InteractiveNode>

            <InteractiveNode id="entry" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="380" y="24" width="102" height="142" fill={hi('entry') ? '#eef6f1' : '#fafbfc'} stroke={hi('entry') ? '#1b7f4b' : '#d8dce3'} strokeWidth={hi('entry') ? 2 : 1} />
              <text x="431" y="54" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">BED / ENTRY</text>
              <rect x="406" y="148" width="50" height="20" rx="2" fill="#1b7f4b" opacity="0.2" stroke="#1b7f4b" />
              <text x="431" y="161" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#1b7f4b" fontFamily="monospace">LOCK</text>
            </InteractiveNode>

            <InteractiveNode id="hub" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="234" y="114" width="64" height="32" rx="3" fill={hi('hub') ? '#faf7f0' : '#14171d'} stroke="#c5960a" strokeWidth={hi('hub') ? 2.4 : 1.5} />
              <text x="266" y="133" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={hi('hub') ? '#14171d' : '#ffffff'} fontFamily="monospace">HUB</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 9. Robotic Arm Lab
    if (diagramId === 'robotic-arm') {
      const spots: Hotspot[] = [
        { id: 'base', label: 'Base J1 & Shoulder J2', detail: 'Controls azimuth yaw (±160°) and primary arm elevation.', badge: 'J1 / J2', accent: '#c5960a' },
        { id: 'elbow', label: 'Elbow J3 & Wrist J4', detail: 'Sets radial extension and keeps parallel gripper level.', badge: 'J3 / J4', accent: '#334155' },
        { id: 'markers', label: 'Marker A / Marker B', detail: 'Calibration targets for FK jogging and analytical IK solving.', badge: 'TARGETS', accent: '#0e7c86' },
        { id: 'tray', label: 'Destination Tray', detail: 'Release aluminum workpiece inside green tray zone to complete transfer.', badge: 'DROP ZONE', accent: '#1b7f4b' },
      ];
      const autoSpot = stepText.includes('fk') || stepText.includes('angle')
        ? 'base'
        : stepText.includes('ik') || stepText.includes('inverse')
        ? 'markers'
        : stepText.includes('pick') || stepText.includes('place')
        ? 'tray'
        : 'elbow';
      const activeId = selectedId ?? autoSpot;
      const hi = (id: string) => activeId === id;
      const activeSpot = spots.find((s) => s.id === activeId) ?? null;

      return (
        <DiagramShell activeSpot={activeSpot} spots={spots}>
          <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
            {/* Reach envelope arc */}
            <path d="M90 156 A190 190 0 0 1 420 156" fill="none" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 4" />
            <line x1="60" y1="156" x2="500" y2="156" stroke="#64748b" strokeWidth="2" />

            <InteractiveNode id="base" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="210" y="138" width="58" height="18" rx="2" fill="#334155" />
              <line x1="239" y1="138" x2="292" y2="70" stroke={hi('base') ? '#c5960a' : '#4e5563'} strokeWidth="8" strokeLinecap="round" />
              <circle cx="239" cy="138" r="7" fill="#c5960a" stroke="#14171d" strokeWidth="1.5" />
            </InteractiveNode>

            <InteractiveNode id="elbow" selectedId={activeId} onSelect={setSelectedId}>
              <line x1="292" y1="70" x2="366" y2="96" stroke={hi('elbow') ? '#334155' : '#64748b'} strokeWidth="6" strokeLinecap="round" />
              <circle cx="292" cy="70" r="6" fill="#ffffff" stroke="#14171d" strokeWidth="1.5" />
              <circle cx="366" cy="96" r="5" fill="#0e7c86" stroke="#14171d" strokeWidth="1.5" />
              <text x="330" y="64" fontSize="8.5" fill="#4e5563" fontFamily="monospace">MAX REACH 2.70 m</text>
            </InteractiveNode>

            <InteractiveNode id="markers" selectedId={activeId} onSelect={setSelectedId}>
              <polygon points="390,82 398,92 390,102 382,92" fill={hi('markers') ? '#0e7c86' : '#cbd5e1'} stroke="#0e7c86" strokeWidth="1.5" />
              <text x="412" y="95" fontSize="8.5" fill="#0e7c86" fontFamily="monospace">MARKER A/B</text>
            </InteractiveNode>

            <InteractiveNode id="tray" selectedId={activeId} onSelect={setSelectedId}>
              <rect x="108" y="142" width="66" height="14" rx="2" fill={hi('tray') ? '#1b7f4b' : '#eef6f1'} stroke="#1b7f4b" strokeWidth="1.5" />
              <text x="141" y="172" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#1b7f4b" fontFamily="monospace">DEST TRAY</text>
            </InteractiveNode>
          </svg>
        </DiagramShell>
      );
    }

    // 10. Digital Twin Lab (default fallback)
    const spots: Hotspot[] = [
      { id: 'probes', label: 'Temp & Vib Probes', detail: 'Attach to drive motor body & bearing flange to read live °C and RMS mm/s.', badge: 'AI0 / AI1', accent: '#c23030' },
      { id: 'plc', label: 'HMI & PLC Cabinet', detail: 'Collects sensor analog inputs and commands COOL DO pump output.', badge: 'PLC BUS', accent: '#334155' },
      { id: 'cell', label: 'Conveyor & Press', detail: 'Primary production cell targeting ≥ 120 u/h inside safe envelopes.', badge: 'CELL', accent: '#c5960a' },
      { id: 'cool', label: 'Aux Cooling Pump', detail: 'Secondary heat rejection loop wired to COOL DO → PUMP IN.', badge: '+65% COOL', accent: '#0e7c86' },
    ];
    const autoSpot = stepText.includes('probe') || stepText.includes('sensor')
      ? 'probes'
      : stepText.includes('plc') || stepText.includes('bus')
      ? 'plc'
      : stepText.includes('cool')
      ? 'cool'
      : 'cell';
    const activeId = selectedId ?? autoSpot;
    const hi = (id: string) => activeId === id;
    const activeSpot = spots.find((s) => s.id === activeId) ?? null;

    return (
      <DiagramShell activeSpot={activeSpot} spots={spots}>
        <svg viewBox="0 0 560 190" className="w-full max-w-[560px] h-auto">
          <InteractiveNode id="plc" selectedId={activeId} onSelect={setSelectedId}>
            <rect x="36" y="42" width="102" height="106" rx="4" fill={hi('plc') ? '#eaedf1' : '#ffffff'} stroke={hi('plc') ? '#334155' : '#64748b'} strokeWidth={hi('plc') ? 2.2 : 1.4} />
            <rect x="52" y="58" width="70" height="32" rx="2" fill="#0e7c86" opacity="0.18" stroke="#0e7c86" />
            <text x="87" y="78" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#14171d" fontFamily="monospace">HMI / PLC</text>
            <text x="87" y="122" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">AI0–2 · DO</text>
          </InteractiveNode>

          <InteractiveNode id="probes" selectedId={activeId} onSelect={setSelectedId}>
            <rect x="176" y="110" width="92" height="44" rx="4" fill={hi('probes') ? '#fdf2f2' : '#ffffff'} stroke={hi('probes') ? '#c23030' : '#94a3b8'} strokeWidth={hi('probes') ? 2.2 : 1.4} />
            <text x="222" y="130" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#14171d" fontFamily="monospace">DRIVE MOTOR</text>
            <text x="222" y="143" textAnchor="middle" fontSize="7.5" fill="#c23030" fontFamily="monospace">TMP + VIB</text>
          </InteractiveNode>
          <line x1="138" y1="132" x2="176" y2="132" stroke="#0e7c86" strokeWidth="2" />

          <InteractiveNode id="cell" selectedId={activeId} onSelect={setSelectedId}>
            <rect x="176" y="42" width="218" height="44" rx="4" fill={hi('cell') ? '#faf7f0' : '#ffffff'} stroke={hi('cell') ? '#c5960a' : '#64748b'} strokeWidth={hi('cell') ? 2.2 : 1.4} />
            <text x="285" y="62" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#14171d" fontFamily="monospace">CONVEYOR + STAMPING PRESS</text>
            <text x="285" y="75" textAnchor="middle" fontSize="8" fill="#4e5563" fontFamily="monospace">Target ≥ 120 u/h · &lt; 68°C</text>
          </InteractiveNode>

          <InteractiveNode id="cool" selectedId={activeId} onSelect={setSelectedId}>
            <rect x="424" y="96" width="102" height="58" rx="4" fill={hi('cool') ? '#edf6f7' : '#ffffff'} stroke={hi('cool') ? '#0e7c86' : '#94a3b8'} strokeWidth={hi('cool') ? 2.2 : 1.4} />
            <text x="475" y="122" textAnchor="middle" fontSize="9" fontWeight="600" fill="#14171d" fontFamily="monospace">AUX COOL</text>
            <text x="475" y="136" textAnchor="middle" fontSize="8" fill="#0e7c86" fontFamily="monospace">PUMP IN</text>
          </InteractiveNode>
          <path d="M424 125 L394 125 L394 64 L394 64" fill="none" stroke="#0e7c86" strokeWidth="2" strokeDasharray={activeTargetPins ? '4 2' : undefined} />
        </svg>
      </DiagramShell>
    );
  };

  return renderByDiagram();
}

function LiveWiringDiagram({
  pins,
  wires,
  activeTargetPins,
}: {
  pins: TerminalPin[];
  wires: WireConnection[];
  activeTargetPins?: [string, string];
}) {
  const [selectedPin, setSelectedPin] = useState<string | null>(null);

  const half = Math.ceil(pins.length / 2);
  const leftPins = pins.slice(0, half);
  const rightPins = pins.slice(half);
  const height = Math.max(170, Math.max(leftPins.length, rightPins.length) * 34 + 36);

  const posMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number; side: 'left' | 'right' }>();
    leftPins.forEach((p, i) => map.set(p.id, { x: 162, y: 28 + i * 32, side: 'left' }));
    rightPins.forEach((p, i) => map.set(p.id, { x: 398, y: 28 + i * 32, side: 'right' }));
    return map;
  }, [leftPins, rightPins]);

  const pinInfo = pins.find((p) => p.id === selectedPin);
  const targetKey = activeTargetPins ? [activeTargetPins[0], activeTargetPins[1]].sort().join('__') : null;
  const targetAlreadyWired = targetKey ? wires.some((w) => w.id === targetKey && w.valid) : false;

  const spots: Hotspot[] = pins.map((p) => ({
    id: p.id,
    label: p.label,
    detail: `${p.componentId} · ${p.kind.replace(/_/g, ' ')}`,
    badge: p.voltage !== undefined ? `${p.voltage} V` : undefined,
    accent: p.cssColor,
  }));

  const activeSpot: Hotspot | null = pinInfo
    ? {
        id: pinInfo.id,
        label: pinInfo.label,
        detail: `${pinInfo.componentId} · Terminal class: ${pinInfo.kind.replace(/_/g, ' ')}`,
        badge: pinInfo.voltage !== undefined ? `${pinInfo.voltage} V` : 'SIGNAL',
        accent: pinInfo.cssColor,
      }
    : null;

  return (
    <DiagramShell activeSpot={activeSpot} spots={spots}>
      <svg viewBox={`0 0 560 ${height}`} className="w-full max-w-[560px] h-auto">
        {/* Pending recommended dashed wire */}
        {activeTargetPins && !targetAlreadyWired && (() => {
          const a = posMap.get(activeTargetPins[0]);
          const b = posMap.get(activeTargetPins[1]);
          if (!a || !b) return null;
          const cx1 = a.x + (a.side === 'left' ? 76 : -76);
          const cx2 = b.x + (b.side === 'left' ? 76 : -76);
          return (
            <path
              d={`M${a.x} ${a.y} C${cx1} ${a.y}, ${cx2} ${b.y}, ${b.x} ${b.y}`}
              fill="none"
              stroke="#c5960a"
              strokeWidth="2.4"
              strokeDasharray="6 4"
            />
          );
        })()}

        {/* Active wires */}
        {wires.map((w) => {
          const a = posMap.get(w.fromPinId);
          const b = posMap.get(w.toPinId);
          if (!a || !b) return null;
          const cx1 = a.x + (a.side === 'left' ? 68 : -68);
          const cx2 = b.x + (b.side === 'left' ? 68 : -68);
          return (
            <path
              key={w.id}
              d={`M${a.x} ${a.y} C${cx1} ${a.y}, ${cx2} ${b.y}, ${b.x} ${b.y}`}
              fill="none"
              stroke={w.valid ? '#1b7f4b' : '#c23030'}
              strokeWidth="2.2"
              opacity={0.9}
            />
          );
        })}

        {/* Terminal nodes */}
        {pins.map((p) => {
          const pos = posMap.get(p.id);
          if (!pos) return null;
          const isTarget = activeTargetPins?.includes(p.id) && !targetAlreadyWired;
          const isSel = selectedPin === p.id;
          const xBox = pos.side === 'left' ? 18 : 402;
          return (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedPin(p.id)}
              onMouseEnter={() => setSelectedPin(p.id)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={xBox}
                y={pos.y - 11}
                width="140"
                height="22"
                rx="3"
                fill={isSel ? '#f3f4f6' : isTarget ? '#faf7f0' : '#ffffff'}
                stroke={isSel ? '#14171d' : isTarget ? '#c5960a' : '#d8dce3'}
                strokeWidth={isSel || isTarget ? 1.8 : 1}
              />
              <circle cx={pos.x} cy={pos.y} r="4.5" fill={p.cssColor} stroke="#14171d" strokeWidth="1" />
              <text
                x={pos.side === 'left' ? xBox + 8 : xBox + 132}
                y={pos.y + 3.5}
                textAnchor={pos.side === 'left' ? 'start' : 'end'}
                fontSize="8.8"
                fontWeight="600"
                fill="#14171d"
                fontFamily="monospace"
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramShell>
  );
}

export function HintModal({
  open,
  onClose,
  lab,
  activeStationId,
  mode,
  missionTitle,
  missionTier,
  missionObjective,
  missionHint,
  stepInfo,
  pins,
  wires,
  activeTargetPins,
  needsTargetWire,
  targetWireLabel,
  telemetry,
  alerts,
  onOpenWiringTab,
}: HintModalProps) {
  const [diagramView, setDiagramView] = useState<'blueprint' | 'wiring'>('blueprint');
  const [hintTab, setHintTab] = useState<'action' | 'why' | 'outcome'>('action');

  useEffect(() => {
    if (!open) return;
    if (needsTargetWire && pins.length > 0 && (stepInfo?.targetPins || activeTargetPins)) {
      const txt = `${stepInfo?.title ?? ''} ${stepInfo?.instruction ?? ''}`.toLowerCase();
      if (txt.includes('wire') || txt.includes('connect') || txt.includes('link')) {
        setDiagramView('wiring');
      } else {
        setDiagramView('blueprint');
      }
    } else {
      setDiagramView('blueprint');
    }
    setHintTab('action');
  }, [open, stepInfo?.index, needsTargetWire, pins.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const hasGuided = Boolean(stepInfo && mode === 'guided');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#14171d]/30"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mission Step Hint Guide"
    >
      <div
        className="w-full max-w-[780px] max-h-[88vh] bg-white border border-[#d8dce3] rounded-[6px] shadow-[0_18px_48px_rgba(20,23,29,0.18)] flex flex-col overflow-hidden text-[#14171d]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 py-2.5 bg-[#fafbfc] border-b border-[#d8dce3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-6 h-6 rounded-[4px] bg-[#14171d] flex items-center justify-center shrink-0">
              <Lightbulb className="w-3.5 h-3.5 text-[#c5960a]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[9.5px] font-semibold text-[#737b8b] uppercase">
                  LAB {lab.number} · {missionTier}
                </span>
                {hasGuided && stepInfo && (
                  <span className="font-mono-tech text-[9.5px] font-medium px-1.5 py-[1px] rounded-[2px] bg-[#eaedf1] text-[#14171d]">
                    STEP {stepInfo.index + 1}/{stepInfo.total}
                  </span>
                )}
                {hasGuided && stepInfo?.completed && (
                  <span className="font-mono-tech text-[9.5px] font-semibold text-[#1b7f4b] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>
              <h2 className="text-[13px] font-semibold text-[#14171d] truncate">
                {hasGuided && stepInfo ? stepInfo.title : missionTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close hint modal"
            className="p-1.5 rounded-[4px] text-[#737b8b] hover:text-[#14171d] hover:bg-[#eaedf1] cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto cp-scroll p-4 space-y-3.5">
          {/* Instruction banner */}
          <div className="px-3 py-2 rounded-[4px] border border-[#e3e6ec] bg-[#fafbfc] flex items-start justify-between gap-3">
            <p className="text-[11.5px] text-[#14171d] leading-relaxed">
              {hasGuided && stepInfo ? stepInfo.instruction : missionObjective}
            </p>
            {stepInfo?.targetLabel && (
              <span className="font-mono-tech text-[9.5px] px-1.5 py-0.5 rounded-[3px] bg-white border border-[#d8dce3] text-[#4e5563] shrink-0">
                {stepInfo.targetLabel}
              </span>
            )}
          </div>

          {/* Interactive visual diagram switcher */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#737b8b]">
                <Layers className="w-3.5 h-3.5" />
                <span>Interactive Engineering Diagram</span>
              </div>

              {pins.length > 0 && (
                <div className="flex items-center bg-[#f3f4f6] border border-[#d8dce3] p-[2px] rounded-[4px]">
                  <button
                    type="button"
                    onClick={() => setDiagramView('blueprint')}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-[2px] cursor-pointer flex items-center gap-1 transition-colors ${
                      diagramView === 'blueprint'
                        ? 'bg-white text-[#14171d] shadow-[0_1px_2px_rgba(16,20,28,0.08)]'
                        : 'text-[#5c6472] hover:text-[#14171d]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Blueprint</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiagramView('wiring')}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-[2px] cursor-pointer flex items-center gap-1 transition-colors ${
                      diagramView === 'wiring'
                        ? 'bg-white text-[#14171d] shadow-[0_1px_2px_rgba(16,20,28,0.08)]'
                        : 'text-[#5c6472] hover:text-[#14171d]'
                    }`}
                  >
                    <Cable className="w-3 h-3" />
                    <span>Wiring Map ({wires.filter((w) => w.valid).length})</span>
                  </button>
                </div>
              )}
            </div>

            {diagramView === 'wiring' && pins.length > 0 ? (
              <LiveWiringDiagram
                pins={pins}
                wires={wires}
                activeTargetPins={activeTargetPins}
              />
            ) : (
              <BlueprintDiagram
                labId={lab.id}
                activeStationId={activeStationId}
                stepInfo={stepInfo}
                activeTargetPins={activeTargetPins}
                wires={wires}
              />
            )}
          </div>

          {/* Interactive hint tabs */}
          <div className="border border-[#d8dce3] rounded-[4px] overflow-hidden bg-white">
            {hasGuided && stepInfo ? (
              <>
                <div className="flex items-center border-b border-[#e3e6ec] bg-[#fafbfc] px-2">
                  {(
                    [
                      { id: 'action', label: 'Action Hint', Icon: Lightbulb, color: 'text-[#8f6c05]' },
                      { id: 'why', label: 'Why It Matters', Icon: Info, color: 'text-[#4e5563]' },
                      { id: 'outcome', label: 'Expected Outcome', Icon: Target, color: stepInfo.completed ? 'text-[#1b7f4b]' : 'text-[#0e7c86]' },
                    ] as const
                  ).map(({ id, label, Icon, color }) => {
                    const active = hintTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setHintTab(id)}
                        className={`px-3 py-2 text-[10.5px] font-medium border-b-2 flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-[#14171d] text-[#14171d] font-semibold'
                            : 'border-transparent text-[#737b8b] hover:text-[#14171d]'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${active ? color : ''}`} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#14171d] min-h-[54px]">
                  {hintTab === 'action' && stepInfo.hint}
                  {hintTab === 'why' && (stepInfo.why || 'Follow the blueprint callouts to complete this engineering milestone accurately.')}
                  {hintTab === 'outcome' && (
                    <div className="space-y-2">
                      <p>{stepInfo.expectedOutcome || 'Telemetry and status indicators confirm valid operation.'}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {telemetry.slice(0, 4).map((t) => (
                          <span
                            key={t.label}
                            className="px-2 py-0.5 rounded-[3px] bg-[#f7f8fa] border border-[#e3e6ec] font-mono-tech text-[9.5px] text-[#4e5563]"
                          >
                            {t.label}: <strong className="text-[#14171d]">{t.value}{t.unit ? ` ${t.unit}` : ''}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="px-3.5 py-2.5 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#4e5563] mb-1">
                    <Target className="w-3 h-3" />
                    <span>Mission Objective</span>
                  </div>
                  <p className="text-[11.5px] text-[#14171d] leading-relaxed">{missionObjective}</p>
                </div>
                <div className="md:border-l md:border-[#e3e6ec] md:pl-3">
                  <div className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-[0.05em] text-[#8f6c05] mb-1">
                    <Lightbulb className="w-3 h-3" />
                    <span>Engineering Hint</span>
                  </div>
                  <p className="text-[11.5px] text-[#14171d] leading-relaxed">{missionHint}</p>
                </div>
              </div>
            )}
          </div>

          {/* Active fault alert hint if any */}
          {alerts.length > 0 && (
            <div className="px-3 py-2 rounded-[4px] border border-[#e2c278] bg-[#fdf8ee] flex items-start gap-2 text-[10.5px] text-[#8a4107]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <div className="leading-snug">
                <strong className="text-[#14171d]">{alerts[0].title}:</strong> {alerts[0].detail}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 py-2.5 bg-[#fafbfc] border-t border-[#d8dce3] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {hasGuided && stepInfo?.onPrev && (
              <button
                type="button"
                onClick={stepInfo.onPrev}
                disabled={stepInfo.index === 0}
                className="px-2.5 py-1 rounded-[3px] border border-[#d8dce3] bg-white text-[11px] font-medium text-[#4e5563] hover:text-[#14171d] disabled:opacity-35 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev Step</span>
              </button>
            )}
            {hasGuided && stepInfo?.onNext && (
              <button
                type="button"
                onClick={stepInfo.onNext}
                disabled={stepInfo.index >= stepInfo.total - 1}
                className="px-2.5 py-1 rounded-[3px] border border-[#d8dce3] bg-white text-[11px] font-medium text-[#4e5563] hover:text-[#14171d] disabled:opacity-35 flex items-center gap-1 cursor-pointer"
              >
                <span>Next Step</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {needsTargetWire && targetWireLabel && pins.length > 0 && onOpenWiringTab && (
              <button
                type="button"
                onClick={() => {
                  onOpenWiringTab();
                  onClose();
                }}
                className="px-2.5 py-1 rounded-[3px] border border-[#0e7c86] bg-white text-[#0e7c86] hover:bg-[#edf6f7] text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Cable className="w-3.5 h-3.5" />
                <span className="font-mono-tech">{targetWireLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1 rounded-[3px] bg-[#14171d] hover:bg-[#232833] text-white text-[11px] font-medium cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
