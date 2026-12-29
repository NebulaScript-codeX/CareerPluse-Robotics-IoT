import { AlertTriangle, Compass, ArrowRight } from 'lucide-react';
import type { ApplicationEntry, MistakeEntry } from '../../types/lessonActivities';

interface IntroActivityProps {
  title: string;
  subtitle: string;
  visualKind: 'electron_loop' | 'signals_intro' | 'mcu_architecture' | 'gpio_register';
  coreTakeaway: string;
  keyMetrics: { label: string; value: string; note: string }[];
  bullets: string[];
  onInteracted: () => void;
}

export function IntroActivity({
  title,
  subtitle,
  visualKind,
  coreTakeaway,
  keyMetrics,
  bullets,
  onInteracted,
}: IntroActivityProps) {
  return (
    <div className="space-y-6 cp-panel-enter" onPointerDown={onInteracted}>
      <div className="space-y-1.5">
        <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14.5px] leading-relaxed text-[#5C5C58] max-w-[68ch]">{subtitle}</p>
      </div>

      {/* Animated Technical Concept Diagram */}
      <div className="cp-schematic-bg border border-[#DCDCD6] p-6">
        {visualKind === 'electron_loop' && (
          <svg viewBox="0 0 640 210" className="w-full h-48">
            {/* Outer loop wire */}
            <rect x="75" y="42" width="490" height="126" fill="none" stroke="#141414" strokeWidth="2.5" rx="4" />
            <rect x="75" y="42" width="490" height="126" fill="none" stroke="#C7A42E" strokeWidth="2.5" rx="4" className="cp-flow-dash" />

            {/* DC Source */}
            <rect x="44" y="82" width="62" height="46" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <text x="75" y="103" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">+5V</text>
            <text x="75" y="119" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">SOURCE</text>

            {/* Resistor */}
            <rect x="260" y="25" width="120" height="34" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <path d="M 274 42 L 284 32 L 296 52 L 308 32 L 320 52 L 332 32 L 344 52 L 356 42" fill="none" stroke="#141414" strokeWidth="2" />
            <text x="320" y="16" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono" fill="#141414">R = 220 Ω (drops 3.0 V)</text>

            {/* LED */}
            <rect x="526" y="78" width="78" height="54" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <polygon points="552,92 552,118 576,105" fill="#F7F2DF" stroke="#141414" strokeWidth="2" />
            <line x1="576" y1="92" x2="576" y2="118" stroke="#141414" strokeWidth="2" />
            <text x="565" y="148" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#5C5C58">LED (Vf ≈ 2.0 V)</text>

            {/* Ground label */}
            <rect x="255" y="152" width="130" height="32" fill="#FFFFFF" stroke="#141414" strokeWidth="1.5" />
            <text x="320" y="172" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono" fill="#141414">RETURN PATH → GND</text>
            <text x="320" y="198" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#5C5C58">I = (5.0 V − 2.0 V) / 220 Ω = 13.6 mA</text>
          </svg>
        )}

        {visualKind === 'signals_intro' && (
          <svg viewBox="0 0 640 190" className="w-full h-44">
            {/* Digital */}
            <text x="32" y="28" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600" fill="#141414">DIGITAL (0 / 5V)</text>
            <path d="M 32 76 L 32 42 L 72 42 L 72 76 L 112 76 L 112 42 L 152 42 L 152 76 L 192 76" fill="none" stroke="#141414" strokeWidth="2.5" />
            <line x1="32" y1="76" x2="192" y2="76" stroke="#DCDCD6" strokeWidth="1" />

            {/* PWM */}
            <text x="234" y="28" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600" fill="#141414">PWM (25% / 75%)</text>
            <path d="M 234 76 L 234 42 L 248 42 L 248 76 L 290 76 L 290 42 L 304 42 L 304 76 L 346 76 L 346 42 L 386 42 L 386 76 L 402 76" fill="none" stroke="#141414" strokeWidth="2.5" />
            <line x1="234" y1="64" x2="402" y2="64" stroke="#C7A42E" strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="234" y="96" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">Average voltage follows duty %</text>

            {/* Analog */}
            <text x="444" y="28" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600" fill="#141414">ANALOG (SMOOTH)</text>
            <path d="M 444 60 C 464 26, 484 26, 504 60 C 524 94, 544 94, 564 60 C 584 26, 604 26, 616 48" fill="none" stroke="#141414" strokeWidth="2.5" />
            <line x1="444" y1="60" x2="616" y2="60" stroke="#DCDCD6" strokeWidth="1" strokeDasharray="3 3" />

            {/* Bottom timeline */}
            <line x1="32" y1="142" x2="616" y2="142" stroke="#141414" strokeWidth="1.5" />
            <line x1="32" y1="142" x2="616" y2="142" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash-slow" />
            <text x="320" y="166" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#5C5C58">TIME → Period T = 1 / Frequency f (seconds)</text>
          </svg>
        )}

        {visualKind === 'mcu_architecture' && (
          <svg viewBox="0 0 640 200" className="w-full h-48">
            {/* Data Bus */}
            <line x1="90" y1="100" x2="550" y2="100" stroke="#141414" strokeWidth="3" />
            <line x1="90" y1="100" x2="550" y2="100" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />
            <text x="320" y="122" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">INTERNAL ADDRESS &amp; DATA BUS (16 MHz)</text>

            {/* Blocks */}
            {[
              { x: 40, y: 26, w: 120, h: 52, title: 'FLASH (32 KB)', sub: 'Program Sketch' },
              { x: 185, y: 26, w: 120, h: 52, title: 'CPU CORE', sub: '8-bit ALU' },
              { x: 330, y: 26, w: 120, h: 52, title: 'SRAM (2 KB)', sub: 'Variables' },
              { x: 475, y: 26, w: 125, h: 52, title: 'TIMERS / ADC', sub: 'PWM & 10-bit' },
            ].map((b) => (
              <g key={b.title}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
                <text x={b.x + b.w / 2} y={b.y + 24} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">{b.title}</text>
                <text x={b.x + b.w / 2} y={b.y + 40} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">{b.sub}</text>
                <line x1={b.x + b.w / 2} y1={b.y + b.h} x2={b.x + b.w / 2} y2={100} stroke="#141414" strokeWidth="1.5" />
              </g>
            ))}

            {/* GPIO bottom bar */}
            <rect x="130" y="140" width="380" height="40" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <text x="320" y="164" textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">PHYSICAL I/O PORTS (D0–D13 · A0–A5 · UART)</text>
          </svg>
        )}

        {visualKind === 'gpio_register' && (
          <svg viewBox="0 0 640 190" className="w-full h-44">
            <rect x="34" y="54" width="168" height="82" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <text x="118" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">pinMode(9, OUTPUT)</text>
            <text x="118" y="110" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#5C5C58">Enables active driver</text>

            <line x1="202" y1="95" x2="262" y2="95" stroke="#141414" strokeWidth="2" />
            <line x1="202" y1="95" x2="262" y2="95" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />

            <rect x="262" y="34" width="140" height="122" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <text x="332" y="56" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#5C5C58">INTERNAL SWITCH</text>
            <circle cx="332" cy="76" r="5" fill="#141414" />
            <text x="358" y="80" fontSize="10" fontFamily="IBM Plex Mono" fill="#141414">HIGH (5V)</text>
            <circle cx="332" cy="134" r="5" fill="#141414" />
            <text x="358" y="138" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">LOW (0V)</text>
            <line x1="332" y1="76" x2="310" y2="105" stroke="#C7A42E" strokeWidth="3" />

            <line x1="402" y1="95" x2="462" y2="95" stroke="#141414" strokeWidth="2" />
            <line x1="402" y1="95" x2="462" y2="95" stroke="#C7A42E" strokeWidth="2" className="cp-flow-dash" />

            <rect x="462" y="54" width="144" height="82" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
            <text x="534" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">PIN D9 COPPER</text>
            <text x="534" y="110" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono" fill="#1D6E48">Drives LED + 220 Ω</text>
          </svg>
        )}
      </div>

      {/* Core Takeaway Strip */}
      <div className="border-l-2 border-[#C7A42E] bg-white px-5 py-4 border-y border-r border-y-[#DCDCD6] border-r-[#DCDCD6]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A7A17]">Core Engineering Principle</div>
        <p className="mt-1 text-[15px] font-medium leading-relaxed text-[#141414]">{coreTakeaway}</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {keyMetrics.map((m) => (
          <div key={m.label} className="border border-[#DCDCD6] bg-white p-4">
            <div className="text-[11px] text-[#5C5C58]">{m.label}</div>
            <div className="mt-1 font-mono text-[18px] font-bold text-[#141414]">{m.value}</div>
            <div className="mt-1 text-[12px] text-[#5C5C58]">{m.note}</div>
          </div>
        ))}
      </div>

      {/* Key Points */}
      <ul className="space-y-2 border-t border-[#DCDCD6] pt-4 text-[13.5px] leading-relaxed text-[#3F3F3B]">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#141414]" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ApplicationsActivityProps {
  title: string;
  prompt: string;
  applications: ApplicationEntry[];
  mistakes: MistakeEntry[];
  capstoneNote?: string;
  onInteracted: () => void;
}

export function ApplicationsActivity({
  title,
  prompt,
  applications,
  mistakes,
  capstoneNote,
  onInteracted,
}: ApplicationsActivityProps) {
  return (
    <div className="space-y-6 cp-panel-enter" onPointerDown={onInteracted}>
      <div className="space-y-1.5">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#141414] border-b border-[#DCDCD6] pb-2">
            <Compass className="h-4 w-4 text-[#5C5C58]" />
            Real-World Engineering Applications
          </div>
          <div className="space-y-3">
            {applications.map((app) => (
              <div key={app.title} className="border border-[#DCDCD6] bg-white p-4">
                <div className="text-[13.5px] font-semibold text-[#141414]">{app.title}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C58]">{app.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#9A5B13] border-b border-[#DCDCD6] pb-2">
            <AlertTriangle className="h-4 w-4" />
            Common Bench Mistakes &amp; Fixes
          </div>
          <div className="space-y-3">
            {mistakes.map((m) => (
              <div key={m.title} className="border border-[#DCDCD6] bg-[#FAFAF8] p-4">
                <div className="text-[13.5px] font-semibold text-[#141414]">{m.title}</div>
                <div className="mt-1.5 flex items-start gap-2 text-[13px] leading-relaxed text-[#5C5C58]">
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A7A17]" />
                  <span>{m.fix}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {capstoneNote && (
        <div className="border border-[#141414] bg-white px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9A7A17]">Capstone Challenge</div>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#141414]">{capstoneNote}</p>
        </div>
      )}
    </div>
  );
}
