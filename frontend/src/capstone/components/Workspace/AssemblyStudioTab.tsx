import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Cable,
  CheckCircle2,
  Cpu,
  Power,
  Search,
  Wrench,
} from 'lucide-react';
import { CapstoneId, CapstoneProjectState, ComponentItem } from '../../types/studio';

interface ConnectionSpec {
  id: string;
  from: string;
  to: string;
  bus: string;
  signal: string;
  color: string;
}

const CAPSTONE_CONNECTIONS: Record<CapstoneId, ConnectionSpec[]> = {
  warehouse: [
    { id: 'w1', from: 'amr-lidar', to: 'amr-mcu', bus: 'Ethernet / UDP', signal: '360° Scan Cloud', color: '#0284C7' },
    { id: 'w2', from: 'amr-ultra', to: 'amr-mcu', bus: 'GPIO / Echo', signal: 'Proximity Safety Stop', color: '#0284C7' },
    { id: 'w3', from: 'amr-mcu', to: 'amr-motors', bus: 'CAN / PWM', signal: 'Velocity Setpoints', color: '#D97706' },
    { id: 'w4', from: 'amr-mcu', to: 'amr-lift', bus: 'Relay / 24V', signal: 'Lift Actuation', color: '#D97706' },
    { id: 'w5', from: 'amr-chassis', to: 'amr-motors', bus: '24V Power Bus', signal: 'Drive Current', color: '#111111' },
    { id: 'w6', from: 'amr-chassis', to: 'amr-lift', bus: 'Structural Mount', signal: 'Payload Support', color: '#5C5C57' },
  ],
  agriculture: [
    { id: 'a1', from: 'ag-moisture', to: 'ag-esp32', bus: 'ADC Analog', signal: 'VWC Root Moisture', color: '#0284C7' },
    { id: 'a2', from: 'ag-climate', to: 'ag-esp32', bus: 'I2C Bus', signal: 'Temp & Humidity', color: '#0284C7' },
    { id: 'a3', from: 'ag-esp32', to: 'ag-gateway', bus: 'LoRa / MQTT Sim', signal: 'Zone Telemetry Payload', color: '#7C3AED' },
    { id: 'a4', from: 'ag-esp32', to: 'ag-pump', bus: 'Relay / 24V', signal: 'Main Pump Enable', color: '#D97706' },
    { id: 'a5', from: 'ag-esp32', to: 'ag-valves', bus: '12V Latching', signal: 'Zone Valve Control', color: '#D97706' },
    { id: 'a6', from: 'ag-pump', to: 'ag-valves', bus: 'Pressurized Pipe', signal: 'Irrigation Flow', color: '#0369A1' },
  ],
  factory: [
    { id: 'f1', from: 'fac-sensor', to: 'fac-gantry', bus: '24V Digital DI', signal: 'Part Trigger Pulse', color: '#0284C7' },
    { id: 'f2', from: 'fac-gantry', to: 'fac-arm', bus: 'EtherNet/IP Sim', signal: 'PASS / REJECT Signal', color: '#0284C7' },
    { id: 'f3', from: 'fac-conveyor', to: 'fac-sensor', bus: 'Mechanical Track', signal: 'Workpiece Transport', color: '#5C5C57' },
    { id: 'f4', from: 'fac-arm', to: 'fac-twin', bus: 'State Mirror 20Hz', signal: 'Joint Angles & Load', color: '#0E7490' },
    { id: 'f5', from: 'fac-gantry', to: 'fac-twin', bus: 'State Mirror 20Hz', signal: 'QC Score Stream', color: '#0E7490' },
    { id: 'f6', from: 'fac-safety', to: 'fac-arm', bus: 'Safety Interlock', signal: 'E-Stop Hold Chain', color: '#DC2626' },
  ],
};

interface AssemblyStudioTabProps {
  project: CapstoneProjectState;
  onUpdateComponent: (compId: string, patch: Partial<ComponentItem>) => void;
  onInspectIn3D: (sceneObjectName?: string) => void;
  onJumpToCode: () => void;
}

export function AssemblyStudioTab({
  project,
  onUpdateComponent,
  onInspectIn3D,
  onJumpToCode,
}: AssemblyStudioTabProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedId, setSelectedId] = useState<string>(project.components[0]?.id || '');
  const [subView, setSubView] = useState<'assembly' | 'connections'>('assembly');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(project.components.map((c) => c.category)))],
    [project.components]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.components.filter((c) => {
      const catMatch = category === 'All' || c.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.partNumber.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [project.components, category, query]);

  const selected =
    project.components.find((c) => c.id === selectedId) || project.components[0];

  const connections = CAPSTONE_CONNECTIONS[project.id];
  const compMap = useMemo(() => {
    const m = new Map<string, ComponentItem>();
    project.components.forEach((c) => m.set(c.id, c));
    return m;
  }, [project.components]);

  const connectionStatuses = useMemo(
    () =>
      connections.map((conn) => {
        const src = compMap.get(conn.from);
        const dst = compMap.get(conn.to);
        const ok = Boolean(src?.installed && src?.enabled && dst?.installed && dst?.enabled);
        const reason = !src?.installed
          ? `${src?.name || conn.from} is not installed`
          : !src.enabled
          ? `${src.name} is powered off`
          : !dst?.installed
          ? `${dst?.name || conn.to} is not installed`
          : !dst.enabled
          ? `${dst.name} is powered off`
          : 'Verified';
        return { ...conn, src, dst, ok, reason };
      }),
    [connections, compMap]
  );

  const validCount = connectionStatuses.filter((c) => c.ok).length;
  const installedCount = project.components.filter((c) => c.installed).length;
  const enabledCount = project.components.filter((c) => c.installed && c.enabled).length;

  // Deterministic node positions for the interactive connection schematic
  const nodeLayout = useMemo(() => {
    const positions = [
      { x: 115, y: 65 },
      { x: 115, y: 175 },
      { x: 115, y: 285 },
      { x: 365, y: 115 },
      { x: 365, y: 245 },
      { x: 595, y: 175 },
    ];
    const map = new Map<string, { x: number; y: number }>();
    project.components.forEach((c, idx) => {
      map.set(c.id, positions[idx % positions.length]);
    });
    return map;
  }, [project.components]);

  const handlePropertyChange = (comp: ComponentItem, key: string, rawVal: string) => {
    const existing = comp.properties[key];
    let parsed: string | number | boolean = rawVal;
    if (typeof existing === 'number') {
      const n = Number(rawVal);
      if (!Number.isNaN(n)) parsed = n;
    } else if (typeof existing === 'boolean') {
      parsed = rawVal === 'true';
    }
    onUpdateComponent(comp.id, {
      properties: { ...comp.properties, [key]: parsed },
    });
  };

  return (
    <div className="h-full overflow-y-auto p-4 lg:p-5 space-y-4 bg-[#F4F4F1]">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3 border-b border-[#DCDCD7]">
        <div className="space-y-1">
          <p className="text-xs text-[#5C5C57]">Design &amp; Assembly Studio · {project.shortTitle}</p>
          <h1 className="font-display text-2xl font-bold text-[#111111] tracking-tight">
            Hardware Library, Assembly &amp; Bus Validation
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 text-xs text-[#5C5C57] font-mono tabular-nums pr-2">
            <span>Installed {installedCount}/{project.components.length}</span>
            <span>Active {enabledCount}/{project.components.length}</span>
            <span className={validCount === connections.length ? 'text-[#15803D] font-semibold' : 'text-[#B91C1C] font-semibold'}>
              Links {validCount}/{connections.length}
            </span>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#EAEAE6] border border-[#DCDCD7] rounded">
            <button
              type="button"
              onClick={() => setSubView('assembly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer whitespace-nowrap ${
                subView === 'assembly' ? 'bg-[#141413] text-white' : 'text-[#5C5C57] hover:text-[#111111]'
              }`}
            >
              Components
            </button>
            <button
              type="button"
              onClick={() => setSubView('connections')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer whitespace-nowrap ${
                subView === 'connections' ? 'bg-[#141413] text-white' : 'text-[#5C5C57] hover:text-[#111111]'
              }`}
            >
              Wiring &amp; Buses
            </button>
          </div>
        </div>
      </div>

      {subView === 'assembly' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Searchable Library */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-col gap-2">
              <div className="relative w-full">
                <Search className="w-3.5 h-3.5 text-[#7A7A74] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search part name, SKU, or category..."
                  className="w-full h-9 pl-9 pr-3 bg-white border border-[#DCDCD7] rounded text-xs text-[#111111] placeholder:text-[#7A7A74] focus:border-[#141413] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1 p-1 bg-[#EAEAE6] border border-[#DCDCD7] rounded">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-sm cursor-pointer whitespace-nowrap ${
                      category === cat ? 'bg-white text-[#111111]' : 'text-[#5C5C57] hover:text-[#111111]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#DCDCD7] rounded divide-y divide-[#DCDCD7]">
              {filtered.map((c) => {
                const isSelected = c.id === selected?.id;
                const stateLabel = !c.installed ? 'Removed' : !c.enabled ? 'Standby' : 'Active';
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`p-4 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#FAFAF8]' : 'hover:bg-[#FAFAF8]/70'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#7A7A74]">
                        <span>{c.partNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            stateLabel === 'Active'
                              ? 'text-[#15803D] font-semibold'
                              : stateLabel === 'Standby'
                              ? 'text-[#8A6500] font-semibold'
                              : 'text-[#B91C1C] font-semibold'
                          }
                        >
                          {stateLabel}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#111111] truncate">{c.name}</p>
                      <p className="text-xs text-[#5C5C57] line-clamp-1">{c.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateComponent(c.id, {
                            installed: !c.installed,
                            enabled: !c.installed ? true : false,
                            status: !c.installed ? 'nominal' : 'offline',
                          })
                        }
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-sm border cursor-pointer whitespace-nowrap ${
                          c.installed
                            ? 'border-[#DCDCD7] text-[#5C5C57] hover:bg-[#EAEAE6]'
                            : 'border-[#141413] bg-[#141413] text-white'
                        }`}
                      >
                        {c.installed ? 'Remove' : 'Install'}
                      </button>
                      <button
                        type="button"
                        disabled={!c.installed}
                        onClick={() =>
                          onUpdateComponent(c.id, {
                            enabled: !c.enabled,
                            status: !c.enabled ? 'nominal' : 'offline',
                          })
                        }
                        className={`p-1.5 rounded-sm border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          c.enabled
                            ? 'border-[#F2B705] bg-[#F2B705]/20 text-[#111111]'
                            : 'border-[#DCDCD7] text-[#7A7A74]'
                        }`}
                        title={c.enabled ? 'Power off module' : 'Power on module'}
                        aria-label={c.enabled ? 'Power off module' : 'Power on module'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="p-8 text-center text-xs text-[#5C5C57]">
                  No hardware modules match "{query}".
                </div>
              )}
            </div>
          </div>

          {/* Right: Selected Component Properties Inspector */}
          <div className="lg:col-span-5">
            {selected && (
              <div className="bg-white border border-[#DCDCD7] rounded p-6 space-y-5 sticky top-4">
                <div className="space-y-1.5 pb-4 border-b border-[#DCDCD7]">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#7A7A74]">
                    <span>{selected.partNumber}</span>
                    <span>{selected.category}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#111111]">
                    {selected.name}
                  </h2>
                  <p className="text-xs text-[#5C5C57] leading-relaxed">
                    {selected.description}
                  </p>
                </div>

                {/* Configurable Engineering Properties */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-[#7A7A74]" />
                    Technical Parameters
                  </p>
                  <div className="divide-y divide-[#EAEAE6] border border-[#DCDCD7] rounded overflow-hidden">
                    {Object.entries(selected.properties).map(([key, val]) => (
                      <div key={key} className="px-3 py-2 flex items-center justify-between gap-2 text-xs min-w-0">
                        <span className="font-mono text-[#5C5C57] truncate min-w-0">{key}</span>
                        {typeof val === 'boolean' ? (
                          <select
                            value={String(val)}
                            onChange={(e) => handlePropertyChange(selected, key, e.target.value)}
                            className="shrink-0 px-2 py-1 border border-[#DCDCD7] rounded-sm bg-[#FAFAF8] font-mono text-[11px] text-[#111111]"
                          >
                            <option value="true">true</option>
                            <option value="false">false</option>
                          </select>
                        ) : (
                          <input
                            type={typeof val === 'number' ? 'number' : 'text'}
                            value={String(val)}
                            onChange={(e) => handlePropertyChange(selected, key, e.target.value)}
                            className="w-24 shrink-0 px-2 py-1 border border-[#DCDCD7] rounded-sm bg-[#FAFAF8] font-mono text-[11px] text-right text-[#111111] tabular-nums"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Associated Buses */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                    <Cable className="w-3.5 h-3.5 text-[#7A7A74]" />
                    Connected Interfaces
                  </p>
                  <div className="space-y-1.5">
                    {connectionStatuses
                      .filter((conn) => conn.from === selected.id || conn.to === selected.id)
                      .map((conn) => (
                        <div
                          key={conn.id}
                          className="flex items-center justify-between text-[11px] py-1.5 px-2.5 bg-[#FAFAF8] border border-[#DCDCD7] rounded-sm"
                        >
                          <span className="text-[#111111] truncate">
                            {conn.from === selected.id ? `→ ${conn.dst?.name}` : `← ${conn.src?.name}`}
                          </span>
                          <span className={`font-mono shrink-0 ml-2 ${conn.ok ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                            {conn.bus}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectIn3D(selected.sceneObjectName)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#141413] text-white text-xs font-semibold rounded-sm hover:bg-[#262624] cursor-pointer whitespace-nowrap"
                  >
                    Focus in 3D
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#F2B705]" />
                  </button>
                  <button
                    type="button"
                    onClick={onJumpToCode}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#DCDCD7] bg-white text-[#111111] text-xs font-medium rounded-sm hover:bg-[#FAFAF8] cursor-pointer whitespace-nowrap"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Code Driver
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Interactive Wiring & Bus Validation Schematic */
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-[#DCDCD7] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[#DCDCD7] bg-[#FAFAF8] flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111111]">
                System Power, Control &amp; Telemetry Bus Schematic
              </span>
              <span className="font-mono text-[#5C5C57] tabular-nums">
                {validCount}/{connections.length} Connections Valid
              </span>
            </div>
            <div className="p-4 cad-grid-bg overflow-x-auto">
              <svg viewBox="0 0 710 350" className="w-full min-w-[580px] h-[340px]" role="img" aria-label="Interactive component wiring diagram">
                {connectionStatuses.map((conn) => {
                  const p1 = nodeLayout.get(conn.from);
                  const p2 = nodeLayout.get(conn.to);
                  if (!p1 || !p2) return null;
                  const midX = (p1.x + p2.x) / 2;
                  const midY = (p1.y + p2.y) / 2;
                  return (
                    <g key={conn.id}>
                      <path
                        d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`}
                        fill="none"
                        stroke={conn.ok ? conn.color : '#DC2626'}
                        strokeWidth={conn.ok ? 2.2 : 2}
                        strokeDasharray={conn.ok ? undefined : '6 4'}
                      />
                      <rect
                        x={midX - 46}
                        y={midY - 9}
                        width={92}
                        height={18}
                        rx={2}
                        fill="#FFFFFF"
                        stroke={conn.ok ? '#DCDCD7' : '#DC2626'}
                        strokeWidth={1}
                      />
                      <text
                        x={midX}
                        y={midY + 3.5}
                        textAnchor="middle"
                        fill={conn.ok ? '#111111' : '#B91C1C'}
                        fontSize={9}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {conn.bus.slice(0, 14)}
                      </text>
                    </g>
                  );
                })}

                {project.components.map((c) => {
                  const pos = nodeLayout.get(c.id);
                  if (!pos) return null;
                  const active = c.installed && c.enabled;
                  const isSel = c.id === selected?.id;
                  return (
                    <g
                      key={c.id}
                      transform={`translate(${pos.x - 86}, ${pos.y - 28})`}
                      onClick={() => setSelectedId(c.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        width={172}
                        height={56}
                        rx={3}
                        fill={isSel ? '#141413' : active ? '#FFFFFF' : '#F4F4F1'}
                        stroke={isSel ? '#F2B705' : active ? '#111111' : '#DC2626'}
                        strokeWidth={isSel ? 2 : 1.2}
                      />
                      <text
                        x={12}
                        y={20}
                        fill={isSel ? '#F2B705' : '#7A7A74'}
                        fontSize={9}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {c.partNumber} · {active ? 'ON' : c.installed ? 'OFF' : 'MISSING'}
                      </text>
                      <text
                        x={12}
                        y={38}
                        fill={isSel ? '#FFFFFF' : '#111111'}
                        fontSize={11}
                        fontWeight={600}
                        fontFamily="DM Sans, sans-serif"
                      >
                        {c.name.slice(0, 22)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Right: Validation Audit Table */}
          <div className="lg:col-span-4 bg-white border border-[#DCDCD7] rounded flex flex-col">
            <div className="px-4 py-3 border-b border-[#DCDCD7] bg-[#FAFAF8] text-xs font-semibold text-[#111111]">
              Live Connection Validation
            </div>
            <div className="divide-y divide-[#DCDCD7] flex-1">
              {connectionStatuses.map((conn) => (
                <div key={conn.id} className="p-3.5 space-y-1">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className="font-medium text-[#111111]">
                      {conn.signal}
                    </span>
                    {conn.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[#7A7A74]">{conn.bus}</p>
                  <p className={`text-[11px] ${conn.ok ? 'text-[#5C5C57]' : 'text-[#B91C1C]'}`}>
                    {conn.ok ? `${conn.src?.partNumber} → ${conn.dst?.partNumber}` : `Fault: ${conn.reason}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
