import { useState } from 'react';
import { CheckCircle2, RotateCcw, Zap } from 'lucide-react';
import { soundEngine } from '../../engine/audio';
import type { DragDropItem, DragDropSlot } from '../../types/lessonActivities';
import { ComponentThumbnail } from '../ComponentThumbnail';

interface DragDropActivityProps {
  title: string;
  prompt: string;
  mode: 'circuit_slots' | 'breadboard_place';
  items: DragDropItem[];
  slots: DragDropSlot[];
  successSummary: string;
  onInteracted: () => void;
}

export function DragDropActivity({
  title,
  prompt,
  items,
  slots,
  successSummary,
  onInteracted,
}: DragDropActivityProps) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const tryPlace = (slot: DragDropSlot, itemId: string) => {
    if (placed[slot.id] === slot.acceptedItemId) return;
    if (slot.acceptedItemId === itemId) {
      soundEngine.success();
      const next = { ...placed, [slot.id]: itemId };
      setPlaced(next);
      setSelectedItemId(null);
      setFeedback({ text: slot.explanation, ok: true });
      if (Object.keys(next).length === slots.length) {
        onInteracted();
      }
    } else {
      soundEngine.error();
      setFeedback({
        text: `Not quite right for ${slot.label}. Hint: ${slot.hint}.`,
        ok: false,
      });
    }
  };

  const resetAll = () => {
    setPlaced({});
    setSelectedItemId(null);
    setFeedback(null);
  };

  const usedIds = new Set(Object.values(placed));
  const allComplete = Object.keys(placed).length === slots.length;

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
        </div>
        <button
          onClick={resetAll}
          className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Component Tray */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
          Drag an item — or click to select, then click a slot
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {items.map((item) => {
            const used = usedIds.has(item.id);
            const selected = selectedItemId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={used}
                draggable={!used}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', item.id);
                  setSelectedItemId(item.id);
                }}
                onClick={() => setSelectedItemId(selected ? null : item.id)}
                className={`flex items-center gap-2.5 border p-2.5 text-left transition-colors ${
                  used
                    ? 'border-[#EEEEEB] bg-[#F6F6F4] opacity-40 cursor-default'
                    : selected
                      ? 'border-[#141414] bg-[#141414] text-white cursor-pointer'
                      : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414] cursor-grab active:cursor-grabbing'
                }`}
              >
                {item.componentId && (
                  <ComponentThumbnail typeId={item.componentId} alt={item.label} className="h-8 w-10 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-semibold">{item.label}</div>
                  <div className={`truncate text-[10.5px] ${selected ? 'text-[#C8C8C0]' : 'text-[#5C5C58]'}`}>
                    {item.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Drop Slots Connected as a Loop */}
      <div className={`cp-schematic-bg border p-5 transition-colors ${allComplete ? 'border-[#1D6E48]' : 'border-[#DCDCD6]'}`}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {slots.map((slot) => {
            const placedItemId = placed[slot.id];
            const itemObj = items.find((i) => i.id === placedItemId);
            const filled = Boolean(itemObj);
            return (
              <div
                key={slot.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = e.dataTransfer.getData('text/plain') || selectedItemId;
                  if (droppedId) tryPlace(slot, droppedId);
                }}
                onClick={() => {
                  if (selectedItemId && !filled) {
                    tryPlace(slot, selectedItemId);
                  }
                }}
                className={`flex min-h-[116px] flex-col justify-between border-2 p-3.5 transition-colors ${
                  filled
                    ? 'border-[#1D6E48] bg-white'
                    : selectedItemId
                      ? 'border-dashed border-[#C7A42E] bg-[#F7F2DF]/45 cursor-pointer hover:bg-[#F7F2DF]'
                      : 'border-dashed border-[#C2C2BA] bg-white/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] font-semibold text-[#5C5C58]">{slot.label}</span>
                  {filled && <CheckCircle2 className="h-3.5 w-3.5 text-[#1D6E48]" />}
                </div>
                {filled && itemObj ? (
                  <div className="mt-2 flex items-center gap-2">
                    {itemObj.componentId && (
                      <ComponentThumbnail typeId={itemObj.componentId} alt={itemObj.label} className="h-8 w-10 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold text-[#141414]">{itemObj.label}</div>
                      <div className="text-[10.5px] text-[#1D6E48]">Connected</div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-[11.5px] text-[#8E8E88]">
                    {selectedItemId ? 'Click to place here' : slot.hint}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Live energized bar when complete */}
        {allComplete && (
          <div className="mt-4 flex items-start gap-2.5 border-t border-[#1D6E48]/30 pt-4 text-[13px] text-[#1D6E48]">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#C7A42E]" />
            <span className="font-medium leading-relaxed">{successSummary}</span>
          </div>
        )}
      </div>

      {/* Slot Explanation Banner */}
      {feedback && !allComplete && (
        <div
          className={`border px-4 py-2.5 text-[12.5px] ${
            feedback.ok
              ? 'border-[#1D6E48]/40 bg-[#EFFAF4] text-[#1D6E48]'
              : 'border-[#B42318]/40 bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}
