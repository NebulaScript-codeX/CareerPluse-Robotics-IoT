import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, Trash2 } from 'lucide-react';
import { validateTelemetryPayload } from '../../../platform/engine/iotSimulationEngine';

interface DataLifecycleLabProps {
  onInteracted: () => void;
}

interface PipelineRecord {
  id: string;
  time: string;
  rawTemp?: number;
  processedTemp?: number;
  humidityPct?: number;
  valid: boolean;
  duplicate: boolean;
  stageReached: string;
  errors: string[];
}

const STAGES = ['Sensor', 'Gateway', 'Broker', 'Validator', 'Time-Series DB', 'Dashboard'];

export function DataLifecycleLab({ onInteracted }: DataLifecycleLabProps) {
  const [seq, setSeq] = useState(1);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [rawInput, setRawInput] = useState('{"msgId":"m-101","deviceId":"esp32-lab-01","temperatureC":24.6,"humidityPct":58}');
  const [records, setRecords] = useState<PipelineRecord[]>([]);
  const [activeStage, setActiveStage] = useState<number>(-1);

  const ingestRaw = (jsonStr: string) => {
    onInteracted();
    const seen = new Set(seenIds);
    const result = validateTelemetryPayload(jsonStr, seen);
    const msgId =
      result.parsed && typeof result.parsed.msgId === 'string' ? result.parsed.msgId : '';

    if (result.valid && msgId) {
      setSeenIds((prev) => [...prev, msgId]);
    }

    setActiveStage(result.valid ? 5 : 3);
    const rec: PipelineRecord = {
      id: `${Date.now()}-${seq}`,
      time: new Date().toLocaleTimeString(),
      rawTemp: typeof result.parsed?.temperatureC === 'number' ? result.parsed.temperatureC : undefined,
      processedTemp: typeof result.processed?.temperatureC === 'number' ? result.processed.temperatureC : undefined,
      humidityPct: typeof result.parsed?.humidityPct === 'number' ? result.parsed.humidityPct : undefined,
      valid: result.valid,
      duplicate: result.duplicate,
      stageReached: result.valid ? 'Dashboard' : 'Validator (Rejected)',
      errors: result.errors,
    };
    setRecords((prev) => [rec, ...prev].slice(0, 20));
    setSeq((s) => s + 1);
  };

  const generateValidReading = () => {
    const t = +(20 + ((seq * 1.9) % 14)).toFixed(1);
    const h = 45 + ((seq * 7) % 35);
    const payload = JSON.stringify({
      msgId: `m-${100 + seq}`,
      deviceId: 'esp32-lab-01',
      temperatureC: t,
      humidityPct: h,
    });
    setRawInput(payload);
    ingestRaw(payload);
  };

  const injectInvalid = (kind: 'syntax' | 'range' | 'duplicate') => {
    if (kind === 'syntax') {
      const bad = '{"deviceId":"esp32-lab-01", temperatureC: }';
      setRawInput(bad);
      ingestRaw(bad);
    } else if (kind === 'range') {
      const bad = JSON.stringify({ msgId: `bad-${seq}`, deviceId: 'esp32-lab-01', temperatureC: 240, humidityPct: 135 });
      setRawInput(bad);
      ingestRaw(bad);
    } else {
      const dupId = seenIds[0] ?? 'm-101';
      const dup = JSON.stringify({ msgId: dupId, deviceId: 'esp32-lab-01', temperatureC: 24.6, humidityPct: 58 });
      setRawInput(dup);
      ingestRaw(dup);
    }
  };

  const chartPoints = records
    .filter((r) => typeof r.processedTemp === 'number')
    .slice(0, 12)
    .reverse();

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 07 · End-to-End Telemetry Pipeline
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">IoT Data Lifecycle &amp; Validation Lab</h4>
        </div>
        <button
          onClick={() => {
            setRecords([]);
            setSeenIds([]);
            setActiveStage(-1);
          }}
          className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[11px] text-[#5C5C58] hover:text-[#141414]"
        >
          <Trash2 className="h-3 w-3" /> Clear
        </button>
      </div>

      {/* Pipeline Stages */}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {STAGES.map((stage, idx) => {
          const ok = activeStage >= idx;
          const fail = activeStage === 3 && idx === 3 && records[0] && !records[0].valid;
          return (
            <div
              key={stage}
              className={`border px-2 py-1.5 text-center font-mono text-[10px] font-medium ${
                fail
                  ? 'border-[#B42318] bg-[#FEF3F2] text-[#B42318]'
                  : ok
                    ? 'border-[#1D6E48] bg-[#EFFAF4] text-[#1D6E48]'
                    : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#5C5C58]'
              }`}
            >
              {idx + 1}. {stage}
            </div>
          );
        })}
      </div>

      {/* Quick Injectors */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={generateValidReading}
          className="flex items-center gap-1 bg-[#141414] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
        >
          <Play className="h-3 w-3" /> Generate Valid Packet
        </button>
        <button
          onClick={() => injectInvalid('syntax')}
          className="border border-[#F3C6C3] bg-[#FEF3F2] px-2.5 py-1.5 text-[11px] font-medium text-[#B42318]"
        >
          Inject Bad JSON
        </button>
        <button
          onClick={() => injectInvalid('range')}
          className="border border-[#F3C6C3] bg-[#FEF3F2] px-2.5 py-1.5 text-[11px] font-medium text-[#B42318]"
        >
          Inject Out-of-Range
        </button>
        <button
          onClick={() => injectInvalid('duplicate')}
          className="border border-[#E5D6B2] bg-[#FBF7EB] px-2.5 py-1.5 text-[11px] font-medium text-[#855B14]"
        >
          Inject Duplicate msgId
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            onInteracted();
          }}
          className="flex-1 border border-[#DCDCD6] bg-[#17191E] px-3 py-2 font-mono text-[11px] text-[#E5E7EB]"
          aria-label="Raw JSON telemetry payload"
        />
        <button
          onClick={() => ingestRaw(rawInput)}
          className="border border-[#141414] bg-white px-4 py-2 text-[11.5px] font-semibold text-[#141414] hover:bg-[#F6F6F4]"
        >
          Process JSON
        </button>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <div className="lg:col-span-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#5C5C58]">
            Verified Temperature Trend (°C)
          </div>
          {chartPoints.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-[11px] text-[#8E8E88]">
              Generate valid packets to plot verified readings.
            </div>
          ) : (
            <svg viewBox="0 0 260 110" className="h-32 w-full">
              <line x1="20" y1="95" x2="250" y2="95" stroke="#DCDCD6" />
              <line x1="20" y1="15" x2="20" y2="95" stroke="#DCDCD6" />
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth="2"
                points={chartPoints
                  .map((pt, i) => {
                    const x = chartPoints.length === 1 ? 135 : 26 + (i / (chartPoints.length - 1)) * 218;
                    const y = 90 - Math.min(1, Math.max(0, ((pt.processedTemp ?? 20) - 10) / 30)) * 70;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {chartPoints.map((pt, i) => {
                const x = chartPoints.length === 1 ? 135 : 26 + (i / (chartPoints.length - 1)) * 218;
                const y = 90 - Math.min(1, Math.max(0, ((pt.processedTemp ?? 20) - 10) / 30)) * 70;
                return <circle key={pt.id} cx={x} cy={y} r="3.5" fill="#1D6E48" />;
              })}
              <text x="2" y="20" fontSize="8" fill="#8E8E88">40°</text>
              <text x="2" y="95" fontSize="8" fill="#8E8E88">10°</text>
            </svg>
          )}
        </div>

        <div className="lg:col-span-3 border border-[#DCDCD6]">
          <div className="border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 font-mono text-[10px] uppercase text-[#5C5C58]">
            Pipeline Ingestion Table ({records.length})
          </div>
          <div className="cp-scroll max-h-40 divide-y divide-[#EEEEEB] overflow-y-auto text-[11px]">
            {records.length === 0 ? (
              <div className="px-3 py-5 text-center text-[#8E8E88]">No telemetry processed yet.</div>
            ) : (
              records.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-2 px-3 py-2">
                  <div className="flex items-start gap-1.5">
                    {r.valid ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                    )}
                    <div>
                      <div className="font-mono text-[10.5px] font-semibold text-[#141414]">
                        {r.stageReached}{' '}
                        {typeof r.processedTemp === 'number' && `· ${r.processedTemp}°C / ${r.humidityPct ?? '--'}%`}
                      </div>
                      {r.errors.length > 0 && <div className="text-[10.5px] text-[#B42318]">{r.errors.join(' ')}</div>}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#8E8E88]">{r.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
