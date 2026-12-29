import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  BatteryCharging,
  Download,
  Flame,
  Gauge,
  Radio,
  RotateCcw,
  Wifi,
} from 'lucide-react';
import {
  CapstoneProjectState,
  DiagnosticsState,
  RFInterferenceLevel,
  SimStatus,
} from '../../types/studio';
import { buildDegradationCurve } from '../../services/diagnosticsService';

interface DiagnosticsTabProps {
  project: CapstoneProjectState;
  diagnostics: DiagnosticsState;
  simStatus: SimStatus;
  onSetInterference: (level: RFInterferenceLevel) => void;
  onToggleThermalStress: () => void;
  onPingBurst: () => void;
  onResetDiagnostics: () => void;
  onRunSim: () => void;
}

export function DiagnosticsTab({
  project,
  diagnostics,
  simStatus,
  onSetInterference,
  onToggleThermalStress,
  onPingBurst,
  onResetDiagnostics,
  onRunSim,
}: DiagnosticsTabProps) {
  const [selectedActuatorId, setSelectedActuatorId] = useState<string>(
    diagnostics.actuators[0]?.id ?? ''
  );

  const selectedActuator = useMemo(() => {
    return (
      diagnostics.actuators.find((a) => a.id === selectedActuatorId) ??
      diagnostics.actuators[0] ??
      null
    );
  }, [diagnostics.actuators, selectedActuatorId]);

  const degradationCurve = useMemo(
    () => buildDegradationCurve(diagnostics.powerPack),
    [diagnostics.powerPack]
  );

  const avgActuatorHealth = useMemo(() => {
    if (!diagnostics.actuators.length) return 100;
    const sum = diagnostics.actuators.reduce((acc, a) => acc + a.healthPct, 0);
    return sum / diagnostics.actuators.length;
  }, [diagnostics.actuators]);

  const faultCount = diagnostics.actuators.filter((a) => a.status === 'fault').length;
  const warnCount = diagnostics.actuators.filter((a) => a.status === 'warning').length;

  const latestLink = diagnostics.wirelessHistory[diagnostics.wirelessHistory.length - 1];
  const rttStats = useMemo(() => {
    const values = diagnostics.wirelessHistory.map((s) => s.rttMs).sort((a, b) => a - b);
    if (!values.length) return { p50: 0, p95: 0, max: 0 };
    const p50 = values[Math.floor(values.length * 0.5)] ?? 0;
    const p95 = values[Math.min(values.length - 1, Math.floor(values.length * 0.95))] ?? 0;
    const max = values[values.length - 1] ?? 0;
    return { p50, p95, max };
  }, [diagnostics.wirelessHistory]);

  const latencyOverBudget = Boolean(latestLink && latestLink.rttMs > diagnostics.budgetLatencyMs);
  const currentCycleBucket = Math.min(
    1200,
    Math.max(0, Math.round(diagnostics.powerPack.equivalentCycles / 100) * 100)
  );

  const handleExportCsv = () => {
    const lines: string[] = [
      `# CareerPluse Engineering Studio - Hardware Diagnostics Export (${project.code})`,
      `# Simulated Runtime Telemetry | Protocol: ${diagnostics.protocolLabel} (${diagnostics.frequencyLabel})`,
      '',
      'SECTION,ACTUATOR_HEALTH',
      'id,name,part_number,subsystem,status,health_pct,temp_c,max_temp_c,current_a,duty_pct,load,cycles,wear_rate_pct_hr',
      ...diagnostics.actuators.map(
        (a) =>
          `${a.id},"${a.name}",${a.partNumber},${a.subsystem},${a.status},${a.healthPct},${a.temperatureC},${a.maxTempC},${a.currentA},${a.dutyCyclePct},"${a.loadValue}",${a.cycleCount},${a.wearRatePerHr}`
      ),
      '',
      'SECTION,WIRELESS_LATENCY',
      'seq,time,rtt_ms,jitter_ms,rssi_dbm,packet_loss_pct,throughput_kbps',
      ...diagnostics.wirelessHistory.map(
        (w) =>
          `${w.seq},${w.time},${w.rttMs},${w.jitterMs},${w.rssiDbm},${w.packetLossPct},${w.throughputKbps}`
      ),
      '',
      'SECTION,POWER_RUNTIME',
      'time,soc_pct,voltage_v,load_a',
      ...diagnostics.powerHistory.map(
        (p) => `${p.time},${p.socPct},${p.voltageV},${p.loadA}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.code.toLowerCase()}-hardware-diagnostics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header & Runtime Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">
            Simulated Runtime Diagnostics · {diagnostics.protocolLabel} · {diagnostics.frequencyLabel}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">
            Hardware Diagnostics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-[#E7E7E5] bg-white overflow-hidden">
            {(['clear', 'moderate', 'congested'] as RFInterferenceLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSetInterference(lvl)}
                className={`px-2.5 py-1.5 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  diagnostics.interference === lvl
                    ? 'bg-[#171717] text-white'
                    : 'text-[#686868] hover:bg-[#F7F7F5] hover:text-[#171717]'
                }`}
                title={`Simulate ${lvl} RF interference`}
              >
                RF: {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleThermalStress}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
              diagnostics.thermalStressActive
                ? 'bg-[#F2B705] border-[#F2B705] text-[#171717]'
                : 'bg-white border-[#E7E7E5] text-[#171717] hover:bg-[#F0F0ED]'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {diagnostics.thermalStressActive ? 'Thermal Stress On' : 'Thermal Stress'}
          </button>

          <button
            type="button"
            onClick={onPingBurst}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5" />
            Ping Burst
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={onResetDiagnostics}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E7E7E5] bg-white text-xs text-[#686868] hover:text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
            title="Reset hardware diagnostics"
            aria-label="Reset hardware diagnostics"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Simulation Idle Advisory */}
      {simStatus !== 'running' && (
        <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#686868]">
            Simulation is currently <strong className="text-[#171717] uppercase font-mono">{simStatus}</strong>. Diagnostics show live resting baselines; run the simulation to stream thermal load, drain, and latency dynamics.
          </span>
          <button
            type="button"
            onClick={onRunSim}
            className="px-3 py-1.5 rounded-md bg-[#F2B705] hover:bg-[#DFA600] text-[#171717] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Start Simulation
          </button>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Avg Actuator Health"
          value={`${avgActuatorHealth.toFixed(1)}%`}
          sub={
            faultCount > 0
              ? `${faultCount} fault · ${warnCount} warning`
              : warnCount > 0
              ? `${warnCount} warning · all online`
              : 'All actuators nominal'
          }
          alert={faultCount > 0 ? 'fault' : warnCount > 0 ? 'warn' : 'ok'}
        />
        <SummaryCard
          label={diagnostics.powerPack.chemistry}
          value={`${diagnostics.powerPack.socPct.toFixed(1)}% SoC`}
          sub={`SoH ${diagnostics.powerPack.sohPct.toFixed(1)}% · ${diagnostics.powerPack.voltageV.toFixed(1)} V · ${diagnostics.powerPack.tempC.toFixed(1)}°C`}
          alert={diagnostics.powerPack.socPct < 25 ? 'warn' : 'ok'}
        />
        <SummaryCard
          label="Wireless RTT Latency"
          value={latestLink ? `${latestLink.rttMs.toFixed(1)} ms` : '—'}
          sub={`Budget ${diagnostics.budgetLatencyMs} ms · Jitter ${latestLink?.jitterMs.toFixed(1) ?? '0.0'} ms`}
          alert={latencyOverBudget ? 'warn' : 'ok'}
        />
        <SummaryCard
          label="Link Quality & Loss"
          value={`${latestLink?.packetLossPct.toFixed(2) ?? '0.00'}%`}
          sub={`RSSI ${latestLink?.rssiDbm ?? '—'} dBm · ${diagnostics.packetsDropped}/${diagnostics.packetsSent} dropped`}
          alert={latestLink && latestLink.packetLossPct >= 2 ? 'fault' : 'ok'}
        />
      </div>

      {/* SECTION 1: Actuator Health Matrix & Detail Strip */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#E7E7E5] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E7E7E5] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#171717]">
              Actuator Health &amp; Load Telemetry
            </h2>
            <Gauge className="w-4 h-4 text-[#686868]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F5] text-[#686868] border-b border-[#E7E7E5]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Actuator</th>
                  <th className="px-3 py-2.5 font-medium">State</th>
                  <th className="px-3 py-2.5 font-medium w-32">Health</th>
                  <th className="px-3 py-2.5 font-medium text-right">Temp</th>
                  <th className="px-3 py-2.5 font-medium text-right">Current</th>
                  <th className="px-4 py-2.5 font-medium text-right">Output</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E7E5] font-mono tabular-nums">
                {diagnostics.actuators.map((act) => {
                  const selected = selectedActuator?.id === act.id;
                  const stateColor =
                    act.status === 'fault'
                      ? 'text-[#DC2626]'
                      : act.status === 'warning'
                      ? 'text-[#B48600]'
                      : act.status === 'offline'
                      ? 'text-[#686868]'
                      : 'text-[#16A34A]';
                  const barColor =
                    act.status === 'fault'
                      ? 'bg-[#DC2626]'
                      : act.status === 'warning'
                      ? 'bg-[#F2B705]'
                      : act.status === 'offline'
                      ? 'bg-[#A3A39E]'
                      : 'bg-[#171717]';
                  return (
                    <tr
                      key={act.id}
                      onClick={() => setSelectedActuatorId(act.id)}
                      className={`cursor-pointer transition-colors ${
                        selected ? 'bg-[#F2B705]/10' : 'hover:bg-[#F7F7F5]/70'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-sans">
                        <span className="font-medium text-[#171717] block">{act.name}</span>
                        <span className="text-[11px] font-mono text-[#686868]">{act.subsystem}</span>
                      </td>
                      <td className={`px-3 py-2.5 font-sans text-[11px] font-semibold uppercase ${stateColor}`}>
                        {act.status}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#F0F0ED] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${Math.max(0, Math.min(100, act.healthPct))}%` }}
                            />
                          </div>
                          <span className="w-10 text-right text-[11px] text-[#171717]">
                            {act.healthPct.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right ${
                          act.temperatureC >= act.maxTempC * 0.8 ? 'text-[#B48600] font-semibold' : 'text-[#171717]'
                        }`}
                      >
                        {act.temperatureC.toFixed(1)}°C
                      </td>
                      <td className="px-3 py-2.5 text-right text-[#171717]">
                        {act.currentA.toFixed(2)} A
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#686868]">
                        {act.loadValue}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Actuator Detail */}
        <div className="lg:col-span-4 bg-white border border-[#E7E7E5] rounded-lg p-5 flex flex-col justify-between space-y-4">
          {selectedActuator ? (
            <>
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-[#686868]">
                  {selectedActuator.partNumber} · {selectedActuator.subsystem}
                </p>
                <h3 className="font-display text-base font-semibold text-[#171717]">
                  {selectedActuator.name}
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <BarGauge
                  label="Thermal Margin"
                  valueLabel={`${selectedActuator.temperatureC.toFixed(1)} / ${selectedActuator.maxTempC}°C`}
                  pct={(selectedActuator.temperatureC / selectedActuator.maxTempC) * 100}
                  warn={selectedActuator.temperatureC >= selectedActuator.maxTempC * 0.8}
                />
                <BarGauge
                  label="Current Draw Ratio"
                  valueLabel={`${selectedActuator.currentA.toFixed(2)} / ${selectedActuator.ratedCurrentA.toFixed(1)} A`}
                  pct={(selectedActuator.currentA / selectedActuator.ratedCurrentA) * 100}
                  warn={selectedActuator.currentA >= selectedActuator.ratedCurrentA * 0.82}
                />
                <BarGauge
                  label="Duty Cycle"
                  valueLabel={`${selectedActuator.dutyCyclePct}%`}
                  pct={selectedActuator.dutyCyclePct}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E7E7E5] font-mono tabular-nums text-[11px]">
                <div className="p-2.5 rounded bg-[#F7F7F5]">
                  <span className="text-[#686868] block">Cycles</span>
                  <span className="font-semibold text-[#171717]">
                    {selectedActuator.cycleCount.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5 rounded bg-[#F7F7F5]">
                  <span className="text-[#686868] block">Wear Rate</span>
                  <span className="font-semibold text-[#171717]">
                    {selectedActuator.wearRatePerHr.toFixed(2)}%/hr
                  </span>
                </div>
              </div>

              {selectedActuator.faultNote ? (
                <div className="p-2.5 rounded bg-[#FEF9C3] border border-[#F2B705]/40 text-[11px] text-[#171717] leading-relaxed">
                  {selectedActuator.faultNote}
                </div>
              ) : (
                <p className="text-[11px] text-[#686868]">
                  Operating inside rated thermal and torque limits.
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-[#686868]">Select an actuator row to inspect metrics.</p>
          )}
        </div>
      </section>

      {/* SECTION 2: Battery / Power Degradation Curves */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#171717]">
                Battery Degradation Curve (0–1,200 Cycles)
              </h2>
              <p className="text-xs text-[#686868] mt-0.5">
                {diagnostics.powerPack.label} · Stress factor{' '}
                <span className="font-mono tabular-nums text-[#171717]">
                  {diagnostics.powerPack.stressFactor.toFixed(2)}×
                </span>{' '}
                · R<sub>int</sub>{' '}
                <span className="font-mono tabular-nums text-[#171717]">
                  {diagnostics.powerPack.internalResistanceMohm.toFixed(1)} mΩ
                </span>
              </p>
            </div>
            <BatteryCharging className="w-4 h-4 text-[#686868] shrink-0" />
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={degradationCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E7E5" />
                <XAxis
                  dataKey="cycles"
                  tick={{ fontSize: 11, fill: '#686868' }}
                  label={{ value: 'Charge Cycles', position: 'insideBottom', offset: -2, fontSize: 10, fill: '#686868' }}
                />
                <YAxis
                  domain={[55, 102]}
                  tick={{ fontSize: 11, fill: '#686868' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E7E5',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine
                  y={80}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  label={{ value: '80% EOL', position: 'right', fontSize: 10, fill: '#DC2626' }}
                />
                <ReferenceLine
                  x={currentCycleBucket}
                  stroke="#171717"
                  strokeDasharray="3 3"
                  label={{ value: 'Now', position: 'top', fontSize: 10, fill: '#171717' }}
                />
                <Line
                  type="monotone"
                  dataKey="nominalPct"
                  name="Nominal Aging (%)"
                  stroke="#171717"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="projectedPct"
                  name="Current Stress Projection (%)"
                  stroke="#F2B705"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#171717]">
                Runtime SoC &amp; Bus Load
              </h2>
              <p className="text-xs text-[#686868] mt-0.5 font-mono tabular-nums">
                {diagnostics.powerPack.voltageV.toFixed(2)} V · {diagnostics.powerPack.currentA.toFixed(2)} A · Eq. Cycle {diagnostics.powerPack.equivalentCycles.toFixed(1)}
              </p>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={diagnostics.powerHistory.slice(-30)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E7E5" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#686868' }} />
                <YAxis
                  yAxisId="soc"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#686868' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  yAxisId="load"
                  orientation="right"
                  tick={{ fontSize: 10, fill: '#686868' }}
                  tickFormatter={(v) => `${v}A`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E7E5',
                    borderRadius: 6,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  yAxisId="soc"
                  type="monotone"
                  dataKey="socPct"
                  name="SoC (%)"
                  stroke="#171717"
                  fill="#F2B705"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Line
                  yAxisId="load"
                  type="monotone"
                  dataKey="loadA"
                  name="Current Draw (A)"
                  stroke="#0284C7"
                  strokeWidth={1.8}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* SECTION 3: Wireless Telemetry Latency & Jitter */}
      <section className="bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#171717]">
              Wireless Telemetry Latency &amp; Jitter
            </h2>
            <p className="text-xs text-[#686868] mt-0.5">
              {diagnostics.protocolLabel} · {diagnostics.frequencyLabel} · Control-loop RTT budget:{' '}
              <span className="font-mono text-[#171717] tabular-nums">{diagnostics.budgetLatencyMs} ms</span>
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#686868]">
            <span>
              p50 <strong className="text-[#171717]">{rttStats.p50.toFixed(1)}ms</strong>
            </span>
            <span>
              p95 <strong className="text-[#171717]">{rttStats.p95.toFixed(1)}ms</strong>
            </span>
            <span>
              max <strong className={rttStats.max > diagnostics.budgetLatencyMs ? 'text-[#DC2626]' : 'text-[#171717]'}>{rttStats.max.toFixed(1)}ms</strong>
            </span>
            <Wifi className="w-4 h-4 text-[#686868] hidden sm:block" />
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={diagnostics.wirelessHistory.slice(-36)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E7E5" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#686868' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#686868' }}
                tickFormatter={(v) => `${v}ms`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E7E7E5',
                  borderRadius: 6,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine
                y={diagnostics.budgetLatencyMs}
                stroke="#DC2626"
                strokeDasharray="4 4"
                label={{ value: 'Budget', position: 'right', fontSize: 10, fill: '#DC2626' }}
              />
              <Line
                type="monotone"
                dataKey="rttMs"
                name="RTT Latency (ms)"
                stroke="#171717"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="jitterMs"
                name="Jitter (ms)"
                stroke="#F2B705"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E7E7E5] text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded bg-[#F7F7F5]">
            <span className="text-[#686868] block text-[10px] font-sans">Signal Strength (RSSI)</span>
            <span className="font-semibold text-[#171717]">{latestLink?.rssiDbm ?? '—'} dBm</span>
          </div>
          <div className="p-2.5 rounded bg-[#F7F7F5]">
            <span className="text-[#686868] block text-[10px] font-sans">Link Throughput</span>
            <span className="font-semibold text-[#171717]">{latestLink?.throughputKbps ?? 0} kbps</span>
          </div>
          <div className="p-2.5 rounded bg-[#F7F7F5]">
            <span className="text-[#686868] block text-[10px] font-sans">Packets Transmitted</span>
            <span className="font-semibold text-[#171717]">{diagnostics.packetsSent}</span>
          </div>
          <div className="p-2.5 rounded bg-[#F7F7F5]">
            <span className="text-[#686868] block text-[10px] font-sans">Packets Dropped</span>
            <span className={`font-semibold ${diagnostics.packetsDropped > 0 ? 'text-[#B48600]' : 'text-[#171717]'}`}>
              {diagnostics.packetsDropped}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  sub,
  alert = 'ok',
}: {
  label: string;
  value: string;
  sub: string;
  alert?: 'ok' | 'warn' | 'fault';
}) {
  return (
    <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3.5">
      <p className="text-xs text-[#686868]">{label}</p>
      <p
        className={`font-mono text-xl font-semibold mt-1 tabular-nums ${
          alert === 'fault'
            ? 'text-[#DC2626]'
            : alert === 'warn'
            ? 'text-[#B48600]'
            : 'text-[#171717]'
        }`}
      >
        {value}
      </p>
      <p className="text-[11px] font-mono text-[#686868] mt-1 truncate tabular-nums">{sub}</p>
    </div>
  );
}

function BarGauge({
  label,
  valueLabel,
  pct,
  warn = false,
}: {
  label: string;
  valueLabel: string;
  pct: number;
  warn?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#686868]">{label}</span>
        <span className={`font-mono tabular-nums ${warn ? 'text-[#B48600] font-semibold' : 'text-[#171717]'}`}>
          {valueLabel}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[#F0F0ED] overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${warn ? 'bg-[#F2B705]' : 'bg-[#171717]'}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
