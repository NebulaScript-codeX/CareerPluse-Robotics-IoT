import { getAssetEntry } from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId } from '../types/platform';

interface ComponentHoverCardProps {
  typeId: ComponentTypeId;
  contextRole?: string;
  interactionHint?: string;
  x?: number;
  y?: number;
  className?: string;
}

/**
 * Reusable light-theme engineering hover card for inventory items, 3D viewers,
 * and lesson explorers. Displays concise specs, key pins, purpose, and role
 * without obscuring the workspace.
 */
export function ComponentHoverCard({
  typeId,
  contextRole,
  interactionHint = 'Click to inspect · Drag onto bench to place',
  x,
  y,
  className = '',
}: ComponentHoverCardProps) {
  const spec = COMPONENT_CATALOG[typeId];
  if (!spec) return null;
  const entry = getAssetEntry(typeId);

  const nonBbPins = spec.terminals
    .filter((t) => !t.id.startsWith('col_') && !t.id.startsWith('rail_'))
    .slice(0, 5)
    .map((t) => t.label);
  const pinSummary =
    spec.id === 'breadboard'
      ? 'Power rails (+/−) · 5-pin tied columns'
      : nonBbPins.length > 0
        ? `${nonBbPins.join(', ')}${spec.terminals.length > nonBbPins.length ? ` (+${spec.terminals.length - nonBbPins.length})` : ''}`
        : `${spec.terminals.length} terminals`;

  const voltageLabel = entry?.operatingVoltage
    ? entry.operatingVoltage.min === entry.operatingVoltage.max
      ? `${entry.operatingVoltage.recommended} V`
      : `${entry.operatingVoltage.min}–${entry.operatingVoltage.max} V`
    : null;

  const isPositioned = typeof x === 'number' && typeof y === 'number';
  const safeLeft = isPositioned && typeof window !== 'undefined'
    ? Math.min(Math.max(12, x + 16), Math.max(12, window.innerWidth - 284))
    : undefined;
  const safeTop = isPositioned && typeof window !== 'undefined'
    ? Math.min(Math.max(12, y - 16), Math.max(12, window.innerHeight - 250))
    : undefined;

  return (
    <div
      role="tooltip"
      style={isPositioned ? { left: safeLeft, top: safeTop } : undefined}
      className={`pointer-events-none z-50 w-[268px] border border-[#141414]/25 bg-white p-3 text-left shadow-lg ${
        isPositioned ? 'fixed' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#EEEEEB] pb-1.5">
        <div className="min-w-0">
          <div className="truncate text-[12px] font-semibold text-[#141414]">{spec.name}</div>
          <div className="text-[10px] text-[#5C5C58]">
            {spec.category}
            {voltageLabel ? ` · ${voltageLabel}` : ''}
            {entry?.operatingVoltage.logic ? ` · ${entry.operatingVoltage.logic} V logic` : ''}
          </div>
        </div>
      </div>

      <p className="mt-1.5 text-[11px] leading-snug text-[#3F3F3B] line-clamp-2">{spec.summary}</p>

      {spec.characteristics.length > 0 && (
        <dl className="mt-2 space-y-0.5 border-t border-[#F0F0EB] pt-1.5 text-[10px]">
          {spec.characteristics.slice(0, 3).map((ch) => (
            <div key={ch.label} className="flex items-baseline justify-between gap-2">
              <dt className="shrink-0 text-[#5C5C58]">{ch.label}</dt>
              <dd className="truncate font-mono tabular-nums text-[#141414]">{ch.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {spec.terminals.length > 0 && (
        <div className="mt-1.5 border-t border-[#F0F0EB] pt-1.5 text-[10px]">
          <span className="font-semibold text-[#5C5C58]">Pins: </span>
          <span className="font-mono text-[#141414]">{pinSummary}</span>
        </div>
      )}

      {contextRole && (
        <div className="mt-1.5 border-t border-[#F0F0EB] pt-1.5 text-[10px] leading-snug text-[#3F3F3B]">
          <span className="font-semibold text-[#855B14]">Role: </span>
          {contextRole}
        </div>
      )}

      <div className="mt-2 border-t border-[#EEEEEB] pt-1.5 text-[9.5px] font-medium text-[#5C5C58]">
        {interactionHint}
      </div>
    </div>
  );
}
