import { useState } from 'react';
import { CheckCircle2, Eye, Sparkles } from 'lucide-react';

interface LabProps {
  onInteracted: () => void;
}

const cardCls = 'rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4';
const btnCls = 'px-3 py-1.5 rounded-lg border border-[#D4D4D4] bg-white text-[12px] font-medium text-[#111] hover:bg-[#F5F5F5] transition cursor-pointer';
const btnDark = 'px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[12px] font-medium hover:bg-[#2A2A2A] transition cursor-pointer inline-flex items-center gap-1.5';

/* ── L01: Computer Vision ROI & Resolution ── */
export function M15ComputerVisionLab({ onInteracted }: LabProps) {
  const [exposure, setExposure] = useState(55);
  const [res, setRes] = useState<'320' | '640' | '1280'>('640');
  const fps = res === '320' ? 60 : res === '640' ? 30 : 12;
  const quality = exposure < 25 ? 'Underexposed (Dark)' : exposure > 82 ? 'Overexposed (Glare)' : 'Optimal Contrast';
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Camera Exposure & Resolution Tradeoff</h4>
      <div className="grid sm:grid-cols-2 gap-4 items-center">
        <div className="h-[140px] rounded-lg border border-[#E5E5E5] flex items-center justify-center relative overflow-hidden" style={{ background: `hsl(210, 12%, ${Math.min(92, Math.max(12, exposure))}%)` }}>
          <div className="w-16 h-16 rounded border-2 border-[#DC2626] bg-[#DC2626]/70" />
          <div className="w-14 h-14 rounded-full border-2 border-[#2563EB] bg-[#2563EB]/70 ml-6" />
          <span className="absolute bottom-2 left-2 text-[10px] font-mono px-2 py-0.5 rounded bg-white/90 text-[#111]">{res}p · {fps} FPS</span>
        </div>
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-medium text-[#333]">Exposure Gain: {exposure}%</span>
            <input type="range" min={10} max={95} value={exposure} onChange={(e) => { setExposure(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <div className="flex gap-2">
            {(['320', '640', '1280'] as const).map((r) => (
              <button key={r} onClick={() => { setRes(r); onInteracted(); }} className={res === r ? btnDark : btnCls}>{r}p</button>
            ))}
          </div>
          <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] font-mono text-[11px]">Contrast: <strong>{quality}</strong> · Throughput: <strong>{fps} FPS</strong></div>
        </div>
      </div>
    </div>
  );
}

/* ── L02: Object Detection Confidence Threshold ── */
export function M15ObjectDetectLab({ onInteracted }: LabProps) {
  const [conf, setConf] = useState(0.55);
  const dets = [
    { label: 'Class-A Part', score: 0.92, x: 24, y: 26, w: 68, h: 68, color: '#DC2626' },
    { label: 'Class-B Part', score: 0.81, x: 122, y: 40, w: 62, h: 58, color: '#2563EB' },
    { label: 'Shadow Noise', score: 0.44, x: 205, y: 66, w: 46, h: 36, color: '#D97706' },
    { label: 'Glare Artifact', score: 0.28, x: 84, y: 18, w: 30, h: 24, color: '#D97706' },
  ];
  const kept = dets.filter((d) => d.score >= conf);
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h4 className="text-[14px] font-semibold text-[#111]">Bounding-Box Confidence Threshold Tuner</h4>
        <span className="font-mono text-[12px] text-[#444]">Active boxes: <strong>{kept.length}</strong> / {dets.length}</span>
      </div>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <svg viewBox="0 0 280 130" className="w-full h-[145px] rounded-lg border border-[#E5E5E5] bg-[#181B20]">
          {kept.map((d) => (
            <g key={d.label}>
              <rect x={d.x} y={d.y} width={d.w} height={d.h} fill="none" stroke={d.color} strokeWidth="2.5" rx="3" />
              <text x={d.x} y={Math.max(12, d.y - 4)} fill="#F8FAFC" fontSize="9" fontFamily="monospace">{d.label} {(d.score * 100).toFixed(0)}%</text>
            </g>
          ))}
        </svg>
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-mono text-[#111]">Confidence Threshold: {(conf * 100).toFixed(0)}%</span>
            <input type="range" min={0.15} max={0.95} step={0.05} value={conf} onChange={(e) => { setConf(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <p className="text-[#555]">{conf < 0.5 ? 'Too low — false-positive glare/shadow boxes trigger spurious rejects.' : conf > 0.85 ? 'Too high — valid Class-B parts begin disappearing (false negatives).' : 'Balanced — rejects noise artifacts while retaining both valid workpiece classes.'}</p>
        </div>
      </div>
    </div>
  );
}

/* ── L03: OpenCV Image Pipeline Stepper ── */
export function M15OpenCvProcLab({ onInteracted }: LabProps) {
  const [stage, setStage] = useState<'rgb' | 'gray' | 'blur' | 'edges' | 'contour'>('rgb');
  const desc: Record<typeof stage, string> = {
    rgb: 'Raw BGR/RGB frame captured from overhead camera.',
    gray: 'Weighted luminance reduces 3 channels to 1 for faster processing.',
    blur: '5×5 Gaussian kernel suppresses pixel sensor grain before edge extraction.',
    edges: 'Canny hysteresis detects strong object boundaries.',
    contour: 'findContours extracts centroid (cx, cy) and bounding area for robot pickup.',
  };
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">OpenCV Image Processing Pipeline</h4>
      <div className="flex flex-wrap gap-2">
        {(['rgb', 'gray', 'blur', 'edges', 'contour'] as const).map((s) => (
          <button key={s} onClick={() => { setStage(s); onInteracted(); }} className={stage === s ? btnDark : btnCls}>{s.toUpperCase()}</button>
        ))}
      </div>
      <div className="rounded-lg border border-[#E5E5E5] p-4 flex flex-wrap items-center justify-between gap-4 bg-[#FAFAFA]">
        <div className={`w-28 h-20 rounded border flex items-center justify-center font-mono text-[11px] ${stage === 'edges' ? 'bg-[#0F172A] text-white border-[#38BDF8]' : stage === 'gray' || stage === 'blur' ? 'bg-[#CBD5E1] text-[#1E293B] border-[#94A3B8]' : stage === 'contour' ? 'bg-[#F0FDF4] text-[#166534] border-[#16A34A]' : 'bg-[#DBEAFE] text-[#1E3A8A] border-[#93C5FD]'}`}>
          <Eye className="w-4 h-4 mr-1.5" />{stage.toUpperCase()}
        </div>
        <div className="flex-1 text-[12px] text-[#333]">{desc[stage]}</div>
      </div>
    </div>
  );
}

/* ── L04: Edge AI Quantization & Latency Lab ── */
export function M15EdgeAiLab({ onInteracted }: LabProps) {
  const [precision, setPrecision] = useState<'fp32' | 'fp16' | 'int8'>('int8');
  const stats = {
    fp32: { mem: '94 MB', ms: '62 ms', acc: '94.8%', fps: 16 },
    fp16: { mem: '47 MB', ms: '29 ms', acc: '94.6%', fps: 34 },
    int8: { mem: '24 MB', ms: '13 ms', acc: '93.9%', fps: 76 },
  }[precision];
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Edge NPU Quantization Comparison</h4>
      <div className="flex gap-2">
        {(['fp32', 'fp16', 'int8'] as const).map((p) => (
          <button key={p} onClick={() => { setPrecision(p); onInteracted(); }} className={precision === p ? btnDark : btnCls}>{p.toUpperCase()}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">MODEL SIZE</span><span className="font-mono font-semibold text-[#111]">{stats.mem}</span></div>
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">LATENCY</span><span className="font-mono font-semibold text-[#111]">{stats.ms}</span></div>
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">mAP ACCURACY</span><span className="font-mono font-semibold text-[#111]">{stats.acc}</span></div>
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">THROUGHPUT</span><span className="font-mono font-semibold text-[#111]">{stats.fps} FPS</span></div>
      </div>
    </div>
  );
}

/* ── L05: AI Decision Logic Rule Engine ── */
export function M15AiDecisionLab({ onInteracted }: LabProps) {
  const [cls, setCls] = useState<'red' | 'blue' | 'unknown'>('red');
  const [conf, setConf] = useState(84);
  const action = conf < 60 ? 'FLAG FOR MANUAL REVIEW (LOW CONFIDENCE)' : cls === 'red' ? 'ROUTE TO BIN A (DEFECT/CLASS-A)' : cls === 'blue' ? 'ROUTE TO BIN B (PASS/CLASS-B)' : 'HOLD CONVEYOR & RE-SCAN';
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">AI Classification → Robot Action Policy</h4>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <div className="flex gap-2">
          {(['red', 'blue', 'unknown'] as const).map((c) => (
            <button key={c} onClick={() => { setCls(c); onInteracted(); }} className={cls === c ? btnDark : btnCls}>{c.toUpperCase()}</button>
          ))}
        </div>
        <label className="block"><span className="font-mono text-[#333]">Confidence: {conf}%</span>
          <input type="range" min={20} max={99} value={conf} onChange={(e) => { setConf(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-3 font-mono text-[12px] flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-[#C7A42E]" />Decision: <strong className="text-[#111]">{action}</strong>
      </div>
    </div>
  );
}

/* ── L06: Intelligent Sorting Closed-Loop Controller ── */
export function M15IntelligentCtrlLab({ onInteracted }: LabProps) {
  const [counts, setCounts] = useState({ a: 0, b: 0, review: 0 });
  const runSort = (kind: 'a' | 'b' | 'review') => { setCounts((c) => ({ ...c, [kind]: c[kind] + 1 })); onInteracted(); };
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h4 className="text-[14px] font-semibold text-[#111]">Closed-Loop Vision Sorting Cell</h4>
        <button onClick={() => { setCounts({ a: 0, b: 0, review: 0 }); onInteracted(); }} className={btnCls}>Reset Counts</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => runSort('a')} className={btnDark}>Feed Red (Class-A)</button>
        <button onClick={() => runSort('b')} className={btnCls}>Feed Blue (Class-B)</button>
        <button onClick={() => runSort('review')} className={btnCls}>Feed Low-Conf Item</button>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center text-[12px]">
        <div className="p-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2]"><div className="text-[10px] font-mono text-[#991B1B]">BIN A (RED)</div><div className="text-xl font-bold text-[#991B1B]">{counts.a}</div></div>
        <div className="p-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]"><div className="text-[10px] font-mono text-[#1E40AF]">BIN B (BLUE)</div><div className="text-xl font-bold text-[#1E40AF]">{counts.b}</div></div>
        <div className="p-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"><div className="text-[10px] font-mono text-[#92400E]">MANUAL REVIEW</div><div className="text-xl font-bold text-[#92400E]">{counts.review}</div></div>
      </div>
      {counts.a + counts.b + counts.review > 0 && (
        <div className="text-[12px] text-[#166534] flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" />Total routed items: {counts.a + counts.b + counts.review}</div>
      )}
    </div>
  );
}
