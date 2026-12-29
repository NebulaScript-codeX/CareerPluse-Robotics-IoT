import { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw, Send } from 'lucide-react';

interface LabProps {
  onInteracted: () => void;
}

const cardCls = 'rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4';
const btnCls = 'px-3 py-1.5 rounded-lg border border-[#D4D4D4] bg-white text-[12px] font-medium text-[#111] hover:bg-[#F5F5F5] transition cursor-pointer';
const btnDark = 'px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[12px] font-medium hover:bg-[#2A2A2A] transition cursor-pointer inline-flex items-center gap-1.5';

/* ── L01: ROS 2 Computational Graph Explorer ── */
export function M14Ros2ArchLab({ onInteracted }: LabProps) {
  const [selected, setSelected] = useState<'lidar' | 'planner' | 'ctrl' | 'base'>('lidar');
  const [domainId, setDomainId] = useState(0);
  const [ddsActive, setDdsActive] = useState(true);
  const info: Record<typeof selected, { title: string; pub: string; sub: string; qos: string; note: string }> = {
    lidar: { title: '/lidar_driver', pub: '/scan (LaserScan)', sub: 'Hardware UDP', qos: 'SensorData (Best-Effort)', note: 'Publishes 10 Hz range scans with low latency so old scans drop instead of stalling control.' },
    planner: { title: '/nav2_planner', pub: '/plan (Path)', sub: '/scan, /map, /tf', qos: 'Reliable / Transient Local', note: 'Computes collision-free global paths over costmap grids whenever goal or obstacles shift.' },
    ctrl: { title: '/controller_server', pub: '/cmd_vel (Twist)', sub: '/plan, /odom', qos: 'Reliable (Deadline 100ms)', note: 'Follows global path locally and emits linear.x + angular.z velocity targets at 20 Hz.' },
    base: { title: '/diff_drive_base', pub: '/odom, /tf', sub: '/cmd_vel', qos: 'Reliable / KeepLast(1)', note: 'Converts Twist commands into wheel RPM and feeds encoder odometry back to TF2.' },
  };
  const active = info[selected];
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[14px] font-semibold text-[#111]">ROS 2 Computational Graph (DDS Discovery)</h4>
          <p className="text-[12px] text-[#666]">Select any node to inspect its topics, QoS contract, and live DDS domain isolation.</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <label className="text-[#555]">ROS_DOMAIN_ID</label>
          <select value={domainId} onChange={(e) => { setDomainId(Number(e.target.value)); onInteracted(); }} className="border border-[#D4D4D4] rounded px-2 py-1 bg-white">
            <option value={0}>0 (Lab Main)</option>
            <option value={7}>7 (Team A)</option>
            <option value={42}>42 (Sim Isolation)</option>
          </select>
          <button onClick={() => { setDdsActive((v) => !v); onInteracted(); }} className={btnCls}>
            {ddsActive ? 'DDS: Active' : 'DDS: Paused'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
        {(['lidar', 'planner', 'ctrl', 'base'] as const).map((id) => (
          <button key={id} onClick={() => { setSelected(id); onInteracted(); }} className={`p-3 rounded-lg border text-left transition cursor-pointer ${selected === id ? 'border-[#C7A42E] bg-[#FFFBEB]' : 'border-[#E5E5E5] bg-[#FAFAFA] hover:border-[#BDBDBD]'}`}>
            <div className="text-[10px] font-mono uppercase text-[#777]">{ddsActive ? `Domain ${domainId}` : 'Offline'}</div>
            <div className="text-[12px] font-mono font-semibold text-[#111] mt-0.5">{info[id].title}</div>
            <div className="text-[11px] text-[#555] mt-1">→ {info[id].pub.split(' ')[0]}</div>
          </button>
        ))}
      </div>
      <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 grid sm:grid-cols-3 gap-3 text-[12px]">
        <div><span className="text-[#777] block text-[10px] font-mono uppercase">Publishes</span><span className="font-mono font-medium text-[#111]">{active.pub}</span></div>
        <div><span className="text-[#777] block text-[10px] font-mono uppercase">Subscribes</span><span className="font-mono font-medium text-[#111]">{active.sub}</span></div>
        <div><span className="text-[#777] block text-[10px] font-mono uppercase">QoS Policy</span><span className="font-mono font-medium text-[#111]">{active.qos}</span></div>
        <div className="sm:col-span-3 text-[#444] flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-[#C7A42E]" />{active.note}</div>
      </div>
    </div>
  );
}

/* ── L02: Live Pub/Sub Topic Console ── */
export function M14PubSubLab({ onInteracted }: LabProps) {
  const [topic, setTopic] = useState('/cmd_vel');
  const [qos, setQos] = useState<'reliable' | 'best_effort'>('reliable');
  const [lossPct, setLossPct] = useState(15);
  const [log, setLog] = useState<{ seq: number; topic: string; payload: string; status: string }[]>([]);
  const [seq, setSeq] = useState(1);

  const publish = () => {
    const dropped = qos === 'best_effort' && ((seq * 37) % 100) < lossPct;
    const payload = topic === '/cmd_vel' ? '{ linear: { x: 0.45 }, angular: { z: 0.12 } }' : topic === '/scan' ? '{ ranges_count: 360, min: 0.62 }' : '{ temp_c: 31.4, battery: 88% }';
    setLog((prev) => [{ seq, topic, payload, status: dropped ? 'DROPPED (UDP)' : 'DELIVERED' }, ...prev].slice(0, 6));
    setSeq((s) => s + 1);
    onInteracted();
  };

  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-[14px] font-semibold text-[#111]">Publisher / Subscriber QoS Simulator</h4>
          <p className="text-[12px] text-[#666]">Compare Reliable TCP-like retries vs Best-Effort streaming under packet loss.</p>
        </div>
        <button onClick={publish} className={btnDark}><Send className="w-3.5 h-3.5" />Publish Message</button>
      </div>
      <div className="grid sm:grid-cols-3 gap-3 text-[12px]">
        <label className="space-y-1 block"><span className="text-[#555] font-medium">Topic Name</span>
          <select value={topic} onChange={(e) => { setTopic(e.target.value); onInteracted(); }} className="w-full border border-[#D4D4D4] rounded px-2.5 py-1.5 bg-white font-mono">
            <option value="/cmd_vel">/cmd_vel (Twist)</option>
            <option value="/scan">/scan (LaserScan)</option>
            <option value="/diagnostics">/diagnostics (JSON)</option>
          </select>
        </label>
        <label className="space-y-1 block"><span className="text-[#555] font-medium">QoS Reliability</span>
          <select value={qos} onChange={(e) => { setQos(e.target.value as 'reliable' | 'best_effort'); onInteracted(); }} className="w-full border border-[#D4D4D4] rounded px-2.5 py-1.5 bg-white font-mono">
            <option value="reliable">RELIABLE (Retransmit)</option>
            <option value="best_effort">BEST_EFFORT (Drop Old)</option>
          </select>
        </label>
        <label className="space-y-1 block"><span className="text-[#555] font-medium">Packet Loss: {lossPct}%</span>
          <input type="range" min={0} max={70} value={lossPct} onChange={(e) => { setLossPct(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="rounded-lg border border-[#E5E5E5] bg-[#141619] text-[#E5E7EB] p-3 font-mono text-[11px] space-y-1 min-h-[108px]">
        {log.length === 0 ? <div className="text-[#9CA3AF]">Click "Publish Message" to inspect live DDS subscriber delivery...</div> : log.map((item) => (
          <div key={item.seq} className="flex flex-wrap justify-between gap-2 border-b border-[#262A30] pb-1">
            <span>#{item.seq} <span className="text-[#38BDF8]">{item.topic}</span> {item.payload}</span>
            <span className={item.status.includes('DROPPED') ? 'text-[#F87171]' : 'text-[#4ADE80]'}>{item.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── L03: Topic vs Service vs Action Selector ── */
export function M14RobotCommLab({ onInteracted }: LabProps) {
  const [pattern, setPattern] = useState<'topic' | 'service' | 'action'>('topic');
  const [progress, setProgress] = useState(0);
  const runGoal = () => { setProgress((p) => (p >= 100 ? 20 : p + 20)); onInteracted(); };
  const details = {
    topic: { latency: '10–50 Hz continuous', feedback: 'Unidirectional stream', cancel: 'No', example: 'LiDAR scans, IMU, wheel /odom, /cmd_vel' },
    service: { latency: 'One-shot RPC', feedback: 'Blocking response', cancel: 'No', example: 'Reset odometry, toggle gripper, load map' },
    action: { latency: 'Multi-second task', feedback: 'Streaming % progress', cancel: 'Yes (preempt)', example: 'NavigateToPose(x=4.2, y=1.8), pick-and-place' },
  }[pattern];
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">ROS 2 Communication Pattern Bench</h4>
      <div className="flex flex-wrap gap-2">
        {(['topic', 'service', 'action'] as const).map((p) => (
          <button key={p} onClick={() => { setPattern(p); setProgress(p === 'action' ? 40 : 100); onInteracted(); }} className={pattern === p ? btnDark : btnCls}>
            {p.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-4 gap-2.5 text-[12px]">
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">CADENCE</span><span className="font-medium text-[#111]">{details.latency}</span></div>
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">FEEDBACK</span><span className="font-medium text-[#111]">{details.feedback}</span></div>
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">CANCELABLE</span><span className="font-medium text-[#111]">{details.cancel}</span></div>
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">USE CASE</span><span className="font-medium text-[#111]">{details.example}</span></div>
      </div>
      {pattern === 'action' && (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2.5 rounded-full bg-[#EFEFEF] overflow-hidden"><div className="h-full bg-[#C7A42E] transition-all" style={{ width: `${progress}%` }} /></div>
          <span className="font-mono text-[11px] text-[#333]">{progress}%</span>
          <button onClick={runGoal} className={btnCls}>Step Action Feedback</button>
        </div>
      )}
    </div>
  );
}

/* ── L04: Interactive URDF 2-Link Kinematic Builder ── */
export function M14UrdfBuilderLab({ onInteracted }: LabProps) {
  const [j1, setJ1] = useState(35);
  const [j2, setJ2] = useState(-45);
  const l1 = 74;
  const l2 = 62;
  const r1 = (j1 * Math.PI) / 180;
  const r2 = ((j1 + j2) * Math.PI) / 180;
  const x1 = 150 + Math.cos(-r1) * l1;
  const y1 = 135 + Math.sin(-r1) * l1;
  const x2 = x1 + Math.cos(-r2) * l2;
  const y2 = y1 + Math.sin(-r2) * l2;

  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">URDF Link/Joint Forward Kinematics Preview</h4>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <svg viewBox="0 0 300 170" className="w-full h-[170px] rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">
          <line x1="20" y1="135" x2="280" y2="135" stroke="#D4D4D4" strokeWidth="2" />
          <rect x="132" y="128" width="36" height="14" rx="2" fill="#1F242B" />
          <line x1="150" y1="135" x2={x1} y2={y1} stroke="#C7A42E" strokeWidth="10" strokeLinecap="round" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0284C7" strokeWidth="8" strokeLinecap="round" />
          <circle cx="150" cy="135" r="7" fill="#111" />
          <circle cx={x1} cy={y1} r="6" fill="#111" />
          <circle cx={x2} cy={y2} r="5" fill="#16A34A" />
          <text x={x2 + 8} y={y2 - 6} fontSize="10" fill="#111" fontFamily="monospace">tool0 ({((x2 - 150) / 100).toFixed(2)}m, {((135 - y2) / 100).toFixed(2)}m)</text>
        </svg>
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-mono text-[#333]">shoulder_joint: {j1}°</span>
            <input type="range" min={-20} max={150} value={j1} onChange={(e) => { setJ1(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <label className="block"><span className="font-mono text-[#333]">elbow_joint: {j2}°</span>
            <input type="range" min={-135} max={135} value={j2} onChange={(e) => { setJ2(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#0284C7]" />
          </label>
          <pre className="rounded bg-[#141619] text-[#D1D5DB] p-2.5 text-[10px] font-mono overflow-x-auto">{`<joint name="elbow_joint" type="revolute">
  <parent link="upper_arm"/>
  <child link="forearm"/>
  <limit lower="-2.35" upper="2.35"/>
</joint>`}</pre>
        </div>
      </div>
    </div>
  );
}

/* ── L05: Gazebo Physics & Sim-Time Control ── */
export function M14GazeboSimLab({ onInteracted }: LabProps) {
  const [gravity, setGravity] = useState(9.81);
  const [friction, setFriction] = useState(0.8);
  const [rtf, setRtf] = useState(1.0);
  const stopDist = (1.2 * 1.2) / (2 * Math.max(0.15, friction) * Math.max(0.5, gravity));
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Gazebo Physics Engine Parameter Lab</h4>
      <div className="grid sm:grid-cols-3 gap-3 text-[12px]">
        <label className="block"><span className="font-medium text-[#333]">Gravity: {gravity.toFixed(2)} m/s²</span>
          <input type="range" min={1.62} max={12} step={0.1} value={gravity} onChange={(e) => { setGravity(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-medium text-[#333]">Wheel Friction μ: {friction.toFixed(2)}</span>
          <input type="range" min={0.15} max={1.2} step={0.05} value={friction} onChange={(e) => { setFriction(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-medium text-[#333]">Real-Time Factor: {rtf.toFixed(1)}×</span>
          <input type="range" min={0.2} max={2.0} step={0.2} value={rtf} onChange={(e) => { setRtf(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="grid sm:grid-cols-3 gap-2.5 text-[12px]">
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]"><span className="text-[10px] font-mono text-[#777] block">STOPPING DIST (1.2 m/s)</span><span className="font-mono font-semibold text-[#111]">{stopDist.toFixed(2)} m</span></div>
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]"><span className="text-[10px] font-mono text-[#777] block">/clock RATE</span><span className="font-mono font-semibold text-[#111]">{Math.round(1000 * rtf)} ticks/s</span></div>
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]"><span className="text-[10px] font-mono text-[#777] block">WORLD PROFILE</span><span className="font-mono font-semibold text-[#111]">{gravity < 3 ? 'Lunar / Low-G' : friction < 0.35 ? 'Wet Concrete' : 'Nominal Lab'}</span></div>
      </div>
    </div>
  );
}

/* ── L06: TF2 Frame Tree Debugger ── */
export function M14TfDebugLab({ onInteracted }: LabProps) {
  const [broken, setBroken] = useState<'none' | 'odom' | 'lidar'>('odom');
  const statusOk = broken === 'none';
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[14px] font-semibold text-[#111]">TF2 Coordinate Transform Tree Debugger</h4>
        <div className="flex gap-2">
          <button onClick={() => { setBroken('odom'); onInteracted(); }} className={btnCls}>Break odom</button>
          <button onClick={() => { setBroken('lidar'); onInteracted(); }} className={btnCls}>Break lidar_link</button>
          <button onClick={() => { setBroken('none'); onInteracted(); }} className={btnDark}><Play className="w-3.5 h-3.5" />Repair Tree</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 font-mono text-[12px]">
        {['map', 'odom', 'base_link', 'lidar_link'].map((f, idx) => {
          const isBad = (broken === 'odom' && idx >= 1) || (broken === 'lidar' && idx === 3);
          return (
            <div key={f} className="flex items-center gap-2">
              <span className={`px-3 py-1.5 rounded-lg border ${isBad ? 'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B]' : 'border-[#16A34A] bg-[#F0FDF4] text-[#166534]'}`}>{f}</span>
              {idx < 3 && <span className="text-[#999]">→</span>}
            </div>
          );
        })}
      </div>
      <div className={`text-[12px] p-3 rounded-lg border ${statusOk ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
        {statusOk ? <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" />All frames connected (`map → odom → base_link → lidar_link`). RViz displays point clouds cleanly.</span> : `TF Lookup Exception: Could not transform lidar_link into map — "${broken}" publisher missing or stale.`}
      </div>
    </div>
  );
}

/* Shared reset helper exported quietly if needed */
export { RotateCcw };
