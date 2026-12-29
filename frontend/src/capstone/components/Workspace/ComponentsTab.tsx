import { useState } from 'react';
import { Cpu, CheckCircle2, Power } from 'lucide-react';
import { CapstoneProjectState, ComponentItem } from '../../types/studio';

interface ComponentsTabProps {
  project: CapstoneProjectState;
  onUpdateComponent: (compId: string, patch: Partial<ComponentItem>) => void;
  onInspectIn3D: (sceneObjectName?: string) => void;
}

export function ComponentsTab({
  project,
  onUpdateComponent,
  onInspectIn3D,
}: ComponentsTabProps) {
  const [selectedId, setSelectedId] = useState<string>(project.components[0]?.id || '');
  const [filterCat, setFilterCat] = useState<string>('All');

  const categories = ['All', ...Array.from(new Set(project.components.map((c) => c.category)))];
  const filtered =
    filterCat === 'All'
      ? project.components
      : project.components.filter((c) => c.category === filterCat);

  const selected =
    project.components.find((c) => c.id === selectedId) || project.components[0];

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Guided Component Library</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">
            System Hardware &amp; Modules
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[#F0F0ED]">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterCat === cat
                  ? 'bg-white text-[#171717] shadow-xs'
                  : 'text-[#686868] hover:text-[#171717]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Component List */}
        <div className="lg:col-span-7 bg-white border border-[#E7E7E5] rounded-lg divide-y divide-[#E7E7E5]">
          {filtered.map((c) => {
            const active = c.id === selected?.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`p-4 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                  active ? 'bg-[#F7F7F5]' : 'hover:bg-[#F7F7F5]/60'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-[#171717] shrink-0" />
                    <span className="text-sm font-semibold text-[#171717] truncate">
                      {c.name}
                    </span>
                  </div>
                  <p className="text-xs text-[#686868] font-mono tabular-nums">
                    {c.partNumber} · {c.category}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-medium ${
                      c.enabled ? 'text-[#16A34A]' : 'text-[#686868]'
                    }`}
                  >
                    {c.enabled ? 'Active' : 'Disabled'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateComponent(c.id, {
                        enabled: !c.enabled,
                        status: !c.enabled ? 'nominal' : 'offline',
                      });
                    }}
                    className={`p-1.5 rounded border transition-colors cursor-pointer ${
                      c.enabled
                        ? 'border-[#E7E7E5] bg-white text-[#171717] hover:bg-[#F0F0ED]'
                        : 'border-[#F2B705] bg-[#F2B705]/20 text-[#171717]'
                    }`}
                    title={c.enabled ? 'Disable component' : 'Enable component'}
                    aria-label={c.enabled ? 'Disable component' : 'Enable component'}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Component Properties Inspector */}
        {selected && (
          <div className="lg:col-span-5 bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-5 self-start">
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#686868]">{selected.partNumber}</p>
              <h2 className="font-display text-lg font-bold text-[#171717]">{selected.name}</h2>
              <p className="text-xs text-[#686868] leading-relaxed">{selected.description}</p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2
                className={`w-4 h-4 ${selected.enabled ? 'text-[#16A34A]' : 'text-[#A3A39E]'}`}
              />
              <span className="font-medium text-[#171717]">
                {selected.installed ? 'Mounted in 3D assembly' : 'Not installed'} ·{' '}
                {selected.enabled ? 'Powered & nominal' : 'Offline'}
              </span>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#E7E7E5]">
              <h3 className="text-xs font-semibold text-[#171717]">Configurable Parameters</h3>
              {Object.entries(selected.properties).map(([key, val]) => (
                <div key={key} className="space-y-1">
                  <label className="flex items-center justify-between text-xs text-[#686868]">
                    <span>{key}</span>
                    <span className="font-mono text-[#171717] tabular-nums">{String(val)}</span>
                  </label>
                  {typeof val === 'number' ? (
                    <input
                      type="number"
                      value={val}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        if (!Number.isNaN(parsed)) {
                          onUpdateComponent(selected.id, {
                            properties: { ...selected.properties, [key]: parsed },
                          });
                        }
                      }}
                      className="w-full h-9 px-2.5 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] text-xs font-mono text-[#171717] focus:outline-none focus:border-[#171717]"
                    />
                  ) : (
                    <input
                      type="text"
                      value={String(val)}
                      onChange={(e) =>
                        onUpdateComponent(selected.id, {
                          properties: { ...selected.properties, [key]: e.target.value },
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] text-xs font-mono text-[#171717] focus:outline-none focus:border-[#171717]"
                    />
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onInspectIn3D(selected.sceneObjectName)}
              className="w-full h-9 rounded-md bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a2a] transition-colors cursor-pointer"
            >
              Inspect Module in 3D Viewport
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
