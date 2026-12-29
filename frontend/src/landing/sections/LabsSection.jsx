import { useState } from 'react';
import labWorkbenchImg from '../assets/lab-workbench.jpg';

const VIRTUAL_LABS = [
  {
    id: 'electronics',
    num: '01',
    name: 'Virtual Electronics Lab',
    category: 'CIRCUIT & SIGNAL SIMULATION',
    description:
      'Prototype DC/AC circuits, test resistors, capacitors, transistors, and measure real-time voltage and current waveforms with virtual multimeters and oscilloscopes.',
    specs: ['Real-Time SPICE Solver', 'Virtual Oscilloscope', 'Fault Diagnostics'],
  },
  {
    id: 'robot-builder',
    num: '02',
    name: '3D Robot Builder Lab',
    category: 'MECHANICAL & KINEMATICS',
    description:
      'Assemble virtual robot chassis, configure gear ratios, test differential drive kinematics, and validate center-of-gravity balance in 3D.',
    specs: ['3D Chassis Assembly', 'Gear Torque Tuning', 'Kinematics Preview'],
  },
  {
    id: 'microcontroller',
    num: '03',
    name: 'Microcontroller Programming Lab',
    category: 'EMBEDDED FIRMWARE',
    description:
      'Write and debug embedded C/C++ and Python code for virtual microcontrollers with live GPIO, PWM, ADC, and UART serial monitor feedback.',
    specs: ['Live GPIO & PWM', 'Interrupt Debugging', 'Serial Telemetry'],
  },
  {
    id: 'navigation',
    num: '04',
    name: 'Autonomous Navigation Lab',
    category: 'SLAM & PATH PLANNING',
    description:
      'Simulate 2D LiDAR scanning, occupancy-grid SLAM mapping, A* path planning, and dynamic obstacle avoidance in warehouse environments.',
    specs: ['2D LiDAR Raycasting', 'A* & Dijkstra', 'Obstacle Avoidance'],
  },
  {
    id: 'iot-connectivity',
    num: '05',
    name: 'IoT Connectivity Lab',
    category: 'MQTT & CLOUD TELEMETRY',
    description:
      'Configure virtual ESP32 edge nodes, publish/subscribe to MQTT brokers, inspect JSON payloads, and stream live sensor telemetry.',
    specs: ['MQTT Broker Sim', 'JSON Payload Inspector', 'TLS Security'],
  },
  {
    id: 'smart-home',
    num: '06',
    name: 'Smart Home Lab',
    category: 'AUTOMATION & TRIGGERS',
    description:
      'Design rule-driven smart home environments with automated lighting, climate control, relay switching, and presence-based energy optimization.',
    specs: ['Rule Engine', 'Relay Load Control', 'Energy Telemetry'],
  },
  {
    id: 'robotic-arm',
    num: '07',
    name: 'Robotic Arm Control Lab',
    category: '6-DOF MANIPULATION',
    description:
      'Solve forward and inverse kinematics for 6-DOF robotic arms, plan smooth Cartesian trajectories, and execute pick-and-place tasks.',
    specs: ['Inverse Kinematics', 'Trajectory Planning', 'Gripper Control'],
  },
  {
    id: 'digital-twin',
    num: '08',
    name: 'Industrial Digital Twin Lab',
    category: 'FACTORY SYNCHRONIZATION',
    description:
      'Bind live IoT telemetry to interactive 3D factory assets, simulate production bottlenecks, and test closed-loop remote control.',
    specs: ['Live 3D Sync', 'Throughput Sim', 'Predictive Alerts'],
  },
];

export default function LabsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeLab = VIRTUAL_LABS[activeIdx];

  return (
    <section id="labs" className="cp-labs-section">
      <div className="cp-container">
        <div className="cp-labs-header">
          <div>
            <p className="cp-labs-eyebrow">BROWSER-FIRST SIMULATION ENVIRONMENT</p>
            <h2 className="cp-labs-title">EIGHT VIRTUAL ENGINEERING LABS.</h2>
          </div>
          <p className="cp-labs-desc">
            Experiment safely without hardware barriers. Every module pairs
            theory with interactive browser-based simulations.
          </p>
        </div>

        <div className="cp-labs-console">
          <div className="cp-labs-list" role="tablist" aria-label="Virtual Labs">
            {VIRTUAL_LABS.map((lab, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={lab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cp-lab-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <span className="cp-lab-tab-num">{lab.num}</span>
                  <span className="cp-lab-tab-name">{lab.name}</span>
                </button>
              );
            })}
          </div>

          <div
            className="cp-lab-viewport"
            key={activeLab.id}
            style={{
              backgroundImage: `linear-gradient(90deg, #0b0d12 0%, rgba(11, 13, 18, 0.94) 55%, rgba(11, 13, 18, 0.22) 100%), url(${labWorkbenchImg})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center right',
            }}
          >
            <div className="cp-lab-viewport-grid" aria-hidden="true" />
            <div className="cp-lab-viewport-content">
              <span className="cp-lab-cat">{activeLab.category}</span>
              <h3 className="cp-lab-vp-title">
                {activeLab.num} — {activeLab.name}
              </h3>
              <p className="cp-lab-vp-desc">{activeLab.description}</p>

              <div className="cp-lab-specs">
                {activeLab.specs.map((spec) => (
                  <span key={spec} className="cp-lab-spec-pill">
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
