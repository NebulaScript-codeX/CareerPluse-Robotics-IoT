import { MODULE_NODE_LAYOUTS } from '../scene/mapLayout';
import type { MergedModuleState } from '../types/course';

interface MinimapProps {
  modules: MergedModuleState[];
  selectedModuleId: number | null;
  cameraNormTarget: { x: number; z: number };
  onSelectModule: (moduleId: number) => void;
}

export function Minimap({
  modules,
  selectedModuleId,
  cameraNormTarget,
  onSelectModule,
}: MinimapProps) {
  const width = 188;
  const height = 98;
  const padX = 16;
  const padY = 16;

  // Map world coordinates cleanly into SVG box
  const minX = -17;
  const maxX = 17.5;
  const minZ = -10.5;
  const maxZ = 12;

  const toSvg = (x: number, z: number) => ({
    sx: padX + ((x - minX) / (maxX - minX)) * (width - padX * 2),
    sy: padY + ((z - minZ) / (maxZ - minZ)) * (height - padY * 2),
  });

  const points = MODULE_NODE_LAYOUTS.map((layout) => {
    const mod = modules.find((m) => m.id === layout.moduleId);
    const { sx, sy } = toSvg(layout.position.x, layout.position.z);
    return {
      moduleId: layout.moduleId,
      sx,
      sy,
      status: mod?.status ?? 'locked',
      isCapstone: layout.isCapstone,
    };
  });

  const pathD = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`)
    .join(' ');

  const camX = padX + cameraNormTarget.x * (width - padX * 2);
  const camY = padY + cameraNormTarget.z * (height - padY * 2);

  return (
    <div
      className="pointer-events-auto rounded-2xl border border-slate-200/90 bg-white/95 p-3 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)]"
      aria-label="Course map overview minimap"
    >
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[12px] font-bold text-slate-900">Map Overview</span>
        <span className="text-[10.5px] font-medium text-slate-500 tabular-nums">18 Nodes</span>
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block rounded-xl bg-slate-50/90 border border-slate-100"
      >
        {/* Subtle grid */}
        <line x1={width / 3} y1={0} x2={width / 3} y2={height} stroke="#e2e8f0" strokeWidth="1" />
        <line x1={(width * 2) / 3} y1={0} x2={(width * 2) / 3} y2={height} stroke="#e2e8f0" strokeWidth="1" />
        <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke="#e2e8f0" strokeWidth="1" />

        {/* Winding pathway */}
        <path
          d={pathD}
          fill="none"
          stroke="#93c5fd"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Camera viewport indicator */}
        <rect
          x={Math.max(4, Math.min(width - 42, camX - 19))}
          y={Math.max(4, Math.min(height - 26, camY - 11))}
          width={38}
          height={22}
          rx={5}
          fill="rgba(14, 165, 233, 0.08)"
          stroke="rgba(14, 165, 233, 0.55)"
          strokeWidth="1"
          strokeDasharray="3 2"
        />

        {/* Checkpoint dots */}
        {points.map((p) => {
          const isSelected = p.moduleId === selectedModuleId;
          let fill = '#cbd5e1';
          let stroke = '#94a3b8';
          let r = p.isCapstone ? 4.4 : 3.4;

          if (p.status === 'completed') {
            fill = '#10b981';
            stroke = '#047857';
          } else if (p.status === 'current') {
            fill = '#0ea5e9';
            stroke = '#0369a1';
            r = 5.2;
          } else if (p.status === 'unlocked') {
            fill = '#3b82f6';
            stroke = '#1d4ed8';
          } else if (p.isCapstone) {
            fill = '#f59e0b';
            stroke = '#b45309';
          }

          return (
            <g
              key={p.moduleId}
              className="cursor-pointer"
              onClick={() => onSelectModule(p.moduleId)}
            >
              {isSelected && (
                <circle
                  cx={p.sx}
                  cy={p.sy}
                  r={r + 3.2}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="1.5"
                />
              )}
              <circle cx={p.sx} cy={p.sy} r={r} fill={fill} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
