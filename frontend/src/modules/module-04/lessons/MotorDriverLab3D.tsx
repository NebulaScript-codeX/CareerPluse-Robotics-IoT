import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface MotorDriverLab3DProps {
  onInteracted: () => void;
}

type BridgeMode = 'forward' | 'reverse' | 'brake' | 'coast';

const MODE_META: Record<
  BridgeMode,
  {
    label: string;
    in1: 'HIGH' | 'LOW';
    in2: 'HIGH' | 'LOW';
    ena: 'HIGH' | 'LOW';
    s1: boolean;
    s2: boolean;
    s3: boolean;
    s4: boolean;
    currentDesc: string;
    motorBehavior: string;
  }
> = {
  forward: {
    label: 'Forward',
    in1: 'HIGH',
    in2: 'LOW',
    ena: 'HIGH',
    s1: true,
    s2: false,
    s3: false,
    s4: true,
    currentDesc: 'Current flows +V → S1 → Motor (Left → Right) → S4 → GND.',
    motorBehavior: 'Spins Clockwise (CW)',
  },
  reverse: {
    label: 'Reverse',
    in1: 'LOW',
    in2: 'HIGH',
    ena: 'HIGH',
    s1: false,
    s2: true,
    s3: true,
    s4: false,
    currentDesc: 'Current flows +V → S3 → Motor (Right → Left) → S2 → GND.',
    motorBehavior: 'Spins Counter-Clockwise (CCW)',
  },
  brake: {
    label: 'Active Brake',
    in1: 'HIGH',
    in2: 'HIGH',
    ena: 'HIGH',
    s1: true,
    s2: false,
    s3: true,
    s4: false,
    currentDesc: 'Both motor terminals shorted to +V — back-EMF opposes rotation immediately.',
    motorBehavior: 'Dynamic Braking (Fast Stop)',
  },
  coast: {
    label: 'Coast (Off)',
    in1: 'LOW',
    in2: 'LOW',
    ena: 'LOW',
    s1: false,
    s2: false,
    s3: false,
    s4: false,
    currentDesc: 'All four transistors open (High-Z). Zero current supplied; rotor coasts down by friction.',
    motorBehavior: 'Freewheeling Coast',
  },
};

/**
 * Interactive L298N Dual H-Bridge Motor Driver Lab.
 * Combines the real 3D L298N board (with clickable terminal pins) and an interactive
 * SVG H-bridge switch diagram illustrating current flow paths for Forward, Reverse, Brake, and Coast.
 */
export function MotorDriverLab3D({ onInteracted }: MotorDriverLab3DProps) {
  const [mode, setMode] = useState<BridgeMode>('forward');
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);
  const meta = MODE_META[mode];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 3D L298N PCB */}
        <div className="relative lg:col-span-6">
          <LabStage3D
            cameraPos={[2.4, 2.35, 3.0]}
            cameraTarget={[0, 0.25, 0]}
            className="h-[310px] w-full"
            onInteract={onInteracted}
            onPinClick={(label, desc) => {
              setPinInfo({ label, desc });
              onInteracted();
            }}
            onBuild={({ scene, maxAniso }) => {
              const board = buildComponent3D('l298n_driver', null, maxAniso);
              board.root.position.set(0, 0.02, 0);
              board.root.scale.setScalar(1.35);
              scene.add(board.root);
              return {};
            }}
          />
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5 border border-[#DCDCD6] bg-white/95 px-2.5 py-1 text-[11px] text-[#5C5C58]">
            <RotateCw className="h-3 w-3" />
            Orbit L298N · Click terminals to inspect
          </div>
        </div>

        {/* Interactive H-Bridge Schematic SVG */}
        <div className="flex flex-col justify-between border border-[#DCDCD6] bg-white p-4 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#141414]">
                H-Bridge Channel A Schematic
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#0284C7]">{meta.motorBehavior}</span>
            </div>

            <svg viewBox="0 0 360 210" className="mt-3 h-[210px] w-full bg-[#FAFAF8]">
              {/* +V rail & GND rail */}
              <line x1="60" y1="24" x2="300" y2="24" stroke="#B42318" strokeWidth="2.5" />
              <text x="180" y="15" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B42318" fontFamily="monospace">+V MOTOR (6–12V)</text>
              <line x1="60" y1="186" x2="300" y2="186" stroke="#141414" strokeWidth="2.5" />
              <text x="180" y="202" textAnchor="middle" fontSize="11" fontWeight="700" fill="#141414" fontFamily="monospace">GND</text>

              {/* Left leg (S1 top, S2 bottom) */}
              <line x1="96" y1="24" x2="96" y2="54" stroke={meta.s1 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s1 ? 3 : 2} />
              <line x1="96" y1="90" x2="96" y2="120" stroke={meta.s1 || meta.s2 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s1 || meta.s2 ? 2.5 : 2} />
              <line x1="96" y1="156" x2="96" y2="186" stroke={meta.s2 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s2 ? 3 : 2} />

              {/* Right leg (S3 top, S4 bottom) */}
              <line x1="264" y1="24" x2="264" y2="54" stroke={meta.s3 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s3 ? 3 : 2} />
              <line x1="264" y1="90" x2="264" y2="120" stroke={meta.s3 || meta.s4 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s3 || meta.s4 ? 2.5 : 2} />
              <line x1="264" y1="156" x2="264" y2="186" stroke={meta.s4 ? '#06B6D4' : '#9E9E96'} strokeWidth={meta.s4 ? 3 : 2} />

              {/* Motor horizontal bridge */}
              <line
                x1="96"
                y1="105"
                x2="264"
                y2="105"
                stroke={mode === 'forward' ? '#0284C7' : mode === 'reverse' ? '#C7A42E' : '#8E8E88'}
                strokeWidth="3"
              />
              <circle cx="180" cy="105" r="24" fill="#FFFFFF" stroke="#141414" strokeWidth="2.5" />
              <text x="180" y="109" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141414" fontFamily="monospace">M</text>

              {/* Current direction arrow across motor */}
              {mode === 'forward' && (
                <polygon points="150,74 198,74 198,69 212,77 198,85 198,80 150,80" fill="#0284C7" />
              )}
              {mode === 'reverse' && (
                <polygon points="210,74 162,74 162,69 148,77 162,85 162,80 210,80" fill="#C7A42E" />
              )}

              {/* Switch nodes */}
              {([
                { id: 'S1', x: 96, y: 72, on: meta.s1 },
                { id: 'S2', x: 96, y: 138, on: meta.s2 },
                { id: 'S3', x: 264, y: 72, on: meta.s3 },
                { id: 'S4', x: 264, y: 138, on: meta.s4 },
              ] as const).map((sw) => (
                <g key={sw.id}>
                  <rect
                    x={sw.x - 24}
                    y={sw.y - 18}
                    width="48"
                    height="36"
                    fill={sw.on ? '#141414' : '#FFFFFF'}
                    stroke={sw.on ? '#06B6D4' : '#A0A09A'}
                    strokeWidth="2"
                  />
                  <text
                    x={sw.x}
                    y={sw.y + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={sw.on ? '#FFFFFF' : '#5C5C58'}
                    fontFamily="monospace"
                  >
                    {sw.id}:{sw.on ? 'ON' : 'OFF'}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <p className="mt-2 text-[12px] text-[#3A3A36]">{meta.currentDesc}</p>
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      {/* Control dock + truth table */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-12">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:col-span-8">
          {(['forward', 'reverse', 'brake', 'coast'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                onInteracted();
              }}
              className={`border px-3 py-2.5 text-[12px] font-semibold transition-colors ${
                mode === m
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
              }`}
            >
              {MODE_META[m].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] md:col-span-4">
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-1.5 text-center">
            <div className="text-[9.5px] text-[#5C5C58]">ENA</div>
            <div className="font-bold text-[#141414]">{meta.ena}</div>
          </div>
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-1.5 text-center">
            <div className="text-[9.5px] text-[#5C5C58]">IN1</div>
            <div className="font-bold text-[#141414]">{meta.in1}</div>
          </div>
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-1.5 text-center">
            <div className="text-[9.5px] text-[#5C5C58]">IN2</div>
            <div className="font-bold text-[#141414]">{meta.in2}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
