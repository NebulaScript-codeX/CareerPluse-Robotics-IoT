import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export interface InspectorSectionProps {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  /** Controlled open state (optional) */
  open?: boolean;
  onToggle?: (next: boolean) => void;
  children: React.ReactNode;
}

/**
 * Flat hairline expandable accordion section for the right property inspector.
 * Keeps controls progressively disclosed instead of stacking every setting visibly.
 */
export function InspectorSection({
  title,
  badge,
  defaultOpen = true,
  open: controlledOpen,
  onToggle,
  children,
}: InspectorSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen ?? internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) setInternalOpen(next);
    onToggle?.(next);
  };

  return (
    <div className="border-b border-[#e5e8ee] last:border-b-0">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-2 py-2 px-0.5 text-left cursor-pointer group hover:text-[#14171d] transition-colors"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#737b8b] group-hover:text-[#14171d] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#737b8b] group-hover:text-[#14171d] shrink-0" />
          )}
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#4e5563] group-hover:text-[#14171d] truncate">
            {title}
          </span>
        </div>
        {badge && (
          <span className="font-mono-tech text-[9.5px] text-[#737b8b] shrink-0">
            {badge}
          </span>
        )}
      </button>
      {isOpen && <div className="pb-3 pt-0.5 space-y-2.5">{children}</div>}
    </div>
  );
}
