import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Info,
  Plus,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type {
  ComponentTypeId,
  MatchPairConfig,
  OrderingItem,
  ParamControlSpec,
  SchematicReadingConfig,
  TelemetryChartConfig,
} from '../types/platform';
import { ComponentThumbnail } from './ComponentThumbnail';

/* ─── 1. Drag-and-Drop Architecture & Sequence Builder ─────────────────────── */
interface OrderingBuilderWidgetProps {
  items: OrderingItem[];
  order: string[];
  direction?: 'horizontal' | 'vertical';
  checkedOrder?: string[];
  showStatus?: boolean;
  onChangeOrder: (next: string[]) => void;
}

export function OrderingBuilderWidget({
  items,
  order,
  direction = 'vertical',
  checkedOrder,
  showStatus = false,
  onChangeOrder,
}: OrderingBuilderWidgetProps) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const byId = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= order.length) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChangeOrder(next);
  };

  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-6">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDCD6] pb-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
              {direction === 'horizontal' ? 'Interactive Architecture Pipeline' : 'Interactive Process Sequence'}
            </div>
            <p className="mt-0.5 text-[12px] text-[#3F3F3B]">
              Drag cards to reorder — or use the arrow buttons — to construct the exact engineering flow.
            </p>
          </div>
          <span className="border border-[#DCDCD6] bg-white px-2.5 py-1 font-mono text-[10.5px] text-[#5C5C58]">
            {order.length} stages
          </span>
        </div>

        <div
          className={
            direction === 'horizontal'
              ? 'grid grid-cols-1 gap-3 md:grid-cols-5'
              : 'mx-auto flex max-w-2xl flex-col gap-2.5'
          }
        >
          {order.map((id, idx) => {
            const item = byId.get(id);
            if (!item) return null;
            const status =
              showStatus && checkedOrder
                ? checkedOrder[idx] === id
                  ? 'ok'
                  : 'error'
                : 'idle';
            return (
              <div
                key={id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverIdx(idx);
                }}
                onDragLeave={() => setOverIdx(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null) move(dragIdx, idx);
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={`group relative flex cursor-grab active:cursor-grabbing flex-col border bg-white p-3 transition-colors ${
                  overIdx === idx
                    ? 'border-[#C7A42E] bg-[#FBF7EB]'
                    : status === 'ok'
                      ? 'border-[#1D6E48] bg-[#EFFAF4]'
                      : status === 'error'
                        ? 'border-[#B42318] bg-[#FEF3F2]'
                        : 'border-[#DCDCD6] hover:border-[#141414]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#8E8E88]" />
                    <span className="inline-flex h-5 min-w-5 items-center justify-center bg-[#141414] px-1 font-mono text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    {item.badge && (
                      <span className="border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-[9.5px] text-[#5C5C58]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {status === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D6E48]" />}
                  {status === 'error' && <XCircle className="h-4 w-4 shrink-0 text-[#B42318]" />}
                </div>

                <div className="mt-2.5 text-[12.5px] font-semibold leading-snug text-[#141414]">{item.label}</div>
                {item.subtitle && <div className="mt-1 text-[11px] leading-relaxed text-[#5C5C58]">{item.subtitle}</div>}

                <div className="mt-3 flex items-center justify-end gap-1 border-t border-[#EEEEEB] pt-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, idx - 1)}
                    className="border border-[#DCDCD6] bg-[#FAFAF8] p-1 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414] disabled:opacity-30"
                    title="Move earlier"
                  >
                    {direction === 'horizontal' ? <ArrowLeft className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    disabled={idx === order.length - 1}
                    onClick={() => move(idx, idx + 1)}
                    className="border border-[#DCDCD6] bg-[#FAFAF8] p-1 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414] disabled:opacity-30"
                    title="Move later"
                  >
                    {direction === 'horizontal' ? <ArrowRight className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live pipeline readout strip */}
        <div className="flex flex-wrap items-center gap-1.5 border border-[#DCDCD6] bg-white px-3 py-2 text-[11px]">
          <span className="font-mono text-[10px] font-semibold uppercase text-[#5C5C58]">Current Flow:</span>
          {order.map((id, i) => (
            <span key={id} className="inline-flex items-center gap-1.5">
              <span className="font-medium text-[#141414]">{byId.get(id)?.label ?? id}</span>
              {i < order.length - 1 && <span className="text-[#8E8E88]">→</span>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── 2. Match Component to Function ───────────────────────────────────────── */
interface MatchComponentsWidgetProps {
  config: MatchPairConfig;
  matchMap: Record<string, string>;
  showStatus?: boolean;
  onChangeMatch: (itemId: string, fnId: string) => void;
}

export function MatchComponentsWidget({
  config,
  matchMap,
  showStatus = false,
  onChangeMatch,
}: MatchComponentsWidgetProps) {
  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-6">
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <div className="border-b border-[#DCDCD6] pb-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
            Hardware Function Matching Matrix
          </div>
          <p className="mt-0.5 text-[12px] text-[#3F3F3B]">
            Inspect each 3D hardware component and assign its exact engineering responsibility.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {config.items.map((item) => {
            const chosen = matchMap[item.id] ?? '';
            const status = !showStatus || !chosen ? 'idle' : chosen === config.correctMap[item.id] ? 'ok' : 'error';
            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 border bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  status === 'ok'
                    ? 'border-[#1D6E48] bg-[#EFFAF4]'
                    : status === 'error'
                      ? 'border-[#B42318] bg-[#FEF3F2]'
                      : 'border-[#DCDCD6]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.typeId ? (
                    <ComponentThumbnail typeId={item.typeId} alt={item.label} className="h-14 w-16" />
                  ) : (
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center border border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[10px] text-[#5C5C58]">
                      HW
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#141414]">{item.label}</div>
                    {item.detail && <div className="mt-0.5 text-[11px] text-[#5C5C58]">{item.detail}</div>}
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:w-[340px] shrink-0">
                  <select
                    value={chosen}
                    onChange={(e) => onChangeMatch(item.id, e.target.value)}
                    className="w-full border border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2 text-[12px] text-[#141414] focus:border-[#141414] focus:outline-none"
                  >
                    <option value="">Select matching function...</option>
                    {config.functions.map((fn) => (
                      <option key={fn.id} value={fn.id}>
                        {fn.label}
                      </option>
                    ))}
                  </select>
                  {status === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D6E48]" />}
                  {status === 'error' && <XCircle className="h-4 w-4 shrink-0 text-[#B42318]" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── 3. Telemetry & Data Interpretation Chart ─────────────────────────────── */
export function TelemetryChartWidget({ config }: { config: TelemetryChartConfig }) {
  const w = 780;
  const h = 340;
  const pad = { top: 36, right: 28, bottom: 52, left: 62 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const allPts = config.series.flatMap((s) => s.points);
  const minX = Math.min(...allPts.map((p) => p.x));
  const maxX = Math.max(...allPts.map((p) => p.x));
  const rawMinY = Math.min(...allPts.map((p) => p.y), config.threshold ?? Infinity);
  const rawMaxY = Math.max(...allPts.map((p) => p.y), config.threshold ?? -Infinity);
  const ySpan = Math.max(1, rawMaxY - rawMinY);
  const minY = Math.floor(rawMinY - ySpan * 0.14);
  const maxY = Math.ceil(rawMaxY + ySpan * 0.16);

  const sx = (x: number) => pad.left + ((x - minX) / Math.max(1, maxX - minX)) * plotW;
  const sy = (y: number) => pad.top + (1 - (y - minY) / Math.max(1, maxY - minY)) * plotH;

  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-6">
      <div className="mx-auto w-full max-w-4xl border border-[#DCDCD6] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
              Live Telemetry Stream Inspection
            </div>
            <h3 className="mt-0.5 text-[15px] font-semibold text-[#141414]">{config.title}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {config.series.map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5 text-[#3F3F3B]">
                <span className="h-2.5 w-4" style={{ backgroundColor: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} className="w-full bg-[#FAFAF8] border border-[#EEEEEB]">
          {/* Horizontal grid ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = minY + t * (maxY - minY);
            const y = sy(val);
            return (
              <g key={t}>
                <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="#E4E4DD" strokeWidth={1} />
                <text x={pad.left - 10} y={y + 4} textAnchor="end" fontSize={10} fill="#5C5C58" fontFamily="monospace">
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Anomaly / outage window highlight */}
          {config.highlightWindow && (
            <g>
              <rect
                x={sx(config.highlightWindow.xStart)}
                y={pad.top}
                width={Math.max(8, sx(config.highlightWindow.xEnd) - sx(config.highlightWindow.xStart))}
                height={plotH}
                fill="#FEE4E2"
                opacity={0.7}
              />
              <text
                x={(sx(config.highlightWindow.xStart) + sx(config.highlightWindow.xEnd)) / 2}
                y={pad.top + 14}
                textAnchor="middle"
                fontSize={10}
                fontWeight="700"
                fill="#B42318"
                fontFamily="monospace"
              >
                {config.highlightWindow.label}
              </text>
            </g>
          )}

          {/* Threshold reference line */}
          {config.threshold !== undefined && (
            <g>
              <line
                x1={pad.left}
                y1={sy(config.threshold)}
                x2={w - pad.right}
                y2={sy(config.threshold)}
                stroke="#B42318"
                strokeDasharray="6 4"
                strokeWidth={1.5}
              />
              <text
                x={w - pad.right - 4}
                y={sy(config.threshold) - 6}
                textAnchor="end"
                fontSize={10}
                fontWeight="600"
                fill="#B42318"
                fontFamily="monospace"
              >
                {config.thresholdLabel ?? `Threshold: ${config.threshold}`}
              </text>
            </g>
          )}

          {/* Data series polylines */}
          {config.series.map((s) => (
            <g key={s.label}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth={2.5}
                strokeLinejoin="round"
                points={s.points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
              />
              {s.points.map((p) => (
                <circle key={`${s.label}-${p.x}`} cx={sx(p.x)} cy={sy(p.y)} r={3} fill={s.color} />
              ))}
            </g>
          ))}

          {/* Annotations */}
          {config.annotations?.map((a) => (
            <g key={a.text}>
              <circle cx={sx(a.x)} cy={sy(a.y)} r={5} fill="none" stroke="#855B14" strokeWidth={2} />
              <text x={sx(a.x)} y={sy(a.y) - 10} textAnchor="middle" fontSize={10} fontWeight="600" fill="#855B14" fontFamily="monospace">
                {a.text}
              </text>
            </g>
          ))}

          {/* Axes labels */}
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={h - pad.bottom} stroke="#141414" strokeWidth={1.2} />
          <line x1={pad.left} y1={h - pad.bottom} x2={w - pad.right} y2={h - pad.bottom} stroke="#141414" strokeWidth={1.2} />
          <text x={w / 2} y={h - 14} textAnchor="middle" fontSize={11} fontWeight="600" fill="#141414">
            {config.xLabel}
          </text>
          <text
            x={18}
            y={h / 2}
            textAnchor="middle"
            fontSize={11}
            fontWeight="600"
            fill="#141414"
            transform={`rotate(-90 18 ${h / 2})`}
          >
            {config.yLabel}
          </text>
        </svg>
      </div>
    </div>
  );
}

/* ─── 4. Circuit & Schematic Reading Diagram ───────────────────────────────── */
export function SchematicReadingWidget({ config }: { config: SchematicReadingConfig }) {
  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-6">
      <div className="mx-auto w-full max-w-4xl border border-[#DCDCD6] bg-white p-5 space-y-3">
        <div className="border-b border-[#EEEEEB] pb-3">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
            Engineering Schematic Inspection
          </div>
          <h3 className="mt-0.5 text-[15px] font-semibold text-[#141414]">{config.title}</h3>
          <p className="mt-0.5 text-[11.5px] text-[#5C5C58]">{config.caption}</p>
        </div>

        {config.schematicId === 'plc_seal_in' ? (
          <svg viewBox="0 0 760 280" className="w-full border border-[#EEEEEB] bg-[#FAFAF8]">
            {/* Left/Right power rails */}
            <line x1={70} y1={40} x2={70} y2={240} stroke="#141414" strokeWidth={4} />
            <line x1={690} y1={40} x2={690} y2={240} stroke="#141414" strokeWidth={4} />
            <text x={70} y={28} textAnchor="middle" fontSize={12} fontWeight="700" fill="#141414" fontFamily="monospace">+24V L</text>
            <text x={690} y={28} textAnchor="middle" fontSize={12} fontWeight="700" fill="#141414" fontFamily="monospace">0V N</text>

            {/* Main rung */}
            <line x1={70} y1={105} x2={165} y2={105} stroke="#141414" strokeWidth={2.2} />
            {/* E-Stop NC I0.2 */}
            <line x1={165} y1={85} x2={165} y2={125} stroke="#B42318" strokeWidth={3} />
            <line x1={205} y1={85} x2={205} y2={125} stroke="#B42318" strokeWidth={3} />
            <line x1={158} y1={126} x2={212} y2={84} stroke="#B42318" strokeWidth={2.5} />
            <text x={185} y={72} textAnchor="middle" fontSize={11} fontWeight="700" fill="#B42318" fontFamily="monospace">I0.2 E-STOP (NC)</text>

            <line x1={205} y1={105} x2={285} y2={105} stroke="#141414" strokeWidth={2.2} />
            {/* Stop NC I0.1 */}
            <line x1={285} y1={85} x2={285} y2={125} stroke="#141414" strokeWidth={2.5} />
            <line x1={325} y1={85} x2={325} y2={125} stroke="#141414" strokeWidth={2.5} />
            <line x1={278} y1={126} x2={332} y2={84} stroke="#141414" strokeWidth={2} />
            <text x={305} y={72} textAnchor="middle" fontSize={11} fontWeight="700" fill="#141414" fontFamily="monospace">I0.1 STOP (NC)</text>

            <line x1={325} y1={105} x2={415} y2={105} stroke="#141414" strokeWidth={2.2} />
            {/* Start NO I0.0 */}
            <line x1={415} y1={85} x2={415} y2={125} stroke="#1D6E48" strokeWidth={2.5} />
            <line x1={455} y1={85} x2={455} y2={125} stroke="#1D6E48" strokeWidth={2.5} />
            <text x={435} y={72} textAnchor="middle" fontSize={11} fontWeight="700" fill="#1D6E48" fontFamily="monospace">I0.0 START (NO)</text>

            {/* Parallel seal-in Q0.0 */}
            <line x1={375} y1={105} x2={375} y2={195} stroke="#0284C7" strokeWidth={2.2} />
            <line x1={375} y1={195} x2={415} y2={195} stroke="#0284C7" strokeWidth={2.2} />
            <line x1={415} y1={175} x2={415} y2={215} stroke="#0284C7" strokeWidth={2.5} />
            <line x1={455} y1={175} x2={455} y2={215} stroke="#0284C7" strokeWidth={2.5} />
            <line x1={455} y1={195} x2={495} y2={195} stroke="#0284C7" strokeWidth={2.2} />
            <line x1={495} y1={195} x2={495} y2={105} stroke="#0284C7" strokeWidth={2.2} />
            <text x={435} y={234} textAnchor="middle" fontSize={11} fontWeight="700" fill="#0284C7" fontFamily="monospace">Q0.0 SEAL-IN (NO)</text>

            {/* Output coil Q0.0 */}
            <line x1={455} y1={105} x2={580} y2={105} stroke="#141414" strokeWidth={2.2} />
            <circle cx={608} cy={105} r={26} fill="white" stroke="#141414" strokeWidth={2.5} />
            <text x={608} y={109} textAnchor="middle" fontSize={11} fontWeight="700" fill="#141414" fontFamily="monospace">Q0.0</text>
            <text x={608} y={68} textAnchor="middle" fontSize={11} fontWeight="700" fill="#141414" fontFamily="monospace">MOTOR COIL</text>
            <line x1={634} y1={105} x2={690} y2={105} stroke="#141414" strokeWidth={2.2} />
          </svg>
        ) : (
          <svg viewBox="0 0 760 300" className="w-full border border-[#EEEEEB] bg-[#FAFAF8]">
            {/* ESP32 Controller */}
            <rect x={280} y={70} width={180} height={160} fill="#181c20" stroke="#141414" strokeWidth={2} />
            <text x={370} y={100} textAnchor="middle" fontSize={13} fontWeight="700" fill="#FACC15" fontFamily="monospace">ESP32 AMR MCU</text>
            <text x={294} y={134} fontSize={10} fill="#E2E8F0" fontFamily="monospace">GPIO5  TRIG</text>
            <text x={294} y={164} fontSize={10} fill="#E2E8F0" fontFamily="monospace">GPIO18 ECHO</text>
            <text x={446} y={134} textAnchor="end" fontSize={10} fill="#38BDF8" fontFamily="monospace">PWM_L GPIO25</text>
            <text x={446} y={164} textAnchor="end" fontSize={10} fill="#38BDF8" fontFamily="monospace">PWM_R GPIO26</text>
            <text x={370} y={208} textAnchor="middle" fontSize={10} fill="#94A3B8" fontFamily="monospace">GND · 5V RAIL</text>

            {/* Ultrasonic Sensor */}
            <rect x={42} y={96} width={145} height={106} fill="#1D4ED8" stroke="#141414" strokeWidth={2} />
            <text x={114} y={122} textAnchor="middle" fontSize={11} fontWeight="700" fill="white" fontFamily="monospace">HC-SR04</text>
            <circle cx={88} cy={160} r={18} fill="#CBD5E1" stroke="#334155" strokeWidth={2} />
            <circle cx={140} cy={160} r={18} fill="#CBD5E1" stroke="#334155" strokeWidth={2} />
            <line x1={187} y1={130} x2={280} y2={130} stroke="#C7A42E" strokeWidth={2.5} />
            <line x1={187} y1={160} x2={280} y2={160} stroke="#0284C7" strokeWidth={2.5} />
            <text x={233} y={122} textAnchor="middle" fontSize={9.5} fill="#855B14" fontFamily="monospace">TRIG</text>
            <text x={233} y={176} textAnchor="middle" fontSize={9.5} fill="#0284C7" fontFamily="monospace">ECHO</text>

            {/* L298N Motor Driver */}
            <rect x={545} y={84} width={170} height={132} fill="#B91C1C" stroke="#141414" strokeWidth={2} />
            <text x={630} y={110} textAnchor="middle" fontSize={11} fontWeight="700" fill="white" fontFamily="monospace">L298N DRIVER</text>
            <text x={558} y={134} fontSize={10} fill="#FEE2E2" fontFamily="monospace">ENA</text>
            <text x={558} y={164} fontSize={10} fill="#FEE2E2" fontFamily="monospace">ENB</text>
            <text x={630} y={196} textAnchor="middle" fontSize={10} fill="#FDE047" fontFamily="monospace">OUT1/2 → L · OUT3/4 → R</text>
            <line x1={460} y1={130} x2={545} y2={130} stroke="#7C3AED" strokeWidth={2.5} />
            <line x1={460} y1={160} x2={545} y2={160} stroke="#059669" strokeWidth={2.5} />
            <text x={502} y={122} textAnchor="middle" fontSize={9.5} fill="#6D28D9" fontFamily="monospace">L:200</text>
            <text x={502} y={176} textAnchor="middle" fontSize={9.5} fill="#047857" fontFamily="monospace">R:90</text>

            {/* Ground bus note */}
            <line x1={114} y1={202} x2={114} y2={262} stroke="#1E1E1E" strokeWidth={2} />
            <line x1={370} y1={230} x2={370} y2={262} stroke="#1E1E1E" strokeWidth={2} />
            <line x1={630} y1={216} x2={630} y2={262} stroke="#1E1E1E" strokeWidth={2} />
            <line x1={114} y1={262} x2={630} y2={262} stroke="#1E1E1E" strokeWidth={2.5} />
            <text x={370} y={280} textAnchor="middle" fontSize={10} fontWeight="700" fill="#141414" fontFamily="monospace">
              COMMON GND REFERENCE
            </text>
          </svg>
        )}
      </div>
    </div>
  );
}

/* ─── 5. Interactive Parameter Configuration + Live System Preview ─────────── */
interface ParamConfigWidgetProps {
  controls: ParamControlSpec[];
  values: Record<string, number | string | boolean>;
  previewMode?: 'lighting_lux' | 'security_posture' | 'pid_step';
  showStatus?: boolean;
  onChangeValue: (id: string, value: number | string | boolean) => void;
}

export function ParamConfigWidget({
  controls,
  values,
  previewMode,
  showStatus = false,
  onChangeValue,
}: ParamConfigWidgetProps) {
  // Compute real-time PID step response curve when previewMode === 'pid_step'
  const pidPoints = useMemo(() => {
    if (previewMode !== 'pid_step') return null;
    const kp = Number(values.kp ?? 2.8);
    const ki = Number(values.ki ?? 0.6);
    const kd = Number(values.kd ?? 0.0);
    let y = 0;
    let dy = 0;
    let integ = 0;
    const dt = 0.06;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i * dt;
      const err = 1 - y;
      integ = Math.max(-2, Math.min(2, integ + err * dt));
      const u = kp * err + ki * integ - kd * dy;
      const ddy = u - 0.55 * dy;
      dy += ddy * dt;
      y = Math.max(-0.2, Math.min(1.9, y + dy * dt));
      pts.push({ x: t, y });
    }
    const maxOvershoot = Math.max(0, (Math.max(...pts.map((p) => p.y)) - 1) * 100);
    return { pts, maxOvershoot };
  }, [previewMode, values]);

  const securityScore = useMemo(() => {
    if (previewMode !== 'security_posture') return 0;
    let ok = 0;
    for (const c of controls) {
      const v = values[c.id] ?? c.defaultValue;
      if (c.kind === 'slider') {
        const n = Number(v);
        if ((c.targetMin === undefined || n >= c.targetMin) && (c.targetMax === undefined || n <= c.targetMax)) ok++;
      } else if (v === c.expectedValue) ok++;
    }
    return Math.round((ok / Math.max(1, controls.length)) * 100);
  }, [previewMode, controls, values]);

  return (
    <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-6">
      <div className="mx-auto w-full max-w-4xl grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-7 border border-[#DCDCD6] bg-white p-5 space-y-4">
          <div className="border-b border-[#EEEEEB] pb-2.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
              System Parameter Console
            </div>
            <p className="mt-0.5 text-[11.5px] text-[#3F3F3B]">
              Adjust hardware/firmware settings until the live engineering response meets all targets.
            </p>
          </div>

          {controls.map((c) => {
            const val = values[c.id] ?? c.defaultValue;
            const ok =
              c.kind === 'slider'
                ? (c.targetMin === undefined || Number(val) >= c.targetMin) &&
                  (c.targetMax === undefined || Number(val) <= c.targetMax)
                : val === c.expectedValue;
            return (
              <div
                key={c.id}
                className={`border p-3 space-y-2 ${
                  showStatus ? (ok ? 'border-[#B6E2CA] bg-[#EFFAF4]' : 'border-[#F3C6C3] bg-[#FEF3F2]') : 'border-[#E4E4DD] bg-[#FAFAF8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#141414]">{c.label}</span>
                  <span className="font-mono text-[11.5px] font-bold text-[#141414]">
                    {c.kind === 'toggle' ? (val ? 'ENABLED' : 'DISABLED') : `${val}${c.unit ? ` ${c.unit}` : ''}`}
                  </span>
                </div>

                {c.kind === 'slider' && (
                  <input
                    type="range"
                    min={c.min ?? 0}
                    max={c.max ?? 100}
                    step={c.step ?? 1}
                    value={Number(val)}
                    onChange={(e) => onChangeValue(c.id, Number(e.target.value))}
                    className="w-full accent-[#141414]"
                  />
                )}

                {c.kind === 'select' && (
                  <select
                    value={String(val)}
                    onChange={(e) => onChangeValue(c.id, e.target.value)}
                    className="w-full border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[12px] text-[#141414] focus:border-[#141414] focus:outline-none"
                  >
                    {c.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                )}

                {c.kind === 'toggle' && (
                  <button
                    type="button"
                    onClick={() => onChangeValue(c.id, !Boolean(val))}
                    className={`border px-3 py-1 text-[11px] font-semibold ${
                      val ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#C2C2BA] bg-white text-[#5C5C58]'
                    }`}
                  >
                    {val ? 'Active — Click to Disable' : 'Off — Click to Enable'}
                  </button>
                )}

                <div className="text-[10.5px] text-[#5C5C58]">Target: {c.requirementLabel}</div>
              </div>
            );
          })}
        </div>

        {/* Live System Preview */}
        <div className="lg:col-span-5 border border-[#DCDCD6] bg-white p-5 flex flex-col justify-between gap-4">
          {previewMode === 'pid_step' && pidPoints ? (
            <div className="space-y-3">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                Live Step Response Simulation
              </div>
              <svg viewBox="0 0 340 210" className="w-full border border-[#EEEEEB] bg-[#FAFAF8]">
                <line x1={32} y1={100} x2={326} y2={100} stroke="#1D6E48" strokeDasharray="4 4" strokeWidth={1.3} />
                <text x={324} y={95} textAnchor="end" fontSize={9} fill="#1D6E48" fontFamily="monospace">Setpoint 1.0</text>
                <polyline
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  points={pidPoints.pts
                    .map((p) => `${32 + (p.x / 3.6) * 294},${180 - p.y * 80}`)
                    .join(' ')}
                />
                <line x1={32} y1={20} x2={32} y2={188} stroke="#141414" strokeWidth={1} />
                <line x1={32} y1={180} x2={326} y2={180} stroke="#141414" strokeWidth={1} />
              </svg>
              <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 text-[11.5px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#5C5C58]">Estimated Overshoot</span>
                  <strong className="font-mono text-[#141414]">{pidPoints.maxOvershoot.toFixed(1)}%</strong>
                </div>
                <div className="text-[10.5px] text-[#5C5C58]">
                  Lower Kp slightly and add Kd damping to settle smoothly without oscillation.
                </div>
              </div>
            </div>
          ) : previewMode === 'security_posture' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                <ShieldCheck className="h-4 w-4 text-[#141414]" />
                Zero-Trust Security Posture
              </div>
              <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-4 text-center">
                <div
                  className={`font-mono text-[42px] font-bold tabular-nums ${
                    securityScore === 100 ? 'text-[#1D6E48]' : securityScore >= 60 ? 'text-[#855B14]' : 'text-[#B42318]'
                  }`}
                >
                  {securityScore}%
                </div>
                <div className="text-[11px] font-medium text-[#5C5C58]">
                  {securityScore === 100 ? 'HARDENED — Ready for Deployment' : 'Vulnerable Configuration Detected'}
                </div>
              </div>
              <div className="h-2.5 w-full bg-[#E4E4DD] overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    securityScore === 100 ? 'bg-[#1D6E48]' : securityScore >= 60 ? 'bg-[#C7A42E]' : 'bg-[#B42318]'
                  }`}
                  style={{ width: `${securityScore}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                Simulated Smart Hallway Response
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3">
                  <div className="text-[#5C5C58]">Noon (420 lux)</div>
                  <div className="mt-1 font-mono text-[13px] font-bold text-[#141414]">
                    {Number(values.lux_threshold ?? 350) < 420 ? 'OFF (Saved)' : 'ON (Wasted!)'}
                  </div>
                </div>
                <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3">
                  <div className="text-[#5C5C58]">Dusk (90 lux)</div>
                  <div className="mt-1 font-mono text-[13px] font-bold text-[#141414]">
                    {Number(values.lux_threshold ?? 350) >= 90 ? 'ON (Active)' : 'OFF (Dark!)'}
                  </div>
                </div>
              </div>
              <div className="border border-[#E5D6B2] bg-[#FBF7EB] p-3 text-[11px] text-[#5C5C58]">
                Hold-off Timer: <strong className="font-mono text-[#141414]">{String(values.hold_seconds ?? 10)} s</strong> ·
                Hysteresis Deadband: <strong className="font-mono text-[#141414]">{String(values.hysteresis_lux ?? 0)} lux</strong>
              </div>
            </div>
          )}
          <div className="border-t border-[#EEEEEB] pt-3 text-[11px] text-[#5C5C58]">
            Changes evaluate immediately when you press <strong className="text-[#141414]">Check Answer</strong>.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 6. Collapsible Component Inventory Drawer ────────────────────────────── */
interface AssessmentInventoryDrawerProps {
  open: boolean;
  inventoryIds: ComponentTypeId[];
  placedCounts: Record<string, number>;
  onClose: () => void;
  onPlaceComponent: (typeId: ComponentTypeId) => void;
}

export function AssessmentInventoryDrawer({
  open,
  inventoryIds,
  placedCounts,
  onClose,
  onPlaceComponent,
}: AssessmentInventoryDrawerProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [inspectId, setInspectId] = useState<ComponentTypeId | null>(null);

  const items = useMemo(
    () =>
      inventoryIds
        .map((id) => COMPONENT_CATALOG[id])
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [inventoryIds]
  );

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (category !== 'all' && it.category !== category) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.shortName.toLowerCase().includes(q) ||
        it.summary.toLowerCase().includes(q)
      );
    });
  }, [items, search, category]);

  if (!open) return null;

  const inspected = inspectId ? COMPONENT_CATALOG[inspectId] : null;

  return (
    <div className="absolute inset-y-0 left-0 z-30 flex w-[320px] max-w-[85vw] flex-col border-r border-[#C2C2BA] bg-white shadow-lg">
      <div className="flex items-center justify-between border-b border-[#DCDCD6] bg-[#FAFAF8] px-3.5 py-2.5">
        <div>
          <div className="text-[12px] font-semibold text-[#141414]">Component Inventory</div>
          <div className="text-[10px] text-[#5C5C58]">{items.length} lab-ready parts · Click or drag to bench</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
          aria-label="Close inventory"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Search + Categories */}
      <div className="border-b border-[#EEEEEB] p-2.5 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8E8E88]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search components..."
            className="w-full border border-[#DCDCD6] bg-[#FAFAF8] py-1.5 pl-8 pr-2.5 text-[11.5px] focus:border-[#141414] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`border px-2 py-0.5 text-[10px] font-medium ${
              category === 'all' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
            }`}
          >
            All ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`border px-2 py-0.5 text-[10px] font-medium capitalize ${
                category === cat ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Catalog Cards */}
      <div className="cp-scroll flex-1 overflow-y-auto p-2.5 space-y-2">
        {filtered.map((spec) => {
          const placed = placedCounts[spec.id] ?? 0;
          return (
            <div
              key={spec.id}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/cp-component', spec.id)}
              className="border border-[#DCDCD6] bg-[#FAFAF8] p-2.5 hover:border-[#141414] transition-colors"
            >
              <div className="flex items-start gap-2.5">
                <ComponentThumbnail typeId={spec.id} alt={spec.name} className="h-12 w-14" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <div className="truncate text-[12px] font-semibold text-[#141414]">{spec.shortName}</div>
                    <span className="shrink-0 font-mono text-[9.5px] text-[#5C5C58]">
                      Qty: {placed > 0 ? `${placed} on bench` : '∞'}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#5C5C58]">{spec.summary}</p>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPlaceComponent(spec.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1 bg-[#141414] px-2.5 py-1 text-[10.5px] font-semibold text-white hover:bg-[#2E2E2E]"
                >
                  <Plus className="h-3 w-3" />
                  Place on Workbench
                </button>
                <button
                  type="button"
                  onClick={() => setInspectId(inspectId === spec.id ? null : spec.id)}
                  className="border border-[#DCDCD6] bg-white p-1 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
                  title="Inspect specs"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </div>

              {inspected?.id === spec.id && (
                <div className="mt-2 border-t border-[#DCDCD6] pt-2 text-[10.5px] space-y-1 text-[#3F3F3B]">
                  <div className="font-medium text-[#141414]">{spec.name}</div>
                  <div>Terminals: {spec.terminals.map((t) => t.label).join(', ')}</div>
                  {spec.characteristics.slice(0, 2).map((ch) => (
                    <div key={ch.label}>
                      {ch.label}: {ch.value}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
