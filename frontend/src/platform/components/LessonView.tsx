import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FlaskConical,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Wrench,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { LESSON_EXPERIENCES } from '../data/lessonExperiences';
import { soundEngine } from '../engine/audio';
import type { LessonActivity } from '../types/lessonActivities';
import type { ComponentTypeId, CourseLesson, CourseModule, PracticalActivity } from '../types/platform';
import { ComponentInspector } from './ComponentInspector';
import { ComponentSymbolSvg } from './ComponentSymbolSvg';
import { ModuleInventoryPanel } from './ModuleInventoryPanel';
import { CircuitExperimentActivity } from './lessons/CircuitExperimentActivity';
import { ComparisonActivity } from './lessons/ComparisonActivity';
import { DragDropActivity } from './lessons/DragDropActivity';
import { FlipCardsActivity } from './lessons/FlipCardsActivity';
import { InteractiveDiagramActivity } from './lessons/InteractiveDiagramActivity';
import { ApplicationsActivity, IntroActivity } from './lessons/IntroAndAppsActivity';
import { Model3DExploreActivity } from './lessons/Model3DExploreActivity';
import { ScratchRevealActivity } from './lessons/ScratchRevealActivity';
import {
  StudioBeforeAfterActivity,
  StudioConnectSystemActivity,
  StudioDragDropActivity,
  StudioExplore3DActivity,
  StudioFlipCardsActivity,
  StudioScratchRevealActivity,
  StudioTimelineActivity,
} from './lessons/StudioWidgets';
import { InteractiveLabHost } from './lessons/m34/InteractiveLabHost';

interface LessonViewProps {
  module: CourseModule;
  lesson: CourseLesson;
  associatedPractical?: PracticalActivity;
  completedLessons: string[];
  completedActivities: string[];
  onMarkLessonRead?: (lessonId: string) => void;
  onCompleteActivity: (activityId: string) => void;
  onCompleteLesson: (lessonId: string) => void;
  onInspectComponent: (typeId: ComponentTypeId) => void;
  onLaunchPractical: (practical: PracticalActivity) => void;
  onSelectLesson: (lesson: CourseLesson) => void;
  onBack: () => void;
}

type RightPanelTab = 'inspector' | 'specs' | 'guide' | 'nexo';

const ACTIVITY_TYPE_LABEL: Record<LessonActivity['type'], string> = {
  intro: 'Concept Intro',
  explore_3d: '3D Inspection',
  explore_3d_studio: '3D Assembly Studio',
  flip_cards: 'Flip Cards',
  studio_flip_cards: 'Engineering Cards',
  scratch_reveal: 'Scratch Reveal',
  studio_scratch: 'X-Ray Schematic',
  drag_drop: 'Interactive Build',
  studio_drag_drop: 'System Placement',
  studio_connect: 'Connect System',
  studio_before_after: 'Before vs After',
  studio_timeline: 'Process Timeline',
  experiment: 'Live Simulation',
  diagram: 'Interactive Diagram',
  comparison: 'Live Comparison',
  interactive_lab: 'Interactive 3D Lab',
  applications: 'Engineering Context',
};

function getNexoGuidance(activity: LessonActivity | undefined, moduleNumber: string): {
  headline: string;
  tip: string;
  checklist: string[];
} {
  if (!activity) {
    return {
      headline: `Module ${moduleNumber} Mentor`,
      tip: 'Use the left outline to jump between interactive engineering studios.',
      checklist: ['Read key objectives', 'Test each interactive widget', 'Open the linked lab when ready'],
    };
  }
  switch (activity.type) {
    case 'explore_3d_studio':
      return {
        headline: '3D Assembly Exploration',
        tip: `Try pulling the Explode slider out first, then orbit behind ${activity.modelTitle} and hover parts to inspect specs.`,
        checklist: ['Drag to orbit and zoom close', 'Explode layers to reveal internal chips', 'Click the target part highlighted in the hint'],
      };
    case 'studio_scratch':
      return {
        headline: 'Internal Schematic X-Ray',
        tip: 'Swipe steadily across the schematic mask to reveal the hidden signal path and datasheet specifications underneath.',
        checklist: ['Uncover the full schematic diagram', 'Compare each spec tile against real limits', 'Note how faults appear inside this layer'],
      };
    case 'studio_drag_drop':
      return {
        headline: 'Hands-On Reasoning Check',
        tip: 'You can drag items directly or click an item then click its destination slot. Read the explanation whenever a drop is rejected.',
        checklist: ['Place every card into its matching zone', 'Verify why wrong placements fail', 'Look at the final summary rule'],
      };
    case 'studio_connect':
      return {
        headline: 'System Architecture Wiring',
        tip: 'Click a source node on the left, then click its downstream destination node to link them and start live packet flow.',
        checklist: ['Complete every required system link', 'Watch animated packet flow verify direction', 'Check protocol labels along each link'],
      };
    case 'studio_before_after':
      return {
        headline: 'Engineering Trade-Off View',
        tip: 'Flip the Before / After toggle repeatedly while scanning the metric deltas to see why production teams pick the upgraded design.',
        checklist: ['Compare visual diagrams in both modes', 'Inspect the metric delta column', 'Remember the failure mode prevented'],
      };
    case 'studio_timeline':
      return {
        headline: 'Step-by-Step State Trace',
        tip: 'Use Play for the full sequence, then Pause on critical transitions to read the technical detail and live metric.',
        checklist: ['Advance through every phase', 'Note guard conditions between states', 'Check fault recovery behavior'],
      };
    case 'studio_flip_cards':
      return {
        headline: 'Component Comparison Deck',
        tip: 'Flip every card to compare working principles, real specifications, and engineering pros/cons side by side.',
        checklist: ['Inspect all cards in the deck', 'Focus on operating limits & trade-offs', 'Match the best tool to the constraint'],
      };
    case 'interactive_lab':
      return {
        headline: 'Live Simulation Bench',
        tip: 'Push parameters to extremes or trigger a fault deliberately — safe virtual sandboxes reward testing edge cases.',
        checklist: ['Adjust sliders or toggle switches', 'Inject a simulated fault or spike', 'Confirm safe recovery before moving on'],
      };
    default:
      return {
        headline: `Module ${moduleNumber} Engineering Tip`,
        tip: 'Work through the current interaction carefully and watch how inputs change measured electrical or system outputs.',
        checklist: ['Interact with the stage controls', 'Cross-check specs in the Specs tab', 'Launch the practical lab to build it'],
      };
  }
}

export function LessonView({
  module,
  lesson,
  associatedPractical,
  completedLessons,
  completedActivities,
  onMarkLessonRead,
  onCompleteActivity,
  onCompleteLesson,
  onInspectComponent,
  onLaunchPractical,
  onSelectLesson,
  onBack,
}: LessonViewProps) {
  const experience = LESSON_EXPERIENCES[lesson.lessonId];
  const activities = experience?.activities ?? [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [rightTab, setRightTab] = useState<RightPanelTab>('inspector');
  const [selectedRef, setSelectedRef] = useState<ComponentTypeId>(lesson.componentReferences[0] ?? 'resistor_220');
  const [inspectModal, setInspectModal] = useState<ComponentTypeId | null>(null);
  const [showPendingChecklist, setShowPendingChecklist] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setSelectedRef(lesson.componentReferences[0] ?? 'resistor_220');
    setShowPendingChecklist(false);
    onMarkLessonRead?.(lesson.lessonId);
  }, [lesson.lessonId, lesson.componentReferences, onMarkLessonRead]);

  const activeActivity = activities[activeIndex];
  const lessonIdx = module.lessons.findIndex((l) => l.lessonId === lesson.lessonId);
  const prevLesson = lessonIdx > 0 ? module.lessons[lessonIdx - 1] : undefined;
  const nextLesson = module.lessons[lessonIdx + 1];
  const isLessonCompleted = completedLessons.includes(lesson.lessonId);

  const doneCount = activities.filter((a) => completedActivities.includes(a.id)).length;
  const pendingActivities = activities
    .map((act, idx) => ({ act, idx }))
    .filter(({ act }) => !completedActivities.includes(act.id));
  const progressPct = activities.length > 0 ? Math.round((doneCount / activities.length) * 100) : 0;
  const allActivitiesDone = activities.length === 0 || pendingActivities.length === 0;

  const markCurrentDone = () => {
    if (
      activeActivity &&
      (activeActivity.type === 'intro' || activeActivity.type === 'applications') &&
      !completedActivities.includes(activeActivity.id)
    ) {
      onCompleteActivity(activeActivity.id);
    }
  };

  const handleCompleteLessonClick = () => {
    if (isLessonCompleted) {
      setShowPendingChecklist(false);
      return;
    }
    const currentPending = activities.filter((a) => !completedActivities.includes(a.id));
    if (currentPending.length > 0) {
      soundEngine.error();
      setShowPendingChecklist(true);
      return;
    }
    setShowPendingChecklist(false);
    onCompleteLesson(lesson.lessonId);
    soundEngine.success();
  };

  const handleGoNext = () => {
    markCurrentDone();
    if (activeIndex < activities.length - 1) {
      setActiveIndex((i) => i + 1);
      soundEngine.click();
    }
  };

  const handleGoPrev = () => {
    if (activeIndex > 0) {
      setActiveIndex((i) => i - 1);
      soundEngine.click();
    }
  };

  const renderActivity = (activity: LessonActivity) => {
    switch (activity.type) {
      case 'intro':
        return (
          <IntroActivity
            key={activity.id}
            title={activity.title}
            subtitle={activity.subtitle}
            visualKind={activity.visualKind}
            coreTakeaway={activity.coreTakeaway}
            keyMetrics={activity.keyMetrics}
            bullets={activity.bullets}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'explore_3d':
        return (
          <Model3DExploreActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            components={activity.components}
            callouts={activity.callouts}
            onInspectComponent={onInspectComponent}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'flip_cards':
        return (
          <FlipCardsActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            cards={activity.cards}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'scratch_reveal':
        return (
          <ScratchRevealActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            subject={activity.subject}
            coverLabel={activity.coverLabel}
            revealTitle={activity.revealTitle}
            revealSummary={activity.revealSummary}
            revealSpecs={activity.revealSpecs}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'drag_drop':
        return (
          <DragDropActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            mode={activity.mode}
            items={activity.items}
            slots={activity.slots}
            successSummary={activity.successSummary}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'experiment':
        return (
          <CircuitExperimentActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            kind={activity.kind}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'diagram':
        return (
          <InteractiveDiagramActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            kind={activity.kind}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'comparison':
        return (
          <ComparisonActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            kind={activity.kind}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'interactive_lab':
        return (
          <div className="space-y-4">
            <div className="border-b border-[#DCDCD6] pb-3">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#0284C7]">
                Interactive 3D Simulation Lab
              </div>
              <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#141414]">
                {activity.title}
              </h2>
              <p className="mt-1 max-w-[78ch] text-[13.5px] text-[#5C5C58]">{activity.prompt}</p>
            </div>
            <InteractiveLabHost
              key={activity.id}
              labKind={activity.labKind}
              onInteracted={() => onCompleteActivity(activity.id)}
            />
          </div>
        );
      case 'explore_3d_studio':
        return (
          <StudioExplore3DActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            modelId={activity.modelId}
            modelTitle={activity.modelTitle}
            allowExplode={activity.allowExplode}
            allowLayerToggle={activity.allowLayerToggle}
            liveControls={activity.liveControls}
            focusPartId={activity.focusPartId}
            missionHint={activity.missionHint}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_scratch':
        return (
          <StudioScratchRevealActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            schematic={activity.schematic}
            coverLabel={activity.coverLabel}
            revealTitle={activity.revealTitle}
            revealSummary={activity.revealSummary}
            revealSpecs={activity.revealSpecs}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_flip_cards':
        return (
          <StudioFlipCardsActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            cards={activity.cards}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_drag_drop':
        return (
          <StudioDragDropActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            layout={activity.layout}
            items={activity.items}
            zones={activity.zones}
            successSummary={activity.successSummary}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_connect':
        return (
          <StudioConnectSystemActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            nodes={activity.nodes}
            requiredLinks={activity.requiredLinks}
            packetLabel={activity.packetLabel}
            successSummary={activity.successSummary}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_before_after':
        return (
          <StudioBeforeAfterActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            beforeLabel={activity.beforeLabel}
            afterLabel={activity.afterLabel}
            toggleNote={activity.toggleNote}
            beforeTitle={activity.beforeTitle}
            afterTitle={activity.afterTitle}
            beforeSummary={activity.beforeSummary}
            afterSummary={activity.afterSummary}
            metrics={activity.metrics}
            visualKind={activity.visualKind}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'studio_timeline':
        return (
          <StudioTimelineActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            steps={activity.steps}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
      case 'applications':
        return (
          <ApplicationsActivity
            key={activity.id}
            title={activity.title}
            prompt={activity.prompt}
            applications={activity.applications}
            mistakes={activity.mistakes}
            capstoneNote={activity.capstoneNote}
            onInteracted={() => onCompleteActivity(activity.id)}
          />
        );
    }
  };

  const refSpec = COMPONENT_CATALOG[selectedRef];
  const nexo = getNexoGuidance(activeActivity, module.number);

  return (
    <div className="flex h-screen flex-col bg-[#F6F6F4] text-[#141414]">
      {/* Minimal Adaptive Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#DCDCD6] bg-white px-4 gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Module {module.number}</span>
            <span className="sm:hidden">Back</span>
          </button>
          <span className="h-4 w-px bg-[#DCDCD6]" />
          <button
            onClick={() => setLeftOpen((v) => !v)}
            className="p-1 text-[#5C5C58] hover:text-[#141414]"
            title={leftOpen ? 'Hide lesson sections' : 'Show lesson sections'}
          >
            {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>
          <span className="truncate text-[13px] font-semibold text-[#141414]">
            {lesson.number} · {lesson.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden xl:flex items-center border border-[#DCDCD6] bg-white">
            <button
              onClick={() => prevLesson && onSelectLesson(prevLesson)}
              disabled={!prevLesson}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5C5C58] hover:text-[#141414] disabled:opacity-30 border-r border-[#DCDCD6]"
              title={prevLesson ? `Previous: ${prevLesson.title}` : 'First lesson in module'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              onClick={() => nextLesson && onSelectLesson(nextLesson)}
              disabled={!nextLesson}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#5C5C58] hover:text-[#141414] disabled:opacity-30"
              title={nextLesson ? `Next: ${nextLesson.title}` : 'Last lesson in module'}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <span className="hidden md:inline font-mono text-[11px] text-[#5C5C58] tabular-nums">
            {doneCount} / {activities.length}
          </span>
          <button
            onClick={() => setRightOpen((v) => !v)}
            className={`flex items-center gap-1 border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
              rightOpen ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:text-[#141414]'
            }`}
            title="Toggle Inspector, Specs, Guide & NEXO"
          >
            {rightOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Inspector</span>
          </button>
          <button
            onClick={handleCompleteLessonClick}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              isLessonCompleted
                ? 'bg-[#EFFAF4] text-[#1D6E48] border border-[#1D6E48]/40'
                : allActivitiesDone
                  ? 'bg-[#1D6E48] text-white hover:bg-[#175B3B]'
                  : 'border border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isLessonCompleted ? 'Completed' : 'Complete Lesson'}
          </button>
        </div>
      </header>

      {/* 3-Column Adaptive Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Collapsible Left Section Navigation */}
        {leftOpen && (
          <aside className="hidden md:flex w-[252px] shrink-0 flex-col border-r border-[#DCDCD6] bg-white overflow-y-auto cp-scroll">
            <div className="border-b border-[#EEEEEB] px-4 py-4 space-y-1">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#5C5C58]">
                Module {module.number} · {lesson.duration}
              </div>
              <div className="text-[13.5px] font-semibold leading-snug text-[#141414]">
                {lesson.title}
              </div>
              {experience?.tagline && (
                <p className="text-[11.5px] leading-relaxed text-[#5C5C58] pt-0.5">{experience.tagline}</p>
              )}
            </div>

            <nav className="flex-1 p-2.5 space-y-1">
              {activities.map((act, idx) => {
                const isActive = idx === activeIndex;
                const isDone = completedActivities.includes(act.id);
                return (
                  <button
                    key={act.id}
                    onClick={() => {
                      setActiveIndex(idx);
                      soundEngine.click();
                    }}
                    className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'bg-[#141414] text-white'
                        : 'text-[#3F3F3B] hover:bg-[#F6F6F4]'
                    }`}
                  >
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        isDone
                          ? 'bg-[#1D6E48]'
                          : isActive
                            ? 'bg-[#C7A42E]'
                            : 'bg-[#DCDCD6]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className={`text-[10px] font-mono uppercase tracking-[0.05em] ${isActive ? 'text-[#C8C8C0]' : 'text-[#8E8E88]'}`}>
                        {ACTIVITY_TYPE_LABEL[act.type]}
                      </div>
                      <div className="text-[12.5px] font-medium leading-snug truncate">{act.title}</div>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Objectives & Practical Shortcut */}
            <div className="border-t border-[#EEEEEB] p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                  Objectives
                </div>
                <ul className="space-y-1 text-[11.5px] leading-snug text-[#5C5C58]">
                  {lesson.learningObjectives.slice(0, 3).map((obj) => (
                    <li key={obj} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#C7A42E]" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {associatedPractical && (
                <button
                  onClick={() => onLaunchPractical(associatedPractical)}
                  className="flex w-full items-center justify-center gap-2 border border-[#141414] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white transition-colors"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#C7A42E]" />
                  Open {associatedPractical.number} Lab
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Adaptive Maximum-Space Center Stage */}
        <main className="flex-1 overflow-y-auto cp-scroll px-5 py-7 sm:px-9">
          <div className="mx-auto max-w-[1040px]">
            {/* Mobile compact section pills */}
            <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
              {activities.map((act, idx) => (
                <button
                  key={act.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`shrink-0 border px-2.5 py-1 text-[11px] font-medium ${
                    idx === activeIndex
                      ? 'border-[#141414] bg-[#141414] text-white'
                      : completedActivities.includes(act.id)
                        ? 'border-[#1D6E48]/40 bg-[#EFFAF4] text-[#1D6E48]'
                        : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                  }`}
                >
                  {idx + 1}. {ACTIVITY_TYPE_LABEL[act.type]}
                </button>
              ))}
            </div>

            {activeActivity ? (
              renderActivity(activeActivity)
            ) : (
              <div className="border border-[#DCDCD6] bg-white p-8 text-center text-[14px] text-[#5C5C58]">
                No interactive activities configured for this lesson yet.
              </div>
            )}
          </div>
        </main>

        {/* Collapsible Right Tabbed Panel: Inspector / Specs / Guide / NEXO */}
        {rightOpen && (
          <aside className="hidden lg:flex w-[312px] shrink-0 flex-col border-l border-[#DCDCD6] bg-white overflow-hidden">
            <div className="grid grid-cols-4 border-b border-[#DCDCD6] bg-[#FAFAF8] shrink-0">
              {(
                [
                  { id: 'inspector', label: 'Parts', Icon: Wrench },
                  { id: 'specs', label: 'Specs', Icon: BookOpen },
                  { id: 'guide', label: 'Guide', Icon: Compass },
                  { id: 'nexo', label: 'NEXO', Icon: Bot },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = rightTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setRightTab(id);
                      soundEngine.click();
                    }}
                    className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.04em] border-b-2 transition-colors ${
                      active
                        ? 'border-[#C7A42E] bg-white text-[#141414]'
                        : 'border-transparent text-[#5C5C58] hover:text-[#141414]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto cp-scroll p-4 space-y-4">
              {rightTab === 'inspector' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                      Module Inventory
                    </span>
                    <button
                      onClick={() => {
                        setInspectModal(selectedRef);
                        onInspectComponent(selectedRef);
                      }}
                      className="text-[11px] font-medium underline text-[#141414]"
                    >
                      Full 3D View
                    </button>
                  </div>
                  <div className="border border-[#EEEEEB] bg-[#FAFAF8] p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <ComponentSymbolSvg symbolKey={refSpec.symbolKey} className="h-6 w-14" />
                      <span className="font-mono text-[9.5px] text-[#5C5C58]">{refSpec.shortName}</span>
                    </div>
                    <p className="text-[11px] leading-snug text-[#5C5C58]">{refSpec.workingPrinciple}</p>
                  </div>
                  <ModuleInventoryPanel
                    moduleId={module.moduleId}
                    lessonId={lesson.lessonId}
                    compact
                    onInspect={(id) => {
                      setSelectedRef(id);
                      setInspectModal(id);
                      onInspectComponent(id);
                    }}
                  />
                </div>
              )}

              {rightTab === 'specs' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                      Lesson Summary
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[#3F3F3B]">{lesson.summary}</p>
                  </div>
                  {lesson.contentSections.some((s) => s.formula) ? (
                    <div className="space-y-2 border-t border-[#EEEEEB] pt-4">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                        Key Formulas & Rules
                      </div>
                      {lesson.contentSections
                        .filter((s) => s.formula)
                        .map((s) => (
                          <div key={s.heading} className="cp-schematic-bg border border-[#DCDCD6] p-3">
                            <div className="text-[10.5px] text-[#5C5C58]">{s.formula!.label}</div>
                            <div className="mt-0.5 font-mono text-[13px] font-semibold text-[#141414]">
                              {s.formula!.expression}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#5C5C58]">{s.formula!.note}</div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[11.5px] text-[#5C5C58]">
                      Inspect individual parts inside the 3D Explorer and X-Ray Schematic tabs for datasheet values and limits.
                    </div>
                  )}
                </div>
              )}

              {rightTab === 'guide' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                      Learning Objectives
                    </div>
                    <ul className="space-y-2 text-[12px] leading-snug text-[#3F3F3B]">
                      {lesson.learningObjectives.map((obj, idx) => (
                        <li key={obj} className="flex items-start gap-2 border border-[#EEEEEB] bg-[#FAFAF8] p-2.5">
                          <span className="font-mono text-[10px] font-semibold text-[#9A7A17] mt-0.5">
                            0{idx + 1}
                          </span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {associatedPractical && (
                    <button
                      onClick={() => onLaunchPractical(associatedPractical)}
                      className="flex w-full items-center justify-center gap-2 border border-[#141414] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white transition-colors"
                    >
                      <FlaskConical className="h-3.5 w-3.5 text-[#C7A42E]" />
                      Launch {associatedPractical.number} Lab
                    </button>
                  )}
                </div>
              )}

              {rightTab === 'nexo' && (
                <div className="space-y-4">
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center bg-[#141414] text-[#E7CE68]">
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#9A7A17]">
                          NEXO Mentor
                        </div>
                        <div className="text-[12.5px] font-semibold text-[#141414]">{nexo.headline}</div>
                      </div>
                    </div>
                    <p className="text-[12px] leading-relaxed text-[#3F3F3B]">{nexo.tip}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                      Suggested Next Steps
                    </div>
                    <ul className="space-y-1.5 text-[12px] text-[#3F3F3B]">
                      {nexo.checklist.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#C7A42E]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Stepper Bar */}
      <footer className="flex h-14 shrink-0 items-center justify-between border-t border-[#DCDCD6] bg-white px-5 gap-4">
        <button
          onClick={handleGoPrev}
          disabled={activeIndex === 0}
          className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3.5 py-2 text-[12px] font-medium text-[#141414] hover:border-[#141414] disabled:opacity-35 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Previous
        </button>

        <div className="hidden sm:flex flex-1 max-w-[360px] flex-col items-center gap-1">
          <div className="flex w-full justify-between text-[10.5px] font-mono text-[#5C5C58]">
            <span>
              Section {activeIndex + 1} of {activities.length}
            </span>
            <span>{progressPct}% complete</span>
          </div>
          <div className="h-1.5 w-full bg-[#EEEEEB] overflow-hidden">
            <div
              className="h-full bg-[#141414] transition-all duration-300"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>

        {activeIndex < activities.length - 1 ? (
          <button
            onClick={handleGoNext}
            className="flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E] whitespace-nowrap"
          >
            Next Section
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : associatedPractical ? (
          <button
            onClick={() => {
              if (allActivitiesDone && !isLessonCompleted) onCompleteLesson(lesson.lessonId);
              onLaunchPractical(associatedPractical);
            }}
            className="flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E] whitespace-nowrap"
          >
            <FlaskConical className="h-3.5 w-3.5 text-[#E7CE68]" />
            Launch {associatedPractical.number} Lab
          </button>
        ) : nextLesson ? (
          <button
            onClick={() => {
              if (allActivitiesDone && !isLessonCompleted) onCompleteLesson(lesson.lessonId);
              onSelectLesson(nextLesson);
            }}
            className="flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E] whitespace-nowrap"
          >
            Next Lesson: {nextLesson.number}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            onClick={() => {
              if (!allActivitiesDone && !isLessonCompleted) {
                handleCompleteLessonClick();
                return;
              }
              if (!isLessonCompleted) onCompleteLesson(lesson.lessonId);
              onBack();
            }}
            className="flex items-center gap-1.5 bg-[#1D6E48] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#175839] whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Finish Module
          </button>
        )}
      </footer>

      {showPendingChecklist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowPendingChecklist(false)}
        >
          <div
            className="w-full max-w-md border border-[#DCDCD6] bg-white p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#B45309]">
                Lesson Incomplete · {doneCount} / {activities.length} Done
              </div>
              <h3 className="text-[16px] font-semibold text-[#141414]">
                Complete remaining activities first
              </h3>
              <p className="text-[12.5px] text-[#5C5C58]">
                Every required interaction and checkpoint in this lesson must be completed before marking it complete.
              </p>
            </div>
            <ul className="max-h-60 overflow-y-auto divide-y divide-[#EEEEEB] border border-[#EEEEEB]">
              {pendingActivities.map(({ act, idx }) => (
                <li key={act.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[12.5px]">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#8E8E88]">
                      {ACTIVITY_TYPE_LABEL[act.type]}
                    </div>
                    <div className="truncate font-medium text-[#141414]">{act.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setShowPendingChecklist(false);
                      soundEngine.click();
                    }}
                    className="shrink-0 border border-[#141414] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white transition-colors"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowPendingChecklist(false)}
                className="bg-[#141414] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#2E2E2E]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectModal && (
        <ComponentInspector
          typeId={inspectModal}
          modal
          contextRole={`Referenced in ${lesson.number}: ${lesson.title}`}
          onSelectRelated={(nextId) => setInspectModal(nextId)}
          onClose={() => setInspectModal(null)}
        />
      )}
    </div>
  );
}
