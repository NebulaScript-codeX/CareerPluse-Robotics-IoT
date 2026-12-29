import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { computeZigbeeRoute, type ZigbeeNode } from '../../../platform/engine/iotSimulationEngine';

interface ZigbeeMeshLabProps {
  onInteracted: () => void;
}

const INITIAL_NODES: ZigbeeNode[] = [
  { id: 'coord', label: 'Coordinator', role: 'coordinator', online: true, neighbors: ['r1', 'r2'], x: 75, y: 120 },
  { id: 'r1', label: 'Router A', role: 'router', online: true, neighbors: ['coord', 'r3', 'r2'], x: 205, y: 55 },
  { id: 'r2', label: 'Router B', role: 'router', online: true, neighbors: ['coord', 'r1', 'r3'], x: 205, y: 185 },
  { id: 'r3', label: 'Router C', role: 'router', online: true, neighbors: ['r1', 'r2', 'ed1'], x: 345, y: 120 },
  { id: 'ed1', label: 'Temp End Node', role: 'end_device', online: true, neighbors: ['r3'], x: 465, y: 120 },
];

export function ZigbeeMeshLab({ onInteracted }: ZigbeeMeshLabProps) {
  const [nodes, setNodes] = useState<ZigbeeNode[]>(INITIAL_NODES);
  const route = computeZigbeeRoute(nodes, 'ed1');

  const isEdgeOnRoute = (a: string, b: string) => {
    for (let i = 0; i < route.path.length - 1; i++) {
      const p = route.path[i];
      const q = route.path[i + 1];
      if ((p === a && q === b) || (p === b && q === a)) return true;
    }
    return false;
  };

  const toggleRouter = (id: string) => {
    onInteracted();
    setNodes((prev) =>
      prev.map((n) => (n.id === id && n.role === 'router' ? { ...n, online: !n.online } : n))
    );
  };

  const edgePairs: Array<[ZigbeeNode, ZigbeeNode]> = [];
  const seen = new Set<string>();
  nodes.forEach((n) => {
    n.neighbors.forEach((nbId) => {
      const key = [n.id, nbId].sort().join('::');
      if (seen.has(key)) return;
      seen.add(key);
      const nb = nodes.find((x) => x.id === nbId);
      if (nb) edgePairs.push([n, nb]);
    });
  });

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 08 · IEEE 802.15.4 Self-Healing BFS Mesh
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Zigbee Mesh Failover &amp; Routing Lab</h4>
        </div>
        <button
          onClick={() => {
            setNodes(INITIAL_NODES);
            onInteracted();
          }}
          className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[11px] font-medium text-[#5C5C58] hover:text-[#141414]"
        >
          <RefreshCw className="h-3 w-3" /> Heal All Routers
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <div className="lg:col-span-3 border border-[#DCDCD6] bg-[#FAFAF8] p-2">
          <svg viewBox="0 0 540 240" className="h-[230px] w-full">
            {edgePairs.map(([a, b]) => {
              const bothUp = a.online && b.online;
              const active = bothUp && isEdgeOnRoute(a.id, b.id);
              return (
                <line
                  key={`${a.id}-${b.id}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={!bothUp ? '#E5E5DF' : active ? '#0284C7' : '#C8C8C0'}
                  strokeWidth={active ? 3.5 : 1.5}
                  strokeDasharray={!bothUp ? '4 4' : undefined}
                />
              );
            })}
            {nodes.map((n) => {
              const onRoute = route.path.includes(n.id);
              const fill = !n.online
                ? '#FEF3F2'
                : n.role === 'coordinator'
                  ? '#141414'
                  : n.role === 'router'
                    ? onRoute ? '#E0F2FE' : '#FFFFFF'
                    : '#FBF7EB';
              const stroke = !n.online ? '#B42318' : onRoute ? '#0284C7' : '#8E8E88';
              const textFill = n.role === 'coordinator' && n.online ? '#FFFFFF' : !n.online ? '#B42318' : '#141414';
              return (
                <g
                  key={n.id}
                  onClick={() => toggleRouter(n.id)}
                  className={n.role === 'router' ? 'cursor-pointer' : ''}
                >
                  <rect
                    x={n.x - 46}
                    y={n.y - 22}
                    width="92"
                    height="44"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={onRoute ? 2.5 : 1.5}
                  />
                  <text x={n.x} y={n.y - 3} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={textFill}>
                    {n.label}
                  </text>
                  <text x={n.x} y={n.y + 12} textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill={n.role === 'coordinator' ? '#D4D4CE' : '#5C5C58'}>
                    {!n.online ? 'OFFLINE' : n.role.replace('_', ' ')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-2 flex flex-col justify-between gap-2.5 border border-[#DCDCD6] bg-[#FAFAF8] p-3">
          <div className="space-y-2">
            <div className="font-mono text-[10px] uppercase text-[#5C5C58]">Active Route Status</div>
            <div className={`border p-2.5 font-mono text-[11.5px] ${route.reachable ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'}`}>
              {route.reachable ? (
                <>
                  <div className="font-bold">REACHABLE ({route.hops} hops)</div>
                  <div className="mt-1 text-[10.5px]">{route.path.join(' → ')}</div>
                </>
              ) : (
                <>
                  <div className="font-bold">ISOLATED / UNREACHABLE</div>
                  <div className="mt-1 text-[10.5px]">No online router path to Coordinator.</div>
                </>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#141414]">Click a router to toggle power:</div>
              {nodes
                .filter((n) => n.role === 'router')
                .map((r) => (
                  <button
                    key={r.id}
                    onClick={() => toggleRouter(r.id)}
                    className={`flex w-full items-center justify-between border px-2.5 py-1.5 text-[11px] font-medium ${
                      r.online ? 'border-[#DCDCD6] bg-white text-[#141414]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                    }`}
                  >
                    <span>{r.label}</span>
                    <span className="font-mono text-[10px]">{r.online ? 'ONLINE' : 'OFFLINE'}</span>
                  </button>
                ))}
            </div>
          </div>
          <div className="text-[10px] text-[#8E8E88]">
            Try disabling Router A (reroutes via B), then disable Router B too (isolates the end node). End devices never forward packets.
          </div>
        </div>
      </div>
    </div>
  );
}
