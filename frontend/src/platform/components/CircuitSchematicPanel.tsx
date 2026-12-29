import { AlertTriangle, CheckCircle2, Circle, Compass, Info, Zap } from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { classifyWireFlow } from '../engine/wireFlow';
import type { EvaluatedWireSpec, LabWiringPlan } from '../engine/wiringGuideEngine';
import type { CircuitSimulationResult, PlacedComponent, WireConnection } from '../types/platform';

interface CircuitSchematicViewProps {
  components: PlacedComponent[];
  wires: WireConnection[];
  sim: CircuitSimulationResult;
  plan: LabWiringPlan;
  evaluatedItems: EvaluatedWireSpec[];
  nextPending: EvaluatedWireSpec | null;
  showFlowPulses?: boolean;
  onFocusComponent?: (instanceId: string) => void;
}

/**
 * Live 2D SVG Engineering Schematic — synced 1:1 with the 3D workbench state.
 * Adding, removing, or wiring components in 3D updates this schematic immediately.
 */
export function CircuitSchematicView({
  components,
  wires,
  sim,
  plan,
  evaluatedItems,
  nextPending,
  showFlowPulses = true,
  onFocusComponent,
}: CircuitSchematicViewProps) {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const width = 920;
  const height = 500;
  const padX = 110;
  const cols = Math.max(1, Math.min(4, components.length));
  const rows = Math.max(1, Math.ceil(components.length / cols));
  const cellW = (width - padX * 2) / Math.max(1, cols);
  const cellH = (height - 130) / Math.max(1, rows);

  // Deterministic node layout synced with workbench order & X position
  const nodePos = new Map<string, { x: number; y: number; w: number; h: number }>();
  const sorted = [...components].sort((a, b) => a.position[0] - b.position[0] || a.position[2] - b.position[2]);
  sorted.forEach((c, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + cellW * col + cellW / 2;
    const y = 96 + cellH * row + cellH / 2 - 18;
    const spec = COMPONENT_CATALOG[c.typeId];
    const termCount = Math.max(2, spec?.terminals.length ?? 2);
    const h = Math.max(76, Math.min(156, 36 + termCount * 20));
    nodePos.set(c.instanceId, { x, y, w: 146, h });
  });

  const getTermAnchor = (comp: PlacedComponent, terminalId: string): { x: number; y: number; side: 'left' | 'right' } => {
    const box = nodePos.get(comp.instanceId) ?? { x: width / 2, y: height / 2, w: 146, h: 88 };
    const spec = COMPONENT_CATALOG[comp.typeId];
    const terms = spec?.terminals ?? [];
    const idx = Math.max(0, terms.findIndex((t) => t.id === terminalId));
    const t = terms[idx];
    const isLeft = t ? t.position[0] <= 0 && !t.id.includes('out') && !t.id.includes('load') : idx % 2 === 0;
    const sideList = terms.filter((tt) => (tt.position[0] <= 0 && !tt.id.includes('out') && !tt.id.includes('load')) === isLeft);
    const sideIdx = Math.max(0, sideList.findIndex((tt) => tt.id === terminalId));
    const step = (box.h - 28) / Math.max(1, sideList.length);
    const y = box.y - box.h / 2 + 24 + sideIdx * step + step * 0.35;
    return { x: isLeft ? box.x - box.w / 2 : box.x + box.w / 2, y, side: isLeft ? 'left' : 'right' };
  };

  return (
    <div className="flex h-full flex-col bg-[#F7F7F4]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCD6] bg-white px-4 py-2.5">
        <div>
          <div className="text-[12px] font-semibold text-[#141414]">Live Circuit Schematic — {plan.title}</div>
          <div className="text-[10px] text-[#6B6B66]">
            {plan.domainLabel} · {components.length} component(s) · {wires.length} wire(s) synced with 3D workbench
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10px]">
          {plan.colorPresets.slice(0, 4).map((p) => (
            <span key={p.name} className="flex items-center gap-1.5 text-[#52524E]">
              <span className="h-2.5 w-4 rounded-[2px] border border-black/15" style={{ backgroundColor: p.value }} />
              {p.name}
            </span>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {components.length === 0 ? (
          <div className="flex h-full items-center justify-center border border-dashed border-[#D0D0C8] bg-white text-[12px] text-[#6B6B66]">
            Place components on the 3D workbench to generate the live circuit schematic.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="mx-auto h-full w-full max-w-[980px] border border-[#DCDCD6] bg-white"
            role="img"
            aria-label="Interactive circuit schematic"
          >
            <defs>
              <pattern id="sch-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#EFEFEA" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#sch-grid)" />

            {/* Guided pending wire preview (dashed) */}
            {nextPending && nextPending.fromInstanceId && nextPending.toInstanceId && (() => {
              const fc = components.find((c) => c.instanceId === nextPending.fromInstanceId);
              const tc = components.find((c) => c.instanceId === nextPending.toInstanceId);
              if (!fc || !tc) return null;
              const a = getTermAnchor(fc, nextPending.fromTerminalId);
              const b = getTermAnchor(tc, nextPending.toTerminalId);
              const midX = (a.x + b.x) / 2;
              const d = `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
              return (
                <g key="pending-preview">
                  <path d={d} fill="none" stroke={nextPending.wireColor} strokeWidth="2.5" strokeDasharray="6 5" opacity="0.65" />
                  <circle cx={a.x} cy={a.y} r="7" fill="none" stroke={nextPending.wireColor} strokeWidth="2" />
                  <circle cx={b.x} cy={b.y} r="7" fill="none" stroke={nextPending.wireColor} strokeWidth="2" />
                </g>
              );
            })()}

            {/* Actual wired connections synced with 3D scene */}
            {wires.map((w) => {
              const fc = components.find((c) => c.instanceId === w.fromInstanceId);
              const tc = components.find((c) => c.instanceId === w.toInstanceId);
              if (!fc || !tc) return null;
              const a = getTermAnchor(fc, w.fromTerminalId);
              const b = getTermAnchor(tc, w.toTerminalId);
              const cx1 = a.x + (a.side === 'left' ? -44 : 44);
              const cx2 = b.x + (b.side === 'left' ? -44 : 44);
              const d = `M ${a.x} ${a.y} C ${cx1} ${a.y}, ${cx2} ${b.y}, ${b.x} ${b.y}`;
              const dRev = `M ${b.x} ${b.y} C ${cx2} ${b.y}, ${cx1} ${a.y}, ${a.x} ${a.y}`;
              const isShort = sim.shortCircuitDetected;
              const flow = classifyWireFlow(w, components, sim);
              const showPulse = showFlowPulses && flow.active;
              const dashClass =
                flow.kind === 'short'
                  ? 'cp-flow-dash-fast'
                  : flow.direction < 0
                    ? 'cp-flow-dash-rev'
                    : 'cp-flow-dash';
              const durSec = Math.max(0.75, Math.min(2.6, 1.35 / Math.max(0.4, flow.speed))).toFixed(2);
              const pathId = `sch-wire-${w.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

              return (
                <g key={w.id}>
                  <path
                    id={pathId}
                    d={d}
                    fill="none"
                    stroke={isShort ? '#DC2626' : w.color}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={w.broken ? '5 5' : undefined}
                    opacity={sim.running && !flow.active && !w.broken ? 0.55 : 1}
                  />
                  {showPulse && (
                    <>
                      <path
                        d={d}
                        fill="none"
                        stroke={flow.colorCss}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        opacity="0.72"
                        className={dashClass}
                      />
                      {!reducedMotion &&
                        [0, 0.5].map((offset) => (
                          <circle
                            key={offset}
                            r={flow.kind === 'short' ? '5' : '4.2'}
                            fill={flow.colorCss}
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                          >
                            {flow.oscillate ? (
                              <animateMotion
                                dur={`${durSec}s`}
                                repeatCount="indefinite"
                                begin={`${(-offset * Number(durSec)).toFixed(2)}s`}
                                keyPoints="0.12;0.88;0.12"
                                keyTimes="0;0.5;1"
                                calcMode="spline"
                                keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
                                path={d}
                              />
                            ) : (
                              <animateMotion
                                dur={`${durSec}s`}
                                repeatCount="indefinite"
                                begin={`${(-offset * Number(durSec)).toFixed(2)}s`}
                                path={flow.direction < 0 ? dRev : d}
                              />
                            )}
                          </circle>
                        ))}
                    </>
                  )}
                  <circle cx={a.x} cy={a.y} r="4" fill={showPulse ? flow.colorCss : w.color} />
                  <circle cx={b.x} cy={b.y} r="4" fill={showPulse ? flow.colorCss : w.color} />
                </g>
              );
            })}

            {/* Component blocks with real pin labels & live telemetry */}
            {sorted.map((comp) => {
              const box = nodePos.get(comp.instanceId)!;
              const spec = COMPONENT_CATALOG[comp.typeId];
              const st = sim.componentStates[comp.instanceId];
              const isActive = Boolean(st?.active && sim.running);
              return (
                <g
                  key={comp.instanceId}
                  onClick={() => onFocusComponent?.(comp.instanceId)}
                  className="cursor-pointer"
                >
                  <rect
                    x={box.x - box.w / 2}
                    y={box.y - box.h / 2}
                    width={box.w}
                    height={box.h}
                    rx="4"
                    fill="#FFFFFF"
                    stroke={isActive ? '#15803D' : '#141414'}
                    strokeWidth={isActive ? '2.2' : '1.4'}
                  />
                  <rect
                    x={box.x - box.w / 2}
                    y={box.y - box.h / 2}
                    width={box.w}
                    height="20"
                    rx="3"
                    fill={isActive ? '#DCFCE7' : '#F3F3EE'}
                  />
                  <text
                    x={box.x}
                    y={box.y - box.h / 2 + 13}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#141414"
                  >
                    {comp.label}
                  </text>

                  {/* Terminal pins */}
                  {(spec?.terminals ?? []).map((t) => {
                    const pt = getTermAnchor(comp, t.id);
                    const isGuidedFrom = nextPending?.fromInstanceId === comp.instanceId && nextPending?.fromTerminalId === t.id;
                    const isGuidedTo = nextPending?.toInstanceId === comp.instanceId && nextPending?.toTerminalId === t.id;
                    const pinColor = t.voltage === 230 ? '#7C431C' : t.role === 'ground' ? '#1D4ED8' : t.role === 'power' ? '#C0392B' : '#4B5563';
                    return (
                      <g key={t.id}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isGuidedFrom || isGuidedTo ? '6' : '4'}
                          fill={isGuidedFrom || isGuidedTo ? '#FACC15' : pinColor}
                          stroke="#141414"
                          strokeWidth="1"
                        />
                        <text
                          x={pt.side === 'left' ? pt.x + 8 : pt.x - 8}
                          y={pt.y + 3}
                          textAnchor={pt.side === 'left' ? 'start' : 'end'}
                          fontSize="9"
                          fontFamily="monospace"
                          fontWeight={isGuidedFrom || isGuidedTo ? '700' : '500'}
                          fill={isGuidedFrom || isGuidedTo ? '#92400E' : '#374151'}
                        >
                          {t.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Live voltage/current badge underneath */}
                  {sim.running && st && (st.voltageDrop > 0.2 || st.currentMa > 0.1) && (
                    <text
                      x={box.x}
                      y={box.y + box.h / 2 + 14}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="monospace"
                      fill="#15803D"
                      fontWeight="600"
                    >
                      {st.voltageDrop >= 50
                        ? `${st.voltageDrop.toFixed(0)}V · ${(st.currentMa / 1000).toFixed(3)}A · ${(st.powerMw / 1000).toFixed(1)}W`
                        : `${st.voltageDrop.toFixed(1)}V · ${st.currentMa.toFixed(1)}mA`}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Bottom status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCDCD6] bg-white px-4 py-2 text-[11px]">
        <div className="flex items-center gap-2 text-[#52524E]">
          <Zap className="h-3.5 w-3.5 text-[#141414]" />
          <span>
            {sim.running
              ? sim.sourceVoltage >= 50
                ? `${sim.sourceVoltage.toFixed(0)} V AC · ${(sim.totalCurrentMa / 1000).toFixed(3)} A · ${(sim.totalPowerMw / 1000).toFixed(1)} W`
                : `${sim.sourceVoltage.toFixed(1)} V DC · ${sim.totalCurrentMa.toFixed(1)} mA · ${sim.totalPowerMw.toFixed(1)} mW`
              : 'Simulation standby — complete wiring and press Run'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[#52524E]">
          {sim.running && showFlowPulses && (
            <div className="flex items-center gap-2.5 text-[10px]">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Power
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0EA5E9]" /> Signal
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Return
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#EA580C]" /> AC
              </span>
            </div>
          )}
          <span>
            {evaluatedItems.filter((i) => i.connected).length} / {evaluatedItems.length} guided links verified
          </span>
        </div>
      </div>
    </div>
  );
}

interface ConnectionGuideViewProps {
  plan: LabWiringPlan;
  evaluatedItems: EvaluatedWireSpec[];
  wires: WireConnection[];
  components: PlacedComponent[];
  sim: CircuitSimulationResult;
  onSelectWireColor?: (color: string) => void;
  onActivateWireTool?: () => void;
  onFocusComponent?: (instanceId: string) => void;
}

/**
 * Structured Connection Guide / Inspector showing exact source/target terminals,
 * wire colors, engineering purpose, and live validation status.
 */
export function ConnectionGuideView({
  plan,
  evaluatedItems,
  wires,
  components,
  sim,
  onSelectWireColor,
  onActivateWireTool,
  onFocusComponent,
}: ConnectionGuideViewProps) {
  const completed = evaluatedItems.filter((i) => i.connected).length;

  return (
    <div className="flex h-full flex-col bg-[#F7F7F4]">
      <div className="border-b border-[#DCDCD6] bg-white px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold text-[#141414]">{plan.title} — Connection Inspector</div>
            <div className="mt-0.5 text-[11px] text-[#5C5C58]">{plan.summary}</div>
          </div>
          <span className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10px] font-semibold text-[#141414]">
            {plan.domainLabel} · {completed}/{evaluatedItems.length} Done
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6B6B66]">Wire Standards:</span>
          {plan.colorPresets.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                onSelectWireColor?.(p.value);
                onActivateWireTool?.();
              }}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2 py-1 text-[10px] font-medium text-[#141414] hover:border-[#141414]"
              title={`Use ${p.name} wire`}
            >
              <span className="h-2.5 w-4 border border-black/15" style={{ backgroundColor: p.value }} />
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2.5">
          {evaluatedItems.map((item, idx) => (
            <div
              key={item.id}
              className={`border p-3 transition-colors ${
                item.connected
                  ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                  : item.missingComponentTypeId
                    ? 'border-[#E4E4DE] bg-[#FAFAF8]'
                    : 'border-[#FDE68A] bg-white'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  {item.connected ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  ) : item.missingComponentTypeId ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[#141414]">
                      <span className="font-mono text-[10px] text-[#6B6B66]">#{idx + 1}</span>
                      <span>{item.fromLabel}</span>
                      <span className="border border-[#D0D0C8] bg-[#F5F5F0] px-1.5 py-0.5 font-mono text-[10px]">
                        {item.fromTerminalLabel}
                      </span>
                      <span className="text-[#6B6B66]">→</span>
                      <span>{item.toLabel}</span>
                      <span className="border border-[#D0D0C8] bg-[#F5F5F0] px-1.5 py-0.5 font-mono text-[10px]">
                        {item.toTerminalLabel}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#4B4B47]">
                      <span className="inline-block h-2 w-4 border border-black/20" style={{ backgroundColor: item.wireColor }} />
                      <span className="font-medium">{item.wireLabel}</span>
                      <span className="text-[#8A8A83]">·</span>
                      <span>{item.purpose}</span>
                    </div>
                    {!item.connected && (
                      <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#78350F]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          {item.missingComponentTypeId
                            ? `Place ${COMPONENT_CATALOG[item.missingComponentTypeId]?.name ?? item.missingComponentTypeId} from Inventory first.`
                            : item.stepHint}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {!item.connected && item.fromInstanceId && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWireColor?.(item.wireColor);
                      onActivateWireTool?.();
                      onFocusComponent?.(item.fromInstanceId!);
                    }}
                    className="flex items-center gap-1 border border-[#141414] bg-[#141414] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#333]"
                  >
                    <Compass className="h-3 w-3" />
                    Guide in 3D
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {wires.length > 0 && (
          <div className="mt-5 border border-[#DCDCD6] bg-white p-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#5C5C58]">
              Active Wires on Workbench ({wires.length})
            </div>
            <div className="space-y-1.5 text-[11px]">
              {wires.map((w) => {
                const fc = components.find((c) => c.instanceId === w.fromInstanceId);
                const tc = components.find((c) => c.instanceId === w.toInstanceId);
                const fSpec = fc ? COMPONENT_CATALOG[fc.typeId] : null;
                const tSpec = tc ? COMPONENT_CATALOG[tc.typeId] : null;
                const fTerm = fSpec?.terminals.find((t) => t.id === w.fromTerminalId)?.label ?? w.fromTerminalId;
                const tTerm = tSpec?.terminals.find((t) => t.id === w.toTerminalId)?.label ?? w.toTerminalId;
                return (
                  <div key={w.id} className="flex items-center justify-between border-b border-[#EFEFEA] py-1 last:border-b-0">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-4 border border-black/15" style={{ backgroundColor: w.color }} />
                      <span className="font-medium text-[#141414]">
                        {fc?.label ?? w.fromInstanceId} ({fTerm}) ↔ {tc?.label ?? w.toInstanceId} ({tTerm})
                      </span>
                    </div>
                    <span className={`font-mono text-[10px] ${sim.shortCircuitDetected ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
                      {sim.shortCircuitDetected ? 'SHORT' : w.broken ? 'OPEN' : 'OK'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
