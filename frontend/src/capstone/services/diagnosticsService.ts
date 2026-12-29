import {
  ActuatorDiagnostic,
  AgricultureTelemetrySnapshot,
  CapstoneProjectState,
  DegradationCurvePoint,
  DiagnosticsState,
  FactoryTelemetrySnapshot,
  PowerPackState,
  RFInterferenceLevel,
  SimStatus,
  WarehouseTelemetrySnapshot,
} from '../types/studio';
import { formatTime } from '../utils/cn';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function isModuleEnabled(project: CapstoneProjectState, keyword: string): boolean {
  const found = project.components.find((c) =>
    `${c.id} ${c.name} ${c.category}`.toLowerCase().includes(keyword.toLowerCase())
  );
  return found ? found.enabled : true;
}

function createInitialActuators(project: CapstoneProjectState): ActuatorDiagnostic[] {
  if (project.id === 'warehouse') {
    return [
      {
        id: 'bldc-l',
        name: 'Left Drive BLDC',
        partNumber: 'MAXON-EC45-L',
        subsystem: 'Traction',
        status: 'nominal',
        healthPct: 97.4,
        temperatureC: 31.2,
        maxTempC: 75,
        currentA: 0.4,
        ratedCurrentA: 12.0,
        dutyCyclePct: 0,
        loadLabel: 'Torque',
        loadValue: '0.3 Nm',
        cycleCount: 1420,
        wearRatePerHr: 0.04,
      },
      {
        id: 'bldc-r',
        name: 'Right Drive BLDC',
        partNumber: 'MAXON-EC45-R',
        subsystem: 'Traction',
        status: 'nominal',
        healthPct: 96.8,
        temperatureC: 32.0,
        maxTempC: 75,
        currentA: 0.4,
        ratedCurrentA: 12.0,
        dutyCyclePct: 0,
        loadLabel: 'Torque',
        loadValue: '0.3 Nm',
        cycleCount: 1418,
        wearRatePerHr: 0.04,
      },
      {
        id: 'lift-z',
        name: 'Dual Mast Lift Actuator',
        partNumber: 'LINAK-LA36',
        subsystem: 'Payload',
        status: 'nominal',
        healthPct: 95.2,
        temperatureC: 28.5,
        maxTempC: 65,
        currentA: 0.1,
        ratedCurrentA: 8.5,
        dutyCyclePct: 0,
        loadLabel: 'Force',
        loadValue: '120 N',
        cycleCount: 684,
        wearRatePerHr: 0.06,
      },
      {
        id: 'brk-01',
        name: 'Fail-Safe Brake Solenoid',
        partNumber: 'KEB-08B',
        subsystem: 'Safety',
        status: 'nominal',
        healthPct: 98.9,
        temperatureC: 26.8,
        maxTempC: 70,
        currentA: 0.25,
        ratedCurrentA: 2.0,
        dutyCyclePct: 12,
        loadLabel: 'Hold',
        loadValue: '14 Nm',
        cycleCount: 2104,
        wearRatePerHr: 0.02,
      },
      {
        id: 'ldr-drv',
        name: 'LiDAR Turret Motor',
        partNumber: 'RPLIDAR-S2-DRV',
        subsystem: 'Perception',
        status: isModuleEnabled(project, 'lidar') ? 'nominal' : 'offline',
        healthPct: 98.1,
        temperatureC: 34.1,
        maxTempC: 60,
        currentA: isModuleEnabled(project, 'lidar') ? 0.55 : 0,
        ratedCurrentA: 1.5,
        dutyCyclePct: isModuleEnabled(project, 'lidar') ? 65 : 0,
        loadLabel: 'RPM',
        loadValue: isModuleEnabled(project, 'lidar') ? '600 rpm' : '0 rpm',
        cycleCount: 8420,
        wearRatePerHr: 0.03,
      },
    ];
  }

  if (project.id === 'agriculture') {
    return [
      {
        id: 'pmp-01',
        name: 'Main Booster Pump',
        partNumber: 'GRF-CM3-4',
        subsystem: 'Hydraulics',
        status: 'nominal',
        healthPct: 94.6,
        temperatureC: 29.4,
        maxTempC: 70,
        currentA: 0.2,
        ratedCurrentA: 6.5,
        dutyCyclePct: 0,
        loadLabel: 'Pressure',
        loadValue: '0.2 bar',
        cycleCount: 912,
        wearRatePerHr: 0.07,
      },
      ...['A', 'B', 'C', 'D'].map((z, idx) => ({
        id: `vlv-${z.toLowerCase()}`,
        name: `Zone ${z} Solenoid Valve`,
        partNumber: `HNT-PGV-10${idx + 1}`,
        subsystem: `Zone ${z}`,
        status: 'nominal' as const,
        healthPct: round1(98.2 - idx * 0.8),
        temperatureC: round1(25.5 + idx * 0.6),
        maxTempC: 60,
        currentA: 0.02,
        ratedCurrentA: 1.1,
        dutyCyclePct: 0,
        loadLabel: 'Flow',
        loadValue: '0.0 L/m',
        cycleCount: 410 + idx * 38,
        wearRatePerHr: 0.03,
      })),
    ];
  }

  return [
    {
      id: 'ax-j1',
      name: 'J1 Base Rotation Servo',
      partNumber: 'KUKA-SIM-J1',
      subsystem: '6-Axis Arm',
      status: 'nominal',
      healthPct: 96.4,
      temperatureC: 36.2,
      maxTempC: 80,
      currentA: 1.1,
      ratedCurrentA: 14.0,
      dutyCyclePct: 14,
      loadLabel: 'Torque',
      loadValue: '6.2 Nm',
      cycleCount: 4320,
      wearRatePerHr: 0.05,
    },
    {
      id: 'ax-j2',
      name: 'J2 Shoulder Servo',
      partNumber: 'KUKA-SIM-J2',
      subsystem: '6-Axis Arm',
      status: 'nominal',
      healthPct: 94.1,
      temperatureC: 39.5,
      maxTempC: 80,
      currentA: 1.6,
      ratedCurrentA: 16.0,
      dutyCyclePct: 22,
      loadLabel: 'Torque',
      loadValue: '12.4 Nm',
      cycleCount: 4318,
      wearRatePerHr: 0.07,
    },
    {
      id: 'ax-j3',
      name: 'J3 Elbow Servo',
      partNumber: 'KUKA-SIM-J3',
      subsystem: '6-Axis Arm',
      status: 'nominal',
      healthPct: 95.8,
      temperatureC: 35.1,
      maxTempC: 80,
      currentA: 0.9,
      ratedCurrentA: 12.0,
      dutyCyclePct: 16,
      loadLabel: 'Torque',
      loadValue: '5.1 Nm',
      cycleCount: 4315,
      wearRatePerHr: 0.05,
    },
    {
      id: 'grp-01',
      name: 'Parallel-Jaw Gripper',
      partNumber: 'SCHUNK-EGK25',
      subsystem: 'End Effector',
      status: 'nominal',
      healthPct: 97.6,
      temperatureC: 29.8,
      maxTempC: 65,
      currentA: 0.2,
      ratedCurrentA: 3.2,
      dutyCyclePct: 8,
      loadLabel: 'Clamp',
      loadValue: '42 N',
      cycleCount: 3890,
      wearRatePerHr: 0.04,
    },
    {
      id: 'cnv-drv',
      name: 'Conveyor Drive Motor',
      partNumber: 'SEW-DRN80',
      subsystem: 'Transport',
      status: 'nominal',
      healthPct: 93.7,
      temperatureC: 38.4,
      maxTempC: 75,
      currentA: 0.8,
      ratedCurrentA: 9.5,
      dutyCyclePct: 12,
      loadLabel: 'Torque',
      loadValue: '3.9 Nm',
      cycleCount: 6180,
      wearRatePerHr: 0.06,
    },
  ];
}

function createInitialPowerPack(project: CapstoneProjectState): PowerPackState {
  if (project.id === 'warehouse') {
    return {
      label: '48V Traction Battery Pack',
      chemistry: 'LiFePO₄ · 40 Ah',
      nominalVoltageV: 48.0,
      voltageV: 50.8,
      socPct: 92.0,
      sohPct: 94.8,
      currentA: 1.4,
      internalResistanceMohm: 28.4,
      tempC: 29.5,
      equivalentCycles: 284,
      stressFactor: 1.0,
    };
  }
  if (project.id === 'agriculture') {
    return {
      label: '12V Solar Telemetry Bank',
      chemistry: 'Li-Ion / AGM · 28 Ah',
      nominalVoltageV: 12.6,
      voltageV: 12.9,
      socPct: 86.0,
      sohPct: 96.2,
      currentA: 0.35,
      internalResistanceMohm: 41.2,
      tempC: 27.8,
      equivalentCycles: 196,
      stressFactor: 1.0,
    };
  }
  return {
    label: '24V Control UPS Bus',
    chemistry: 'LiFePO₄ UPS · 20 Ah',
    nominalVoltageV: 24.0,
    voltageV: 25.4,
    socPct: 98.0,
    sohPct: 97.1,
    currentA: 2.1,
    internalResistanceMohm: 19.6,
    tempC: 31.2,
    equivalentCycles: 168,
    stressFactor: 1.0,
  };
}

export function createInitialDiagnostics(project: CapstoneProjectState): DiagnosticsState {
  const now = Date.now();
  const timeStr = formatTime(now).slice(0, 8);
  const powerPack = createInitialPowerPack(project);

  const linkMeta =
    project.id === 'warehouse'
      ? { protocolLabel: 'Wi-Fi 6 · ROS2 DDS', frequencyLabel: '5.2 GHz', budgetLatencyMs: 35, rtt: 14, rssi: -52, kbps: 420 }
      : project.id === 'agriculture'
      ? { protocolLabel: 'LoRaWAN · EU868', frequencyLabel: '868 MHz', budgetLatencyMs: 120, rtt: 64, rssi: -84, kbps: 18 }
      : { protocolLabel: 'PROFINET Wireless', frequencyLabel: '5.5 GHz', budgetLatencyMs: 25, rtt: 9, rssi: -48, kbps: 780 };

  return {
    protocolLabel: linkMeta.protocolLabel,
    frequencyLabel: linkMeta.frequencyLabel,
    budgetLatencyMs: linkMeta.budgetLatencyMs,
    actuators: createInitialActuators(project),
    powerPack,
    powerHistory: [
      { time: timeStr, socPct: powerPack.socPct, voltageV: powerPack.voltageV, loadA: powerPack.currentA },
    ],
    wirelessHistory: [
      {
        time: timeStr,
        seq: 1,
        rttMs: linkMeta.rtt,
        jitterMs: round1(linkMeta.rtt * 0.12),
        rssiDbm: linkMeta.rssi,
        packetLossPct: 0,
        throughputKbps: linkMeta.kbps,
      },
    ],
    packetsSent: 1,
    packetsDropped: 0,
    thermalStressActive: false,
    interference: 'clear',
    lastUpdatedAt: now,
  };
}

export function buildDegradationCurve(pack: PowerPackState): DegradationCurvePoint[] {
  const maxCycles = 1200;
  const step = 100;
  const points: DegradationCurvePoint[] = [];
  for (let c = 0; c <= maxCycles; c += step) {
    // Realistic nonlinear calendar + cycle aging curve (solid knee after ~900 cycles)
    const nominalFade = 0.0085 * c + Math.pow(c / 1200, 2.15) * 8.2;
    const stressedFade = nominalFade * pack.stressFactor;
    points.push({
      cycles: c,
      nominalPct: round1(clamp(100 - nominalFade, 62, 100)),
      projectedPct: round1(clamp(100 - stressedFade, 54, 100)),
    });
  }
  return points;
}

export function stepDiagnosticsState(
  prev: DiagnosticsState,
  project: CapstoneProjectState,
  simStatus: SimStatus,
  warehouseSnap: WarehouseTelemetrySnapshot | null,
  agricultureSnap: AgricultureTelemetrySnapshot | null,
  factorySnap: FactoryTelemetrySnapshot | null,
  interferenceOverride?: RFInterferenceLevel
): DiagnosticsState {
  const now = Date.now();
  const timeStr = formatTime(now).slice(0, 8);
  const running = simStatus === 'running';
  const interference = interferenceOverride ?? prev.interference;
  const stressBoost = prev.thermalStressActive ? 1.55 : 1.0;

  // Deterministic pseudo-noise helper so values feel organic yet stable
  const wave = Math.sin(now / 1300) * 0.5 + Math.cos(now / 710) * 0.5;
  const rand = (Math.random() - 0.5);

  const nextActuators = prev.actuators.map((act, idx) => {
    const enabled =
      act.id === 'ldr-drv' ? isModuleEnabled(project, 'lidar') : true;

    if (!enabled) {
      return {
        ...act,
        status: 'offline' as const,
        currentA: 0,
        dutyCyclePct: 0,
        temperatureC: round1(Math.max(24, act.temperatureC - 0.3)),
        loadValue: 'Offline',
        faultNote: 'Component disabled in Components module.',
      };
    }

    let loadFactor = 0.08;
    let faultNote: string | undefined;
    let forceFault = false;

    if (project.id === 'warehouse') {
      const spd = running ? (warehouseSnap?.speed ?? project.warehouseConfig.maxSpeed * 0.7) : 0;
      const ratio = clamp(spd / 4.0, 0, 1);
      if (act.id === 'bldc-l' || act.id === 'bldc-r') {
        loadFactor = running ? 0.25 + ratio * 0.58 : 0.04;
        if (warehouseSnap?.missionState === 'Collision Fault') {
          loadFactor = 0.92;
          forceFault = true;
          faultNote = 'Stall torque spike detected during collision event.';
        } else if (warehouseSnap?.missionState === 'Avoiding Obstacle') {
          loadFactor += 0.14;
        }
      } else if (act.id === 'lift-z') {
        loadFactor = running ? (warehouseSnap?.missionState === 'Delivering' ? 0.72 : 0.16) : 0.03;
      } else if (act.id === 'brk-01') {
        loadFactor = running ? 0.18 : 0.45;
      } else if (act.id === 'ldr-drv') {
        loadFactor = running ? 0.68 : 0.28;
      }
    } else if (project.id === 'agriculture') {
      if (act.id === 'pmp-01') {
        const flow = agricultureSnap?.totalFlowLpm ?? 0;
        loadFactor = running && agricultureSnap?.pumpActive ? clamp(0.35 + flow / 32, 0.35, 0.9) : 0.03;
        if (project.agricultureConfig.scenario === 'heatwave' && running) loadFactor += 0.08;
      } else {
        const zIdx = ['vlv-a', 'vlv-b', 'vlv-c', 'vlv-d'].indexOf(act.id);
        const z = zIdx >= 0 ? agricultureSnap?.zones[zIdx] : undefined;
        loadFactor = running && z?.valveOpen ? 0.65 : 0.02;
      }
    } else {
      const jamFault =
        project.factoryConfig.faultScenario === 'conveyor_jam' &&
        !project.factoryConfig.correctiveActionApplied;
      const overloadFault =
        project.factoryConfig.faultScenario === 'arm_overload' &&
        !project.factoryConfig.correctiveActionApplied;

      if (act.id === 'cnv-drv') {
        loadFactor = running
          ? clamp(0.28 + (project.factoryConfig.conveyorSpeed / 3.0) * 0.45, 0.2, 0.95)
          : 0.05;
        if (jamFault && running) {
          loadFactor = 0.96;
          forceFault = true;
          faultNote = 'Conveyor jam over-current detected — apply corrective action.';
        }
      } else if (act.id.startsWith('ax-j')) {
        loadFactor = running
          ? clamp(0.26 + (project.factoryConfig.robotCycleSpeed / 2.0) * 0.42 + idx * 0.04, 0.2, 0.9)
          : 0.08;
        if (overloadFault && running && (act.id === 'ax-j2' || act.id === 'ax-j3')) {
          loadFactor = 0.98;
          forceFault = true;
          faultNote = 'Servo torque envelope exceeded (arm overload fault).';
        }
      } else {
        loadFactor = running && factorySnap?.robotState !== 'Fault Hold' ? 0.38 : 0.04;
      }
    }

    const effLoad = clamp(loadFactor * (prev.thermalStressActive ? 1.28 : 1.0), 0.02, 1.12);
    const currentA = round2(act.ratedCurrentA * effLoad + Math.abs(rand) * 0.08);
    const dutyCyclePct = Math.round(clamp(effLoad * 100, 0, 100));
    const ambient = 24.5;
    const targetTemp = ambient + effLoad * (act.maxTempC - ambient) * 0.88;
    const tempDelta = (targetTemp - act.temperatureC) * (running ? 0.14 : 0.08);
    const temperatureC = round1(clamp(act.temperatureC + tempDelta + rand * 0.25, 22, act.maxTempC + 8));

    const degrade = running ? (0.004 + effLoad * 0.014) * stressBoost : 0;
    const healthPct = round1(clamp(act.healthPct - (forceFault ? degrade * 4 : degrade * 0.2), 48, 100));
    const wearRatePerHr = round2(0.03 + effLoad * 0.11 * stressBoost + (forceFault ? 0.35 : 0));

    let loadValue = act.loadValue;
    if (act.loadLabel === 'Torque') {
      loadValue = `${round1(effLoad * (project.id === 'factory' ? 18 : 6.2))} Nm`;
    } else if (act.loadLabel === 'Force') {
      loadValue = `${Math.round(90 + effLoad * 680)} N`;
    } else if (act.loadLabel === 'Pressure') {
      loadValue = `${round1(0.2 + effLoad * 3.4)} bar`;
    } else if (act.loadLabel === 'Flow') {
      loadValue = running && effLoad > 0.2 ? `${round1(project.agricultureConfig.flowRateLpm * 0.45)} L/m` : '0.0 L/m';
    } else if (act.loadLabel === 'RPM') {
      loadValue = `${Math.round(effLoad * 900)} rpm`;
    } else if (act.loadLabel === 'Clamp') {
      loadValue = `${Math.round(20 + effLoad * 110)} N`;
    } else if (act.loadLabel === 'Hold') {
      loadValue = `${round1(12 + effLoad * 6)} Nm`;
    }

    let status: ActuatorDiagnostic['status'] = 'nominal';
    if (forceFault || temperatureC >= act.maxTempC || healthPct < 75) {
      status = 'fault';
    } else if (temperatureC >= act.maxTempC * 0.8 || healthPct < 88 || effLoad > 0.82) {
      status = 'warning';
      if (!faultNote && temperatureC >= act.maxTempC * 0.8) {
        faultNote = 'Elevated operating temperature approaching thermal limit.';
      }
    }

    return {
      ...act,
      status,
      healthPct,
      temperatureC,
      currentA,
      dutyCyclePct,
      loadValue,
      cycleCount: act.cycleCount + (running ? 1 : 0),
      wearRatePerHr,
      faultNote,
    };
  });

  // Update Power Pack & Degradation Factor
  const totalCurrentA = round2(
    Math.max(
      0.25,
      nextActuators.reduce((acc, a) => acc + a.currentA, 0) * (project.id === 'factory' ? 0.35 : 0.65)
    )
  );
  const prevPack = prev.powerPack;
  const anyFault = nextActuators.some((a) => a.status === 'fault');
  const targetStress =
    1.0 +
    (prev.thermalStressActive ? 0.48 : 0) +
    (anyFault ? 0.25 : 0) +
    clamp((totalCurrentA / (project.id === 'agriculture' ? 8 : 18)) * 0.3, 0, 0.35);

  const stressFactor = round2(prevPack.stressFactor + (targetStress - prevPack.stressFactor) * 0.25);

  let nextSoc = prevPack.socPct;
  if (project.id === 'warehouse' && warehouseSnap && running) {
    nextSoc = clamp(Math.min(prevPack.socPct, warehouseSnap.batteryPct), 8, 100);
  } else if (running) {
    const drain = project.id === 'agriculture' ? 0.08 : project.id === 'factory' ? 0.05 : 0.14;
    nextSoc = clamp(prevPack.socPct - drain * stressBoost, 10, 100);
  }
  const sagV = (totalCurrentA * prevPack.internalResistanceMohm) / 1000;
  const socRatio = nextSoc / 100;
  const voltageV = round2(
    clamp(prevPack.nominalVoltageV * (0.91 + 0.15 * socRatio) - sagV, prevPack.nominalVoltageV * 0.82, prevPack.nominalVoltageV * 1.12)
  );
  const packTargetTemp = 25 + (totalCurrentA / 12) * 18 * stressBoost;
  const packTemp = round1(prevPack.tempC + (packTargetTemp - prevPack.tempC) * (running ? 0.12 : 0.06));
  const nextCycles = round1(prevPack.equivalentCycles + (running ? 0.06 * stressBoost : 0));
  const nextSoh = round1(
    clamp(100 - (0.0085 * nextCycles + Math.pow(nextCycles / 1200, 2.15) * 8.2) * stressFactor, 65, 100)
  );
  const nextResistance = round1(
    clamp(
      prevPack.internalResistanceMohm + (running ? 0.015 * stressFactor : 0),
      15,
      95
    )
  );

  const nextPack: PowerPackState = {
    ...prevPack,
    socPct: round1(nextSoc),
    sohPct: nextSoh,
    voltageV,
    currentA: totalCurrentA,
    internalResistanceMohm: nextResistance,
    tempC: packTemp,
    equivalentCycles: nextCycles,
    stressFactor,
  };

  // Update Wireless Latency & Packet Telemetry
  const baseRtt =
    project.id === 'warehouse' ? 13 : project.id === 'agriculture' ? 62 : 8;
  const baseRssi =
    project.id === 'warehouse' ? -52 : project.id === 'agriculture' ? -83 : -48;
  const baseKbps =
    project.id === 'warehouse' ? 420 : project.id === 'agriculture' ? 18 : 780;

  const rfMult = interference === 'congested' ? 2.45 : interference === 'moderate' ? 1.55 : 1.0;
  const rfLossBase = interference === 'congested' ? 4.2 : interference === 'moderate' ? 1.1 : 0.15;
  const rssiPenalty = interference === 'congested' ? -18 : interference === 'moderate' ? -8 : 0;

  const rttMs = round1(
    clamp(
      (baseRtt + (running ? 4.5 : 0) + (anyFault ? 11 : 0) + wave * 3.5 + Math.abs(rand) * 6.5) * rfMult,
      4,
      260
    )
  );
  const prevRtt = prev.wirelessHistory[prev.wirelessHistory.length - 1]?.rttMs ?? baseRtt;
  const jitterMs = round1(clamp(Math.abs(rttMs - prevRtt) * 0.65 + (interference === 'congested' ? 6 : 1), 0.4, 85));
  const dropRoll = Math.random() * 100 < rfLossBase + (anyFault ? 1.5 : 0);
  const packetsSent = prev.packetsSent + 1;
  const packetsDropped = prev.packetsDropped + (dropRoll ? 1 : 0);
  const packetLossPct = round2((packetsDropped / Math.max(1, packetsSent)) * 100);
  const rssiDbm = Math.round(clamp(baseRssi + rssiPenalty + wave * 3 + rand * 3, -118, -36));
  const throughputKbps = Math.round(
    clamp((baseKbps + (running ? baseKbps * 0.28 : 0)) / (interference === 'congested' ? 1.35 : 1), 8, 1600)
  );

  return {
    ...prev,
    interference,
    actuators: nextActuators,
    powerPack: nextPack,
    powerHistory: [
      ...prev.powerHistory.slice(-39),
      { time: timeStr, socPct: nextPack.socPct, voltageV: nextPack.voltageV, loadA: nextPack.currentA },
    ],
    wirelessHistory: [
      ...prev.wirelessHistory.slice(-39),
      {
        time: timeStr,
        seq: packetsSent,
        rttMs,
        jitterMs,
        rssiDbm,
        packetLossPct,
        throughputKbps,
      },
    ],
    packetsSent,
    packetsDropped,
    lastUpdatedAt: now,
  };
}
