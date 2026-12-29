import { useRef, useState } from 'react';
import * as THREE from 'three';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { executeSafePythonRobotics } from '../../../platform/engine/pythonRoboticsRuntime';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface ControlAlgorithmsLab3DProps {
  onInteracted: () => void;
}

const DEFAULT_ALGO = `# Obstacle Avoidance Control Loop
d = robot.read_distance()
print(f"Front clearance: {d} cm")

if d < 25:
    print("Obstacle ahead! Pivoting right.")
    robot.reverse(55, 600)
    robot.right(65, 700)
else:
    print("Clear -> advancing.")
    robot.forward(75, 900)
    robot.forward(75, 900)`;

function buildMobileRobot() {
  const robot = new THREE.Group();

  const plateMat = new THREE.MeshStandardMaterial({ color: 0x1d2229, metalness: 0.55, roughness: 0.42 });
  const topPlateMat = new THREE.MeshStandardMaterial({ color: 0x2b323c, metalness: 0.65, roughness: 0.34 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc7a42e, metalness: 0.85, roughness: 0.28 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.92, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc7a42e, metalness: 0.25, roughness: 0.38 });
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xc8cdd4, metalness: 0.88, roughness: 0.25 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.15 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f5f73, roughness: 0.55, metalness: 0.1 });

  // Lower deck
  const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.68), plateMat);
  lowerDeck.position.y = 0.145;
  lowerDeck.castShadow = true;
  lowerDeck.receiveShadow = true;
  robot.add(lowerDeck);

  // Upper deck
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.58), topPlateMat);
  upperDeck.position.set(-0.02, 0.32, 0);
  upperDeck.castShadow = true;
  robot.add(upperDeck);

  // Four brass standoffs connecting decks
  const standoffGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.15, 6);
  const standoffOffsets: [number, number][] = [
    [-0.36, -0.24],
    [-0.36, 0.24],
    [0.32, -0.24],
    [0.32, 0.24],
  ];
  for (const [sx, sz] of standoffOffsets) {
    const post = new THREE.Mesh(standoffGeo, brassMat);
    post.position.set(sx, 0.235, sz);
    robot.add(post);
  }

  // Controller PCB mounted on top deck
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.24), pcbMat);
  mcu.position.set(-0.08, 0.352, 0);
  robot.add(mcu);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.11), rubberMat);
  chip.position.set(-0.08, 0.37, 0);
  robot.add(chip);

  // Rounded front bumper
  const bumper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.62, 12),
    aluMat
  );
  bumper.rotation.x = Math.PI / 2;
  bumper.position.set(0.5, 0.155, 0);
  robot.add(bumper);

  // HC-SR04 Ultrasonic Sensor Bar on nose
  const srBoard = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.29), pcbMat);
  srBoard.position.set(0.45, 0.25, 0);
  robot.add(srBoard);
  const eyeGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.06, 16);
  const eyeMeshGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.064, 14);
  for (const ez of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(eyeGeo, aluMat);
    eye.rotation.z = Math.PI / 2;
    eye.position.set(0.48, 0.25, ez);
    const core = new THREE.Mesh(eyeMeshGeo, rubberMat);
    core.rotation.z = Math.PI / 2;
    core.position.set(0.485, 0.25, ez);
    robot.add(eye, core);
  }

  // Cyan heading arrow on upper deck
  const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.045), cyanMat);
  arrowShaft.position.set(0.18, 0.352, 0);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 12), cyanMat);
  arrowTip.rotation.z = -Math.PI / 2;
  arrowTip.position.set(0.32, 0.352, 0);
  robot.add(arrowShaft, arrowTip);

  // Drive wheels with treads & hub caps
  const makeWheel = () => {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.095, 24), rubberMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.102, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.108), plateMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.116, 12), aluMat);
    hub.rotation.x = Math.PI / 2;
    g.add(tire, rim, spoke, hub);
    return g;
  };

  const wL = makeWheel();
  wL.position.set(0.16, 0.165, -0.39);
  const wR = makeWheel();
  wR.position.set(0.16, 0.165, 0.39);
  robot.add(wL, wR);

  // Rear swivel caster bracket + ball
  const casterFork = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.06, 14), aluMat);
  casterFork.position.set(-0.34, 0.10, 0);
  const casterBall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), aluMat);
  casterBall.position.set(-0.34, 0.06, 0);
  robot.add(casterFork, casterBall);

  // Translucent ultrasonic sensing beam cone
  const beamGeo = new THREE.ConeGeometry(0.28, 1.0, 20, 1, true);
  beamGeo.translate(0, -0.5, 0);
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x0284c7,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(0.5, 0.25, 0);
  robot.add(beam);

  return { robot, wL, wR, beam };
}

export function ControlAlgorithmsLab3D({ onInteracted }: ControlAlgorithmsLab3DProps) {
  const [mode, setMode] = useState<'obstacle' | 'pid'>('obstacle');
  const [code, setCode] = useState(DEFAULT_ALGO);
  const [obstacleX, setObstacleX] = useState(1.2);
  const [statusLog, setStatusLog] = useState<string[]>([
    'Arena ready. Move obstacle or edit loop logic and click Run Loop.',
  ]);

  // PID Distance Hold controls
  const [pidRunning, setPidRunning] = useState(true);
  const [targetCm, setTargetCm] = useState(30);
  const [kp, setKp] = useState(1.8);
  const [ki, setKi] = useState(0.25);
  const [kd, setKd] = useState(0.55);
  const [telemetry, setTelemetry] = useState<{
    distCm: number;
    errCm: number;
    p: number;
    i: number;
    d: number;
    out: number;
    history: number[];
  }>({ distCm: 62, errCm: 32, p: 0, i: 0, d: 0, out: 0, history: [62] });

  const poseRef = useRef({
    x: -1.4,
    z: 0,
    theta: 0,
    wheelAngleL: 0,
    wheelAngleR: 0,
    activeQueue: [] as { vx: number; wz: number; t: number }[],
  });
  const pidStateRef = useRef({ integral: 0, prevErr: 0, history: [62], uiAcc: 0 });
  const cfgRef = useRef({ mode, obstacleX, pidRunning, targetCm, kp, ki, kd });
  cfgRef.current = { mode, obstacleX, pidRunning, targetCm, kp, ki, kd };

  const runLoop = () => {
    onInteracted();
    const p = poseRef.current;
    const distM = Math.max(0.05, cfgRef.current.obstacleX - p.x - 0.72);
    const distCm = Math.round(distM * 30);
    const res = executeSafePythonRobotics(code, {
      distanceCm: distCm,
      temperatureC: 24,
      humidityPct: 50,
      lightLux: 400,
      motionDetected: false,
      linePattern: [0, 0, 1, 0, 0],
      adcValue: 1800,
    });
    if (!res.ok) {
      setStatusLog(res.errors.map((e) => `Line ${e.line}: ${e.message}`));
      return;
    }
    p.activeQueue = res.robotCommands.map((c) => {
      if (c.type === 'forward') return { vx: 1.0, wz: 0, t: 0.75 };
      if (c.type === 'reverse') return { vx: -0.75, wz: 0, t: 0.55 };
      if (c.type === 'right') return { vx: 0, wz: -1.8, t: 0.55 };
      if (c.type === 'left') return { vx: 0, wz: 1.8, t: 0.55 };
      return { vx: 0, wz: 0, t: 0.2 };
    });
    setStatusLog([`[Sensor=${distCm}cm] Executed ${res.robotCommands.length} motion cmd(s)`, ...res.stdout]);
  };

  const resetArena = () => {
    poseRef.current = { x: -1.4, z: 0, theta: 0, wheelAngleL: 0, wheelAngleR: 0, activeQueue: [] };
    pidStateRef.current = { integral: 0, prevErr: 0, history: [], uiAcc: 0 };
    setStatusLog(['Robot returned to start marker.']);
    setTelemetry({
      distCm: Math.round(Math.max(0.05, cfgRef.current.obstacleX - -1.4 - 0.72) * 30),
      errCm: 0,
      p: 0,
      i: 0,
      d: 0,
      out: 0,
      history: [],
    });
    onInteracted();
  };

  const switchMode = (next: 'obstacle' | 'pid') => {
    setMode(next);
    poseRef.current = { x: -1.4, z: 0, theta: 0, wheelAngleL: 0, wheelAngleR: 0, activeQueue: [] };
    pidStateRef.current = { integral: 0, prevErr: 0, history: [], uiAcc: 0 };
    onInteracted();
  };

  // Build SVG polyline points for PID distance chart
  const chartW = 260;
  const chartH = 88;
  const maxCm = 80;
  const targetY = chartH - (Math.min(maxCm, Math.max(0, targetCm)) / maxCm) * chartH;
  const pts = telemetry.history
    .map((v, idx) => {
      const x = telemetry.history.length > 1 ? (idx / (telemetry.history.length - 1)) * chartW : 0;
      const y = chartH - (Math.min(maxCm, Math.max(0, v)) / maxCm) * chartH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · Autonomous Navigation &amp; Closed-Loop Feedback
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">
            {mode === 'obstacle' ? '3D Obstacle-Avoidance Control Loop' : '3D Closed-Loop PID Distance Hold'}
          </h4>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['obstacle', 'pid'] as const).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`border px-2.5 py-1 text-[10.5px] font-medium ${
                mode === m ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
              }`}
            >
              {m === 'obstacle' ? 'Obstacle Avoidance' : 'PID Distance Hold'}
            </button>
          ))}
          {mode === 'obstacle' ? (
            <button
              onClick={runLoop}
              className="flex items-center gap-1 bg-[#0284C7] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#0369A1]"
            >
              <Play className="h-3 w-3" /> Run Loop
            </button>
          ) : (
            <button
              onClick={() => {
                setPidRunning((r) => !r);
                onInteracted();
              }}
              className="flex items-center gap-1 bg-[#0284C7] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#0369A1]"
            >
              {pidRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {pidRunning ? 'Pause PID' : 'Resume PID'}
            </button>
          )}
          <button
            onClick={resetArena}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Reset arena"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <LabStage3D
        cameraPos={[0, 3.6, 4.3]}
        cameraTarget={[0, 0.22, 0]}
        className="h-[270px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene }) => {
          const { robot, wL, wR, beam } = buildMobileRobot();
          scene.add(robot);

          // Target wall obstacle with hazard top strip
          const obstacle = new THREE.Group();
          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.62, 1.2),
            new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.5, metalness: 0.35 })
          );
          wall.position.y = 0.31;
          wall.castShadow = true;
          wall.receiveShadow = true;
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(0.44, 0.08, 1.22),
            new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.4, metalness: 0.2 })
          );
          cap.position.y = 0.64;
          const baseSkirt = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.06, 1.24),
            new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.45 })
          );
          baseSkirt.position.y = 0.03;
          obstacle.add(wall, cap, baseSkirt);
          obstacle.position.set(cfgRef.current.obstacleX, 0, 0);
          scene.add(obstacle);

          // Floor setpoint guide strip (visible in PID mode)
          const setpointLine = new THREE.Mesh(
            new THREE.BoxGeometry(0.035, 0.012, 1.05),
            new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 })
          );
          setpointLine.position.y = 0.01;
          scene.add(setpointLine);

          return {
            update: (_elapsed, dt) => {
              const c = cfgRef.current;
              const p = poseRef.current;
              obstacle.position.x = c.obstacleX;

              const rawDistM = Math.max(0.05, c.obstacleX - p.x - 0.72);
              const distCm = rawDistM * 30;
              beam.scale.x = Math.min(2.2, Math.max(0.25, rawDistM));

              if (c.mode === 'obstacle') {
                setpointLine.visible = false;
                if (p.activeQueue.length > 0) {
                  const cur = p.activeQueue[0];
                  cur.t -= dt;
                  p.theta += cur.wz * dt;
                  const nx = p.x + Math.cos(p.theta) * cur.vx * dt;
                  const nz = p.z - Math.sin(p.theta) * cur.vx * dt;
                  if (Math.abs(nx) < 2.3 && Math.abs(nz) < 1.8) {
                    p.x = nx;
                    p.z = nz;
                  }
                  const vL = cur.vx - cur.wz * 0.35;
                  const vR = cur.vx + cur.wz * 0.35;
                  p.wheelAngleL += vL * dt * 6;
                  p.wheelAngleR += vR * dt * 6;
                  if (cur.t <= 0) p.activeQueue.shift();
                }
              } else {
                // Closed-loop PID Distance Hold (1D facing wall)
                setpointLine.visible = true;
                setpointLine.position.x = c.obstacleX - 0.72 - c.targetCm / 30;
                p.theta = THREE.MathUtils.lerp(p.theta, 0, Math.min(1, dt * 8));
                p.z = THREE.MathUtils.lerp(p.z, 0, Math.min(1, dt * 8));

                const ps = pidStateRef.current;
                const errCm = distCm - c.targetCm;
                let pTerm = c.kp * errCm;
                let iTerm = c.ki * ps.integral;
                let dTerm = 0;
                let out = 0;

                if (c.pidRunning && dt > 0.001) {
                  ps.integral = Math.max(-45, Math.min(45, ps.integral + errCm * dt));
                  const deriv = (errCm - ps.prevErr) / dt;
                  ps.prevErr = errCm;
                  pTerm = c.kp * errCm;
                  iTerm = c.ki * ps.integral;
                  dTerm = c.kd * deriv;
                  out = Math.max(-2.2, Math.min(2.2, (pTerm + iTerm + dTerm) * 0.035));
                  const nextX = p.x + out * dt;
                  p.x = Math.max(-2.2, Math.min(c.obstacleX - 0.85, nextX));
                  p.wheelAngleL += out * dt * 6;
                  p.wheelAngleR += out * dt * 6;
                }

                ps.uiAcc += dt;
                if (ps.uiAcc > 0.1) {
                  ps.uiAcc = 0;
                  ps.history.push(distCm);
                  if (ps.history.length > 60) ps.history.shift();
                  setTelemetry({
                    distCm,
                    errCm,
                    p: pTerm,
                    i: iTerm,
                    d: dTerm,
                    out,
                    history: [...ps.history],
                  });
                }
              }

              robot.position.set(p.x, 0, p.z);
              robot.rotation.y = p.theta;
              wL.rotation.z = -p.wheelAngleL;
              wR.rotation.z = -p.wheelAngleR;
            },
          };
        }}
      />

      <label className="flex items-center gap-3 border border-[#EEEEEB] bg-[#FAFAF8] px-3 py-1.5 text-[11px]">
        <span className="font-mono text-[#5C5C58]">Obstacle X Position:</span>
        <input
          type="range"
          min={-0.1}
          max={2.0}
          step={0.05}
          value={obstacleX}
          onChange={(e) => {
            setObstacleX(Number(e.target.value));
            onInteracted();
          }}
          className="flex-1 accent-[#C7A42E]"
        />
        <span className="font-mono font-semibold text-[#141414]">{obstacleX.toFixed(2)} m</span>
      </label>

      {mode === 'obstacle' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <textarea
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              onInteracted();
            }}
            spellCheck={false}
            rows={7}
            className="w-full border border-[#DCDCD6] bg-[#17191E] p-2.5 font-mono text-[11px] leading-relaxed text-[#E5E7EB]"
          />
          <div className="cp-scroll max-h-36 space-y-0.5 overflow-y-auto border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#BAE6FD]">
            {statusLog.map((l, i) => (
              <div key={i}>&gt; {l}</div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[10.5px]">
            <label className="block">
              <div className="flex justify-between font-mono">
                <span>Target Setpoint</span>
                <span className="font-semibold text-[#10B981]">{targetCm} cm</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={1}
                value={targetCm}
                onChange={(e) => {
                  setTargetCm(Number(e.target.value));
                  onInteracted();
                }}
                className="w-full accent-[#10B981]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono">
                <span>Proportional (Kp)</span>
                <span>{kp.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.1}
                value={kp}
                onChange={(e) => {
                  setKp(Number(e.target.value));
                  onInteracted();
                }}
                className="w-full accent-[#141414]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono">
                <span>Integral (Ki)</span>
                <span>{ki.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={ki}
                onChange={(e) => {
                  setKi(Number(e.target.value));
                  onInteracted();
                }}
                className="w-full accent-[#141414]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono">
                <span>Derivative (Kd)</span>
                <span>{kd.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={2.5}
                step={0.05}
                value={kd}
                onChange={(e) => {
                  setKd(Number(e.target.value));
                  onInteracted();
                }}
                className="w-full accent-[#141414]"
              />
            </label>
          </div>

          <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[10.5px]">
            <div className="flex items-center justify-between text-[9.5px] text-[#5C5C58]">
              <span>DISTANCE (CM) VS SETPOINT</span>
              <span className="text-[#0284C7]">u = {telemetry.out.toFixed(2)} m/s</span>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-[88px] w-full border border-[#DCDCD6] bg-white">
              <line x1={0} y1={chartH / 2} x2={chartW} y2={chartH / 2} stroke="#EEEEEB" strokeWidth={1} />
              <line
                x1={0}
                y1={targetY}
                x2={chartW}
                y2={targetY}
                stroke="#10B981"
                strokeWidth={1.25}
                strokeDasharray="4 3"
              />
              {pts && <polyline fill="none" stroke="#0284C7" strokeWidth={1.8} points={pts} />}
            </svg>
            <div className="grid grid-cols-4 gap-1 text-[10px]">
              <div className="border border-[#DCDCD6] bg-white px-1.5 py-1">
                <div className="text-[8.5px] text-[#8E8E88]">Dist</div>
                <div className="font-semibold text-[#141414]">{telemetry.distCm.toFixed(1)}</div>
              </div>
              <div className="border border-[#DCDCD6] bg-white px-1.5 py-1">
                <div className="text-[8.5px] text-[#8E8E88]">Err</div>
                <div className="font-semibold text-[#C7A42E]">{telemetry.errCm.toFixed(1)}</div>
              </div>
              <div className="border border-[#DCDCD6] bg-white px-1.5 py-1">
                <div className="text-[8.5px] text-[#8E8E88]">P / I</div>
                <div className="font-semibold text-[#141414]">
                  {telemetry.p.toFixed(0)}/{telemetry.i.toFixed(0)}
                </div>
              </div>
              <div className="border border-[#DCDCD6] bg-white px-1.5 py-1">
                <div className="text-[8.5px] text-[#8E8E88]">D Term</div>
                <div className="font-semibold text-[#0284C7]">{telemetry.d.toFixed(1)}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
