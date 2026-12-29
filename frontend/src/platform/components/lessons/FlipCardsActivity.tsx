import { useState } from 'react';
import { RotateCw, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../../engine/audio';
import type { FlipCardItem } from '../../types/lessonActivities';

function CardIllustration({ kind }: { kind: FlipCardItem['svgKind'] }) {
  switch (kind) {
    case 'voltage':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <rect x="20" y="16" width="38" height="36" fill="#F7F2DF" stroke="#141414" strokeWidth="1.6" />
          <text x="39" y="39" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">5V</text>
          <line x1="58" y1="34" x2="132" y2="34" stroke="#141414" strokeWidth="2" />
          <polygon points="130,28 144,34 130,40" fill="#141414" />
          <text x="96" y="24" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">ΔV pressure</text>
          <text x="158" y="38" fontSize="11" fontFamily="IBM Plex Mono" fill="#5C5C58">0V</text>
        </svg>
      );
    case 'current':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <line x1="16" y1="34" x2="164" y2="34" stroke="#DCDCD6" strokeWidth="14" />
          <line x1="16" y1="34" x2="164" y2="34" stroke="#141414" strokeWidth="2" className="cp-flow-dash" />
          <circle cx="52" cy="34" r="4" fill="#C7A42E" />
          <circle cx="94" cy="34" r="4" fill="#C7A42E" />
          <circle cx="136" cy="34" r="4" fill="#C7A42E" />
          <text x="90" y="60" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">charge rate (I = Q / t)</text>
        </svg>
      );
    case 'resistance':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <line x1="14" y1="34" x2="46" y2="34" stroke="#141414" strokeWidth="2" />
          <path d="M46 34 L56 18 L68 50 L80 18 L92 50 L104 18 L116 50 L128 34" fill="none" stroke="#141414" strokeWidth="2.2" />
          <line x1="128" y1="34" x2="166" y2="34" stroke="#141414" strokeWidth="2" />
          <text x="90" y="64" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">opposes flow (Ω)</text>
        </svg>
      );
    case 'series':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <rect x="16" y="16" width="148" height="36" fill="none" stroke="#141414" strokeWidth="1.8" />
          <rect x="44" y="8" width="32" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.6" />
          <text x="60" y="20" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono">R1</text>
          <rect x="104" y="8" width="32" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.6" />
          <text x="120" y="20" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono">R2</text>
          <text x="90" y="65" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">same I · split V</text>
        </svg>
      );
    case 'parallel':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <line x1="20" y1="16" x2="160" y2="16" stroke="#141414" strokeWidth="1.8" />
          <line x1="20" y1="52" x2="160" y2="52" stroke="#141414" strokeWidth="1.8" />
          <line x1="60" y1="16" x2="60" y2="52" stroke="#141414" strokeWidth="1.6" />
          <line x1="120" y1="16" x2="120" y2="52" stroke="#141414" strokeWidth="1.6" />
          <rect x="48" y="26" width="24" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.5" />
          <rect x="108" y="26" width="24" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.5" />
          <text x="90" y="65" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">same V · split I</text>
        </svg>
      );
    case 'digital_high_low':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <path d="M16 50 L16 18 L56 18 L56 50 L96 50 L96 18 L136 18 L136 50 L164 50" fill="none" stroke="#141414" strokeWidth="2.2" />
          <text x="36" y="13" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono" fill="#141414">HIGH</text>
          <text x="76" y="62" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono" fill="#5C5C58">LOW</text>
        </svg>
      );
    case 'pwm_duty':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <path d="M16 50 L16 18 L38 18 L38 50 L72 50 L72 18 L94 18 L94 50 L128 50 L128 18 L150 18 L150 50 L166 50" fill="none" stroke="#141414" strokeWidth="2.2" />
          <line x1="16" y1="38" x2="166" y2="38" stroke="#C7A42E" strokeWidth="1.6" strokeDasharray="4 4" />
          <text x="90" y="63" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#5C5C58">Vavg dashed line</text>
        </svg>
      );
    case 'analog_wave':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <path d="M16 34 C 36 8, 56 8, 76 34 C 96 60, 116 60, 136 34 C 150 16, 158 16, 166 28" fill="none" stroke="#141414" strokeWidth="2.2" />
          <line x1="16" y1="34" x2="166" y2="34" stroke="#DCDCD6" strokeWidth="1" strokeDasharray="3 3" />
        </svg>
      );
    case 'pinmode':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <rect x="34" y="14" width="112" height="40" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
          <text x="90" y="32" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono">DDR REGISTER</text>
          <text x="90" y="46" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#9A7A17">INPUT ↔ OUTPUT</text>
        </svg>
      );
    case 'digitalwrite':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <rect x="20" y="18" width="54" height="32" fill="#F7F2DF" stroke="#141414" strokeWidth="1.6" />
          <text x="47" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono">D9</text>
          <line x1="74" y1="34" x2="118" y2="34" stroke="#141414" strokeWidth="2" className="cp-flow-dash" />
          <circle cx="136" cy="34" r="14" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
          <circle cx="136" cy="34" r="7" fill="#C7A42E" />
        </svg>
      );
    case 'pullup':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <text x="46" y="16" fontSize="9" fontFamily="IBM Plex Mono" fill="#141414">+5V</text>
          <line x1="56" y1="20" x2="56" y2="48" stroke="#141414" strokeWidth="1.8" />
          <rect x="46" y="24" width="20" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.4" />
          <line x1="56" y1="48" x2="122" y2="48" stroke="#141414" strokeWidth="1.8" />
          <text x="128" y="51" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#141414">PIN → 1</text>
        </svg>
      );
    case 'pulldown':
      return (
        <svg viewBox="0 0 180 68" className="h-16 w-full">
          <line x1="56" y1="20" x2="56" y2="52" stroke="#141414" strokeWidth="1.8" />
          <rect x="46" y="28" width="20" height="16" fill="#FFFFFF" stroke="#141414" strokeWidth="1.4" />
          <line x1="56" y1="20" x2="122" y2="20" stroke="#141414" strokeWidth="1.8" />
          <text x="44" y="63" fontSize="9" fontFamily="IBM Plex Mono" fill="#5C5C58">GND</text>
          <text x="128" y="23" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#141414">PIN → 0</text>
        </svg>
      );
  }
}

interface FlipCardsActivityProps {
  title: string;
  prompt: string;
  cards: FlipCardItem[];
  onInteracted: () => void;
}

export function FlipCardsActivity({ title, prompt, cards, onInteracted }: FlipCardsActivityProps) {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});

  const flip = (id: string) => {
    soundEngine.click();
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    const nextSeen = seenIds[id] ? seenIds : { ...seenIds, [id]: true };
    if (!seenIds[id]) {
      setSeenIds(nextSeen);
      if (Object.keys(nextSeen).length >= cards.length) {
        onInteracted();
      }
    }
  };

  const exploredCount = Object.keys(seenIds).length;

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="text-[14px] text-[#5C5C58] max-w-[64ch]">{prompt}</p>
        </div>
        <div className="font-mono text-[11.5px] text-[#5C5C58]">
          {exploredCount === cards.length ? (
            <span className="flex items-center gap-1.5 text-[#1D6E48] font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All {cards.length} cards explored
            </span>
          ) : (
            `${exploredCount} / ${cards.length} flipped`
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-5 ${cards.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {cards.map((card) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const seen = Boolean(seenIds[card.id]);
          return (
            <div key={card.id} className="cp-flip-scene h-[280px]">
              <button
                type="button"
                onClick={() => flip(card.id)}
                className={`cp-flip-inner w-full h-full text-left cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
                aria-label={`Flip card ${card.title}`}
              >
                {/* Front Face */}
                <div className="cp-flip-face flex flex-col justify-between border border-[#DCDCD6] bg-white p-5 hover:border-[#141414] transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#5C5C58]">{card.tag}</span>
                    {seen && <CheckCircle2 className="h-3.5 w-3.5 text-[#1D6E48]" />}
                  </div>

                  <div className="space-y-3 my-auto">
                    <div className="cp-schematic-bg border border-[#EEEEEB] p-2">
                      <CardIllustration kind={card.svgKind} />
                    </div>
                    <h3 className="text-[18px] font-bold text-[#141414]">{card.title}</h3>
                    <p className="text-[13px] leading-relaxed text-[#5C5C58]">{card.prompt}</p>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9A7A17]">
                    <RotateCw className="h-3 w-3" />
                    Click to flip
                  </div>
                </div>

                {/* Back Face */}
                <div className="cp-flip-face cp-flip-back flex flex-col justify-between border border-[#141414] bg-[#141414] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#E7CE68]">{card.title}</span>
                    <RotateCw className="h-3 w-3 text-[#A3A39C]" />
                  </div>

                  <div className="space-y-3 my-auto">
                    <p className="text-[13px] leading-relaxed text-[#F2F2EE]">{card.explanation}</p>
                    {card.formula && (
                      <div className="border border-[#33332F] bg-[#1E1E1C] px-3 py-2 font-mono text-[11.5px] text-[#E7CE68]">
                        {card.formula}
                      </div>
                    )}
                    {card.analogy && (
                      <p className="text-[11.5px] leading-snug text-[#B8B8B0]">
                        Analogy: {card.analogy}
                      </p>
                    )}
                  </div>

                  <span className="text-[10.5px] text-[#8E8E88]">Click to flip back</span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
