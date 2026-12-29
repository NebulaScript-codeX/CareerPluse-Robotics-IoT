import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Link2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { soundEngine } from '../../engine/audio';
import { EngineeringExplorer3D, type LiveStudioParams } from '../../three/EngineeringExplorer3D';
import type {
  ScratchRevealSpec,
  Studio3DModelId,
  StudioBeforeAfterVisual,
  StudioConnectNode,
  StudioDragItem,
  StudioDropZone,
  StudioFlipCardItem,
  StudioScratchKind,
  StudioTimelineStep,
} from '../../types/lessonActivities';

/* ==================== 1. Studio 3D Explorer Activity ==================== */

export function StudioExplore3DActivity({
  title,
  prompt,
  modelId,
  modelTitle,
  allowExplode = true,
  allowLayerToggle = true,
  liveControls = 'none',
  focusPartId,
  missionHint,
  onInteracted,
}: {
  title: string;
  prompt: string;
  modelId: Studio3DModelId;
  modelTitle: string;
  allowExplode?: boolean;
  allowLayerToggle?: boolean;
  liveControls?: 'smart_room' | 'industrial_cell' | 'secure_gateway' | 'amr_drive' | 'none';
  focusPartId?: string;
  missionHint: string;
  onInteracted: () => void;
}) {
  const [live, setLive] = useState<LiveStudioParams>({
    brightness: 70,
    fanOn: true,
    personX: 0.6,
    motorRpm: 1100,
    conveyorOn: true,
    robotSteer: 0,
    lidarRpm: 180,
  });

  const updateLive = (patch: Partial<LiveStudioParams>) => {
    setLive((prev) => ({ ...prev, ...patch }));
    onInteracted();
  };

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Interactive 3D Assembly
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[68ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <div className="border border-[#DCDCD6] bg-white px-3 py-1.5 text-[11.5px] text-[#3F3F3B]">
          Goal: {missionHint}
        </div>
      </div>

      {/* Live Model Controls (domain-specific) */}
      {liveControls === 'smart_room' && (
        <div className="flex flex-wrap items-center gap-5 border border-[#DCDCD6] bg-white px-4 py-3 text-[12px]">
          <label className="flex items-center gap-2.5">
            <span className="font-medium text-[#141414]">Bulb Dimming</span>
            <input
              type="range"
              min={0}
              max={100}
              value={live.brightness ?? 70}
              onChange={(e) => updateLive({ brightness: Number(e.target.value) })}
              className="w-24 accent-[#141414]"
            />
            <span className="w-10 font-mono tabular-nums text-[#5C5C58]">{live.brightness ?? 70}%</span>
          </label>
          <label className="flex items-center gap-2.5">
            <span className="font-medium text-[#141414]">Occupant Position</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.05}
              value={live.personX ?? 0.6}
              onChange={(e) => updateLive({ personX: Number(e.target.value) })}
              className="w-24 accent-[#141414]"
            />
            <span className="font-mono text-[11px] text-[#5C5C58]">
              {(live.personX ?? 0.6) < 0.12 ? 'IN PIR ZONE' : 'OUTSIDE'}
            </span>
          </label>
          <button
            type="button"
            onClick={() => updateLive({ fanOn: !(live.fanOn ?? true) })}
            className={`border px-3 py-1 text-[11.5px] font-medium ${
              live.fanOn ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#141414]'
            }`}
          >
            Ceiling Fan: {live.fanOn ? 'ON' : 'OFF'}
          </button>
        </div>
      )}

      {liveControls === 'industrial_cell' && (
        <div className="flex flex-wrap items-center gap-5 border border-[#DCDCD6] bg-white px-4 py-3 text-[12px]">
          <label className="flex items-center gap-2.5">
            <span className="font-medium text-[#141414]">Drive Motor Speed</span>
            <input
              type="range"
              min={0}
              max={1800}
              step={50}
              value={live.motorRpm ?? 1100}
              onChange={(e) => updateLive({ motorRpm: Number(e.target.value) })}
              className="w-28 accent-[#141414]"
            />
            <span className="w-16 font-mono tabular-nums text-[#5C5C58]">{live.motorRpm ?? 1100} RPM</span>
          </label>
          <button
            type="button"
            onClick={() => updateLive({ conveyorOn: !(live.conveyorOn ?? true) })}
            className={`border px-3 py-1 text-[11.5px] font-medium ${
              live.conveyorOn ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#141414]'
            }`}
          >
            Conveyor Belt: {live.conveyorOn ? 'RUNNING' : 'STOPPED'}
          </button>
        </div>
      )}

      {liveControls === 'amr_drive' && (
        <div className="flex flex-wrap items-center gap-5 border border-[#DCDCD6] bg-white px-4 py-3 text-[12px]">
          <label className="flex items-center gap-2.5">
            <span className="font-medium text-[#141414]">Differential Steer</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.1}
              value={live.robotSteer ?? 0}
              onChange={(e) => updateLive({ robotSteer: Number(e.target.value) })}
              className="w-28 accent-[#141414]"
            />
            <span className="w-16 font-mono tabular-nums text-[#5C5C58]">
              {(live.robotSteer ?? 0) === 0 ? 'STRAIGHT' : (live.robotSteer ?? 0) > 0 ? 'RIGHT' : 'LEFT'}
            </span>
          </label>
          <label className="flex items-center gap-2.5">
            <span className="font-medium text-[#141414]">LiDAR Sweep</span>
            <input
              type="range"
              min={0}
              max={360}
              step={20}
              value={live.lidarRpm ?? 180}
              onChange={(e) => updateLive({ lidarRpm: Number(e.target.value) })}
              className="w-24 accent-[#141414]"
            />
            <span className="w-16 font-mono tabular-nums text-[#5C5C58]">{live.lidarRpm ?? 180} RPM</span>
          </label>
        </div>
      )}

      <EngineeringExplorer3D
        modelId={modelId}
        modelTitle={modelTitle}
        allowExplode={allowExplode}
        allowLayerToggle={allowLayerToggle}
        liveParams={live}
        initialFocusPartId={focusPartId}
        heightClass="h-[390px]"
        onInteracted={onInteracted}
      />
    </div>
  );
}

/* ==================== 2. Studio Scratch-to-Reveal (12 Schematics) ==================== */

function StudioSchematicSvg({ kind }: { kind: StudioScratchKind }) {
  switch (kind) {
    case 'iot_layers':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          {[
            { x: 24, label: 'DEVICE LAYER', sub: 'Sensors · MCU · RF', fill: '#F7F2DF' },
            { x: 176, label: 'GATEWAY LAYER', sub: 'Buffer · Validate · TLS', fill: '#EFF6FF' },
            { x: 328, label: 'CLOUD LAYER', sub: 'REST · MQTT · TSDB', fill: '#EFFAF4' },
            { x: 480, label: 'APP LAYER', sub: 'Dashboards · Alerts', fill: '#FAFAF8' },
          ].map((b, i) => (
            <g key={b.label}>
              <rect x={b.x} y={48} width={132} height={104} fill={b.fill} stroke="#141414" strokeWidth="1.8" />
              <text x={b.x + 66} y={94} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">{b.label}</text>
              <text x={b.x + 66} y={116} textAnchor="middle" fontSize="9.5" fill="#5C5C58">{b.sub}</text>
              {i < 3 && (
                <g>
                  <line x1={b.x + 132} y1={100} x2={b.x + 152} y2={100} stroke="#141414" strokeWidth="2" />
                  <polygon points={`${b.x + 146},94 ${b.x + 154},100 ${b.x + 146},106`} fill="#C7A42E" />
                </g>
              )}
            </g>
          ))}
        </svg>
      );
    case 'db_btree_schema':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <rect x="210" y="18" width="220" height="36" fill="#141414" />
          <text x="320" y="40" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#E7CE68">TAG INDEX: device_id + ts</text>
          {[60, 235, 410].map((x, i) => (
            <g key={x}>
              <line x1={320} y1={54} x2={x + 85} y2={88} stroke="#5C5C58" strokeWidth="1.6" />
              <rect x={x} y={88} width={170} height={82} fill="#FFFFFF" stroke="#141414" strokeWidth="1.6" />
              <text x={x + 85} y={108} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">CHUNK 0{i + 1} · {['00–06h', '06–12h', '12–18h'][i]}</text>
              <text x={x + 12} y={128} fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">node_01 | 24.6°C | 54%</text>
              <text x={x + 12} y={144} fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">node_02 | 25.1°C | 52%</text>
              <text x={x + 12} y={160} fontSize="9" fontFamily="IBM Plex Mono" fill="#1D6E48">TTL: 90d compressed</text>
            </g>
          ))}
        </svg>
      );
    case 'smart_bulb_driver':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          {[
            { x: 26, w: 120, t: 'AC 230V', s: 'Bridge Rectifier', f: '#FEF2F2' },
            { x: 180, w: 130, t: 'PWM BUCK', s: 'Constant Current', f: '#F7F2DF' },
            { x: 344, w: 120, t: 'LED ARRAY', s: '2700–6500 K', f: '#EFFAF4' },
            { x: 498, w: 116, t: 'ESP32 RF', s: 'Wi-Fi / Matter', f: '#EFF6FF' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y={55} width={b.w} height={90} fill={b.f} stroke="#141414" strokeWidth="1.6" />
              <text x={b.x + b.w / 2} y={96} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">{b.t}</text>
              <text x={b.x + b.w / 2} y={116} textAnchor="middle" fontSize="9.5" fill="#5C5C58">{b.s}</text>
              {i < 3 && <line x1={b.x + b.w} y1={100} x2={b.x + b.w + 34} y2={100} stroke="#141414" strokeWidth="2" />}
            </g>
          ))}
          <text x="320" y="176" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">ISOLATED HEAT-SINK BARRIER SEPARATES 230V MAINS FROM 3.3V RADIO</text>
        </svg>
      );
    case 'pir_fresnel_optics':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <path d="M120,40 Q210,100 120,160" fill="#F7F2DF" stroke="#C7A42E" strokeWidth="3" />
          <text x="108" y="102" textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono" fill="#141414">FRESNEL</text>
          <text x="108" y="116" textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono" fill="#5C5C58">FACETS</text>
          <line x1="125" y1="62" x2="290" y2="96" stroke="#D97706" strokeDasharray="4 4" strokeWidth="1.6" />
          <line x1="125" y1="138" x2="290" y2="104" stroke="#D97706" strokeDasharray="4 4" strokeWidth="1.6" />
          <rect x="290" y="72" width="110" height="56" fill="#141414" />
          <text x="345" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono" fill="#E7CE68">DUAL PYRO</text>
          <text x="345" y="112" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#D4D4CE">ΔIR DIFFERENCE</text>
          <line x1="400" y1="100" x2="455" y2="100" stroke="#141414" strokeWidth="2" />
          <rect x="455" y="66" width="150" height="68" fill="#EFFAF4" stroke="#141414" strokeWidth="1.6" />
          <text x="530" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">BISS0001 IC</text>
          <text x="530" y="114" textAnchor="middle" fontSize="9" fill="#5C5C58">Hold Timer + HIGH Out</text>
        </svg>
      );
    case 'plc_io_isolation':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <rect x="30" y="45" width="160" height="110" fill="#EFF6FF" stroke="#141414" strokeWidth="1.6" />
          <text x="110" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#1D4ED8">24V FIELD SIDE</text>
          <text x="110" y="112" textAnchor="middle" fontSize="9.5" fill="#5C5C58">Sensors · E-Stop · Noise</text>
          <rect x="240" y="34" width="160" height="132" fill="#F7F2DF" stroke="#C7A42E" strokeWidth="2.4" strokeDasharray="6 4" />
          <text x="320" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">OPTOCOUPLER</text>
          <text x="320" y="106" textAnchor="middle" fontSize="9.5" fill="#5C5C58">Light Barrier · 2.5 kV</text>
          <text x="320" y="124" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono" fill="#9A7A17">ZERO COPPER PATH</text>
          <rect x="450" y="45" width="160" height="110" fill="#EFFAF4" stroke="#141414" strokeWidth="1.6" />
          <text x="530" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#1D6E48">3.3V PLC CPU</text>
          <text x="530" y="112" textAnchor="middle" fontSize="9.5" fill="#5C5C58">Protected Scan Logic</text>
          <line x1="190" y1="100" x2="240" y2="100" stroke="#141414" strokeWidth="2" />
          <line x1="400" y1="100" x2="450" y2="100" stroke="#141414" strokeWidth="2" />
        </svg>
      );
    case 'bearing_cross_section':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <circle cx="190" cy="100" r="70" fill="#E2E8F0" stroke="#141414" strokeWidth="2" />
          <circle cx="190" cy="100" r="48" fill="#FFFFFF" stroke="#141414" strokeWidth="1.6" />
          <circle cx="190" cy="100" r="24" fill="#64748B" stroke="#141414" strokeWidth="1.8" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return <circle key={deg} cx={190 + Math.cos(rad) * 36} cy={100 + Math.sin(rad) * 36} r="7" fill={deg === 90 ? '#DC2626' : '#CBD5E1'} stroke="#141414" strokeWidth="1.2" />;
          })}
          <rect x="310" y="42" width="290" height="116" fill="#FFFFFF" stroke="#141414" strokeWidth="1.5" />
          <text x="330" y="68" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#B42318">SPALLED BALL / RACE FAULT</text>
          <text x="330" y="92" fontSize="10" fill="#3F3F3B">1. Impact spike every revolution</text>
          <text x="330" y="112" fontSize="10" fill="#3F3F3B">2. RMS vibration climbs &gt; 4.5 mm/s</text>
          <text x="330" y="132" fontSize="10" fill="#3F3F3B">3. Thermal rise trails days later</text>
        </svg>
      );
    case 'secure_boot_chain':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          {[
            { x: 24, t: 'ROM BOOT', s: 'Immutable Root', f: '#141414', tc: '#E7CE68' },
            { x: 180, t: 'BOOTLOADER', s: 'Verify ECDSA Sig', f: '#EFFAF4', tc: '#141414' },
            { x: 336, t: 'APP IMAGE', s: 'SHA-256 Match', f: '#EFF6FF', tc: '#141414' },
            { x: 492, t: 'CLOUD mTLS', s: 'ATECC608 Key', f: '#F7F2DF', tc: '#141414' },
          ].map((b, i) => (
            <g key={b.t}>
              <rect x={b.x} y={54} width={126} height={92} fill={b.f} stroke="#141414" strokeWidth="1.8" />
              <text x={b.x + 63} y={96} textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono" fill={b.tc}>{b.t}</text>
              <text x={b.x + 63} y={116} textAnchor="middle" fontSize="9.5" fill={i === 0 ? '#D4D4CE' : '#5C5C58'}>{b.s}</text>
              {i < 3 && <line x1={b.x + 126} y1={100} x2={b.x + 156} y2={100} stroke="#1D6E48" strokeWidth="2.4" />}
            </g>
          ))}
        </svg>
      );
    case 'firmware_ab_flash':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <rect x="34" y="42" width="160" height="114" fill="#EFFAF4" stroke="#1D6E48" strokeWidth="2" />
          <text x="114" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono" fill="#1D6E48">SLOT A (ACTIVE)</text>
          <text x="114" y="106" textAnchor="middle" fontSize="10" fill="#3F3F3B">Known-Good v1.4</text>
          <text x="114" y="128" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#1D6E48">UNTOUCHED</text>

          <rect x="240" y="42" width="160" height="114" fill="#F7F2DF" stroke="#C7A42E" strokeWidth="2" />
          <text x="320" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">SLOT B (STAGE)</text>
          <text x="320" y="106" textAnchor="middle" fontSize="10" fill="#3F3F3B">Incoming v1.5</text>
          <text x="320" y="128" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#9A7A17">SIG + SHA CHECK</text>

          <rect x="446" y="42" width="160" height="114" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
          <text x="526" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">WATCHDOG</text>
          <text x="526" y="106" textAnchor="middle" fontSize="9.5" fill="#3F3F3B">Pass → Commit B</text>
          <text x="526" y="126" textAnchor="middle" fontSize="9.5" fill="#B42318">Fail → Rollback A</text>
          <line x1="400" y1="100" x2="446" y2="100" stroke="#141414" strokeWidth="2" />
        </svg>
      );
    case 'packet_tls_layers':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <rect x="28" y="28" width="584" height="144" fill="#EFFAF4" stroke="#1D6E48" strokeWidth="2" />
          <text x="48" y="54" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#1D6E48">TLS 1.3 RECORD ENVELOPE (PORT 8883 · AEAD AES-GCM)</text>
          <rect x="54" y="68" width="532" height="84" fill="#141414" />
          <text x="320" y="102" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#E7CE68">ENCRYPTED PAYLOAD: 7b 9a 4f 1e c2 08 5d 84 ...</text>
          <text x="320" y="128" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#9CA3AF">MAC Auth Tag protects against tampering, replay &amp; eavesdropping</text>
        </svg>
      );
    case 'ir_sensor_array':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <rect x="40" y="128" width="560" height="40" fill="#F8FAFC" stroke="#141414" strokeWidth="1.5" />
          <rect x="284" y="128" width="72" height="40" fill="#141414" />
          {[140, 230, 320, 410, 500].map((x, idx) => {
            const onLine = idx === 2;
            return (
              <g key={x}>
                <rect x={x - 22} y={40} width={44} height={34} fill={onLine ? '#141414' : '#FFFFFF'} stroke="#141414" strokeWidth="1.6" />
                <text x={x} y={61} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono" fill={onLine ? '#E7CE68' : '#141414'}>S{idx + 1}</text>
                <line x1={x} y1={74} x2={x} y2={128} stroke={onLine ? '#C7A42E' : '#0284C7'} strokeWidth="2" strokeDasharray={onLine ? '2 4' : 'none'} />
                <text x={x} y={186} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#5C5C58">{onLine ? 'LOW (LINE)' : 'HIGH (WHITE)'}</text>
              </g>
            );
          })}
        </svg>
      );
    case 'lidar_optics':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <circle cx="180" cy="100" r="56" fill="#141414" />
          <circle cx="180" cy="100" r="18" fill="#0284C7" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => {
            const rad = (d * Math.PI) / 180;
            return <line key={d} x1={180 + Math.cos(rad) * 24} y1={100 + Math.sin(rad) * 24} x2={180 + Math.cos(rad) * 86} y2={100 + Math.sin(rad) * 86} stroke="#0284C7" strokeWidth="1.4" strokeDasharray="3 3" />;
          })}
          <rect x="310" y="42" width="290" height="116" fill="#FFFFFF" stroke="#141414" strokeWidth="1.5" />
          <text x="330" y="72" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">TIME-OF-FLIGHT LASER</text>
          <text x="330" y="96" fontSize="10.5" fill="#3F3F3B">d = (c × Δt) / 2</text>
          <text x="330" y="118" fontSize="10" fill="#5C5C58">Spinning mirror captures 360°</text>
          <text x="330" y="136" fontSize="10" fill="#5C5C58">point cloud @ 10 Hz for SLAM</text>
        </svg>
      );
    case 'encoder_quadrature':
      return (
        <svg viewBox="0 0 640 200" className="h-full w-full">
          <text x="34" y="54" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#0284C7">CH A</text>
          <path d="M90 68 L90 36 L170 36 L170 68 L250 68 L250 36 L330 36 L330 68 L410 68 L410 36 L490 36 L490 68 L580 68" fill="none" stroke="#0284C7" strokeWidth="2.4" />
          <text x="34" y="124" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill="#C7A42E">CH B</text>
          <path d="M90 138 L130 138 L130 106 L210 106 L210 138 L290 138 L290 106 L370 106 L370 138 L450 138 L450 106 L530 106 L530 138 L580 138" fill="none" stroke="#C7A42E" strokeWidth="2.4" />
          <text x="330" y="176" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="#141414">90° PHASE OFFSET → MEASURES BOTH SPEED (FREQ) &amp; DIRECTION (LEAD/LAG)</text>
        </svg>
      );
  }
}

export function StudioScratchRevealActivity({
  title,
  prompt,
  schematic,
  coverLabel,
  revealTitle,
  revealSummary,
  revealSpecs,
  onInteracted,
}: {
  title: string;
  prompt: string;
  schematic: StudioScratchKind;
  coverLabel: string;
  revealTitle: string;
  revealSummary: string;
  revealSpecs: ScratchRevealSpec[];
  onInteracted: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [percent, setPercent] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const paintCover = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#1E1E1C';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = -c.height; x < c.width; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + c.height, c.height);
      ctx.stroke();
    }
    ctx.fillStyle = '#E7CE68';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(coverLabel.toUpperCase(), c.width / 2, c.height / 2 + 5);
  };

  useEffect(() => {
    paintCover();
    setPercent(0);
    setRevealed(false);
  }, [schematic, coverLabel]);

  const scratchAt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c || revealed) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();

    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let cleared = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total++;
      if (data[i] === 0) cleared++;
    }
    const pct = Math.round((cleared / Math.max(1, total)) * 100);
    setPercent(pct);
    if (pct >= 40) {
      setRevealed(true);
      soundEngine.success();
      onInteracted();
    }
  };

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Scratch to Reveal Layer
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[64ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11.5px] tabular-nums text-[#5C5C58]">{percent}% cleared</span>
          {!revealed ? (
            <button
              type="button"
              onClick={() => {
                setRevealed(true);
                setPercent(100);
                soundEngine.success();
                onInteracted();
              }}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#141414] hover:border-[#141414]"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Layer
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setRevealed(false);
                setPercent(0);
                paintCover();
              }}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#5C5C58] hover:border-[#141414]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="relative h-[220px] w-full select-none touch-none overflow-hidden border border-[#141414] bg-white">
        <div className="cp-schematic-bg absolute inset-0 flex items-center justify-center p-4">
          <StudioSchematicSvg kind={schematic} />
        </div>
        <canvas
          ref={canvasRef}
          width={640}
          height={220}
          className={`absolute inset-0 h-full w-full cursor-crosshair transition-opacity duration-300 ${
            revealed ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          onPointerDown={(e) => {
            drawingRef.current = true;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
          }}
        />
      </div>

      {revealed ? (
        <div className="space-y-3 border border-[#1D6E48]/40 bg-[#EFFAF4]/40 p-5">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1D6E48]">
            <CheckCircle2 className="h-4 w-4" />
            {revealTitle}
          </div>
          <p className="text-[13.5px] text-[#3F3F3B]">{revealSummary}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {revealSpecs.map((sp) => (
              <div key={sp.label} className="border border-[#DCDCD6] bg-white p-3">
                <div className="text-[11px] text-[#5C5C58]">{sp.label}</div>
                <div className="mt-0.5 font-mono text-[14px] font-bold text-[#141414]">{sp.value}</div>
                <div className="mt-0.5 text-[11px] text-[#5C5C58]">{sp.note}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="border border-[#DCDCD6] bg-white px-4 py-2.5 text-[12px] text-[#5C5C58]">
          Swipe across the masked engineering drawing (or click <strong>Reveal Layer</strong>) to inspect the internal architecture.
        </div>
      )}
    </div>
  );
}

/* ==================== 3. Studio 3D Flip Cards (M09–M13) ==================== */

export function StudioFlipCardsActivity({
  title,
  prompt,
  cards,
  onInteracted,
}: {
  title: string;
  prompt: string;
  cards: StudioFlipCardItem[];
  onInteracted: () => void;
}) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [seen, setSeen] = useState<Record<string, boolean>>({});

  const onFlip = (id: string) => {
    soundEngine.click();
    setFlipped((p) => ({ ...p, [id]: !p[id] }));
    const next = seen[id] ? seen : { ...seen, [id]: true };
    if (!seen[id]) {
      setSeen(next);
      if (Object.keys(next).length >= Math.min(cards.length, 2)) {
        onInteracted();
      }
    }
  };

  const count = Object.keys(seen).length;

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Interactive Engineering Cards
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[64ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <span className="font-mono text-[11.5px] tabular-nums text-[#5C5C58]">
          {count} / {cards.length} explored
        </span>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${cards.length === 2 ? 'md:grid-cols-2' : cards.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`}>
        {cards.map((card) => {
          const isFlipped = Boolean(flipped[card.id]);
          const isSeen = Boolean(seen[card.id]);
          return (
            <div key={card.id} className="cp-flip-scene h-[296px]">
              <button
                type="button"
                onClick={() => onFlip(card.id)}
                className={`cp-flip-inner h-full w-full cursor-pointer text-left ${isFlipped ? 'is-flipped' : ''}`}
              >
                {/* Front */}
                <div className="cp-flip-face flex flex-col justify-between border border-[#DCDCD6] bg-white p-4 hover:border-[#141414]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#5C5C58]">{card.tag}</span>
                    {isSeen && <CheckCircle2 className="h-3.5 w-3.5 text-[#1D6E48]" />}
                  </div>
                  <div className="my-auto space-y-2.5">
                    <div className="flex h-12 w-12 items-center justify-center border border-[#DCDCD6] bg-[#FAFAF8] font-mono text-[11px] font-bold uppercase text-[#141414]">
                      {card.glyph.slice(0, 4)}
                    </div>
                    <h3 className="text-[17px] font-bold leading-snug text-[#141414]">{card.title}</h3>
                    <p className="text-[12.5px] leading-relaxed text-[#5C5C58]">{card.frontSummary}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9A7A17]">
                    <RotateCw className="h-3 w-3" />
                    Flip for specs &amp; limits
                  </div>
                </div>

                {/* Back */}
                <div className="cp-flip-face cp-flip-back flex flex-col justify-between border border-[#141414] bg-[#141414] p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#E7CE68]">{card.title}</span>
                    <RotateCw className="h-3 w-3 text-[#A3A39C]" />
                  </div>
                  <div className="my-auto space-y-2 text-[11.5px] leading-snug">
                    <p className="text-[#F4F4F1]">{card.principle}</p>
                    <div className="border border-[#33332F] bg-[#1E1E1C] px-2.5 py-1.5 font-mono text-[10.5px] text-[#E7CE68]">
                      {card.specs}
                    </div>
                    <p className="text-[#C8C8C0]">Use: {card.realWorld}</p>
                    <p className="text-[#9E9E96]">{card.prosCons}</p>
                  </div>
                  <span className="text-[10px] text-[#8E8E88]">Click to flip back</span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== 4. Studio Drag & Drop with Explanations ==================== */

export function StudioDragDropActivity({
  title,
  prompt,
  layout,
  items,
  zones,
  successSummary,
  onInteracted,
}: {
  title: string;
  prompt: string;
  layout: 'sequence' | 'zones' | 'matrix';
  items: StudioDragItem[];
  zones: StudioDropZone[];
  successSummary: string;
  onInteracted: () => void;
}) {
  const [placed, setPlaced] = useState<Record<string, string | null>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ zoneId: string; ok: boolean; text: string } | null>(null);

  const assignToZone = (zone: StudioDropZone, itemId: string) => {
    soundEngine.click();
    const ok = zone.acceptedItemIds.includes(itemId);
    setFeedback({
      zoneId: zone.id,
      ok,
      text: ok ? zone.correctNote : zone.wrongNote,
    });
    if (ok) {
      const next = { ...placed, [zone.id]: itemId };
      setPlaced(next);
      setSelectedItemId(null);
      const done = zones.every((z) => next[z.id]);
      if (done) {
        soundEngine.success();
        onInteracted();
      }
    }
  };

  const placedIds = new Set(Object.values(placed).filter(Boolean) as string[]);
  const remaining = items.filter((it) => !placedIds.has(it.id));
  const allDone = zones.every((z) => Boolean(placed[z.id]));

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Engineering Drag &amp; Drop
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[66ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11.5px] tabular-nums text-[#5C5C58]">
            {Object.values(placed).filter(Boolean).length} / {zones.length} verified
          </span>
          <button
            type="button"
            onClick={() => {
              setPlaced({});
              setFeedback(null);
              setSelectedItemId(null);
            }}
            className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] text-[#5C5C58] hover:border-[#141414]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Draggable Bank */}
      <div className="border border-[#DCDCD6] bg-white p-3.5">
        <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
          Available Blocks — drag to a slot below (or click block then click slot)
        </div>
        {remaining.length === 0 ? (
          <div className="text-[12px] font-medium text-[#1D6E48]">All blocks correctly placed.</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {remaining.map((item) => {
              const sel = selectedItemId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', item.id);
                    setSelectedItemId(item.id);
                  }}
                  onClick={() => setSelectedItemId(sel ? null : item.id)}
                  className={`cursor-grab border px-3 py-2 text-left transition-colors ${
                    sel
                      ? 'border-[#141414] bg-[#141414] text-white'
                      : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414] hover:border-[#141414]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] font-semibold">{item.label}</span>
                    {item.badge && (
                      <span className={`font-mono text-[9.5px] ${sel ? 'text-[#E7CE68]' : 'text-[#9A7A17]'}`}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className={`text-[11px] ${sel ? 'text-[#D4D4CE]' : 'text-[#5C5C58]'}`}>{item.sublabel}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Drop Zones */}
      <div
        className={`grid gap-3 ${
          layout === 'sequence'
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : layout === 'matrix'
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {zones.map((zone, idx) => {
          const itemId = placed[zone.id];
          const placedItem = itemId ? items.find((i) => i.id === itemId) : null;
          const isFb = feedback?.zoneId === zone.id;
          return (
            <div
              key={zone.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId = e.dataTransfer.getData('text/plain') || selectedItemId;
                if (droppedId) assignToZone(zone, droppedId);
              }}
              onClick={() => {
                if (selectedItemId && !placedItem) assignToZone(zone, selectedItemId);
              }}
              className={`flex min-h-[120px] flex-col justify-between border p-3.5 transition-colors ${
                placedItem
                  ? 'border-[#1D6E48] bg-[#EFFAF4]/50'
                  : isFb && !feedback.ok
                    ? 'border-[#B42318] bg-[#FEF2F2]/60'
                    : selectedItemId
                      ? 'cursor-pointer border-dashed border-[#141414] bg-[#F7F2DF]/40'
                      : 'border-dashed border-[#B8B8B0] bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">
                    {layout === 'sequence' ? `Stage ${idx + 1}` : 'Target Slot'}
                  </span>
                  {placedItem && <CheckCircle2 className="h-3.5 w-3.5 text-[#1D6E48]" />}
                </div>
                <div className="mt-0.5 text-[13.5px] font-bold text-[#141414]">{zone.label}</div>
                <div className="mt-0.5 text-[11px] text-[#5C5C58]">{zone.hint}</div>
              </div>

              {placedItem ? (
                <div className="mt-3 border border-[#1D6E48]/30 bg-white px-2.5 py-1.5">
                  <div className="text-[12px] font-semibold text-[#1D6E48]">{placedItem.label}</div>
                  <div className="text-[10.5px] text-[#3F3F3B]">{zone.correctNote}</div>
                </div>
              ) : (
                <div className="mt-3 text-[11px] text-[#8E8E88]">
                  {selectedItemId ? 'Click here to assign selected block' : 'Drop matching block here'}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {feedback && !feedback.ok && (
        <div className="flex items-start gap-2 border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[12.5px] text-[#7A1B14]">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {allDone && (
        <div className="flex items-start gap-2 border border-[#1D6E48]/40 bg-[#EFFAF4] px-4 py-3 text-[13px] font-medium text-[#1D6E48]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successSummary}</span>
        </div>
      )}
    </div>
  );
}

/* ==================== 5. Studio Connect the System ==================== */

export function StudioConnectSystemActivity({
  title,
  prompt,
  nodes,
  requiredLinks,
  packetLabel,
  successSummary,
  onInteracted,
}: {
  title: string;
  prompt: string;
  nodes: StudioConnectNode[];
  requiredLinks: { from: string; to: string; label: string }[];
  packetLabel: string;
  successSummary: string;
  onInteracted: () => void;
}) {
  const [activeFrom, setActiveFrom] = useState<string | null>(null);
  const [links, setLinks] = useState<{ from: string; to: string }[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nodePos = useMemo(() => {
    const map: Record<string, { x: number; y: number }> = {};
    const cols: Record<number, StudioConnectNode[]> = {};
    for (const n of nodes) {
      cols[n.column] = cols[n.column] ?? [];
      cols[n.column].push(n);
    }
    const xs = [90, 250, 410, 570];
    for (const n of nodes) {
      const list = cols[n.column];
      const step = 200 / (list.length + 1);
      map[n.id] = { x: xs[n.column] ?? 90, y: Math.round((list.indexOf(n) + 1) * step) + 15 };
    }
    return map;
  }, [nodes]);

  const isLinked = (from: string, to: string) =>
    links.some((l) => l.from === from && l.to === to);

  const handleNodeClick = (nodeId: string) => {
    soundEngine.click();
    setErrorMsg(null);
    if (!activeFrom) {
      setActiveFrom(nodeId);
      return;
    }
    if (activeFrom === nodeId) {
      setActiveFrom(null);
      return;
    }
    const match = requiredLinks.find((r) => r.from === activeFrom && r.to === nodeId);
    if (!match) {
      setErrorMsg('That link skips or reverses a required architecture stage. Check the checklist below.');
      setActiveFrom(null);
      return;
    }
    if (!isLinked(activeFrom, nodeId)) {
      const next = [...links, { from: activeFrom, to: nodeId }];
      setLinks(next);
      if (next.length >= requiredLinks.length) {
        soundEngine.success();
        onInteracted();
      }
    }
    setActiveFrom(null);
  };

  const allDone = requiredLinks.every((r) => isLinked(r.from, r.to));

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Connect the System Topology
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[66ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setLinks([]);
            setActiveFrom(null);
            setErrorMsg(null);
          }}
          className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] text-[#5C5C58] hover:border-[#141414]"
        >
          <RotateCcw className="h-3 w-3" />
          Clear Links
        </button>
      </div>

      {/* Interactive SVG Node Canvas */}
      <div className="border border-[#DCDCD6] bg-white p-3">
        <svg viewBox="0 0 660 230" className="h-[230px] w-full">
          {/* Ghost guides */}
          {requiredLinks.map((r) => {
            const p1 = nodePos[r.from];
            const p2 = nodePos[r.to];
            if (!p1 || !p2) return null;
            const active = isLinked(r.from, r.to);
            return (
              <g key={`${r.from}-${r.to}`}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={active ? '#1D6E48' : '#D4D4CE'}
                  strokeWidth={active ? 2.8 : 1.5}
                  strokeDasharray={active ? '8 6' : '3 5'}
                  className={active ? 'cp-flow-dash' : undefined}
                />
                {active && (
                  <text
                    x={(p1.x + p2.x) / 2}
                    y={(p1.y + p2.y) / 2 - 8}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="IBM Plex Mono"
                    fill="#1D6E48"
                    fontWeight="600"
                  >
                    {packetLabel}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((n) => {
            const p = nodePos[n.id];
            const isSel = activeFrom === n.id;
            return (
              <g
                key={n.id}
                onClick={() => handleNodeClick(n.id)}
                className="cursor-pointer"
              >
                <rect
                  x={p.x - 62}
                  y={p.y - 26}
                  width={124}
                  height={52}
                  fill={isSel ? '#141414' : '#FFFFFF'}
                  stroke={isSel ? '#C7A42E' : '#141414'}
                  strokeWidth={isSel ? 2.4 : 1.6}
                />
                <text
                  x={p.x}
                  y={p.y - 4}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill={isSel ? '#FFFFFF' : '#141414'}
                >
                  {n.label}
                </text>
                <text
                  x={p.x}
                  y={p.y + 13}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="IBM Plex Mono"
                  fill={isSel ? '#E7CE68' : '#5C5C58'}
                >
                  {n.role}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Checklist */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {requiredLinks.map((r) => {
          const ok = isLinked(r.from, r.to);
          return (
            <div
              key={`${r.from}-${r.to}`}
              className={`flex items-center gap-2 border px-3 py-2 text-[12px] ${
                ok ? 'border-[#1D6E48]/40 bg-[#EFFAF4]/50 text-[#1D6E48]' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
              }`}
            >
              {ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <Link2 className="h-3.5 w-3.5 shrink-0" />}
              <span>{r.label}</span>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div className="border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2 text-[12px] text-[#7A1B14]">{errorMsg}</div>
      )}
      {allDone && (
        <div className="flex items-center gap-2 border border-[#1D6E48]/40 bg-[#EFFAF4] px-4 py-2.5 text-[12.5px] font-medium text-[#1D6E48]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {successSummary}
        </div>
      )}
    </div>
  );
}

/* ==================== 6. Studio Before / After Comparison ==================== */

function BeforeAfterDiagram({ kind, mode }: { kind: StudioBeforeAfterVisual; mode: 'before' | 'after' }) {
  const isAfter = mode === 'after';
  const stroke = isAfter ? '#1D6E48' : '#B42318';
  if (kind === 'plaintext_vs_tls') {
    return (
      <div className="border border-[#DCDCD6] bg-[#141414] p-4 font-mono text-[11.5px]">
        <div className="mb-1 text-[#9CA3AF]">{isAfter ? 'MQTTS Port 8883 · TLS 1.3' : 'MQTT Port 1883 · Plaintext'}</div>
        {isAfter ? (
          <div className="text-[#86EFAC]">7f 4b c8 22 9a 0e f1 d4 3a 88 e2 11 [AEAD AUTH TAG VERIFIED]</div>
        ) : (
          <div className="text-[#FCA5A5]">{`{"token":"sk_live_49281","temp":24.6,"door":"UNLOCK"}`}</div>
        )}
      </div>
    );
  }
  if (kind === 'openloop_vs_pid') {
    return (
      <svg viewBox="0 0 420 110" className="h-[110px] w-full border border-[#DCDCD6] bg-white">
        <line x1="20" y1="52" x2="400" y2="52" stroke="#1D6E48" strokeDasharray="4 4" strokeWidth="1.2" />
        <path
          d={
            isAfter
              ? 'M20 96 C 70 96, 95 40, 145 50 C 190 58, 225 51, 400 52'
              : 'M20 96 C 60 12, 100 94, 140 16 C 180 90, 220 20, 260 88 C 300 26, 350 84, 400 32'
          }
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
        />
        <text x="26" y="18" fontSize="9.5" fontFamily="IBM Plex Mono" fill={stroke}>
          {isAfter ? 'Damped PID (Fast settle, minimal overshoot)' : 'Undamped (Sustained oscillation)'}
        </text>
      </svg>
    );
  }
  if (kind === 'buffer_vs_drop') {
    return (
      <svg viewBox="0 0 420 110" className="h-[110px] w-full border border-[#DCDCD6] bg-white">
        <rect x="145" y="18" width="110" height="76" fill="#FEF2F2" stroke="#B42318" strokeDasharray="4 4" />
        <text x="200" y="34" textAnchor="middle" fontSize="8.5" fontFamily="IBM Plex Mono" fill="#B42318">WAN DROP</text>
        <path
          d={
            isAfter
              ? 'M20 72 L145 64 L165 62 L185 58 L205 56 L225 55 L255 54 L400 50'
              : 'M20 72 L145 64 M255 54 L400 50'
          }
          fill="none"
          stroke={stroke}
          strokeWidth="2.6"
        />
        <text x="26" y="102" fontSize="9.5" fontFamily="IBM Plex Mono" fill={stroke}>
          {isAfter ? 'Store-and-forward queue replayed all timestamps' : '5 minutes of critical data permanently lost'}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 420 110" className="h-[110px] w-full border border-[#DCDCD6] bg-white">
      <rect x="24" y="26" width="160" height="58" fill={isAfter ? '#EFFAF4' : '#FEF2F2'} stroke={stroke} strokeWidth="1.8" />
      <text x="104" y="59" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono" fill={stroke}>
        {isAfter ? 'PROTECTED / OPTIMAL' : 'UNPROTECTED / RISK'}
      </text>
      <line x1="184" y1="55" x2="236" y2="55" stroke="#141414" strokeWidth="2" />
      <rect x="236" y="26" width="160" height="58" fill="#FAFAF8" stroke="#141414" strokeWidth="1.4" />
      <text x="316" y="59" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono" fill="#141414">
        {isAfter ? 'RESILIENT OUTPUT' : 'DEGRADED OUTPUT'}
      </text>
    </svg>
  );
}

export function StudioBeforeAfterActivity({
  title,
  prompt,
  beforeLabel,
  afterLabel,
  toggleNote,
  beforeTitle,
  afterTitle,
  beforeSummary,
  afterSummary,
  metrics,
  visualKind,
  onInteracted,
}: {
  title: string;
  prompt: string;
  beforeLabel: string;
  afterLabel: string;
  toggleNote: string;
  beforeTitle: string;
  afterTitle: string;
  beforeSummary: string;
  afterSummary: string;
  metrics: { label: string; before: string; after: string; deltaNote: string; better: 'after' | 'neutral' }[];
  visualKind: StudioBeforeAfterVisual;
  onInteracted: () => void;
}) {
  const [mode, setMode] = useState<'before' | 'after'>('before');

  const switchMode = (next: 'before' | 'after') => {
    setMode(next);
    soundEngine.click();
    if (next === 'after') onInteracted();
  };

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Before vs After Engineering Impact
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[66ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <div className="flex items-center gap-1 border border-[#DCDCD6] bg-white p-1">
          <button
            type="button"
            onClick={() => switchMode('before')}
            className={`px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              mode === 'before' ? 'bg-[#B42318] text-white' : 'text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            {beforeLabel}
          </button>
          <button
            type="button"
            onClick={() => switchMode('after')}
            className={`px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              mode === 'after' ? 'bg-[#1D6E48] text-white' : 'text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            {afterLabel}
          </button>
        </div>
      </div>

      <div className="space-y-3 border border-[#DCDCD6] bg-white p-5">
        <div className="text-[11px] font-mono text-[#5C5C58]">{toggleNote}</div>
        <BeforeAfterDiagram kind={visualKind} mode={mode} />
        <div className="space-y-1">
          <div className={`text-[16px] font-bold ${mode === 'after' ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
            {mode === 'after' ? afterTitle : beforeTitle}
          </div>
          <p className="text-[13.5px] leading-relaxed text-[#3F3F3B]">
            {mode === 'after' ? afterSummary : beforeSummary}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.label} className="border border-[#DCDCD6] bg-white p-3.5">
            <div className="text-[11px] text-[#5C5C58]">{m.label}</div>
            <div className="mt-1 flex items-baseline gap-2 font-mono">
              <span className={`text-[15px] font-bold ${mode === 'after' ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                {mode === 'after' ? m.after : m.before}
              </span>
              <span className="text-[10.5px] text-[#8E8E88]">
                {mode === 'after' ? `was ${m.before}` : `target ${m.after}`}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#5C5C58]">{m.deltaNote}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 7. Studio Animated Step-by-Step Timeline ==================== */

export function StudioTimelineActivity({
  title,
  prompt,
  steps,
  onInteracted,
}: {
  title: string;
  prompt: string;
  steps: StudioTimelineStep[];
  onInteracted: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          onInteracted();
          return prev;
        }
        return prev + 1;
      });
    }, 1700);
    return () => window.clearInterval(t);
  }, [playing, steps.length, onInteracted]);

  const current = steps[idx];

  return (
    <div className="space-y-4 cp-panel-enter">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#9A7A17]">
            Process Timeline Explorer
          </div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
          <p className="max-w-[66ch] text-[14px] text-[#5C5C58]">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying((p) => !p);
              onInteracted();
            }}
            className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Play Sequence'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIdx(0);
            }}
            className="border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px] text-[#5C5C58] hover:border-[#141414]"
          >
            Restart
          </button>
        </div>
      </div>

      {/* Horizontal Step Rail */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {steps.map((s, i) => {
          const active = i === idx;
          const past = i < idx;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setIdx(i);
                soundEngine.click();
                if (i >= steps.length - 1 || i > 0) onInteracted();
              }}
              className={`flex flex-col items-start border p-3 text-left transition-colors ${
                active
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : past
                    ? 'border-[#1D6E48]/50 bg-[#EFFAF4]/40 text-[#141414]'
                    : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:border-[#141414]'
              }`}
            >
              <span className={`font-mono text-[10px] uppercase ${active ? 'text-[#E7CE68]' : past ? 'text-[#1D6E48]' : 'text-[#8E8E88]'}`}>
                Step {i + 1} · {s.phase}
              </span>
              <span className="mt-1 text-[12.5px] font-semibold leading-snug">{s.title}</span>
            </button>
          );
        })}
      </div>

      {/* Active Step Deep Dive */}
      {current && (
        <div className="grid grid-cols-1 gap-4 border border-[#DCDCD6] bg-white p-5 md:grid-cols-12">
          <div className="md:col-span-8 space-y-2">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#5C5C58]">
              {current.phase}
            </div>
            <h3 className="text-[18px] font-bold text-[#141414]">{current.title}</h3>
            <p className="text-[14px] leading-relaxed text-[#2C2C2A]">{current.summary}</p>
            <div className="border-t border-[#EEEEEB] pt-2 text-[12.5px] leading-relaxed text-[#5C5C58]">
              {current.technicalDetail}
            </div>
          </div>
          <div className="flex flex-col justify-between border-t border-[#EEEEEB] pt-3 md:col-span-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                {current.metricLabel}
              </div>
              <div className="mt-1 font-mono text-[20px] font-bold text-[#141414]">
                {current.metricValue}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = Math.min(steps.length - 1, idx + 1);
                setIdx(next);
                onInteracted();
              }}
              disabled={idx >= steps.length - 1}
              className="mt-4 flex items-center justify-center gap-1.5 border border-[#141414] bg-white px-3 py-2 text-[12px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white disabled:opacity-35"
            >
              Next Stage
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
