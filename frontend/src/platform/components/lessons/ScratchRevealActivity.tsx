import { useEffect, useRef, useState } from 'react';
import { Eye, RotateCcw, CheckCircle2 } from 'lucide-react';
import type { ScratchRevealSpec } from '../../types/lessonActivities';

interface ScratchRevealActivityProps {
  title: string;
  prompt: string;
  subject: 'resistor' | 'breadboard' | 'led' | 'arduino' | 'esp32';
  coverLabel: string;
  revealTitle: string;
  revealSummary: string;
  revealSpecs: ScratchRevealSpec[];
  onInteracted: () => void;
}

function SubjectArtwork({ subject }: { subject: ScratchRevealActivityProps['subject'] }) {
  if (subject === 'resistor') {
    return (
      <svg viewBox="0 0 600 180" className="h-full w-full">
        <line x1="30" y1="90" x2="145" y2="90" stroke="#9C9C95" strokeWidth="10" />
        <line x1="455" y1="90" x2="570" y2="90" stroke="#9C9C95" strokeWidth="10" />
        <rect x="145" y="42" width="310" height="96" rx="26" fill="#E6D2AE" stroke="#141414" strokeWidth="2.5" />
        {/* Bands: Red Red Brown Gold */}
        <rect x="200" y="42" width="24" height="96" fill="#C62828" />
        <rect x="252" y="42" width="24" height="96" fill="#C62828" />
        <rect x="304" y="42" width="24" height="96" fill="#6D4C41" />
        <rect x="386" y="42" width="20" height="96" fill="#C7A42E" />
        <text x="212" y="160" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fill="#141414">2</text>
        <text x="264" y="160" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fill="#141414">2</text>
        <text x="316" y="160" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fill="#141414">×10</text>
        <text x="396" y="160" textAnchor="middle" fontSize="12" fontFamily="IBM Plex Mono" fill="#9A7A17">±5%</text>
      </svg>
    );
  }
  if (subject === 'breadboard') {
    return (
      <svg viewBox="0 0 600 180" className="h-full w-full">
        <rect x="24" y="16" width="552" height="148" fill="#FAFAF6" stroke="#141414" strokeWidth="2" />
        {/* Top horizontal rail */}
        <rect x="48" y="28" width="504" height="14" fill="#B42318" opacity="0.22" stroke="#B42318" strokeWidth="1.2" />
        <rect x="48" y="138" width="504" height="14" fill="#1E40AF" opacity="0.2" stroke="#1E40AF" strokeWidth="1.2" />
        {/* Vertical 5-hole copper strips */}
        {Array.from({ length: 12 }).map((_, i) => {
          const x = 58 + i * 42;
          return (
            <g key={i}>
              <rect x={x} y={50} width={22} height={34} fill="#C7A42E" opacity="0.4" stroke="#8C7119" strokeWidth="1" />
              <rect x={x} y={96} width={22} height={34} fill="#C7A42E" opacity="0.4" stroke="#8C7119" strokeWidth="1" />
            </g>
          );
        })}
        <text x="300" y="93" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">CENTER ISOLATION GAP (NO CONNECTION)</text>
      </svg>
    );
  }
  if (subject === 'led') {
    return (
      <svg viewBox="0 0 600 180" className="h-full w-full">
        <path d="M 225 140 L 225 74 A 75 75 0 0 1 375 74 L 375 140 Z" fill="#FDECEB" stroke="#141414" strokeWidth="2.5" />
        <rect x="210" y="138" width="180" height="14" fill="#FDECEB" stroke="#141414" strokeWidth="2" />
        {/* Anode post & bond wire */}
        <rect x="262" y="92" width="14" height="80" fill="#B5B5AE" stroke="#141414" strokeWidth="1.5" />
        {/* Cathode reflective cup */}
        <polygon points="300,82 346,82 346,172 324,172 324,104 300,104" fill="#B5B5AE" stroke="#141414" strokeWidth="1.5" />
        {/* Die */}
        <rect x="308" y="76" width="14" height="8" fill="#C7A42E" stroke="#141414" strokeWidth="1" />
        {/* Gold bond wire */}
        <path d="M 269 92 Q 288 64 314 78" fill="none" stroke="#C7A42E" strokeWidth="2" />
        <text x="165" y="114" fontSize="11" fontFamily="IBM Plex Mono" fill="#141414">Anode (+)</text>
        <text x="392" y="114" fontSize="11" fontFamily="IBM Plex Mono" fill="#141414">Cathode Cup (−)</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 600 180" className="h-full w-full">
      <rect x="90" y="24" width="420" height="132" fill="#E6EFEF" stroke="#141414" strokeWidth="2.5" />
      <rect x="64" y="48" width="52" height="36" fill="#C9C9C3" stroke="#141414" strokeWidth="1.8" />
      <text x="90" y="70" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono">USB</text>
      <rect x="250" y="64" width="170" height="52" fill="#1C1C1A" stroke="#141414" strokeWidth="1.8" />
      <text x="335" y="94" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono" fill="#F6F6F4">ATmega328P</text>
      <rect x="190" y="28" width="280" height="14" fill="#141414" />
      <text x="330" y="20" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#141414">D0–D13 DIGITAL &amp; PWM (~)</text>
      <rect x="220" y="138" width="250" height="14" fill="#141414" />
      <text x="345" y="170" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#141414">POWER (5V / 3.3V / GND) · ANALOG (A0–A5)</text>
    </svg>
  );
}

export function ScratchRevealActivity({
  title,
  prompt,
  subject,
  coverLabel,
  revealTitle,
  revealSummary,
  revealSpecs,
  onInteracted,
}: ScratchRevealActivityProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [percent, setPercent] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const paintCover = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#2B2B28';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle diagonal drafting hatch
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = -canvas.height; x < canvas.width; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + canvas.height, canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = '#E7CE68';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(coverLabel.toUpperCase(), canvas.width / 2, canvas.height / 2 + 5);
  };

  useEffect(() => {
    paintCover();
    setPercent(0);
    setRevealed(false);
  }, [subject, coverLabel]);

  const computeCoverage = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return 0;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total++;
      if (data[i] === 0) cleared++;
    }
    return Math.round((cleared / Math.max(1, total)) * 100);
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    const pct = computeCoverage(canvas);
    setPercent(pct);
    if (pct >= 42) {
      setRevealed(true);
      onInteracted();
    }
  };

  const revealAll = () => {
    setRevealed(true);
    setPercent(100);
    onInteracted();
  };

  const resetMask = () => {
    setRevealed(false);
    setPercent(0);
    paintCover();
  };

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="text-[14px] text-[#5C5C58] max-w-[64ch]">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11.5px] text-[#5C5C58] tabular-nums">{percent}% revealed</span>
          {!revealed ? (
            <button
              onClick={revealAll}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#141414] hover:border-[#141414]"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal All
            </button>
          ) : (
            <button
              onClick={resetMask}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#5C5C58] hover:border-[#141414]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Scratch Canvas Area */}
      <div className="relative h-[220px] w-full overflow-hidden border border-[#141414] bg-white select-none touch-none">
        <div className="absolute inset-0 flex items-center justify-center p-4 cp-schematic-bg">
          <SubjectArtwork subject={subject} />
        </div>
        <canvas
          ref={canvasRef}
          width={640}
          height={220}
          className={`absolute inset-0 h-full w-full cursor-crosshair transition-opacity duration-300 ${
            revealed ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          onPointerDown={(e) => {
            drawingRef.current = true;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
          }}
        />
      </div>

      {/* Unlocked Spec Breakdown */}
      {revealed ? (
        <div className="space-y-4 border border-[#1D6E48]/40 bg-[#EFFAF4]/40 p-5 cp-panel-enter">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1D6E48]">
            <CheckCircle2 className="h-4 w-4" />
            {revealTitle}
          </div>
          <p className="text-[13.5px] text-[#3F3F3B]">{revealSummary}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {revealSpecs.map((sp) => (
              <div key={sp.label} className="border border-[#DCDCD6] bg-white p-3">
                <div className="text-[11px] text-[#5C5C58]">{sp.label}</div>
                <div className="mt-0.5 font-mono text-[15px] font-bold text-[#141414]">{sp.value}</div>
                <div className="mt-0.5 text-[11.5px] text-[#5C5C58]">{sp.note}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="border border-[#DCDCD6] bg-white px-4 py-3 text-[12.5px] text-[#5C5C58]">
          Drag your mouse or finger across the dark surface above (or click <strong>Reveal All</strong>) to uncover the engineering breakdown.
        </div>
      )}
    </div>
  );
}
