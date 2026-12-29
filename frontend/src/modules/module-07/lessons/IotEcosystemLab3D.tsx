import { useRef, useState } from 'react';
import * as THREE from 'three';
import { Layers, Power, RotateCw } from 'lucide-react';
import { buildComponent3D } from '../../../platform/three/models';
import type { IotLayerId } from '../../../platform/engine/iotSimulationEngine';
import type { ComponentTypeId } from '../../../platform/types/platform';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface IotEcosystemLab3DProps {
  onInteracted: () => void;
}

interface EcosystemNodeDef {
  id: string;
  label: string;
  typeId: ComponentTypeId;
  layer: IotLayerId;
  pos: [number, number, number];
  rotY?: number;
  role: string;
  protocol: string;
}

const LAYER_META: Record<
  IotLayerId,
  { label: string; colorHex: number; accent: string; summary: string }
> = {
  perception: {
    label: 'Perception Layer',
    colorHex: 0x0284c7,
    accent: '#0284C7',
    summary: 'Physical sensors and actuators converting temperature, motion, and switching commands to electrical signals.',
  },
  network: {
    label: 'Network Layer',
    colorHex: 0xc7a42e,
    accent: '#855B14',
    summary: 'Gateways, Wi-Fi routers, and wireless links transporting serialized packets securely between edge and cloud.',
  },
  processing: {
    label: 'Processing Layer',
    colorHex: 0x1d6e48,
    accent: '#1D6E48',
    summary: 'Microcontrollers, edge computers, and cloud servers validating, filtering, and storing telemetry.',
  },
  application: {
    label: 'Application Layer',
    colorHex: 0x141414,
    accent: '#141414',
    summary: 'End-user control actions, dashboards, and smart relay automation responding to processed events.',
  },
};

const NODES: EcosystemNodeDef[] = [
  { id: 'dht', label: 'DHT22 Sensor', typeId: 'dht22_sensor', layer: 'perception', pos: [-2.7, 0.02, -0.9], role: 'Climate Sensing', protocol: '1-Wire Digital' },
  { id: 'pir', label: 'PIR Motion', typeId: 'pir_sensor', layer: 'perception', pos: [-2.7, 0.02, 0.9], role: 'Occupancy Trigger', protocol: '3.3V GPIO' },
  { id: 'esp32', label: 'ESP32 Node', typeId: 'esp32_devkit', layer: 'processing', pos: [-1.15, 0.02, -0.55], role: 'Edge MCU', protocol: 'Wi-Fi / BLE / MQTT' },
  { id: 'uno', label: 'Arduino UNO', typeId: 'arduino_uno', layer: 'processing', pos: [-1.15, 0.02, 0.95], role: 'Local Controller', protocol: 'UART / Serial' },
  { id: 'gw', label: 'IoT Gateway', typeId: 'iot_gateway', layer: 'network', pos: [0.55, 0.02, -0.1], role: 'Protocol Bridge', protocol: 'Ethernet / MQTT' },
  { id: 'router', label: 'Wi-Fi Router', typeId: 'wifi_router', layer: 'network', pos: [1.65, 0.02, 0.85], role: 'LAN / WAN Uplink', protocol: '802.11 / TCP-IP' },
  { id: 'cloud', label: 'Cloud Server', typeId: 'cloud_server', layer: 'processing', pos: [2.75, 0.02, -0.35], role: 'Ingest & Storage', protocol: 'TLS / MQTT / REST' },
  { id: 'relay', label: 'Smart Relay', typeId: 'smart_relay_module', layer: 'application', pos: [0.55, 0.02, 1.35], role: 'Load Actuation', protocol: 'Control Command' },
];

const LINKS: Array<[string, string, IotLayerId]> = [
  ['dht', 'esp32', 'perception'],
  ['pir', 'uno', 'perception'],
  ['esp32', 'gw', 'network'],
  ['uno', 'gw', 'network'],
  ['gw', 'router', 'network'],
  ['router', 'cloud', 'processing'],
  ['gw', 'relay', 'application'],
];

export function IotEcosystemLab3D({ onInteracted }: IotEcosystemLab3DProps) {
  const [activeLayer, setActiveLayer] = useState<'all' | IotLayerId>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('gw');
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NODES.map((n) => [n.id, true]))
  );
  const [showFlow, setShowFlow] = useState(true);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);

  const stateRef = useRef({ activeLayer, enabled, showFlow, selectedNodeId });
  stateRef.current = { activeLayer, enabled, showFlow, selectedNodeId };

  const selectedNode = NODES.find((n) => n.id === selectedNodeId) ?? NODES[0];
  const activeLinks = LINKS.filter(([a, b]) => enabled[a] && enabled[b]);
  const onlineCount = Object.values(enabled).filter(Boolean).length;

  const toggleNode = (id: string) => {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));
    setSelectedNodeId(id);
    onInteracted();
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · 3D Architecture Explorer
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Four-Layer IoT Ecosystem Bench</h4>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={() => {
              setActiveLayer('all');
              onInteracted();
            }}
            className={`border px-2.5 py-1 text-[11px] font-medium ${
              activeLayer === 'all'
                ? 'border-[#141414] bg-[#141414] text-white'
                : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:border-[#141414]'
            }`}
          >
            All Layers
          </button>
          {(Object.keys(LAYER_META) as IotLayerId[]).map((layerId) => (
            <button
              key={layerId}
              onClick={() => {
                setActiveLayer(layerId);
                onInteracted();
              }}
              className={`border px-2.5 py-1 text-[11px] font-medium ${
                activeLayer === layerId
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:border-[#141414]'
              }`}
            >
              {LAYER_META[layerId].label.replace(' Layer', '')}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col overflow-hidden border border-[#DCDCD6] bg-white">
        <LabStage3D
          cameraPos={[0.3, 4.3, 5.4]}
          cameraTarget={[0.0, 0.25, 0.2]}
          className="h-[340px] w-full border-0"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene, maxAniso }) => {
            // Architectural floor zone pads
            const zoneDefs: Array<{ x: number; z: number; w: number; d: number; color: number }> = [
              { x: -2.7, z: 0, w: 1.1, d: 2.8, color: 0xe6f4fa },
              { x: -1.15, z: 0.2, w: 1.25, d: 2.8, color: 0xe9f5ee },
              { x: 1.05, z: 0.45, w: 2.15, d: 2.8, color: 0xfbf5e2 },
              { x: 2.75, z: -0.35, w: 1.1, d: 1.6, color: 0xebebea },
            ];
            zoneDefs.forEach((z) => {
              const pad = new THREE.Mesh(
                new THREE.BoxGeometry(z.w, 0.025, z.d),
                new THREE.MeshStandardMaterial({ color: z.color, roughness: 0.85 })
              );
              pad.position.set(z.x, 0.012, z.z);
              pad.receiveShadow = true;
              scene.add(pad);
            });

            const nodeMeshes = new Map<string, { root: THREE.Group; ring: THREE.Mesh }>();
            const nodePosMap = new Map<string, THREE.Vector3>();

            for (const def of NODES) {
              const built = buildComponent3D(def.typeId, null, maxAniso);
              built.root.position.set(def.pos[0], def.pos[1], def.pos[2]);
              built.root.scale.setScalar(0.66);
              if (def.rotY) built.root.rotation.y = def.rotY;
              scene.add(built.root);

              const ring = new THREE.Mesh(
                new THREE.RingGeometry(0.42, 0.49, 32),
                new THREE.MeshBasicMaterial({
                  color: LAYER_META[def.layer].colorHex,
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.45,
                })
              );
              ring.rotation.x = -Math.PI / 2;
              ring.position.set(def.pos[0], 0.032, def.pos[2]);
              scene.add(ring);

              nodeMeshes.set(def.id, { root: built.root, ring });
              nodePosMap.set(def.id, new THREE.Vector3(def.pos[0], 0.28, def.pos[2]));
            }

            // Curved link tubes + animated packet spheres
            const linkObjs = LINKS.map(([fromId, toId, layer]) => {
              const a = nodePosMap.get(fromId)!;
              const b = nodePosMap.get(toId)!;
              const mid = a.clone().lerp(b, 0.5);
              mid.y = Math.max(a.y, b.y) + 0.48;
              const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
              const tubeMat = new THREE.MeshBasicMaterial({
                color: LAYER_META[layer].colorHex,
                transparent: true,
                opacity: 0.55,
              });
              const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 6, false), tubeMat);
              scene.add(tube);

              const packet = new THREE.Mesh(
                new THREE.SphereGeometry(0.065, 14, 14),
                new THREE.MeshBasicMaterial({ color: LAYER_META[layer].colorHex })
              );
              scene.add(packet);

              return { fromId, toId, layer, curve, tubeMat, packet };
            });

            return {
              update(elapsed) {
                const { activeLayer: al, enabled: en, showFlow: sf, selectedNodeId: selId } = stateRef.current;

                NODES.forEach((def) => {
                  const obj = nodeMeshes.get(def.id);
                  if (!obj) return;
                  const isOn = en[def.id];
                  const isLayerMatch = al === 'all' || al === def.layer;
                  const isSelected = selId === def.id;
                  const mat = obj.ring.material as THREE.MeshBasicMaterial;
                  mat.opacity = !isOn ? 0.08 : isSelected ? 0.95 : isLayerMatch ? 0.55 : 0.14;
                  const scale = isSelected ? 1.08 + Math.sin(elapsed * 4) * 0.04 : 1;
                  obj.ring.scale.set(scale, scale, 1);
                  obj.root.scale.setScalar(isOn ? (isLayerMatch ? 0.68 : 0.56) : 0.52);
                });

                linkObjs.forEach((lnk, idx) => {
                  const linkActive = en[lnk.fromId] && en[lnk.toId];
                  const layerMatch = al === 'all' || al === lnk.layer;
                  lnk.tubeMat.opacity = !linkActive ? 0.08 : layerMatch ? 0.65 : 0.15;
                  lnk.packet.visible = sf && linkActive && layerMatch;
                  if (lnk.packet.visible) {
                    const t = (elapsed * 0.42 + idx * 0.19) % 1;
                    lnk.curve.getPoint(t, lnk.packet.position);
                  }
                });
              },
            };
          }}
        />
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5">
          <div className="flex items-center gap-1.5 text-[10.5px] text-[#5C5C58]">
            <RotateCw className="h-3 w-3 shrink-0" />
            <span>Drag to orbit · Scroll to zoom · Click device buttons below to inspect or toggle power</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowFlow((v) => !v);
              onInteracted();
            }}
            className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#141414] hover:border-[#141414]"
          >
            {showFlow ? 'Pause Packet Flow' : 'Resume Packet Flow'}
          </button>
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-3 py-1.5 text-[12px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Device Matrix */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {NODES.map((node) => {
            const on = enabled[node.id];
            const selected = node.id === selectedNodeId;
            return (
              <div
                key={node.id}
                className={`flex flex-col justify-between border p-2 text-left transition-colors ${
                  selected ? 'border-[#141414] bg-[#F6F6F4]' : 'border-[#DCDCD6] bg-white'
                }`}
              >
                <button
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    onInteracted();
                  }}
                  className="text-left"
                >
                  <div className="font-mono text-[9.5px] uppercase text-[#8E8E88]">{node.layer}</div>
                  <div className="truncate text-[11.5px] font-semibold text-[#141414]">{node.label}</div>
                </button>
                <button
                  onClick={() => toggleNode(node.id)}
                  className={`mt-2 flex items-center justify-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] ${
                    on
                      ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                      : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                  }`}
                >
                  <Power className="h-2.5 w-2.5" />
                  {on ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Selected Node & Telemetry */}
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#5C5C58]">
            <span className="flex items-center gap-1">
              <Layers className="h-3 w-3" /> Node Inspector
            </span>
            <span className="tabular-nums">
              {onlineCount}/{NODES.length} Online
            </span>
          </div>
          <div className="text-[13px] font-semibold text-[#141414]">{selectedNode.label}</div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9.5px] text-[#8E8E88]">Role</div>
              <div className="font-medium text-[#141414]">{selectedNode.role}</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9.5px] text-[#8E8E88]">Protocol</div>
              <div className="font-mono text-[10.5px] text-[#0284C7]">{selectedNode.protocol}</div>
            </div>
          </div>
          <div className="text-[11px] leading-snug text-[#5C5C58]">
            {LAYER_META[selectedNode.layer].summary}
          </div>
          <div className="font-mono text-[10.5px] tabular-nums text-[#5C5C58]">
            Active links: {activeLinks.length}/{LINKS.length}
          </div>
        </div>
      </div>

      <div className="text-[10px] text-[#8E8E88]">
        Local architectural simulation: Toggle devices off to observe real broken telemetry links across Perception, Network, Processing, and Application layers.
      </div>
    </div>
  );
}
