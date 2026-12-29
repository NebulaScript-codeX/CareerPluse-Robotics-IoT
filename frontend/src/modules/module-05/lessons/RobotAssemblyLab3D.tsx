import { useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface RobotAssemblyLab3DProps {
  onInteracted: () => void;
}

const ASSEMBLY_STEPS = [
  { id: 'chassis', label: 'Lower Aluminum Deck', desc: 'Establish rigid primary load-bearing base plate.' },
  { id: 'motors', label: 'Dual TT Drive Motors', desc: 'Bolt motors onto aligned side-rail brackets.' },
  { id: 'wheels', label: '65 mm Drive Wheels', desc: 'Press wheels onto dual D-flat gearbox shafts.' },
  { id: 'caster', label: 'Front Swivel Caster', desc: 'Level chassis with 34 mm third-point balance wheel.' },
  { id: 'standoffs', label: 'Hex Brass Standoffs & Fasteners', desc: 'Install 4× M3×25 mm columns + nyloc locknuts.' },
  { id: 'controller', label: 'Arduino UNO & Upper Deck', desc: 'Mount controller safely isolated above drive bay.' },
] as const;

type StepId = (typeof ASSEMBLY_STEPS)[number]['id'];

export function RobotAssemblyLab3D({ onInteracted }: RobotAssemblyLab3DProps) {
  const [installed, setInstalled] = useState<StepId[]>(['chassis']);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>({
    kind: 'ok',
    text: 'Base deck seated. Install the next structural component in mechanical sequence.',
  });

  const installedRef = useRef(installed);
  installedRef.current = installed;

  const tryInstall = (id: StepId) => {
    onInteracted();
    if (installed.includes(id)) {
      setFeedback({ kind: 'ok', text: `${ASSEMBLY_STEPS.find((s) => s.id === id)?.label} is already bolted in place.` });
      return;
    }
    const nextIdx = ASSEMBLY_STEPS.findIndex((s) => !installed.includes(s.id));
    const expected = ASSEMBLY_STEPS[nextIdx];
    if (expected.id !== id) {
      setFeedback({
        kind: 'err',
        text: `Assembly sequence constraint: install "${expected.label}" before "${ASSEMBLY_STEPS.find((s) => s.id === id)?.label}" to preserve fastener & shaft clearance.`,
      });
      return;
    }
    const updated = [...installed, id];
    setInstalled(updated);
    setFeedback({
      kind: 'ok',
      text:
        updated.length === ASSEMBLY_STEPS.length
          ? 'Full mobile robot mechanical assembly validated! Zero interference detected.'
          : `Installed ${expected.label}. Ready for next assembly step.`,
    });
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Mechanical Assembly Sequence
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Exploded-View Robot Assembly Lab</h4>
        </div>
        <button
          onClick={() => {
            setInstalled(['chassis']);
            setFeedback({ kind: 'ok', text: 'Assembly reset. Start from Dual TT Drive Motors.' });
            onInteracted();
          }}
          className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[10.5px] text-[#5C5C58] hover:text-[#141414]"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <LabStage3D
        cameraPos={[3.4, 2.5, 3.8]}
        cameraTarget={[0, 0.45, 0]}
        className="h-[290px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene, maxAniso }) => {
          const chassis = buildComponent3D('chassis_aluminum', null, maxAniso).root;
          const motorL = buildComponent3D('tt_gear_motor', null, maxAniso).root;
          motorL.position.set(-0.2, 0.14, -0.58);
          motorL.scale.setScalar(0.68);
          const motorR = buildComponent3D('tt_gear_motor', null, maxAniso).root;
          motorR.position.set(-0.2, 0.14, 0.58);
          motorR.scale.setScalar(0.68);
          const wheelL = buildComponent3D('robot_wheel', null, maxAniso).root;
          wheelL.position.set(-0.22, 0.34, -0.98);
          wheelL.scale.setScalar(0.75);
          const wheelR = buildComponent3D('robot_wheel', null, maxAniso).root;
          wheelR.position.set(-0.22, 0.34, 0.98);
          wheelR.scale.setScalar(0.75);
          const caster = buildComponent3D('caster_wheel', null, maxAniso).root;
          caster.position.set(1.0, 0.0, 0);
          caster.scale.setScalar(0.65);
          const standoffs = buildComponent3D('standoff_spacer', null, maxAniso).root;
          standoffs.position.set(0.0, 0.25, 0);
          const uno = buildComponent3D('arduino_uno', null, maxAniso).root;
          uno.position.set(-0.2, 0.78, 0);
          uno.scale.setScalar(0.55);

          scene.add(chassis, motorL, motorR, wheelL, wheelR, caster, standoffs, uno);

          return {
            update: () => {
              const ins = installedRef.current;
              motorL.visible = ins.includes('motors');
              motorR.visible = ins.includes('motors');
              wheelL.visible = ins.includes('wheels');
              wheelR.visible = ins.includes('wheels');
              caster.visible = ins.includes('caster');
              standoffs.visible = ins.includes('standoffs');
              uno.visible = ins.includes('controller');
            },
          };
        }}
      />

      {feedback && (
        <div
          className={`flex items-start gap-2 border px-3 py-2 text-[11px] ${
            feedback.kind === 'err'
              ? 'border-[#B42318]/40 bg-[#FEF3F2] text-[#7A271A]'
              : 'border-[#0284C7]/40 bg-[#F0F9FF] text-[#075985]'
          }`}
        >
          {feedback.kind === 'err' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {ASSEMBLY_STEPS.map((s, idx) => {
          const done = installed.includes(s.id);
          return (
            <button
              key={s.id}
              onClick={() => tryInstall(s.id)}
              className={`border p-2 text-left transition-colors ${
                done
                  ? 'border-[#1D6E48]/50 bg-[#ECFDF3] text-[#14532D]'
                  : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414] hover:border-[#141414]'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[9.5px]">
                <span>STEP 0{idx + 1}</span>
                {done && <CheckCircle2 className="h-3 w-3 text-[#1D6E48]" />}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold">{s.label}</div>
              <div className="mt-0.5 text-[9.5px] opacity-80">{s.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
