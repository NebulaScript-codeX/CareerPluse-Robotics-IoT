import { useState } from 'react';
import { ArrowRight, CheckCircle2, Wrench } from 'lucide-react';
import VirtualLabEngine from '../../vlabs_engine/VirtualLabEngine';
import './virtualLabs.css';

export const VIRTUAL_LABS = [
  {
    id: 'virtual-electronics',
    number: '01',
    phase: 1,
    name: 'Virtual Electronics Lab',
    purpose: 'Design and test electronic circuits using an interactive virtual workbench.',
    activities: [
      'Place components on a breadboard.',
      'Connect resistors, LEDs, and sensors.',
      'Configure power rails and ground connections.',
      'Inspect live voltage, current, and wiring errors.',
    ],
    experience: 'Circuit design, electrical connections, and troubleshooting.',
    workflow: ['Place Components', 'Connect Circuit', 'Apply Power', 'Inspect Output'],
    tags: ['Breadboard', 'Ohm’s Law', 'Multimeter', 'Sensors'],
  },
  {
    id: 'robot-builder',
    number: '02',
    phase: 1,
    name: '3D Robot Builder Lab',
    purpose: 'Build your own robot by selecting and assembling mechanical components.',
    activities: [
      'Select a mobile or articulated robot chassis.',
      'Mount DC/servo motors, gears, and wheels.',
      'Attach distance sensors and structural joints.',
      'Inspect balance and configure the build for testing.',
    ],
    experience: 'Mechanical assembly, component selection, and robot architecture.',
    workflow: ['Select Components', 'Assemble Robot', 'Mount Sensors', 'Test Build'],
    tags: ['Chassis', 'Motors', 'Gear Ratios', 'Kinematics'],
  },
  {
    id: 'microcontroller-programming',
    number: '03',
    phase: 1,
    name: 'Microcontroller Programming Lab',
    purpose: 'Write and execute embedded logic connected to virtual GPIO pins and peripherals.',
    activities: [
      'Configure digital input/output and PWM pins.',
      'Read simulated analog sensor values (ADC).',
      'Write Embedded C++ or MicroPython routines.',
      'Debug timing and serial telemetry output.',
    ],
    experience: 'Firmware fundamentals, pin mapping, and hardware-software control.',
    workflow: ['Map Pins', 'Write Code', 'Upload Firmware', 'Verify Output'],
    tags: ['ESP32', 'Arduino', 'GPIO', 'PWM'],
  },
  {
    id: 'iot-connectivity',
    number: '04',
    phase: 2,
    name: 'IoT Connectivity Lab',
    purpose: 'Connect virtual sensors, gateways, and cloud dashboards into a live data pipeline.',
    activities: [
      'Register virtual IoT devices and gateways.',
      'Publish and subscribe to MQTT telemetry topics.',
      'Send HTTP/WebSocket payloads to endpoints.',
      'Simulate offline disconnects and retry logic.',
    ],
    experience: 'IoT network architecture, messaging protocols, and telemetry routing.',
    workflow: ['Register Device', 'Route Gateway', 'Stream Data', 'Verify Alerts'],
    tags: ['MQTT', 'HTTP/WS', 'Gateways', 'Telemetry'],
  },
  {
    id: 'smart-home',
    number: '05',
    phase: 2,
    name: 'Smart Home Lab',
    purpose: 'Automate lighting, appliances, access control, and energy usage inside a virtual home.',
    activities: [
      'Configure occupancy-based lighting scenes.',
      'Create IF/THEN automation rules for appliances.',
      'Test door access and motion alert triggers.',
      'Monitor virtual power draw and efficiency.',
    ],
    experience: 'Home automation logic, rule engines, and energy monitoring.',
    workflow: ['Map Rooms', 'Set Rules', 'Trigger Events', 'Audit Energy'],
    tags: ['Occupancy', 'Rules Engine', 'Access', 'Energy'],
  },
  {
    id: 'autonomous-navigation',
    number: '06',
    phase: 3,
    name: 'Autonomous Navigation Lab',
    purpose: 'Configure distance sensors and navigation logic inside an obstacle testing arena.',
    activities: [
      'Place static and dynamic obstacles in the arena.',
      'Configure ultrasonic and LiDAR sensing ranges.',
      'Tune PID speed and steering controllers.',
      'Track path accuracy, collisions, and target arrival.',
    ],
    experience: 'Obstacle avoidance, path planning, and closed-loop navigation.',
    workflow: ['Build Arena', 'Tune Sensors', 'Run Navigation', 'Check Collisions'],
    tags: ['LiDAR', 'PID Control', 'Path Planning', 'ROS 2'],
  },
  {
    id: 'robotic-arm-control',
    number: '07',
    phase: 3,
    name: 'Robotic Arm Control Lab',
    purpose: 'Program multi-joint robotic arm movements and validate safe industrial workspaces.',
    activities: [
      'Adjust joint angles and target coordinates.',
      'Sequence pick-and-place operations.',
      'Define workspace boundaries and safety zones.',
      'Detect and resolve simulated arm collisions.',
    ],
    experience: 'Forward/inverse kinematics, motion control, and safety validation.',
    workflow: ['Set Targets', 'Plan Motion', 'Pick & Place', 'Validate Safety'],
    tags: ['6-DOF Arm', 'Pick & Place', 'Kinematics', 'Safety'],
  },
  {
    id: 'industrial-digital-twin',
    number: '08',
    phase: 3,
    name: 'Industrial Digital Twin Lab',
    purpose: 'Synchronize live machine telemetry with virtual industrial assets to diagnose faults.',
    activities: [
      'Bind sensor telemetry streams to 3D machinery.',
      'Monitor temperature, load, and vibration states.',
      'Inject synthetic faults and maintenance warnings.',
      'Compare operating states after corrective action.',
    ],
    experience: 'Digital twin architecture, condition monitoring, and fault response.',
    workflow: ['Bind Telemetry', 'Monitor State', 'Simulate Fault', 'Optimize System'],
    tags: ['Digital Twin', 'SCADA', 'Fault Sim', 'IIoT'],
  },
];

function LabEnvironmentPreview({ id }) {
  switch (id) {
    case 'virtual-electronics':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="20" y="16" width="140" height="64" rx="4" stroke="#475569" strokeWidth="1.5" />
          <path d="M20 48h28l8-14 10 28 10-28 10 28 8-14h66" stroke="#f2b705" strokeWidth="2.2" />
          <rect x="180" y="22" width="80" height="52" rx="4" fill="#1e293b" stroke="#64748b" />
          <circle cx="204" cy="48" r="11" stroke="#f2b705" strokeWidth="2" />
          <path d="M204 48l6-7" stroke="#f2b705" strokeWidth="2" strokeLinecap="round" />
          <text x="226" y="45" fill="#e2e8f0" fontSize="10" fontFamily="monospace">5.0V</text>
          <text x="226" y="59" fill="#94a3b8" fontSize="9" fontFamily="monospace">20mA</text>
        </svg>
      );
    case 'robot-builder':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="86" y="34" width="108" height="32" rx="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="102" cy="70" r="12" fill="#334155" stroke="#f2b705" strokeWidth="2" />
          <circle cx="178" cy="70" r="12" fill="#334155" stroke="#f2b705" strokeWidth="2" />
          <rect x="128" y="18" width="24" height="16" rx="3" fill="#f2b705" />
          <path d="M40 48h40M200 48h40" stroke="#475569" strokeDasharray="4 3" />
          <circle cx="140" cy="26" r="3" fill="#111216" />
        </svg>
      );
    case 'microcontroller-programming':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="24" y="18" width="90" height="60" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="44" y="30" width="50" height="36" rx="2" fill="#0f172a" stroke="#f2b705" strokeWidth="1.5" />
          <path d="M18 30h6M18 42h6M18 54h6M18 66h6M114 30h6M114 42h6M114 54h6M114 66h6" stroke="#f2b705" strokeWidth="2" />
          <rect x="136" y="18" width="120" height="60" rx="4" fill="#1e293b" stroke="#475569" />
          <text x="148" y="38" fill="#f2b705" fontSize="9" fontFamily="monospace">pinMode(13, OUT);</text>
          <text x="148" y="52" fill="#cbd5e1" fontSize="9" fontFamily="monospace">analogWrite(9, 180);</text>
          <text x="148" y="66" fill="#94a3b8" fontSize="8" fontFamily="monospace">&gt; PWM: 70% OK</text>
        </svg>
      );
    case 'iot-connectivity':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="20" y="34" width="56" height="28" rx="4" fill="#1e293b" stroke="#94a3b8" />
          <text x="48" y="52" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">NODE</text>
          <rect x="112" y="28" width="56" height="40" rx="4" fill="#1e293b" stroke="#f2b705" strokeWidth="1.5" />
          <text x="140" y="52" textAnchor="middle" fill="#f2b705" fontSize="9" fontFamily="monospace">MQTT</text>
          <rect x="204" y="34" width="56" height="28" rx="4" fill="#1e293b" stroke="#94a3b8" />
          <text x="232" y="52" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontFamily="monospace">CLOUD</text>
          <path d="M76 48h36M168 48h36" stroke="#f2b705" strokeWidth="1.8" strokeDasharray="4 3" />
        </svg>
      );
    case 'smart-home':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <path d="M40 44L140 16l100 28v36H40V44z" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="96" cy="56" r="8" fill="#f2b705" />
          <rect x="132" y="48" width="28" height="32" fill="#0f172a" stroke="#64748b" />
          <circle cx="192" cy="56" r="6" fill="#334155" stroke="#f2b705" strokeWidth="1.5" />
        </svg>
      );
    case 'autonomous-navigation':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <path d="M26 70 Q90 14, 150 56 T252 24" stroke="#f2b705" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="26" cy="70" r="8" fill="#f2b705" />
          <rect x="128" y="34" width="24" height="24" rx="4" fill="#334155" stroke="#94a3b8" />
          <circle cx="252" cy="24" r="7" fill="#1e293b" stroke="#e2e8f0" strokeWidth="2" />
        </svg>
      );
    case 'robotic-arm-control':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="110" y="72" width="60" height="10" rx="2" fill="#64748b" />
          <path d="M140 72l-26-26 32-24 38 14" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="114" cy="46" r="5" fill="#f2b705" />
          <circle cx="146" cy="22" r="5" fill="#f2b705" />
          <circle cx="184" cy="36" r="4" fill="#f2b705" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 280 96" className="w-full h-16 rounded-lg bg-[#0f172a] p-1.5" fill="none">
          <rect x="28" y="24" width="90" height="48" rx="4" fill="#1e293b" stroke="#94a3b8" />
          <path d="M140 62l22-18 18 10 24-26 24 16 24-12" stroke="#f2b705" strokeWidth="2" />
          <text x="44" y="52" fill="#e2e8f0" fontSize="10" fontFamily="monospace">TWIN-01</text>
        </svg>
      );
  }
}

export default function VirtualLabsPage({ activeLabId, onSelectLab }) {
  const [phaseFilter, setPhaseFilter] = useState('all');

  const selectedLab = activeLabId
    ? VIRTUAL_LABS.find((l) => l.id === activeLabId) || null
    : null;

  if (selectedLab) {
    return (
      <VirtualLabEngine
        labId={selectedLab.id}
        onBack={() => onSelectLab(null)}
      />
    );
  }

  const filteredLabs =
    phaseFilter === 'all'
      ? VIRTUAL_LABS
      : VIRTUAL_LABS.filter((l) => l.phase === Number(phaseFilter));

  return (
    <div className="cp-vlabs">
      <div className="mx-auto max-w-[1140px] px-5 py-4 space-y-4">
        {/* 1. HERO SECTION */}
        <header
          className="cp-vlabs-hero px-5 py-4"
          style={{
            background: 'linear-gradient(135deg, #111216 0%, #1c1f26 100%)',
            color: '#ffffff',
            borderRadius: '14px',
          }}
        >
          <div className="cp-vlabs-hero-grid" />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1
                style={{
                  color: '#ffffff',
                  fontSize: '20px',
                  lineHeight: 1.25,
                  margin: 0,
                  letterSpacing: '0.04em',
                  fontFamily: "'Michroma', 'Space Grotesk', system-ui, sans-serif",
                }}
              >
                SIMULATION STUDIO
              </h1>
              <p
                style={{
                  color: '#cbd5e1',
                  fontSize: '12px',
                  margin: '4px 0 0 0',
                }}
              >
                08 interactive simulation environments · Assemble, wire, program &amp; validate.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-white/80 p-1 border border-slate-200/80 shrink-0">
              {[
                { id: 'all', label: 'All' },
                { id: '1', label: 'Phase 1' },
                { id: '2', label: 'Phase 2' },
                { id: '3', label: 'Phase 3' },
              ].map((tab) => {
                const active = phaseFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPhaseFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${active
                      ? 'bg-[#111216] text-white'
                      : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                  >
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[#f2b705]" />}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* 2. EIGHT CLEARLY DIFFERENTIATED LAB ENVIRONMENTS */}
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {filteredLabs.map((lab) => (
            <article key={lab.id} className="cp-vlabs-card flex flex-col justify-between p-4 gap-2.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded bg-[#111216] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f2b705]">
                    LAB {lab.number}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    Phase 0{lab.phase}
                  </span>
                </div>

                <div>
                  <h2 className="text-sm sm:text-[15px]">{lab.name}</h2>
                  <p className="mt-0.5 text-xs text-slate-600">{lab.purpose}</p>
                </div>

                <LabEnvironmentPreview id={lab.id} />

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-700">
                  {lab.activities.map((item) => (
                    <li key={item} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#d9a200]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700">
                  <span className="font-bold text-slate-900">Skill focus: </span>
                  {lab.experience}
                </div>

                {/* Workflow preview */}
                <div className="flex flex-wrap items-center gap-1 text-[10px] font-semibold text-slate-600">
                  {lab.workflow.map((step, idx) => (
                    <span key={step} className="inline-flex items-center gap-1">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
                        {step}
                      </span>
                      {idx < lab.workflow.length - 1 && (
                        <span className="text-slate-400">→</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
                <div className="flex flex-wrap gap-1">
                  {lab.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectLab(lab.id)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#111216] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#f2b705] hover:text-[#111216] transition-colors cursor-pointer shrink-0"
                >
                  Enter Lab
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </article>
          ))}
        </section>

        {/* 3. GUIDED BUILD NOTE */}
        <section className="flex items-start gap-2.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[11px] text-slate-700">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#111216] text-[#f2b705]">
            <Wrench className="h-3.5 w-3.5" />
          </div>
          <p className="leading-relaxed">
            <strong className="text-slate-900">Guided Build &amp; Validation Model:</strong> Configure hardware or code, run the simulation, inspect measured outputs, and pass deterministic validation rules.
          </p>
        </section>
      </div>
    </div>
  );
}
