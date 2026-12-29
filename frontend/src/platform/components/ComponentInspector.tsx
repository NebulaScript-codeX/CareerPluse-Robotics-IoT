import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Info,
  Layers,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { getAssetEntry } from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { checkComponentCompatibility } from '../engine/compatibilityEngine';
import { ComponentPreview3D, type PreviewHoverInfo } from '../three/ComponentPreview3D';
import type { ComponentTypeId, PlacedComponent } from '../types/platform';
import { ComponentSymbolSvg } from './ComponentSymbolSvg';

interface ComponentInspectorProps {
  typeId: ComponentTypeId;
  onClose?: () => void;
  onAddToBench?: (typeId: ComponentTypeId) => void;
  onSelectRelated?: (typeId: ComponentTypeId) => void;
  contextRole?: string;
  placedComponents?: PlacedComponent[];
  modal?: boolean;
}

export function ComponentInspector({
  typeId,
  onClose,
  onAddToBench,
  onSelectRelated,
  contextRole,
  placedComponents,
  modal = false,
}: ComponentInspectorProps) {
  const [activeTypeId, setActiveTypeId] = useState<ComponentTypeId>(typeId);
  useEffect(() => {
    setActiveTypeId(typeId);
  }, [typeId]);

  const spec = COMPONENT_CATALOG[activeTypeId];
  const entry = getAssetEntry(activeTypeId);
  const [expanded, setExpanded] = useState<'principle' | 'pins' | 'datasheet' | 'apps' | 'mistakes' | 'safety' | null>('principle');
  const [hoverInfo, setHoverInfo] = useState<PreviewHoverInfo | null>(null);
  const [selectedPin, setSelectedPin] = useState<{ label: string; desc: string } | null>(null);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [resetViewTick, setResetViewTick] = useState(0);

  // Close modal cleanly with Escape key
  useEffect(() => {
    if (!modal || !onClose) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, onClose]);

  useEffect(() => {
    setHoverInfo(null);
    setSelectedPin(null);
    setExplodeFactor(0);
  }, [activeTypeId]);

  const compatIssues = useMemo(
    () => checkComponentCompatibility(activeTypeId, placedComponents ?? []),
    [activeTypeId, placedComponents]
  );

  const relatedComponents = useMemo(() => {
    if (!spec) return [];
    const ids = new Set<ComponentTypeId>();
    if (entry?.compatibleBoards) {
      for (const b of entry.compatibleBoards) {
        if (b !== activeTypeId && COMPONENT_CATALOG[b]) ids.add(b);
      }
    }
    if (activeTypeId.startsWith('led_')) {
      ids.add('resistor_220');
      ids.add('breadboard');
    } else if (activeTypeId.startsWith('resistor_')) {
      ids.add('led_red');
      ids.add('breadboard');
    } else if (activeTypeId.includes('dc_motor') || activeTypeId.includes('stepper')) {
      ids.add('l298n_driver');
    }
    if (ids.size < 4) {
      for (const item of Object.values(COMPONENT_CATALOG)) {
        if (item.id !== activeTypeId && item.category === spec.category) {
          ids.add(item.id);
          if (ids.size >= 5) break;
        }
      }
    }
    return Array.from(ids).slice(0, 5);
  }, [activeTypeId, entry, spec]);

  if (!spec) return null;

  const activeCallout: PreviewHoverInfo | null =
    hoverInfo ?? (selectedPin ? { kind: 'pin', label: selectedPin.label, desc: selectedPin.desc } : null);

  const body = (
    <div
      className={`flex flex-col bg-white ${
        modal ? 'max-h-[90vh] w-full max-w-2xl border border-[#C2C2BA] shadow-lg' : 'h-full'
      }`}
    >
      <div className="flex items-start justify-between border-b border-[#DCDCD6] px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#5C5C58]">
            <span>Component Inspector · {spec.category}</span>
            {entry?.hasExplodedView && (
              <span className="border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-[9.5px] text-[#0284C7]">
                Exploded CAD
              </span>
            )}
          </div>
          <h3 className="mt-0.5 text-[16px] font-semibold text-[#141414]">{spec.name}</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close component inspector"
            className="p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="cp-scroll flex-1 overflow-y-auto p-4 space-y-4">
        {/* Rotatable 3D Model + Exploded View Controls */}
        <div className="space-y-1.5">
          <ComponentPreview3D
            typeId={activeTypeId}
            className="h-56 w-full"
            explodeFactor={entry?.hasExplodedView ? explodeFactor : 0}
            resetViewTick={resetViewTick}
            animate
            onPinClick={(label, desc) => setSelectedPin({ label, desc })}
            onHoverPart={(info) => setHoverInfo(info)}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5">
            <div className="min-w-0 flex-1 text-[10.5px] text-[#5C5C58]">
              {activeCallout ? (
                <span className="flex items-center gap-1.5 text-[#141414]">
                  <span
                    className={`shrink-0 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                      activeCallout.kind === 'pin'
                        ? 'bg-[#0284C7]/15 text-[#0284C7]'
                        : 'bg-[#C7A42E]/20 text-[#141414]'
                    }`}
                  >
                    {activeCallout.kind}
                  </span>
                  <span className="font-mono font-semibold">{activeCallout.label}</span>
                  <span className="truncate text-[#5C5C58]">— {activeCallout.desc}</span>
                </span>
              ) : (
                <span>Drag to rotate · Scroll to zoom · Hover or click parts &amp; pin dots to inspect</span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setResetViewTick((t) => t + 1)}
                title="Reset 3D camera"
                className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2 py-0.5 text-[10px] font-medium text-[#141414] hover:border-[#141414]"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Reset
              </button>
              {entry?.hasExplodedView && (
                <>
                  <button
                    type="button"
                    onClick={() => setExplodeFactor((v) => (v > 0.1 ? 0 : 1))}
                    className={`flex items-center gap-1 border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      explodeFactor > 0.1
                        ? 'border-[#141414] bg-[#141414] text-white'
                        : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    {explodeFactor > 0.1 ? 'Assemble' : 'Explode'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(explodeFactor * 100)}
                    onChange={(e) => setExplodeFactor(Number(e.target.value) / 100)}
                    aria-label="Exploded view separation"
                    className="h-1 w-20 accent-[#141414]"
                  />
                  <span className="w-7 text-right font-mono text-[9.5px] tabular-nums text-[#5C5C58]">
                    {Math.round(explodeFactor * 100)}%
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Compact Engineering Spec Strip */}
        {entry && (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5">
              <div className="text-[9px] uppercase tracking-wider text-[#8E8E88]">Operating Voltage</div>
              <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#141414]">
                {entry.operatingVoltage.min === entry.operatingVoltage.max
                  ? `${entry.operatingVoltage.recommended} V`
                  : `${entry.operatingVoltage.min}–${entry.operatingVoltage.max} V`}
              </div>
            </div>
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5">
              <div className="text-[9px] uppercase tracking-wider text-[#8E8E88]">Logic Level</div>
              <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#141414]">
                {entry.operatingVoltage.logic ? `${entry.operatingVoltage.logic} V` : 'Passive / Analog'}
              </div>
            </div>
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5">
              <div className="text-[9px] uppercase tracking-wider text-[#8E8E88]">Lab Stock</div>
              <div className="mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#141414]">
                {entry.stockQty} units
              </div>
            </div>
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5">
              <div className="text-[9px] uppercase tracking-wider text-[#8E8E88]">Asset Ref</div>
              <div className="mt-0.5 truncate font-mono text-[10px] text-[#3F3F3B]" title={entry.assetRef}>
                {entry.assetRef.replace('cad://', '')}
              </div>
            </div>
          </div>
        )}

        {/* Live Compatibility Validation Alerts */}
        {compatIssues.length > 0 && (
          <div className="space-y-1.5">
            {compatIssues.map((issue) => {
              const isErr = issue.severity === 'error';
              const isWarn = issue.severity === 'warning';
              return (
                <div
                  key={issue.id}
                  className={`flex items-start gap-2 border px-3 py-2 text-[11px] ${
                    isErr
                      ? 'border-[#B42318]/40 bg-[#FEF3F2] text-[#7A271A]'
                      : isWarn
                        ? 'border-[#C7A42E]/60 bg-[#FCF9EE] text-[#5C4A0E]'
                        : 'border-[#0284C7]/35 bg-[#F0F9FF] text-[#075985]'
                  }`}
                >
                  {isErr || isWarn ? (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold">{issue.title}</div>
                    <p className="mt-0.5 leading-snug opacity-90">{issue.detail}</p>
                    <p className="mt-1 font-medium opacity-95">Recommendation: {issue.recommendation}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Structured intro question + role in active lesson/lab */}
        <div className="border-b border-[#EEEEEB] pb-3 space-y-2">
          <div>
            <div className="text-[12px] font-semibold text-[#141414]">What is a {spec.shortName.toLowerCase()}?</div>
            <p className="mt-1 text-[13px] leading-relaxed text-[#3F3F3B]">{spec.whatIsIt}</p>
          </div>
          {contextRole && (
            <div className="border border-[#E5D6B2] bg-[#FBF7EB] px-2.5 py-2 text-[11.5px] text-[#3F3F3B]">
              <strong className="text-[#855B14]">Role in this activity:</strong> {contextRole}
            </div>
          )}
          {spec.compatibility && (
            <div className="flex items-start gap-1.5 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5 text-[11px] text-[#3F3F3B]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
              <span>
                <strong className="text-[#141414]">Compatibility:</strong> {spec.compatibility}
              </span>
            </div>
          )}
        </div>

        {/* Schematic symbol + Resistor color bands / key specs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="cp-schematic-bg border border-[#DCDCD6] p-3">
            <div className="text-[10px] font-medium text-[#5C5C58]">Schematic Symbol</div>
            <div className="mt-1 flex items-center justify-center">
              <ComponentSymbolSvg symbolKey={spec.symbolKey} className="h-12 w-28" />
            </div>
          </div>

          {spec.colorBands ? (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3">
              <div className="text-[10px] font-medium text-[#5C5C58]">4-Band Colour Code</div>
              <div className="mt-2.5 flex items-center justify-center gap-2 rounded-sm bg-[#DCB883] px-4 py-2.5">
                {spec.colorBands.map((hex, i) => (
                  <span
                    key={i}
                    className="h-6 w-2.5 border border-black/15"
                    style={{ backgroundColor: hex }}
                    title={`Band ${i + 1}`}
                  />
                ))}
              </div>
              <div className="mt-1.5 text-center font-mono text-[11px] tabular-nums text-[#141414]">
                {spec.defaultResistance && spec.defaultResistance >= 1000
                  ? `${spec.defaultResistance / 1000} kΩ ±5%`
                  : `${spec.defaultResistance} Ω ±5%`}
              </div>
            </div>
          ) : (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3">
              <div className="text-[10px] font-medium text-[#5C5C58]">Key Specifications</div>
              <div className="mt-1.5 space-y-1">
                {spec.characteristics.slice(0, 3).map((ch) => (
                  <div key={ch.label} className="flex items-center justify-between text-[11px]">
                    <span className="text-[#5C5C58]">{ch.label}</span>
                    <span className="font-mono tabular-nums text-[#141414]">{ch.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Expandable technical accordion sections */}
        <div className="divide-y divide-[#DCDCD6] border-y border-[#DCDCD6]">
          <div>
            <button
              onClick={() => setExpanded(expanded === 'principle' ? null : 'principle')}
              className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
            >
              <span>Working Principle &amp; Electrical Characteristics</span>
              {expanded === 'principle' ? (
                <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
              )}
            </button>
            {expanded === 'principle' && (
              <div className="pb-3 space-y-2 text-[12.5px] leading-relaxed text-[#3F3F3B]">
                <p>{spec.workingPrinciple}</p>
                <div className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                  {spec.characteristics.map((ch) => (
                    <div key={ch.label} className="flex justify-between border-b border-[#EEEEEB] py-1 text-[11px]">
                      <span className="text-[#5C5C58]">{ch.label}</span>
                      <span className="font-mono tabular-nums text-[#141414]">{ch.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {entry && (
            <div>
              <button
                onClick={() => setExpanded(expanded === 'datasheet' ? null : 'datasheet')}
                className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
              >
                <span className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-[#0284C7]" />
                  Datasheet Reference &amp; Compatible Boards
                </span>
                {expanded === 'datasheet' ? (
                  <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
                )}
              </button>
              {expanded === 'datasheet' && (
                <div className="pb-3 space-y-2 text-[11.5px] text-[#3F3F3B]">
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5 font-mono text-[11px] text-[#141414]">
                    {entry.datasheetRef}
                  </div>
                  <ul className="list-disc space-y-1 pl-4">
                    {entry.datasheetHighlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  {entry.compatibleBoards.length > 0 && (
                    <div className="pt-1">
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-[#5C5C58]">
                        <Cpu className="h-3 w-3" />
                        Compatible Controller Boards
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {entry.compatibleBoards.map((bid) => (
                          <span
                            key={bid}
                            className="border border-[#DCDCD6] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#141414]"
                          >
                            {COMPONENT_CATALOG[bid]?.shortName ?? bid}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {spec.terminals.length > 0 && (
            <div>
              <button
                onClick={() => setExpanded(expanded === 'pins' ? null : 'pins')}
                className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
              >
                <span>Pin Configuration ({spec.terminals.length} terminals)</span>
                {expanded === 'pins' ? (
                  <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
                )}
              </button>
              {expanded === 'pins' && (
                <div className="cp-scroll max-h-40 overflow-y-auto pb-3 space-y-1">
                  {spec.terminals.slice(0, 18).map((t) => (
                    <div key={t.id} className="flex items-start gap-2 border-b border-[#EEEEEB] py-1 text-[11px]">
                      <span className="w-12 shrink-0 font-mono font-semibold text-[#141414]">{t.label}</span>
                      <span className="text-[#5C5C58]">{t.description}</span>
                    </div>
                  ))}
                  {spec.terminals.length > 18 && (
                    <div className="pt-1 text-[10px] text-[#5C5C58]">
                      Showing first 18 of {spec.terminals.length} breadboard tie-points.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <button
              onClick={() => setExpanded(expanded === 'apps' ? null : 'apps')}
              className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
            >
              <span>Common Applications</span>
              {expanded === 'apps' ? (
                <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
              )}
            </button>
            {expanded === 'apps' && (
              <ul className="list-disc space-y-1 pb-3 pl-4 text-[12px] text-[#3F3F3B]">
                {spec.applications.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>

          {spec.commonMistakes && spec.commonMistakes.length > 0 && (
            <div>
              <button
                onClick={() => setExpanded(expanded === 'mistakes' ? null : 'mistakes')}
                className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
              >
                <span>Common Engineering Mistakes ({spec.commonMistakes.length})</span>
                {expanded === 'mistakes' ? (
                  <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
                )}
              </button>
              {expanded === 'mistakes' && (
                <ul className="list-disc space-y-1 pb-3 pl-4 text-[12px] text-[#3F3F3B]">
                  {spec.commonMistakes.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div>
            <button
              onClick={() => setExpanded(expanded === 'safety' ? null : 'safety')}
              className="flex w-full items-center justify-between py-2.5 text-left text-[12px] font-semibold text-[#141414]"
            >
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#B42318]" />
                Safety Considerations
              </span>
              {expanded === 'safety' ? (
                <ChevronUp className="h-4 w-4 text-[#5C5C58]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#5C5C58]" />
              )}
            </button>
            {expanded === 'safety' && (
              <ul className="list-disc space-y-1 pb-3 pl-4 text-[12px] text-[#3F3F3B]">
                {spec.safetyNotes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {/* Related Components */}
        {relatedComponents.length > 0 && (
          <div className="pt-1">
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
              Related Components
            </div>
            <div className="flex flex-wrap gap-1.5">
              {relatedComponents.map((rid) => {
                const rSpec = COMPONENT_CATALOG[rid];
                if (!rSpec) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => {
                      setActiveTypeId(rid);
                      onSelectRelated?.(rid);
                    }}
                    className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#141414] transition-colors hover:border-[#141414] hover:bg-white"
                  >
                    {rSpec.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {onAddToBench && spec.placeable && (
        <div className="border-t border-[#DCDCD6] bg-[#FAFAF8] px-4 py-3">
          <button
            type="button"
            onClick={() => onAddToBench(activeTypeId)}
            className="w-full bg-[#141414] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[#2E2E2E]"
          >
            Place {spec.shortName} on Workbench
          </button>
        </div>
      )}
    </div>
  );

  if (!modal) return body;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.name} inspector`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {body}
    </div>
  );
}
