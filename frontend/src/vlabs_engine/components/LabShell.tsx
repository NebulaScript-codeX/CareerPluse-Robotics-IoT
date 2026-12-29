import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Volume2,
  VolumeX,
  AlertTriangle,
  SlidersHorizontal,
  X,
  PanelLeft,
  PanelRight,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Undo2,
  Cable,
  Lightbulb,
  Search,
  Maximize2,
  Minimize2,
  Wrench,
  Settings2,
  Play,
  Activity,
} from 'lucide-react';
import { LAB_CATALOG } from '../core/catalog';
import { useLabStore } from '../core/store';
import type { LabAlert, LabMeta, TelemetryMetric } from '../core/types';
import type {
  InventoryItem,
  LabStation,
  TerminalPin,
  WireConnection,
  WorkshopMode,
} from '../workshop/types';
import { TerminalWiringPanel } from './TerminalWiringPanel';
import { HintModal } from './HintModal';

export type WorkspacePhase = 'build' | 'configure' | 'simulate' | 'analyze';

function ComponentPreviewGlyph({ category, color }: { category: string; color: string }) {
  const c = category.toLowerCase();
  const stroke = color === '#f2b705' ? '#9e7706' : color;
  if (c.includes('frame') || c.includes('chassis')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
        <rect x="3" y="7" width="18" height="10" rx="1.5" fill="none" stroke={stroke} strokeWidth="1.7" />
        <circle cx="7" cy="18" r="1.6" fill="#4e5563" />
        <circle cx="17" cy="18" r="1.6" fill="#4e5563" />
      </svg>
    );
  }
  if (c.includes('motor') || c.includes('actuator') || c.includes('mechanical')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
        <circle cx="12" cy="12" r="7" fill="none" stroke={stroke} strokeWidth="1.7" />
        <circle cx="12" cy="12" r="2.4" fill={stroke} />
        <line x1="12" y1="2.5" x2="12" y2="5.5" stroke={stroke} strokeWidth="1.6" />
        <line x1="12" y1="18.5" x2="12" y2="21.5" stroke={stroke} strokeWidth="1.6" />
      </svg>
    );
  }
  if (c.includes('power') || c.includes('supply')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
        <rect x="4" y="6" width="16" height="12" rx="1.5" fill="none" stroke={stroke} strokeWidth="1.7" />
        <path d="M13 8l-3.5 5h3.5l-1.5 3.5" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (c.includes('sensor') || c.includes('acoustic') || c.includes('optical') || c.includes('probe')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
        <circle cx="8.2" cy="12" r="3.4" fill="none" stroke={stroke} strokeWidth="1.7" />
        <circle cx="15.8" cy="12" r="3.4" fill="none" stroke={stroke} strokeWidth="1.7" />
      </svg>
    );
  }
  if (c.includes('compute') || c.includes('logic') || c.includes('driver') || c.includes('board')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
        <rect x="6" y="6" width="12" height="12" rx="1" fill="none" stroke={stroke} strokeWidth="1.7" />
        <line x1="9" y1="3" x2="9" y2="6" stroke={stroke} strokeWidth="1.5" />
        <line x1="15" y1="3" x2="15" y2="6" stroke={stroke} strokeWidth="1.5" />
        <line x1="9" y1="18" x2="9" y2="21" stroke={stroke} strokeWidth="1.5" />
        <line x1="15" y1="18" x2="15" y2="21" stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 rounded-[3px] bg-[#f3f4f6] border border-[#e0e4ea] p-[2px]">
      <polygon points="12,4 20,8.5 20,15.5 12,20 4,15.5 4,8.5" fill="none" stroke={stroke} strokeWidth="1.7" />
      <circle cx="12" cy="12" r="2" fill={stroke} />
    </svg>
  );
}

export interface DropPoint {
  clientX: number;
  clientY: number;
}

export interface WorkshopShellProps {
  lab: LabMeta;
  accentColor?: string;
  stations?: LabStation[];
  activeStationId?: string;
  onStationChange?: (id: string) => void;
  mode?: WorkshopMode;
  onModeChange?: (mode: WorkshopMode) => void;
  inventory?: InventoryItem[];
  mountedCounts?: Record<string, number>;
  selectedItemId?: string | null;
  onSelectInventoryItem?: (itemId: string | null) => void;
  onDropItemOnCanvas?: (itemId: string, dropPoint?: DropPoint) => void;
  pins?: TerminalPin[];
  wires?: WireConnection[];
  pendingPinId?: string | null;
  onPinClick?: (pinId: string) => void;
  onConnectPins?: (fromPinId: string, toPinId: string) => void;
  onCancelPendingPin?: () => void;
  onRemoveWire?: (wireId: string) => void;
  onUndoWire?: () => void;
  onClearWires?: () => void;
  recommendedWirePins?: [string, string];
  guidedStepInfo?: {
    index: number;
    total: number;
    title: string;
    instruction: string;
    why: string;
    hint: string;
    targetLabel?: string;
    targetPins?: [string, string];
    expectedOutcome?: string;
    completed: boolean;
    status?: string;
    onPrev?: () => void;
    onNext?: () => void;
    onUndo?: () => void;
  };
  telemetry: TelemetryMetric[];
  alerts?: LabAlert[];
  missionPassed: boolean;
  missionStatusText: string;
  onReset: () => void;
  viewport: React.ReactNode;
  inspector: React.ReactNode;
  diagnostics?: React.ReactNode;
  bottomPanel?: React.ReactNode;
  bottomPanelLabel?: string;
  bottomPanelHeight?: number;
  bottomPanelDefaultOpen?: boolean;
  defaultShowInventory?: boolean;
}

const PHASE_META: { id: WorkspacePhase; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'build', label: 'Build', Icon: Wrench },
  { id: 'configure', label: 'Configure', Icon: Settings2 },
  { id: 'simulate', label: 'Simulate', Icon: Play },
  { id: 'analyze', label: 'Analyze', Icon: Activity },
];

export function WorkshopShell({
  lab,
  accentColor = '#0e7c86',
  stations,
  activeStationId,
  onStationChange,
  mode = 'guided',
  onModeChange,
  inventory = [],
  mountedCounts = {},
  selectedItemId = null,
  onSelectInventoryItem,
  onDropItemOnCanvas,
  pins = [],
  wires = [],
  pendingPinId = null,
  onPinClick,
  onConnectPins,
  onCancelPendingPin,
  onRemoveWire,
  onUndoWire,
  onClearWires,
  recommendedWirePins,
  guidedStepInfo,
  telemetry,
  alerts = [],
  missionPassed,
  missionStatusText,
  onReset,
  viewport,
  inspector,
  diagnostics,
  bottomPanel,
  bottomPanelLabel = 'Console',
  bottomPanelHeight = 160,
  defaultShowInventory = true,
}: WorkshopShellProps) {
  const activeMissionIdx = useLabStore((s) => s.activeMissions[lab.id] ?? 0);
  const setActiveMission = useLabStore((s) => s.setActiveMission);
  const completedMissions = useLabStore((s) => s.completedMissions);

  // Progressive-disclosure workspace phase: defaults to spacious Build focus!
  const [phase, setPhase] = useState<WorkspacePhase>('build');
  const [showHint, setShowHint] = useState(false);
  const [rightTab, setRightTab] = useState<'bench' | 'wiring' | 'telemetry'>('bench');
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Collapsible & resizable panels — canvas dominates by default at 1366×768
  const [inventoryOpen, setInventoryOpen] = useState(defaultShowInventory && inventory.length > 0);
  const [inspectorOpen, setInspectorOpen] = useState(inventory.length === 0);
  const [bottomOpen, setBottomOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);

  const [rightWidth, setRightWidth] = useState(286);
  const [consoleHeight, setConsoleHeight] = useState(Math.min(200, Math.max(132, bottomPanelHeight)));
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  // Resize drag state
  const resizeRef = useRef<{ type: 'right' | 'bottom'; start: number; size: number } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = resizeRef.current;
      if (!r) return;
      if (r.type === 'right') {
        const next = Math.max(248, Math.min(430, r.size + (r.start - e.clientX)));
        setRightWidth(next);
      } else {
        const next = Math.max(112, Math.min(340, r.size + (r.start - e.clientY)));
        setConsoleHeight(next);
      }
    };
    const onUp = () => {
      resizeRef.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const startResize = (type: 'right' | 'bottom', e: React.PointerEvent) => {
    e.preventDefault();
    resizeRef.current = {
      type,
      start: type === 'right' ? e.clientX : e.clientY,
      size: type === 'right' ? rightWidth : consoleHeight,
    };
    document.body.style.cursor = type === 'right' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
  };

  // Switch workspace phase with clean progressive disclosure
  const applyPhase = useCallback(
    (next: WorkspacePhase) => {
      setPhase(next);
      setMaximized(false);
      if (next === 'build') {
        setInventoryOpen(inventory.length > 0);
        setInspectorOpen(false);
        setBottomOpen(false);
      } else if (next === 'configure') {
        setInventoryOpen(false);
        setInspectorOpen(true);
        setRightTab('bench');
        setBottomOpen(false);
      } else if (next === 'simulate') {
        setInventoryOpen(false);
        setInspectorOpen(true);
        setRightTab('bench');
        setBottomOpen(Boolean(bottomPanel));
      } else if (next === 'analyze') {
        setInventoryOpen(false);
        setInspectorOpen(true);
        setRightTab('telemetry');
        setBottomOpen(Boolean(bottomPanel));
      }
    },
    [inventory.length, bottomPanel]
  );

  const toggleMaximize = () => {
    if (!maximized) {
      setMaximized(true);
      setInventoryOpen(false);
      setInspectorOpen(false);
      setBottomOpen(false);
    } else {
      applyPhase(phase);
    }
  };

  // Reset layout cleanly when switching lab
  useEffect(() => {
    setPhase('build');
    setMaximized(false);
    setSearchQuery('');
    setCollapsedCategories({});
    setInventoryOpen(defaultShowInventory && inventory.length > 0);
    setInspectorOpen(inventory.length === 0);
    setBottomOpen(false);
    setRightTab('bench');
  }, [lab.id, defaultShowInventory, inventory.length]);

  const mission = lab.missions[activeMissionIdx] ?? lab.missions[0];
  const isCompleted = Boolean(completedMissions[mission.id]) || missionPassed;

  const groupedInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups = new Map<string, InventoryItem[]>();
    for (const item of inventory) {
      if (
        q &&
        !`${item.name} ${item.sku} ${item.category} ${item.spec}`
          .toLowerCase()
          .includes(q)
      ) {
        continue;
      }
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [inventory, searchQuery]);

  const selectedInvItem = useMemo(
    () => inventory.find((i) => i.id === (draggedItemId ?? selectedItemId)) ?? null,
    [inventory, draggedItemId, selectedItemId]
  );

  const activeTargetPins = recommendedWirePins ?? guidedStepInfo?.targetPins;
  const hasWireFault = useMemo(() => wires.some((w) => !w.valid), [wires]);
  const pendingPinLabel = useMemo(
    () => (pendingPinId ? pins.find((p) => p.id === pendingPinId)?.label ?? pendingPinId : null),
    [pendingPinId, pins]
  );
  const needsTargetWire = useMemo(() => {
    if (!activeTargetPins) return false;
    const key = [activeTargetPins[0], activeTargetPins[1]].sort().join('__');
    return !wires.some((w) => w.id === key);
  }, [activeTargetPins, wires]);

  const handleCancelPending = () => {
    if (onCancelPendingPin) {
      onCancelPendingPin();
    } else if (pendingPinId && onPinClick) {
      onPinClick(pendingPinId);
    }
  };

  const safeRightTab = rightTab === 'wiring' && pins.length === 0 ? 'bench' : rightTab;

  const pinLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of pins) map.set(p.id, p.label);
    return map;
  }, [pins]);

  const targetWireLabel = useMemo(() => {
    if (!activeTargetPins) return null;
    const a = pinLabelMap.get(activeTargetPins[0]) ?? activeTargetPins[0];
    const b = pinLabelMap.get(activeTargetPins[1]) ?? activeTargetPins[1];
    return `${a} → ${b}`;
  }, [activeTargetPins, pinLabelMap]);

  const openWiringTab = () => {
    if (pins.length === 0) return;
    setMaximized(false);
    setInspectorOpen(true);
    setRightTab('wiring');
    setMobileOpen(true);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#f3f4f6] text-[#14171d]">
      {/* Clean sub-toolbar (38px) with 4-phase workflow switcher */}
      <div className="shrink-0 h-[38px] bg-white border-b border-[#d8dce3] px-3 flex items-center justify-between gap-2 overflow-x-auto cp-scroll">
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          {inventory.length > 0 && (
            <button
              onClick={() => {
                setMaximized(false);
                setInventoryOpen((v) => !v);
              }}
              title={inventoryOpen ? 'Collapse component library' : 'Open component library'}
              aria-expanded={inventoryOpen}
              className={`hidden md:flex items-center gap-1 px-1.5 py-1 rounded-[3px] text-[10.5px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                inventoryOpen
                  ? 'border-[#d8dce3] bg-[#f3f4f6] text-[#14171d]'
                  : 'border-transparent text-[#4e5563] hover:bg-[#f3f4f6] hover:text-[#14171d]'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-1.5 h-3.5 rounded-[1px] shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            <span className="font-mono-tech text-[10px] font-medium text-[#737b8b] shrink-0">
              {lab.number}
            </span>
            <h1 className="text-[12px] font-semibold tracking-tight text-[#14171d] truncate whitespace-nowrap">
              {lab.title}
            </h1>
          </div>

          {stations && stations.length > 1 && onStationChange && (
            <div className="flex items-center border-l border-[#d8dce3] pl-2 gap-1 shrink-0">
              {stations.map((st) => {
                const active = st.id === activeStationId;
                return (
                  <button
                    key={st.id}
                    onClick={() => onStationChange(st.id)}
                    className={`px-2 py-0.5 rounded-[3px] text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#14171d] text-white'
                        : 'text-[#4e5563] hover:text-[#14171d] hover:bg-[#eaedf1]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Center 4-phase progressive disclosure switcher */}
        <nav
          aria-label="Workspace phases"
          className="flex items-center bg-[#f3f4f6] border border-[#d8dce3] p-[2px] rounded-[4px] shrink-0"
        >
          {PHASE_META.map(({ id, label, Icon }) => {
            const active = phase === id && !maximized;
            const showAlertDot = id === 'analyze' && alerts.some((a) => a.severity === 'error');
            return (
              <button
                key={id}
                type="button"
                onClick={() => applyPhase(id)}
                className={`px-2.5 py-[3px] rounded-[2px] text-[10.5px] font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#14171d] font-semibold shadow-[0_1px_2px_rgba(20,23,29,0.08)]'
                    : 'text-[#5a6270] hover:text-[#14171d]'
                }`}
              >
                <Icon className={`w-3 h-3 ${active ? 'text-[#0e7c86]' : ''}`} />
                <span>{label}</span>
                {showAlertDot && <span className="w-1.5 h-1.5 rounded-full bg-[#c23030]" />}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          {onModeChange && (
            <div className="hidden xl:flex items-center bg-[#f3f4f6] border border-[#d8dce3] p-[2px] rounded-[4px]">
              <button
                onClick={() => onModeChange('guided')}
                className={`px-2 py-[2px] text-[10px] font-medium rounded-[2px] cursor-pointer transition-colors whitespace-nowrap ${
                  mode === 'guided'
                    ? 'bg-[#14171d] text-white'
                    : 'text-[#4e5563] hover:text-[#14171d]'
                }`}
              >
                Guided
              </button>
              <button
                onClick={() => onModeChange('free')}
                className={`px-2 py-[2px] text-[10px] font-medium rounded-[2px] cursor-pointer transition-colors whitespace-nowrap ${
                  mode === 'free'
                    ? 'bg-[#14171d] text-white'
                    : 'text-[#4e5563] hover:text-[#14171d]'
                }`}
              >
                Free
              </button>
            </div>
          )}

          <div className="hidden sm:flex items-center border-l border-[#d8dce3] pl-1.5 gap-0.5">
            {lab.missions.map((m, i) => {
              const active = i === activeMissionIdx;
              const done = Boolean(completedMissions[m.id]);
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveMission(lab.id, i)}
                  className={`px-1.5 py-[3px] text-[10px] font-medium rounded-[3px] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#eaedf1] text-[#14171d] font-semibold'
                      : 'text-[#737b8b] hover:text-[#14171d]'
                  }`}
                >
                  {done && <CheckCircle2 className="w-3 h-3 text-[#1b7f4b]" />}
                  <span>{m.tier}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={toggleMaximize}
            title={maximized ? 'Restore panels' : 'Maximize simulator workspace'}
            className={`hidden lg:flex p-1 rounded-[3px] border transition-colors cursor-pointer ${
              maximized
                ? 'border-[#0e7c86] bg-[#edf6f7] text-[#0e7c86]'
                : 'border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d]'
            }`}
          >
            {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onReset}
            title="Reset workspace"
            className="p-1 rounded-[3px] border border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d] hover:border-[#9aa3b2] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden px-2 py-[3px] text-[10.5px] font-semibold rounded-[3px] bg-[#14171d] text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Inspector</span>
          </button>
        </div>
      </div>

      {/* Main workstation body */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Left component library — collapsible, searchable, compact entries */}
        {inventory.length > 0 && inventoryOpen ? (
          <aside className="hidden md:flex flex-col w-[214px] shrink-0 bg-white border-r border-[#d8dce3] min-h-0">
            <div className="px-2.5 py-2 border-b border-[#e5e8ee] space-y-1.5 shrink-0 bg-[#fafbfc]">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[#14171d]">
                  Components
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tech text-[9px] text-[#737b8b]">
                    {inventory.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInventoryOpen(false)}
                    title="Collapse library"
                    className="p-0.5 rounded-[2px] text-[#737b8b] hover:text-[#14171d] hover:bg-[#e5e8ee] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="relative">
                <Search className="w-3 h-3 text-[#737b8b] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search parts..."
                  className="w-full pl-6 pr-6 py-1 bg-white border border-[#d8dce3] rounded-[3px] text-[10.5px] text-[#14171d] placeholder:text-[#8e97a6] focus:outline-none focus:border-[#0e7c86]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#737b8b] hover:text-[#14171d] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto cp-scroll">
              {groupedInventory.length === 0 ? (
                <div className="px-3 py-6 text-center text-[10.5px] text-[#737b8b]">
                  No parts match “{searchQuery}”.
                </div>
              ) : (
                groupedInventory.map(([category, items]) => {
                  const catCollapsed = Boolean(collapsedCategories[category]) && !searchQuery.trim();
                  return (
                    <div key={category} className="border-b border-[#eaedf1] last:border-b-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCategories((prev) => ({ ...prev, [category]: !prev[category] }))
                        }
                        className="w-full px-2.5 py-1.5 bg-[#f7f8fa] hover:bg-[#f0f2f5] flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          {catCollapsed ? (
                            <ChevronRight className="w-3 h-3 text-[#737b8b] shrink-0" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-[#737b8b] shrink-0" />
                          )}
                          <span className="text-[9.5px] font-mono-tech uppercase tracking-wider text-[#5a6270] truncate">
                            {category}
                          </span>
                        </div>
                        <span className="font-mono-tech text-[9px] text-[#8e97a6] shrink-0">
                          {items.length}
                        </span>
                      </button>

                      {!catCollapsed && (
                        <div className="divide-y divide-[#f0f2f5]">
                          {items.map((item) => {
                            const count = mountedCounts[item.id] ?? 0;
                            const selected = selectedItemId === item.id;
                            const isUsed = count > 0;
                            return (
                              <div
                                key={item.id}
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData('text/plain', item.id);
                                  e.dataTransfer.effectAllowed = 'copy';
                                  setDraggedItemId(item.id);
                                  onSelectInventoryItem?.(item.id);
                                }}
                                onDragEnd={() => {
                                  setDraggedItemId(null);
                                  setDragOver(false);
                                }}
                                onClick={() => onSelectInventoryItem?.(selected ? null : item.id)}
                                className={`px-2.5 py-1.5 transition-colors cursor-grab active:cursor-grabbing select-none ${
                                  selected
                                    ? 'bg-[#f4f6f8] shadow-[inset_2px_0_0_#c5960a]'
                                    : 'bg-white hover:bg-[#fafbfc]'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-h-[26px]">
                                  <ComponentPreviewGlyph category={item.category} color={item.accentColor} />
                                  <span className="text-[11px] font-medium text-[#14171d] truncate flex-1">
                                    {item.name}
                                  </span>
                                  <span
                                    className={`font-mono-tech text-[9px] shrink-0 ${
                                      isUsed ? 'text-[#0e7c86] font-semibold' : 'text-[#b0b7c3]'
                                    }`}
                                  >
                                    {isUsed ? `×${count}` : '+'}
                                  </span>
                                </div>

                                {selected && (
                                  <div className="mt-1.5 pt-1.5 border-t border-[#e5e8ee] space-y-1.5">
                                    <div className="flex items-center justify-between gap-1 font-mono-tech text-[9px] text-[#4e5563]">
                                      <span>{item.sku}</span>
                                      <span className="truncate">{item.spec}</span>
                                    </div>
                                    <p className="text-[10px] text-[#5a6270] leading-snug">
                                      {item.whyNeeded}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onDropItemOnCanvas?.(item.id);
                                      }}
                                      className="w-full py-1 rounded-[3px] text-[10px] font-semibold bg-[#c5960a] text-white hover:bg-[#ab8207] cursor-pointer"
                                    >
                                      Place on Bench
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        ) : (
          inventory.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMaximized(false);
                setInventoryOpen(true);
              }}
              title="Open Component Library"
              className="hidden md:flex w-7 shrink-0 bg-white border-r border-[#d8dce3] hover:bg-[#f7f8fa] flex-col items-center justify-center gap-2 text-[#5a6270] hover:text-[#14171d] cursor-pointer transition-colors"
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span
                className="text-[9.5px] font-mono-tech uppercase tracking-widest"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                Library
              </span>
            </button>
          )
        )}

        {/* Center column: DOMINANT 3D/circuit viewport + ultra-compact collapsible console */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden">
          <div
            className={`relative flex-1 min-h-0 overflow-hidden transition-shadow ${
              dragOver ? 'ring-2 ring-inset ring-[#c5960a]' : ''
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              if (!dragOver) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const itemId = e.dataTransfer.getData('text/plain') || draggedItemId || selectedItemId;
              setDraggedItemId(null);
              if (itemId && onDropItemOnCanvas) {
                onDropItemOnCanvas(itemId, { clientX: e.clientX, clientY: e.clientY });
              }
            }}
          >
            {viewport}

            {dragOver && selectedInvItem && (
              <div className="pointer-events-none absolute inset-0 bg-[#14171d]/8 flex items-center justify-center z-20">
                <div className="bg-white border border-[#14171d] text-[#14171d] rounded-[4px] px-3.5 py-2 flex items-center gap-2.5 shadow-md">
                  <ComponentPreviewGlyph category={selectedInvItem.category} color={selectedInvItem.accentColor} />
                  <div>
                    <div className="text-[11px] font-semibold text-[#14171d]">
                      Drop to place {selectedInvItem.name}
                    </div>
                    <div className="font-mono-tech text-[9.5px] text-[#737b8b]">
                      {selectedInvItem.spec}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Transient action alerts only — zero permanent clutter on canvas */}
            {(pendingPinId || alerts.some((a) => a.severity === 'error')) && (
              <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 lg:right-auto lg:max-w-sm z-10 flex flex-col gap-1">
                {pendingPinId && (
                  <div className="pointer-events-auto bg-white border border-[#0e7c86] text-[#14171d] rounded-[4px] px-2.5 py-1 text-[10.5px] flex items-center justify-between gap-2 shadow-sm">
                    <span>
                      Linking <strong className="font-mono-tech">{pendingPinLabel}</strong> — pick target terminal
                    </span>
                    <button
                      onClick={handleCancelPending}
                      className="text-[#0e7c86] hover:text-[#14171d] text-[10px] font-semibold cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {alerts
                  .filter((a) => a.severity === 'error')
                  .slice(0, 1)
                  .map((a) => (
                    <div
                      key={a.id}
                      className="pointer-events-auto border rounded-[4px] px-2.5 py-1 text-[10px] flex items-start gap-1.5 shadow-sm bg-[#fdf2f2] border-[#e5a3a3] text-[#991b1b]"
                    >
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <span className="font-semibold text-[#14171d]">{a.title}: </span>
                        <span>{a.detail}</span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Expandable bottom console drawer with resize handle */}
          {bottomPanel && bottomOpen && (
            <div
              className="shrink-0 bg-white border-t border-[#d8dce3] overflow-hidden flex flex-col relative"
              style={{ height: consoleHeight }}
            >
              <div
                onPointerDown={(e) => startResize('bottom', e)}
                title="Drag to resize console"
                className="h-1.5 w-full cursor-row-resize hover:bg-[#0e7c86]/25 transition-colors flex items-center justify-center shrink-0"
              >
                <span className="w-8 h-[2px] rounded-full bg-[#cbd5e1]" />
              </div>
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {bottomPanel}
              </div>
            </div>
          )}

          {/* Single ultra-compact 34px bottom bar (key telemetry + concise step + Hint + Console toggle) */}
          <div className="shrink-0 h-[34px] bg-[#fafbfc] border-t border-[#d8dce3] px-3 flex items-center justify-between gap-2 overflow-x-auto cp-scroll">
            {/* Left: top 3 key live metrics */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5 font-mono-tech text-[9.5px] font-semibold whitespace-nowrap pr-2 border-r border-[#d8dce3]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isCompleted ? 'bg-[#1b7f4b]' : alerts.some((a) => a.severity === 'error') ? 'bg-[#c23030]' : 'bg-[#c5960a]'
                  }`}
                />
                <span className={isCompleted ? 'text-[#1b7f4b]' : 'text-[#4e5563]'}>
                  {isCompleted ? 'VERIFIED' : missionStatusText}
                </span>
              </div>

              {telemetry.slice(0, 3).map((t, idx) => {
                const colorClass =
                  t.state === 'fault'
                    ? 'text-[#c23030]'
                    : t.state === 'warning'
                    ? 'text-[#b45309]'
                    : t.state === 'nominal'
                    ? 'text-[#0e7c86]'
                    : 'text-[#14171d]';
                return (
                  <React.Fragment key={t.label}>
                    {idx > 0 && <span className="h-3 w-px bg-[#e0e4ea] hidden sm:inline-block" />}
                    <div className="hidden sm:flex items-baseline gap-1 whitespace-nowrap">
                      <span className="text-[9.5px] text-[#737b8b]">{t.label}</span>
                      <span className={`font-mono-tech text-[10.5px] font-semibold ${colorClass}`}>
                        {t.value}
                        {t.unit ? (
                          <span className="text-[9px] font-normal text-[#737b8b] ml-0.5">{t.unit}</span>
                        ) : null}
                      </span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Right: compact step guidance trigger + Hint modal + Console toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              {mode === 'guided' && guidedStepInfo && (
                <div className="flex items-center gap-1.5 pr-2 border-r border-[#d8dce3]">
                  <span className="font-mono-tech text-[9.5px] font-semibold text-[#737b8b] whitespace-nowrap">
                    {guidedStepInfo.index + 1}/{guidedStepInfo.total}
                  </span>
                  <span className="hidden lg:inline text-[10.5px] font-medium text-[#14171d] whitespace-nowrap">
                    {guidedStepInfo.title}
                  </span>
                  {guidedStepInfo.completed && (
                    <CheckCircle2 className="w-3 h-3 text-[#1b7f4b] shrink-0" />
                  )}
                  {guidedStepInfo.onUndo && (
                    <button
                      onClick={guidedStepInfo.onUndo}
                      title="Undo last action"
                      className="p-0.5 rounded-[3px] text-[#5a6270] hover:text-[#14171d] hover:bg-[#eaedf1] cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3" />
                    </button>
                  )}
                  {guidedStepInfo.onPrev && (
                    <button
                      onClick={guidedStepInfo.onPrev}
                      disabled={guidedStepInfo.index === 0}
                      className="px-1.5 py-[2px] rounded-[3px] text-[10px] font-medium border border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d] disabled:opacity-35 cursor-pointer whitespace-nowrap"
                    >
                      Prev
                    </button>
                  )}
                  {guidedStepInfo.onNext && (
                    <button
                      onClick={guidedStepInfo.onNext}
                      disabled={!guidedStepInfo.completed || guidedStepInfo.index >= guidedStepInfo.total - 1}
                      className="px-2 py-[2px] rounded-[3px] text-[10px] font-semibold bg-[#c5960a] text-white hover:bg-[#ab8207] disabled:bg-[#eaedf1] disabled:text-[#737b8b] disabled:border disabled:border-[#d8dce3] disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      {guidedStepInfo.index >= guidedStepInfo.total - 1 ? 'Done' : 'Next'}
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowHint(true)}
                aria-haspopup="dialog"
                className="px-2 py-[2px] rounded-[3px] text-[10px] font-medium border border-[#d8dce3] bg-white text-[#14171d] hover:border-[#c5960a] hover:bg-[#faf7f0] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
              >
                <Lightbulb className="w-3 h-3 text-[#c5960a]" />
                <span>Hint</span>
              </button>

              {bottomPanel && (
                <button
                  onClick={() => {
                    setMaximized(false);
                    setBottomOpen((v) => !v);
                  }}
                  className={`flex items-center gap-1 px-2 py-[2px] rounded-[3px] text-[10px] font-medium border cursor-pointer whitespace-nowrap transition-colors ${
                    bottomOpen
                      ? 'border-[#14171d] bg-[#14171d] text-white'
                      : 'border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d]'
                  }`}
                >
                  <span>{bottomPanelLabel}</span>
                  {bottomOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right contextual inspector panel (collapsible & resizable) */}
        {inspectorOpen ? (
          <aside
            className={`${
              mobileOpen ? 'fixed inset-y-0 right-0 z-40 flex shadow-xl w-[300px]' : 'hidden'
            } lg:static lg:flex lg:shadow-none flex-col shrink-0 bg-white border-l border-[#d8dce3] min-h-0 relative`}
            style={{ width: mobileOpen ? undefined : rightWidth }}
          >
            {/* Left resize drag handle */}
            <div
              onPointerDown={(e) => startResize('right', e)}
              title="Drag to resize inspector"
              className="hidden lg:block absolute top-0 bottom-0 -left-1 w-2 cursor-col-resize z-10 hover:bg-[#0e7c86]/20 transition-colors"
            />

            <div className="shrink-0 flex items-center justify-between border-b border-[#d8dce3] px-2 bg-[#fafbfc]">
              <div className="flex items-center gap-0.5">
                {(
                  [
                    ['bench', 'Properties'],
                    ...(pins.length > 0 ? [['wiring', `Connections (${wires.length})`]] : []),
                    ['telemetry', 'Specs'],
                  ] as ['bench' | 'wiring' | 'telemetry', string][]
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    onClick={() => setRightTab(tab)}
                    className={`px-2 py-2 text-[10.5px] font-medium border-b-2 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                      safeRightTab === tab
                        ? 'border-[#14171d] text-[#14171d] font-semibold'
                        : 'border-transparent text-[#737b8b] hover:text-[#14171d]'
                    }`}
                  >
                    {tab === 'wiring' && <Cable className="w-3 h-3" />}
                    <span>{label}</span>
                    {tab === 'wiring' && hasWireFault && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#c23030]" title="Wiring fault detected" />
                    )}
                    {tab === 'wiring' && !hasWireFault && needsTargetWire && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#c5960a]" title="Connection pending" />
                    )}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  setInspectorOpen(false);
                }}
                title="Collapse inspector"
                className="p-1 text-[#737b8b] hover:text-[#14171d] hover:bg-[#eaedf1] rounded-[3px] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto cp-scroll px-3 py-2.5 space-y-2">
              {safeRightTab === 'bench' && inspector}

              {safeRightTab === 'wiring' && (
                <TerminalWiringPanel
                  pins={pins}
                  wires={wires}
                  pendingPinId={pendingPinId}
                  targetPins={activeTargetPins}
                  onPinClick={onPinClick}
                  onConnectPins={onConnectPins}
                  onCancelPending={handleCancelPending}
                  onRemoveWire={onRemoveWire}
                  onUndoWire={onUndoWire}
                  onClearWires={onClearWires}
                />
              )}

              {safeRightTab === 'telemetry' && (
                <div className="space-y-3">
                  {/* Validation status */}
                  <div
                    className={`px-2.5 py-2 rounded-[4px] border text-[10.5px] flex items-center justify-between gap-2 ${
                      isCompleted
                        ? 'bg-[#eef6f1] border-[#b7dac5] text-[#1b7f4b]'
                        : 'bg-[#fafbfc] border-[#d8dce3] text-[#4e5563]'
                    }`}
                  >
                    <span className="font-semibold">Mission Status</span>
                    <span className="font-mono-tech font-semibold">
                      {isCompleted ? 'VERIFIED' : missionStatusText}
                    </span>
                  </div>

                  {/* Active alerts / diagnostics */}
                  {alerts.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#737b8b]">
                        Active Diagnostics ({alerts.length})
                      </div>
                      {alerts.map((a) => (
                        <div
                          key={a.id}
                          className={`px-2.5 py-1.5 rounded-[4px] border text-[10px] leading-snug ${
                            a.severity === 'error'
                              ? 'bg-[#fdf2f2] border-[#e7baba] text-[#991b1b]'
                              : a.severity === 'warning'
                              ? 'bg-[#fdf8ee] border-[#e2c278] text-[#8a4107]'
                              : 'bg-[#f7f8fa] border-[#e3e6ec] text-[#4e5563]'
                          }`}
                        >
                          <div className="font-semibold text-[#14171d]">{a.title}</div>
                          <div>{a.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Full live measurements */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#737b8b]">
                      Live Measurements
                    </div>
                    <div className="divide-y divide-[#eaedf1] border border-[#d8dce3] rounded-[4px] bg-white">
                      {telemetry.map((t) => (
                        <div key={t.label} className="flex items-center justify-between px-2.5 py-1.5">
                          <span className="text-[10.5px] text-[#4e5563]">{t.label}</span>
                          <span className="font-mono-tech text-[11px] font-semibold text-[#14171d]">
                            {t.value}
                            {t.unit ? (
                              <span className="text-[9.5px] font-normal text-[#737b8b] ml-0.5">{t.unit}</span>
                            ) : null}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {diagnostics}

                  <div className="border-t border-[#e5e8ee] pt-2.5">
                    <div className="text-[10.5px] font-semibold text-[#14171d] mb-1">
                      Simulation Model
                    </div>
                    <p className="text-[10px] text-[#5a6270] leading-relaxed">{lab.simulationType}</p>
                  </div>
                </div>
              )}
            </div>
          </aside>
        ) : (
          <>
            {/* Mobile overlay drawer when opened from mobile Inspector button */}
            {mobileOpen && (
              <aside className="lg:hidden fixed inset-y-0 right-0 z-40 flex flex-col w-[300px] bg-white border-l border-[#d8dce3] shadow-xl">
                <div className="shrink-0 flex items-center justify-between border-b border-[#d8dce3] px-3 py-2 bg-[#fafbfc]">
                  <span className="text-[11px] font-semibold text-[#14171d]">Inspector</span>
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="p-1 text-[#737b8b] hover:text-[#14171d] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto cp-scroll p-3">
                  {safeRightTab === 'wiring' ? (
                    <TerminalWiringPanel
                      pins={pins}
                      wires={wires}
                      pendingPinId={pendingPinId}
                      targetPins={activeTargetPins}
                      onPinClick={onPinClick}
                      onConnectPins={onConnectPins}
                      onCancelPending={handleCancelPending}
                      onRemoveWire={onRemoveWire}
                      onUndoWire={onUndoWire}
                      onClearWires={onClearWires}
                    />
                  ) : (
                    inspector
                  )}
                </div>
              </aside>
            )}

            {/* Slim desktop collapsed edge rail */}
            <button
              type="button"
              onClick={() => {
                setMaximized(false);
                setInspectorOpen(true);
              }}
              title="Open Properties & Connections"
              className="hidden lg:flex w-7 shrink-0 bg-white border-l border-[#d8dce3] hover:bg-[#f7f8fa] flex-col items-center justify-center gap-2 text-[#5a6270] hover:text-[#14171d] cursor-pointer transition-colors"
            >
              <PanelRight className="w-3.5 h-3.5" />
              <span
                className="text-[9.5px] font-mono-tech uppercase tracking-widest"
                style={{ writingMode: 'vertical-rl' }}
              >
                Inspector
              </span>
              {alerts.some((a) => a.severity === 'error') && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#c23030]" />
              )}
            </button>
          </>
        )}
      </div>

      <HintModal
        open={showHint}
        onClose={() => setShowHint(false)}
        lab={lab}
        activeStationId={activeStationId}
        mode={mode}
        missionTitle={mission.title}
        missionTier={mission.tier}
        missionObjective={mission.objective}
        missionHint={mission.hint}
        stepInfo={guidedStepInfo}
        pins={pins}
        wires={wires}
        activeTargetPins={activeTargetPins}
        needsTargetWire={needsTargetWire}
        targetWireLabel={targetWireLabel}
        telemetry={telemetry}
        alerts={alerts}
        onOpenWiringTab={pins.length > 0 ? openWiringTab : undefined}
      />
    </div>
  );
}

export function TopNavHeader() {
  const activeLab = useLabStore((s) => s.activeLab);
  const setActiveLab = useLabStore((s) => s.setActiveLab);
  const completedMissions = useLabStore((s) => s.completedMissions);
  const muted = useLabStore((s) => s.muted);
  const toggleMuted = useLabStore((s) => s.toggleMuted);
  const resetAllProgress = useLabStore((s) => s.resetAllProgress);
  const hasAnyVerified = Object.values(completedMissions).some(Boolean);

  return (
    <header className="shrink-0 h-10 bg-white text-[#14171d] px-3 flex items-center justify-between gap-3 border-b border-[#d8dce3] z-30">
      <div className="flex items-center gap-2 shrink-0">
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#14171d" />
          <path d="M7 12h3l2-4 2 8 2-4h1" fill="none" stroke="#c5960a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-display text-[10.5px] tracking-[0.08em] whitespace-nowrap shrink-0 text-[#14171d]">
          CAREERPULSE
        </span>
      </div>

      <nav
        aria-label="CareerPulse Virtual Laboratories"
        className="flex items-center h-full gap-0.5 overflow-x-auto cp-scroll min-w-0"
      >
        {LAB_CATALOG.map((lab) => {
          const active = lab.id === activeLab;
          return (
            <button
              key={lab.id}
              onClick={() => setActiveLab(lab.id)}
              className={`h-full px-2.5 border-b-2 text-[11px] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'border-[#c5960a] text-[#14171d] font-semibold'
                  : 'border-transparent text-[#5a6270] hover:text-[#14171d]'
              }`}
            >
              <span className={`font-mono-tech text-[9px] ${active ? 'text-[#c5960a]' : 'text-[#8e97a6]'}`}>
                {lab.number}
              </span>
              <span>{lab.shortTitle}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-1 shrink-0">
        {hasAnyVerified && (
          <button
            onClick={resetAllProgress}
            title="Reset saved lab states"
            className="p-1.5 rounded-[3px] text-[#5a6270] hover:text-[#14171d] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={toggleMuted}
          aria-label={muted ? 'Unmute audio feedback' : 'Mute audio feedback'}
          className="p-1.5 rounded-[3px] text-[#5a6270] hover:text-[#14171d] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
}
