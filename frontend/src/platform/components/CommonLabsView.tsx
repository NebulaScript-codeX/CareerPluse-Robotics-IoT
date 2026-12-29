import { useEffect, useState } from 'react';
import { ArrowRight, Boxes, Cpu, FlaskConical } from 'lucide-react';
import { projectApi, type CommonLabEnvironmentItem } from '../lib/projectApi';

interface CommonLabsViewProps {
  onLaunchEnvironment: (env: CommonLabEnvironmentItem) => void;
}

const FALLBACK_ENVIRONMENTS: CommonLabEnvironmentItem[] = [
  { environmentId: 'virtual-electronics-lab', name: 'Virtual Electronics Lab', labCount: 6, modules: [1, 3], unlocked: true },
  { environmentId: 'microcontroller-programming-lab', name: 'Microcontroller Programming Lab', labCount: 6, modules: [2, 6], unlocked: true },
  { environmentId: '3d-robot-builder-lab', name: '3D Robot Builder Lab', labCount: 6, modules: [5, 13], unlocked: true },
  { environmentId: 'robotic-arm-control-lab', name: 'Robotic Arm Control Lab', labCount: 6, modules: [4, 16], unlocked: true },
  { environmentId: 'iot-connectivity-lab', name: 'IoT Connectivity Lab', labCount: 9, modules: [7, 8, 9, 12], unlocked: true },
  { environmentId: 'smart-home-lab', name: 'Smart Home Lab', labCount: 6, modules: [10], unlocked: true },
  { environmentId: 'autonomous-navigation-lab', name: 'Autonomous Navigation Lab', labCount: 6, modules: [13, 14, 15], unlocked: true },
  { environmentId: 'industrial-digital-twin-lab', name: 'Industrial Digital Twin Lab', labCount: 9, modules: [11, 17, 18], unlocked: true },
];

const ENV_DESCRIPTIONS: Record<string, string> = {
  'Virtual Electronics Lab': 'Breadboards, power supplies, LEDs, resistors, sensors, multimeters, and oscilloscopes.',
  'Microcontroller Programming Lab': 'Arduino Uno/Mega, ESP32, ESP8266, STM32, Raspberry Pi Pico, and live GPIO simulation.',
  '3D Robot Builder Lab': 'Assemble mobile robot electronics, power distribution, motors, and sensor mounts.',
  'Robotic Arm Control Lab': 'Test servo actuators, PWM control signals, and multi-joint coordination circuits.',
  'IoT Connectivity Lab': 'Prototype Wi-Fi/BLE nodes, telemetry sensors, and cloud-ready embedded hardware.',
  'Smart Home Lab': 'Design automated lighting, climate sensing, switch relays, and indicator displays.',
  'Autonomous Navigation Lab': 'Integrate ultrasonic/analog sensing with motor drivers and navigation logic.',
  'Industrial Digital Twin Lab': 'Simulate factory instrumentation, monitoring panels, and safety control loops.',
};

export function CommonLabsView({ onLaunchEnvironment }: CommonLabsViewProps) {
  const [items, setItems] = useState<CommonLabEnvironmentItem[]>(FALLBACK_ENVIRONMENTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    projectApi
      .listCommonLabs()
      .then((res) => {
        if (!cancelled && res.items.length > 0) setItems(res.items);
      })
      .catch(() => {
        // Keep full 8-environment fallback list available if DB temporarily unreachable
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1140px] space-y-6 px-6 py-8">
      <header className="border-b border-[#DCDCD6] pb-5">
        <div className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5C58]">
          Shared Simulation Workbenches · {items.length} Common 3D Lab Environments
        </div>
        <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.02em] text-[#141414]">Common 3D Lab Environments</h1>
        <p className="mt-1.5 max-w-3xl text-[13.5px] text-[#5C5C58]">
          All 8 shared 3D lab environments are independently accessible at any time with no prerequisites. These are
          separate from the 54 curriculum practical labs tied to individual modules.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {items.map((env, idx) => (
          <div key={env.environmentId} className="flex flex-col border border-[#DCDCD6] bg-white p-5">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold text-[#5C5C58]">
              <span>ENV {String(idx + 1).padStart(2, '0')}</span>
              <span className="border border-[#B6E2CA] bg-[#EFFAF4] px-1.5 py-0.5 text-[#1D6E48]">Open</span>
            </div>
            <div className="mt-3 flex h-9 w-9 items-center justify-center border border-[#DCDCD6] bg-[#FAFAF8]">
              {idx % 2 === 0 ? <Cpu className="h-4 w-4 text-[#141414]" /> : <Boxes className="h-4 w-4 text-[#141414]" />}
            </div>
            <h2 className="mt-3 text-[15.5px] font-bold text-[#141414]">{env.name}</h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[#5C5C58]">
              {ENV_DESCRIPTIONS[env.name] || 'Interactive 3D electronics, microcontroller, and robotics sandbox.'}
            </p>
            <div className="mt-3 flex items-center gap-1.5 font-mono text-[10.5px] text-[#8E8E88]">
              <FlaskConical className="h-3 w-3" />
              <span>{loading ? '...' : `${env.labCount} curriculum labs hosted`}</span>
            </div>
            <div className="mt-auto pt-4">
              <button
                type="button"
                onClick={() => onLaunchEnvironment(env)}
                className="flex w-full items-center justify-center gap-1.5 bg-[#141414] px-3 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]"
              >
                Open 3D Environment
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
