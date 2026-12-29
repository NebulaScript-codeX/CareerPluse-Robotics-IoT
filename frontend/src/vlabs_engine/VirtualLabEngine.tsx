import { Suspense, lazy, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLabStore } from './core/store';
import type { LabId } from './core/types';
import './vlabs-theme.css';

const RobotBuilderLabView = lazy(() =>
  import('./labs/robot-builder/LabView').then((m) => ({ default: m.RobotBuilderLabView }))
);
const ElectronicsLabView = lazy(() =>
  import('./labs/electronics/LabView').then((m) => ({ default: m.ElectronicsLabView }))
);
const MicrocontrollerLabView = lazy(() =>
  import('./labs/microcontroller/LabView').then((m) => ({ default: m.MicrocontrollerLabView }))
);
const NavigationLabView = lazy(() =>
  import('./labs/navigation/LabView').then((m) => ({ default: m.NavigationLabView }))
);
const IotLabView = lazy(() =>
  import('./labs/iot/LabView').then((m) => ({ default: m.IotLabView }))
);
const SmartHomeLabView = lazy(() =>
  import('./labs/smart-home/LabView').then((m) => ({ default: m.SmartHomeLabView }))
);
const RoboticArmLabView = lazy(() =>
  import('./labs/robotic-arm/LabView').then((m) => ({ default: m.RoboticArmLabView }))
);
const DigitalTwinLabView = lazy(() =>
  import('./labs/digital-twin/LabView').then((m) => ({ default: m.DigitalTwinLabView }))
);

const LAB_ID_MAP: Record<string, LabId> = {
  'virtual-electronics': 'electronics',
  electronics: 'electronics',
  'robot-builder': 'robot-builder',
  'microcontroller-programming': 'microcontroller',
  microcontroller: 'microcontroller',
  'autonomous-navigation': 'navigation',
  navigation: 'navigation',
  'iot-connectivity': 'iot',
  iot: 'iot',
  'smart-home': 'smart-home',
  'robotic-arm-control': 'robotic-arm',
  'robotic-arm': 'robotic-arm',
  'industrial-digital-twin': 'digital-twin',
  'digital-twin': 'digital-twin',
};

interface VirtualLabEngineProps {
  labId: string;
  onBack: () => void;
}

export default function VirtualLabEngine({ labId, onBack }: VirtualLabEngineProps) {
  const activeLab = useLabStore((s) => s.activeLab);
  const setActiveLab = useLabStore((s) => s.setActiveLab);

  useEffect(() => {
    const mapped = LAB_ID_MAP[labId] || 'robot-builder';
    if (mapped && activeLab !== mapped) {
      setActiveLab(mapped);
    }
  }, [labId]);

  return (
    <div className="cp-vlabs-engine flex h-screen w-full flex-col overflow-hidden bg-[#f4f6f9]">
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#111216] px-4 py-1.5 text-white shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-[#f2b705] hover:text-[#111216] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Virtual Labs
        </button>
        <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
          {labId.replace(/-/g, ' ')}
        </span>
      </div>

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden" key={activeLab}>
        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center text-sm font-semibold text-slate-600">
              Loading 3D Virtual Lab Environment...
            </div>
          }
        >
          {activeLab === 'robot-builder' && <RobotBuilderLabView />}
          {activeLab === 'electronics' && <ElectronicsLabView />}
          {activeLab === 'microcontroller' && <MicrocontrollerLabView />}
          {activeLab === 'navigation' && <NavigationLabView />}
          {activeLab === 'iot' && <IotLabView />}
          {activeLab === 'smart-home' && <SmartHomeLabView />}
          {activeLab === 'robotic-arm' && <RoboticArmLabView />}
          {activeLab === 'digital-twin' && <DigitalTwinLabView />}
        </Suspense>
      </main>
    </div>
  );
}
