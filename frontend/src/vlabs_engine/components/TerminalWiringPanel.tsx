import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Link2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type { PinRole, TerminalPin, WireConnection } from '../workshop/types';
import { getPinRole, getRoleBadgeColor, validateWirePair } from '../workshop/wiring';

interface Pt {
  x: number;
  y: number;
}

interface WirePathGeom {
  id: string;
  d: string;
  fromPinId: string;
  toPinId: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  color: string;
  valid: boolean;
  isWarning: boolean;
}

export interface TerminalWiringPanelProps {
  pins: TerminalPin[];
  wires: WireConnection[];
  pendingPinId: string | null;
  targetPins?: [string, string];
  onPinClick?: (pinId: string) => void;
  onConnectPins?: (fromPinId: string, toPinId: string) => void;
  onCancelPending?: () => void;
  onRemoveWire?: (wireId: string) => void;
  onUndoWire?: () => void;
  onClearWires?: () => void;
}

const ROLE_ORDER: PinRole[] = ['POWER', 'GROUND', 'OUTPUT', 'INPUT', 'SIGNAL'];
const DRAG_THRESHOLD_PX = 5;

function makeBezier(a: Pt, b: Pt, idx = 0): string {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const arcLift = dx < 20 ? 34 + (idx % 3) * 14 : Math.max(22, Math.min(68, dx * 0.42 + dy * 0.1));
  const dir = a.x <= b.x ? 1 : -1;
  const c1x = dx < 20 ? a.x + arcLift * (idx % 2 === 0 ? 1 : -1) : a.x + dir * arcLift * 0.65;
  const c2x = dx < 20 ? b.x + arcLift * (idx % 2 === 0 ? 1 : -1) : b.x - dir * arcLift * 0.65;
  const c1y = a.y;
  const c2y = b.y;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

export function TerminalWiringPanel({
  pins,
  wires,
  pendingPinId,
  targetPins,
  onPinClick,
  onConnectPins,
  onCancelPending,
  onRemoveWire,
  onUndoWire,
  onClearWires,
}: TerminalWiringPanelProps) {
  const matrixRef = useRef<HTMLDivElement>(null);
  const pinBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const dragStartRef = useRef<{ pinId: string; clientX: number; clientY: number; dragged: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [cursorPt, setCursorPt] = useState<Pt | null>(null);
  const [hoverPinId, setHoverPinId] = useState<string | null>(null);
  const [hoverWireId, setHoverWireId] = useState<string | null>(null);
  const [flashMsg, setFlashMsg] = useState<{ text: string; tone: 'ok' | 'warn' | 'err' } | null>(null);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [wireGeoms, setWireGeoms] = useState<WirePathGeom[]>([]);
  const [pinCenters, setPinCenters] = useState<Record<string, Pt>>({});

  const triggerFlash = useCallback((text: string, tone: 'ok' | 'warn' | 'err') => {
    setFlashMsg({ text, tone });
    window.setTimeout(() => {
      setFlashMsg((cur) => (cur?.text === text ? null : cur));
    }, 1800);
  }, []);

  const pinMap = useMemo(() => {
    const m = new Map<string, TerminalPin>();
    for (const p of pins) m.set(p.id, p);
    return m;
  }, [pins]);

  const groupedPins = useMemo(() => {
    const map = new Map<PinRole, TerminalPin[]>();
    for (const p of pins) {
      const r = getPinRole(p.kind);
      const list = map.get(r) ?? [];
      list.push(p);
      map.set(r, list);
    }
    return ROLE_ORDER.filter((r) => map.has(r)).map((r) => [r, map.get(r)!] as [PinRole, TerminalPin[]]);
  }, [pins]);

  const pinStats = useMemo(() => {
    const stats = new Map<string, { count: number; hasFault: boolean; hasWarning: boolean }>();
    for (const w of wires) {
      for (const pid of [w.fromPinId, w.toPinId]) {
        const cur = stats.get(pid) ?? { count: 0, hasFault: false, hasWarning: false };
        cur.count += 1;
        if (!w.valid) cur.hasFault = true;
        else if (w.faultTitle) cur.hasWarning = true;
        stats.set(pid, cur);
      }
    }
    return stats;
  }, [wires]);

  const activeSourcePinId = draggingPinId ?? pendingPinId;
  const activeSourcePin = activeSourcePinId ? pinMap.get(activeSourcePinId) ?? null : null;

  const isAlreadyLinked = useCallback(
    (a: string, b: string) => {
      const key = [a, b].sort().join('__');
      return wires.some((w) => w.id === key);
    },
    [wires]
  );

  const completeConnection = useCallback(
    (srcId: string, dstId: string) => {
      if (srcId === dstId) return;
      const srcPin = pinMap.get(srcId);
      const dstPin = pinMap.get(dstId);
      if (!srcPin || !dstPin) return;

      if (isAlreadyLinked(srcId, dstId)) {
        triggerFlash(`${srcPin.label} ↔ ${dstPin.label} already connected`, 'warn');
        onCancelPending?.();
        return;
      }

      const check = validateWirePair(srcPin, dstPin);
      if (onConnectPins) {
        onConnectPins(srcId, dstId);
      } else if (onPinClick) {
        if (pendingPinId !== srcId) onPinClick(srcId);
        onPinClick(dstId);
      }

      if (!check.valid) {
        triggerFlash(`${check.faultTitle ?? 'Wiring Fault'}: ${srcPin.label} → ${dstPin.label}`, 'err');
      } else if (check.severity === 'warning') {
        triggerFlash(`${check.faultTitle ?? 'Warning'}: ${srcPin.label} → ${dstPin.label}`, 'warn');
      } else {
        triggerFlash(`Connected ${srcPin.label} → ${dstPin.label}`, 'ok');
      }
    },
    [pinMap, isAlreadyLinked, onConnectPins, onPinClick, pendingPinId, triggerFlash, onCancelPending]
  );

  const recommendedPair = useMemo(() => {
    if (!targetPins) return null;
    const [a, b] = targetPins;
    if (!pinMap.has(a) || !pinMap.has(b)) return null;
    if (isAlreadyLinked(a, b)) return null;
    return [a, b] as [string, string];
  }, [targetPins, pinMap, isAlreadyLinked]);

  const measureGeometry = useCallback(() => {
    const container = matrixRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const centers: Record<string, Pt> = {};
    pinBtnRefs.current.forEach((btn, id) => {
      const r = btn.getBoundingClientRect();
      centers[id] = {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
      };
    });
    setPinCenters(centers);

    const paths: WirePathGeom[] = [];
    wires.forEach((w, idx) => {
      const a = centers[w.fromPinId];
      const b = centers[w.toPinId];
      if (!a || !b) return;
      paths.push({
        id: w.id,
        d: makeBezier(a, b, idx),
        fromPinId: w.fromPinId,
        toPinId: w.toPinId,
        sx: a.x,
        sy: a.y,
        ex: b.x,
        ey: b.y,
        color: w.cssColor,
        valid: w.valid,
        isWarning: Boolean(w.valid && w.faultTitle),
      });
    });
    setWireGeoms(paths);
  }, [wires]);

  useLayoutEffect(() => {
    measureGeometry();
    const raf = window.requestAnimationFrame(measureGeometry);
    return () => window.cancelAnimationFrame(raf);
  }, [measureGeometry, pins, wires, layoutVersion]);

  useEffect(() => {
    const el = matrixRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setLayoutVersion((v) => v + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (pendingPinId || draggingPinId)) {
        dragStartRef.current = null;
        setDraggingPinId(null);
        setCursorPt(null);
        onCancelPending?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPinId, draggingPinId, onCancelPending]);

  useEffect(() => {
    const findPinUnderPoint = (clientX: number, clientY: number): string | null => {
      const elements = document.elementsFromPoint(clientX, clientY);
      for (const el of elements) {
        const pinEl = (el as HTMLElement).closest?.('[data-pin-id]') as HTMLElement | null;
        if (pinEl?.dataset.pinId) return pinEl.dataset.pinId;
      }
      return null;
    };

    const handleMove = (e: PointerEvent) => {
      const container = matrixRef.current;
      const start = dragStartRef.current;

      if (start && !start.dragged) {
        const dist = Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY);
        if (dist >= DRAG_THRESHOLD_PX) {
          start.dragged = true;
          setDraggingPinId(start.pinId);
        }
      }

      if (container && (start?.dragged || pendingPinId)) {
        const r = container.getBoundingClientRect();
        setCursorPt({
          x: Math.max(0, Math.min(r.width, e.clientX - r.left)),
          y: Math.max(0, Math.min(r.height, e.clientY - r.top)),
        });
        if (start?.dragged) {
          setHoverPinId(findPinUnderPoint(e.clientX, e.clientY));
        }
      }
    };

    const handleUp = (e: PointerEvent) => {
      const start = dragStartRef.current;
      if (!start) return;
      dragStartRef.current = null;

      if (start.dragged) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);

        const targetId = findPinUnderPoint(e.clientX, e.clientY);
        if (targetId && targetId !== start.pinId) {
          completeConnection(start.pinId, targetId);
        }
        setDraggingPinId(null);
        setCursorPt(null);
        setHoverPinId(null);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [pendingPinId, completeConnection]);

  const livePreviewCheck = useMemo(() => {
    if (!activeSourcePin || !hoverPinId || hoverPinId === activeSourcePin.id) return null;
    const dst = pinMap.get(hoverPinId);
    if (!dst) return null;
    if (isAlreadyLinked(activeSourcePin.id, dst.id)) {
      return {
        label: `${activeSourcePin.label} ↔ ${dst.label}`,
        status: 'linked' as const,
        message: 'Already connected — pick another terminal or remove below.',
        color: '#64748b',
      };
    }
    const check = validateWirePair(activeSourcePin, dst);
    if (!check.valid) {
      return {
        label: `${activeSourcePin.label} → ${dst.label}`,
        status: 'error' as const,
        message: check.faultTitle ? `${check.faultTitle}: ${check.faultReason}` : 'Incompatible pair',
        color: '#c23030',
      };
    }
    if (check.severity === 'warning') {
      return {
        label: `${activeSourcePin.label} → ${dst.label}`,
        status: 'warning' as const,
        message: check.faultTitle ? `${check.faultTitle}: ${check.faultReason}` : 'Polarity warning',
        color: '#b45309',
      };
    }
    return {
      label: `${activeSourcePin.label} → ${dst.label}`,
      status: 'ok' as const,
      message: `Valid ${getPinRole(dst.kind).toLowerCase()} link — click or release to wire.`,
      color: check.cssColor,
    };
  }, [activeSourcePin, hoverPinId, pinMap, isAlreadyLinked]);

  const liveWireSvg = useMemo(() => {
    if (!activeSourcePinId) return null;
    const start = pinCenters[activeSourcePinId];
    if (!start) return null;
    const snappedEnd = hoverPinId && hoverPinId !== activeSourcePinId ? pinCenters[hoverPinId] : null;
    const end = snappedEnd ?? cursorPt;
    if (!end) return null;
    const color = livePreviewCheck?.color ?? '#0e7c86';
    const dashed = !livePreviewCheck || livePreviewCheck.status === 'error' || livePreviewCheck.status === 'linked';
    return {
      d: makeBezier(start, end, 1),
      color,
      dashed,
      sx: start.x,
      sy: start.y,
      ex: end.x,
      ey: end.y,
      snapped: Boolean(snappedEnd),
    };
  }, [activeSourcePinId, pinCenters, hoverPinId, cursorPt, livePreviewCheck]);

  const highlightedWireId = hoverWireId;
  const activePinFaultCount = wires.filter((w) => !w.valid).length;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Cable className="w-3.5 h-3.5 text-[#4e5563] shrink-0" />
          <span className="text-[11px] font-semibold text-[#14171d] truncate">
            Terminal Patchbay
          </span>
          {activePinFaultCount > 0 && (
            <span className="font-mono-tech text-[9px] font-bold text-[#c23030] shrink-0">
              {activePinFaultCount} FAULT{activePinFaultCount > 1 ? 'S' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onUndoWire && wires.length > 0 && (
            <button
              onClick={onUndoWire}
              title="Undo last wire"
              className="p-1 rounded-[3px] border border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d] hover:border-[#9aa3b2] cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
            </button>
          )}
          {onClearWires && wires.length > 0 && (
            <button
              onClick={onClearWires}
              title="Clear all wires"
              className="p-1 rounded-[3px] border border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#c23030] hover:border-[#e5a3a3] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {livePreviewCheck ? (
        <div
          className={`rounded-[4px] border px-2 py-1.5 text-[10px] leading-snug ${
            livePreviewCheck.status === 'error'
              ? 'bg-[#fdf2f2] border-[#eab5b5] text-[#991b1b]'
              : livePreviewCheck.status === 'warning'
              ? 'bg-[#fdf8ee] border-[#e7cf98] text-[#92400e]'
              : livePreviewCheck.status === 'linked'
              ? 'bg-[#f3f4f6] border-[#d8dce3] text-[#4e5563]'
              : 'bg-[#f0f9f4] border-[#b7e1c9] text-[#145334]'
          }`}
        >
          <div className="font-mono-tech font-semibold text-[#14171d] flex items-center gap-1">
            {livePreviewCheck.status === 'error' ? (
              <AlertTriangle className="w-3 h-3 text-[#c23030] shrink-0" />
            ) : livePreviewCheck.status === 'warning' ? (
              <AlertTriangle className="w-3 h-3 text-[#b45309] shrink-0" />
            ) : livePreviewCheck.status === 'linked' ? (
              <Link2 className="w-3 h-3 text-[#5a6270] shrink-0" />
            ) : (
              <CheckCircle2 className="w-3 h-3 text-[#1b7f4b] shrink-0" />
            )}
            <span className="truncate">{livePreviewCheck.label}</span>
          </div>
          <div className="mt-0.5">{livePreviewCheck.message}</div>
        </div>
      ) : activeSourcePin ? (
        <div className="rounded-[4px] border border-[#0e7c86]/50 bg-[#eef7f8] px-2 py-1.5 text-[10px] text-[#0c5d65] flex items-center justify-between gap-2">
          <div className="min-w-0 leading-snug">
            <span className="font-mono-tech font-semibold text-[#14171d]">{activeSourcePin.label}</span>{' '}
            active — click or drop on a terminal.
          </div>
          <button
            onClick={() => onCancelPending?.()}
            className="text-[#0c5d65] hover:text-[#14171d] cursor-pointer shrink-0"
            title="Cancel (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : flashMsg ? (
        <div
          className={`rounded-[4px] border px-2 py-1.5 text-[10px] font-medium flex items-center gap-1.5 ${
            flashMsg.tone === 'err'
              ? 'bg-[#fdf2f2] border-[#eab5b5] text-[#991b1b]'
              : flashMsg.tone === 'warn'
              ? 'bg-[#fdf8ee] border-[#e7cf98] text-[#92400e]'
              : 'bg-[#f0f9f4] border-[#b7e1c9] text-[#145334]'
          }`}
        >
          {flashMsg.tone === 'ok' ? (
            <CheckCircle2 className="w-3 h-3 shrink-0" />
          ) : (
            <AlertTriangle className="w-3 h-3 shrink-0" />
          )}
          <span className="truncate">{flashMsg.text}</span>
        </div>
      ) : recommendedPair ? (
        <div className="rounded-[4px] border border-[#d8dce3] bg-[#f7f8fa] px-2 py-1.5 text-[10px] text-[#4e5563] flex items-center justify-between gap-2">
          <span className="truncate">
            Next:{' '}
            <strong className="font-mono-tech text-[#14171d]">
              {pinMap.get(recommendedPair[0])?.label}
            </strong>
            {' → '}
            <strong className="font-mono-tech text-[#14171d]">
              {pinMap.get(recommendedPair[1])?.label}
            </strong>
          </span>
          <button
            onClick={() => completeConnection(recommendedPair[0], recommendedPair[1])}
            className="px-2 py-0.5 rounded-[3px] bg-[#14171d] text-white font-mono-tech text-[9px] font-semibold hover:bg-[#2b303a] cursor-pointer shrink-0"
          >
            WIRE
          </button>
        </div>
      ) : (
        <p className="text-[10px] text-[#737b8b] leading-snug">
          Click two terminals or drag pin to pin. <span className="font-mono-tech text-[#14171d]">Esc</span> cancels.
        </p>
      )}

      <div
        ref={matrixRef}
        className="relative space-y-2.5 select-none rounded-[4px] border border-[#d8dce3] bg-[#f5f6f8] p-2"
        onClick={(e) => {
          if (pendingPinId && !(e.target as HTMLElement).closest('[data-pin-id]')) {
            onCancelPending?.();
          }
        }}
      >
        <svg className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible">
          {wireGeoms.map((g) => {
            const isHighlighted =
              highlightedWireId === g.id ||
              (hoverPinId !== null && (g.fromPinId === hoverPinId || g.toPinId === hoverPinId));
            const dimmed = Boolean(activeSourcePinId) || (Boolean(highlightedWireId) && !isHighlighted);
            return (
              <g key={g.id} opacity={dimmed ? 0.22 : isHighlighted ? 1 : 0.62}>
                <path
                  d={g.d}
                  fill="none"
                  stroke={g.color}
                  strokeWidth={isHighlighted ? 2.4 : 1.5}
                  strokeDasharray={!g.valid || g.isWarning ? '4 3' : undefined}
                  strokeLinecap="round"
                />
                <circle cx={g.sx} cy={g.sy} r={isHighlighted ? 3 : 2.2} fill={g.color} />
                <circle cx={g.ex} cy={g.ey} r={isHighlighted ? 3 : 2.2} fill={g.color} />
              </g>
            );
          })}

          {liveWireSvg && (
            <g>
              <path
                d={liveWireSvg.d}
                fill="none"
                stroke={liveWireSvg.color}
                strokeWidth="2.4"
                strokeDasharray={liveWireSvg.dashed ? '5 3' : undefined}
                strokeLinecap="round"
              />
              <circle cx={liveWireSvg.sx} cy={liveWireSvg.sy} r="4" fill={liveWireSvg.color} />
              <circle
                cx={liveWireSvg.ex}
                cy={liveWireSvg.ey}
                r={liveWireSvg.snapped ? 5.5 : 3.5}
                fill={liveWireSvg.snapped ? '#ffffff' : liveWireSvg.color}
                stroke={liveWireSvg.color}
                strokeWidth="2.2"
              />
            </g>
          )}
        </svg>

        {groupedPins.map(([role, rolePins]) => {
          const roleColor = getRoleBadgeColor(role);
          return (
            <div key={role} className="relative z-20 space-y-1">
              <div className="flex items-center justify-between px-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: roleColor }} />
                  <span className="font-mono-tech text-[9px] font-semibold tracking-wider text-[#4e5563]">
                    {role}
                  </span>
                </span>
                <span className="font-mono-tech text-[8.5px] text-[#737b8b]">
                  {rolePins.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {rolePins.map((p) => {
                  const isSource = activeSourcePinId === p.id;
                  const isHovered = hoverPinId === p.id;
                  const alreadyPair =
                    activeSourcePin && !isSource ? isAlreadyLinked(activeSourcePin.id, p.id) : false;
                  const check =
                    activeSourcePin && !isSource && !alreadyPair
                      ? validateWirePair(activeSourcePin, p)
                      : null;
                  const isValidDst = Boolean(check?.valid && check.severity === 'ok');
                  const isWarnDst = Boolean(check?.valid && check.severity === 'warning');
                  const isBadDst = Boolean(check && !check.valid);
                  const isRecommended = Boolean(recommendedPair?.includes(p.id));
                  const stat = pinStats.get(p.id);
                  const isWireEndpoint =
                    highlightedWireId !== null &&
                    wires.some(
                      (w) =>
                        w.id === highlightedWireId &&
                        (w.fromPinId === p.id || w.toPinId === p.id)
                    );

                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-pin-id={p.id}
                      ref={(el) => {
                        if (el) pinBtnRefs.current.set(p.id, el);
                        else pinBtnRefs.current.delete(p.id);
                      }}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        dragStartRef.current = {
                          pinId: p.id,
                          clientX: e.clientX,
                          clientY: e.clientY,
                          dragged: false,
                        };
                      }}
                      onPointerEnter={() => setHoverPinId(p.id)}
                      onPointerLeave={() => {
                        if (!draggingPinId) {
                          setHoverPinId((cur) => (cur === p.id ? null : cur));
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (suppressClickRef.current) return;
                        if (pendingPinId && pendingPinId !== p.id) {
                          completeConnection(pendingPinId, p.id);
                        } else if (pendingPinId === p.id) {
                          onCancelPending?.();
                        } else {
                          onPinClick?.(p.id);
                        }
                      }}
                      className={`group relative touch-none text-left px-2 py-1.5 rounded-[3px] border text-[9.5px] font-mono-tech transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                        isSource
                          ? 'bg-[#14171d] border-[#14171d] text-white font-semibold'
                          : isWireEndpoint
                          ? 'bg-[#eef7f8] border-[#0e7c86] text-[#14171d]'
                          : isValidDst
                          ? isHovered
                            ? 'bg-[#dcf3e6] border-[#1b7f4b] text-[#0f4a2b]'
                            : 'bg-[#f0f9f4] border-[#86cfa7] text-[#145334]'
                          : isWarnDst
                          ? isHovered
                            ? 'bg-[#fbefd4] border-[#b45309] text-[#6d3105]'
                            : 'bg-[#fdf8ee] border-[#e2c278] text-[#8a4107]'
                          : isBadDst
                          ? isHovered
                            ? 'bg-[#f9dede] border-[#c23030] text-[#7f1d1d]'
                            : 'bg-[#fdf2f2] border-[#e5a3a3] text-[#991b1b]'
                          : alreadyPair
                          ? 'bg-[#eaedf1] border-[#d8dce3] text-[#737b8b]'
                          : isRecommended
                          ? 'bg-white border-[#c5960a] text-[#14171d]'
                          : 'bg-white border-[#d2d7e0] text-[#14171d] hover:border-[#8e97a6]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1 min-w-0">
                        {stat?.hasFault && !isSource && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#c23030] shrink-0" />
                        )}
                        <span className="truncate">{p.label}</span>
                      </span>

                      <span className="flex items-center gap-1 shrink-0">
                        {stat && stat.count > 0 && !isSource && (
                          <span
                            className={`text-[8px] font-semibold ${
                              stat.hasFault ? 'text-[#c23030]' : 'text-[#4e5563]'
                            }`}
                          >
                            {stat.count}
                          </span>
                        )}
                        {isRecommended && !activeSourcePinId && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#c5960a]" />
                        )}
                        <span
                          className="w-2 h-2 rounded-full border shrink-0"
                          style={{
                            backgroundColor: isSource ? '#0e7c86' : roleColor,
                            borderColor: isSource ? '#0e7c86' : 'rgba(20,23,29,0.2)',
                          }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-[#d8dce3] pt-2 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold text-[#14171d]">
            Active Wires ({wires.length})
          </span>
          <div className="flex items-center gap-1.5 font-mono-tech text-[8.5px] text-[#737b8b]">
            <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-[#c23030]" />PWR</span>
            <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-[#2563eb]" />GND</span>
            <span className="flex items-center gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-[#1b7f4b]" />SIG</span>
          </div>
        </div>
        {wires.length === 0 ? (
          <div className="text-[10px] text-[#737b8b] py-1">
            No wires connected.
          </div>
        ) : (
          <div className="divide-y divide-[#eaedf1] border border-[#d8dce3] rounded-[4px] bg-white max-h-36 overflow-y-auto cp-scroll">
            {wires.map((w) => {
              const aLabel = pinMap.get(w.fromPinId)?.label ?? w.fromPinId;
              const bLabel = pinMap.get(w.toPinId)?.label ?? w.toPinId;
              const hovered = hoverWireId === w.id;
              return (
                <div
                  key={w.id}
                  onMouseEnter={() => setHoverWireId(w.id)}
                  onMouseLeave={() => setHoverWireId((cur) => (cur === w.id ? null : cur))}
                  className={`px-2 py-1.5 text-[9.5px] font-mono-tech flex items-start justify-between gap-2 transition-colors ${
                    !w.valid
                      ? hovered
                        ? 'bg-[#f9dede] text-[#7f1d1d]'
                        : 'bg-[#fdf2f2] text-[#991b1b]'
                      : w.faultTitle
                      ? hovered
                        ? 'bg-[#fbefd4] text-[#6d3105]'
                        : 'bg-[#fdf8ee] text-[#8a4107]'
                      : hovered
                      ? 'bg-[#f3f4f6] text-[#14171d]'
                      : 'bg-white text-[#4e5563]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[#14171d] font-medium flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: w.cssColor }}
                      />
                      <span className="truncate">
                        {aLabel} ↔ {bLabel}
                      </span>
                    </div>
                    {w.faultTitle && (
                      <div className={`text-[8.5px] mt-0.5 ${w.valid ? 'text-[#8a4107]' : 'text-[#c23030]'}`}>
                        {w.faultTitle}
                      </div>
                    )}
                  </div>
                  {onRemoveWire && (
                    <button
                      type="button"
                      onClick={() => onRemoveWire(w.id)}
                      className="text-[#737b8b] hover:text-[#c23030] shrink-0 cursor-pointer"
                      title="Disconnect wire"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
