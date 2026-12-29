import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Eye, Layers, Plus, Search } from 'lucide-react';
import {
  getCategoriesForModule,
  queryInventoryRegistry,
  type AssetRegistryEntry,
  type InventorySubCategory,
} from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { checkComponentCompatibility } from '../engine/compatibilityEngine';
import type { ComponentTypeId, ModuleId, PlacedComponent } from '../types/platform';
import { ComponentHoverCard } from './ComponentHoverCard';
import { ComponentThumbnail } from './ComponentThumbnail';

export type InventoryScope = 'context' | 'module' | 'all';

interface ModuleInventoryPanelProps {
  moduleId: ModuleId;
  lessonId?: string;
  labId?: string;
  projectId?: string;
  placedComponents?: PlacedComponent[];
  allowedIds?: ComponentTypeId[];
  onInspect: (typeId: ComponentTypeId) => void;
  onPlace?: (typeId: ComponentTypeId) => void;
  compact?: boolean;
}

export function ModuleInventoryPanel({
  moduleId,
  lessonId,
  labId,
  projectId,
  placedComponents,
  allowedIds,
  onInspect,
  onPlace,
  compact = false,
}: ModuleInventoryPanelProps) {
  const [scope, setScope] = useState<InventoryScope>(lessonId || labId || projectId ? 'context' : 'module');
  const [category, setCategory] = useState<InventorySubCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [apiItems, setApiItems] = useState<AssetRegistryEntry[] | null>(null);
  const [hoveredItem, setHoveredItem] = useState<{ typeId: ComponentTypeId; x: number; y: number } | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHover = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredItem(null);
  };

  useEffect(() => () => clearHover(), []);

  const localItems = useMemo(
    () =>
      queryInventoryRegistry({
        moduleId: scope === 'all' ? undefined : moduleId,
        lessonId: scope === 'context' ? lessonId : undefined,
        labId: scope === 'context' ? labId : undefined,
        projectId: scope === 'context' ? projectId : undefined,
        category: category === 'all' ? undefined : category,
        q: search.trim() || undefined,
        scope,
      }),
    [moduleId, lessonId, labId, projectId, category, search, scope]
  );

  // Synchronize with backend GET /api/inventory while keeping instant local responsiveness
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    params.set('scope', scope);
    if (scope !== 'all') params.set('moduleId', moduleId);
    if (scope === 'context' && lessonId) params.set('lessonId', lessonId);
    if (scope === 'context' && labId) params.set('labId', labId);
    if (scope === 'context' && projectId) params.set('projectId', projectId);
    if (category !== 'all') params.set('category', category);
    if (search.trim()) params.set('q', search.trim());

    fetch(`/api/inventory?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.items)) {
          setApiItems(data.items as AssetRegistryEntry[]);
        }
      })
      .catch(() => {
        if (!cancelled) setApiItems(null);
      });

    return () => {
      cancelled = true;
    };
  }, [moduleId, lessonId, labId, projectId, category, search, scope]);

  const categories = useMemo(() => {
    const base = getCategoriesForModule(scope === 'all' ? undefined : moduleId);
    return base;
  }, [moduleId, scope]);

  // Reset category filter if switching scope hides the selected category
  useEffect(() => {
    if (category !== 'all' && !categories.some((c) => c.id === category)) {
      setCategory('all');
    }
  }, [categories, category]);

  const items = useMemo(() => {
    const source = apiItems ?? localItems;
    if (!allowedIds || allowedIds.length === 0) return source;
    const allowedSet = new Set(allowedIds);
    return source.filter((item) => allowedSet.has(item.id));
  }, [apiItems, localItems, allowedIds]);

  const scopeLabels: { id: InventoryScope; label: string }[] = [
    ...(lessonId || labId || projectId ? [{ id: 'context' as const, label: 'This Lesson' }] : []),
    { id: 'module', label: 'Full Module' },
    { id: 'all', label: 'All Parts' },
  ];

  return (
    <div className="flex flex-col space-y-2.5">
      {/* Scope Switcher */}
      <div className="flex border border-[#DCDCD6] bg-[#FAFAF8]">
        {scopeLabels.map((s) => (
          <button
            key={s.id}
            onClick={() => setScope(s.id)}
            className={`flex-1 py-1 text-[10px] font-medium transition-colors ${
              scope === s.id ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-[#8E8E88]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sensors, motors, drivers..."
          className="w-full border border-[#DCDCD6] bg-[#FAFAF8] py-1.5 pl-7 pr-2 text-[11px] text-[#141414] placeholder:text-[#8E8E88] focus:border-[#141414] focus:outline-none"
        />
      </div>

      {/* Module-specific Category Filter Chips */}
      <div className="flex flex-wrap gap-1">
        <button
          onClick={() => setCategory('all')}
          className={`px-1.5 py-0.5 text-[9.5px] font-medium ${
            category === 'all' ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
          }`}
        >
          All ({items.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`px-1.5 py-0.5 text-[9.5px] font-medium ${
              category === cat.id ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Component Cards */}
      <div
        onScroll={clearHover}
        className={`divide-y divide-[#EEEEEB] border border-[#DCDCD6] bg-white ${compact ? 'max-h-72 overflow-y-auto cp-scroll' : ''}`}
      >
        {items.map((entry) => {
          const spec = COMPONENT_CATALOG[entry.id];
          if (!spec) return null;
          const issues = placedComponents ? checkComponentCompatibility(entry.id, placedComponents) : [];
          const hasError = issues.some((i) => i.severity === 'error');
          const hasWarn = issues.some((i) => i.severity === 'warning');
          const usedCount = placedComponents ? placedComponents.filter((c) => c.typeId === entry.id).length : 0;
          const canDrag = Boolean(onPlace && spec.placeable);

          return (
            <div
              key={entry.id}
              draggable={canDrag}
              onDragStart={(e) => {
                if (!canDrag) return;
                clearHover();
                e.dataTransfer.setData('application/x-cp-component', entry.id);
                e.dataTransfer.setData('text/plain', entry.id);
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onMouseEnter={(e) => {
                const { clientX, clientY } = e;
                clearHover();
                hoverTimerRef.current = window.setTimeout(() => {
                  setHoveredItem({ typeId: entry.id, x: clientX, y: clientY });
                }, 180);
              }}
              onMouseLeave={clearHover}
              className={`p-2 hover:bg-[#FAFAF8] transition-colors ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''}`}
            >
              <div className="flex items-start gap-2">
                <ComponentThumbnail typeId={entry.id} alt={spec.shortName} className="h-10 w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-semibold text-[#141414]">{spec.shortName}</span>
                    <span className="shrink-0 font-mono text-[9px] tabular-nums text-[#5C5C58]">
                      {Math.max(0, entry.stockQty - usedCount)}/{entry.stockQty}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] font-mono text-[#5C5C58]">
                    <span>
                      {entry.operatingVoltage.min === entry.operatingVoltage.max
                        ? `${entry.operatingVoltage.recommended}V`
                        : `${entry.operatingVoltage.min}–${entry.operatingVoltage.max}V`}
                    </span>
                    {entry.hasExplodedView && (
                      <span className="inline-flex items-center gap-0.5 text-[#0284C7]">
                        <Layers className="h-2.5 w-2.5" />
                        3D
                      </span>
                    )}
                    {(hasError || hasWarn) && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-medium ${
                          hasError ? 'text-[#B42318]' : 'text-[#8C6D14]'
                        }`}
                        title={issues.map((i) => i.title).join(' · ')}
                      >
                        <AlertTriangle className="h-2.5 w-2.5" />
                        {hasError ? 'Driver/Power' : 'Check V'}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[9.5px] text-[#5C5C58]">{entry.datasheetRef}</p>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  onClick={() => onInspect(entry.id)}
                  className="flex flex-1 items-center justify-center gap-1 border border-[#DCDCD6] bg-white py-1 text-[10px] font-medium text-[#141414] hover:border-[#141414]"
                >
                  <Eye className="h-3 w-3" />
                  Inspect 3D
                </button>
                {onPlace && spec.placeable && (
                  <button
                    onClick={() => onPlace(entry.id)}
                    className="flex flex-1 items-center justify-center gap-1 bg-[#141414] py-1 text-[10px] font-medium text-white hover:bg-[#2E2E2E]"
                  >
                    <Plus className="h-3 w-3" />
                    Place
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="p-4 text-center text-[11px] text-[#8E8E88]">
            No components match this filter. Try switching to <strong className="text-[#141414]">Full Module</strong>.
          </div>
        )}
      </div>
      {hoveredItem && (
        <ComponentHoverCard
          typeId={hoveredItem.typeId}
          x={hoveredItem.x}
          y={hoveredItem.y}
          interactionHint={
            onPlace && COMPONENT_CATALOG[hoveredItem.typeId]?.placeable
              ? 'Click Inspect 3D · Drag or click Place to add'
              : 'Click Inspect 3D for full specifications & pinout'
          }
        />
      )}
    </div>
  );
}
