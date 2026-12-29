import { useState } from 'react';
import { Eye, Layers, RotateCcw, RotateCw } from 'lucide-react';
import { getAssetEntry } from '../../data/assetRegistry';
import { COMPONENT_CATALOG } from '../../data/componentCatalog';
import { ComponentPreview3D, type PreviewHoverInfo } from '../../three/ComponentPreview3D';
import type { ComponentTypeId } from '../../types/platform';
import { ComponentInspector } from '../ComponentInspector';
import { ComponentSymbolSvg } from '../ComponentSymbolSvg';
import { ComponentThumbnail } from '../ComponentThumbnail';

interface Model3DExploreActivityProps {
  title: string;
  prompt: string;
  components: ComponentTypeId[];
  callouts: { pin: string; role: string; note: string }[];
  onInspectComponent: (typeId: ComponentTypeId) => void;
  onInteracted: () => void;
}

export function Model3DExploreActivity({
  title,
  prompt,
  components,
  callouts,
  onInspectComponent,
  onInteracted,
}: Model3DExploreActivityProps) {
  const [selected, setSelected] = useState<ComponentTypeId>(components[0]);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);
  const [hoverInfo, setHoverInfo] = useState<PreviewHoverInfo | null>(null);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [resetViewTick, setResetViewTick] = useState(0);
  const [showFullInspector, setShowFullInspector] = useState(false);
  const [activeCallout, setActiveCallout] = useState<number>(0);

  const spec = COMPONENT_CATALOG[selected];
  const entry = getAssetEntry(selected);
  const activeHover = hoverInfo ?? (pinInfo ? { kind: 'pin' as const, label: pinInfo.label, desc: pinInfo.desc } : null);

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="space-y-1">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
      </div>

      {/* Component Switcher Strip */}
      <div className="flex flex-wrap gap-2">
        {components.map((id) => {
          const item = COMPONENT_CATALOG[id];
          const active = selected === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelected(id);
                setPinInfo(null);
                setHoverInfo(null);
                setExplodeFactor(0);
                onInspectComponent(id);
                onInteracted();
              }}
              className={`flex items-center gap-2.5 border px-2.5 py-1.5 text-left transition-colors ${
                active
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
              }`}
            >
              <ComponentThumbnail typeId={id} alt={item.shortName} className="h-7 w-9" />
              <span className="text-[12px] font-medium whitespace-nowrap">{item.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Large Centered 3D Canvas + Side Callouts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2.5">
          <div
            className="flex flex-col overflow-hidden border border-[#DCDCD6] bg-white"
            onPointerDown={() => onInteracted()}
          >
            <div className="relative">
              <ComponentPreview3D
                typeId={selected}
                className="h-[340px] w-full border-0"
                explodeFactor={entry?.hasExplodedView ? explodeFactor : 0}
                resetViewTick={resetViewTick}
                onHoverPart={(info) => setHoverInfo(info)}
                onPinClick={(label, desc) => {
                  setPinInfo({ label, desc });
                  onInspectComponent(selected);
                  onInteracted();
                }}
              />
              {hoverInfo && typeof hoverInfo.x === 'number' && typeof hoverInfo.y === 'number' && (
                <div
                  className="pointer-events-none absolute z-10 max-w-[230px] border border-[#141414]/25 bg-white px-2.5 py-1.5 shadow-sm"
                  style={{
                    left: Math.min(Math.max(10, hoverInfo.x + 14), 420),
                    top: Math.min(Math.max(10, hoverInfo.y - 12), 260),
                  }}
                >
                  <div className="text-[10.5px] font-semibold text-[#141414]">{hoverInfo.label}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-[#5C5C58]">{hoverInfo.desc}</div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 text-[11px] text-[#5C5C58]">
              <div className="flex items-center gap-1.5">
                <RotateCw className="h-3 w-3 shrink-0" />
                <span>Drag to orbit · Scroll to zoom · Hover or click pins</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {entry?.hasExplodedView && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setExplodeFactor((v) => (v > 0.1 ? 0 : 1));
                        onInteracted();
                      }}
                      className={`flex items-center gap-1 border px-2 py-0.5 text-[10.5px] font-medium ${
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
                      onChange={(e) => {
                        setExplodeFactor(Number(e.target.value) / 100);
                        onInteracted();
                      }}
                      aria-label="Explode component layers"
                      className="h-1 w-16 accent-[#141414]"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setResetViewTick((t) => t + 1)}
                  className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#141414] hover:border-[#141414]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset View
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullInspector(true)}
                  className="flex items-center gap-1 border border-[#141414] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#141414] hover:bg-[#141414] hover:text-white"
                >
                  <Eye className="h-3 w-3" />
                  Full Specs
                </button>
              </div>
            </div>
          </div>

          {activeHover ? (
            <div className="border border-[#C7A42E] bg-[#F7F2DF] px-4 py-2.5 text-[12.5px] text-[#141414]">
              <span className="font-mono font-semibold">{activeHover.label}</span> — {activeHover.desc}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 border border-[#DCDCD6] bg-white px-4 py-3">
              <ComponentSymbolSvg symbolKey={spec.symbolKey} className="h-10 w-24 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-[#141414]">{spec.name}</div>
                <p className="text-[12px] text-[#5C5C58]">{spec.whatIsIt}</p>
              </div>
            </div>
          )}

          <div className="border border-[#DCDCD6] bg-[#FAFAF8] px-4 py-2.5 text-[12px] leading-relaxed text-[#3F3F3B]">
            <strong className="text-[#141414]">How it works:</strong> {spec.workingPrinciple}
          </div>
        </div>

        {/* Pin Callouts & Key Specs */}
        <div className="lg:col-span-4 space-y-4">
          <div className="border border-[#DCDCD6] bg-white p-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">Key Terminal Callouts</div>
            <div className="space-y-1.5">
              {callouts.map((c, idx) => (
                <button
                  key={c.pin}
                  type="button"
                  onClick={() => {
                    setActiveCallout(idx);
                    onInteracted();
                  }}
                  className={`w-full border p-2.5 text-left transition-colors ${
                    activeCallout === idx
                      ? 'border-[#141414] bg-[#FAFAF8]'
                      : 'border-[#EEEEEB] bg-white hover:border-[#DCDCD6]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] font-semibold text-[#141414]">{c.pin}</span>
                    <span className="text-[10.5px] text-[#5C5C58]">{c.role}</span>
                  </div>
                  {activeCallout === idx && (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#3F3F3B]">{c.note}</p>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-[#DCDCD6] bg-white p-4 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">Electrical Specs</div>
            <dl className="divide-y divide-[#EEEEEB] text-[12px]">
              {spec.characteristics.slice(0, 4).map((ch) => (
                <div key={ch.label} className="flex justify-between gap-2 py-1.5">
                  <dt className="text-[#5C5C58]">{ch.label}</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#141414] text-right">{ch.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {showFullInspector && (
        <ComponentInspector
          typeId={selected}
          contextRole={`Explored in lesson activity: ${title}.`}
          modal
          onClose={() => setShowFullInspector(false)}
          onSelectRelated={(rid) => {
            if (components.includes(rid)) setSelected(rid);
          }}
        />
      )}
    </div>
  );
}
