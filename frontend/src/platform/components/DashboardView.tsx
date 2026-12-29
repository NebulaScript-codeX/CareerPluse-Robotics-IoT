import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import {
  getModuleCompletionPercent,
  isModuleComplete,
} from '../engine/progressStore';
import type { CourseLesson, CourseModule, PracticalActivity, StudentProgress } from '../types/platform';

interface DashboardViewProps {
  modules: CourseModule[];
  progress: StudentProgress;
  onOpenLesson: (mod: CourseModule, lesson: CourseLesson) => void;
  onOpenPractical: (mod: CourseModule, prac: PracticalActivity) => void;
  onOpenAssessment: (mod: CourseModule) => void;
  onOpenProject: (mod: CourseModule) => void;
  onOpenStudio: () => void;
  onOpenCourseMap: () => void;
  onOpenCommonLabs?: () => void;
}

export function DashboardView({
  modules,
  progress,
  onOpenLesson,
  onOpenPractical,
  onOpenAssessment,
  onOpenProject,
  onOpenStudio,
  onOpenCourseMap,
}: DashboardViewProps) {
  const totalLessons = modules.reduce((s, m) => s + m.lessons.length, 0);
  const totalLabs = modules.reduce((s, m) => s + m.practicalActivities.length, 0);
  const completedLessonsCount = modules.reduce(
    (s, m) => s + m.lessons.filter((l) => progress.completedLessons.includes(l.lessonId)).length,
    0
  );
  const completedLabsCount = modules.reduce(
    (s, m) => s + m.practicalActivities.filter((p) => progress.completedPracticals.includes(p.practicalId)).length,
    0
  );
  const passedAssessmentsCount = modules.filter(
    (m) => progress.assessments[m.assessment.assessmentId]?.passed
  ).length;

  // Determine best next action
  const continueTarget = (() => {
    for (const mod of modules) {
      for (const lesson of mod.lessons) {
        if (!progress.completedLessons.includes(lesson.lessonId)) {
          return { label: `Continue Module ${mod.number} · Lesson ${lesson.number}`, title: lesson.title, run: () => onOpenLesson(mod, lesson) };
        }
        if (lesson.associatedPracticalId) {
          const prac = mod.practicalActivities.find((p) => p.practicalId === lesson.associatedPracticalId);
          if (prac && !progress.completedPracticals.includes(prac.practicalId)) {
            return { label: `Continue Module ${mod.number} · ${prac.number}`, title: prac.title, run: () => onOpenPractical(mod, prac) };
          }
        }
      }
      if (!progress.assessments[mod.assessment.assessmentId]?.passed) {
        return { label: `Ready · Module ${mod.number} Assessment`, title: mod.assessment.title, run: () => onOpenAssessment(mod) };
      }
      if (!progress.completedProjects.includes(mod.miniProject.projectId)) {
        return { label: `Ready · Module ${mod.number} Mini Project`, title: mod.miniProject.title, run: () => onOpenProject(mod) };
      }
    }
    return { label: 'Open Workbench', title: 'Simulation Studio Free Build', run: onOpenStudio };
  })();

  return (
    <div className="mx-auto max-w-[1180px] space-y-8 px-6 py-8">
      {/* Compact Hero Header */}
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[#DCDCD6] pb-6">
        <div className="max-w-2xl">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5C58]">
            CareerPluse Virtual Engineering Laboratory
          </div>
          <h1 className="mt-1.5 text-[30px] font-bold leading-tight tracking-[-0.025em] text-[#141414]">
            Robotics &amp; IoT Simulation Course
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#3F3F3B]">
            Build, wire, probe, and debug real microcontroller circuits in 3D. All{' '}
            <strong className="text-[#141414]">18 modules, 108 lessons, 54 practical labs, 18 mini projects, 3 capstones</strong>, and{' '}
            <strong className="text-[#141414]">8 common 3D lab environments</strong> are open for direct access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={continueTarget.run}
            className="flex items-center gap-2 bg-[#141414] px-4 py-2.5 text-[12.5px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <span>Resume Learning</span>
            <ArrowRight className="h-4 w-4 text-[#E7CE68]" />
          </button>
        </div>
      </header>

      {/* Key Metrics */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-4">
          <div className="text-[11px] text-[#5C5C58]">Lessons Completed</div>
          <div className="mt-1 font-mono text-[24px] font-bold tabular-nums text-[#141414]">
            {completedLessonsCount}
            <span className="text-[14px] font-normal text-[#8E8E88]"> / {totalLessons}</span>
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-4">
          <div className="text-[11px] text-[#5C5C58]">Practicals Validated</div>
          <div className="mt-1 font-mono text-[24px] font-bold tabular-nums text-[#141414]">
            {completedLabsCount}
            <span className="text-[14px] font-normal text-[#8E8E88]"> / {totalLabs}</span>
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-4">
          <div className="text-[11px] text-[#5C5C58]">Assessments Passed</div>
          <div className="mt-1 font-mono text-[24px] font-bold tabular-nums text-[#141414]">
            {passedAssessmentsCount}
            <span className="text-[14px] font-normal text-[#8E8E88]"> / {modules.length}</span>
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-4">
          <div className="text-[11px] text-[#5C5C58]">Components Inspected</div>
          <div className="mt-1 font-mono text-[24px] font-bold tabular-nums text-[#141414]">
            {progress.inspectedComponents.length}
          </div>
        </div>
      </section>

      {/* Continue card */}
      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#141414] bg-white p-5">
        <div>
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9A7A17]">
            {continueTarget.label}
          </div>
          <div className="mt-1 text-[17px] font-semibold text-[#141414]">{continueTarget.title}</div>
        </div>
        <button
          onClick={continueTarget.run}
          className="flex items-center gap-1.5 border border-[#141414] px-4 py-2 text-[12px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white"
        >
          Open Now
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Active Modules Overview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[#141414]">Active Course Modules</h2>
          <button
            onClick={onOpenCourseMap}
            className="text-[12px] font-medium text-[#5C5C58] underline underline-offset-2 hover:text-[#141414]"
          >
            View 18-module roadmap
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {modules.map((mod) => {
            const complete = isModuleComplete(progress, mod);
            const pct = getModuleCompletionPercent(progress, mod);
            const assessPassed = Boolean(progress.assessments[mod.assessment.assessmentId]?.passed);
            const projDone = progress.completedProjects.includes(mod.miniProject.projectId);

            return (
              <div
                key={mod.moduleId}
                className="flex flex-col border border-[#DCDCD6] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold text-[#5C5C58]">
                      <span>MODULE {mod.number}</span>
                      <span>·</span>
                      <span>{mod.duration}</span>
                    </div>
                    <h3 className="mt-1 text-[18px] font-bold text-[#141414]">{mod.title}</h3>
                  </div>
                  <span
                    className={`shrink-0 border px-2 py-0.5 text-[10.5px] font-medium ${
                      complete
                        ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                        : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414]'
                    }`}
                  >
                    {complete ? 'Completed' : 'Available'}
                  </span>
                </div>

                <p className="mt-2 text-[12.5px] leading-relaxed text-[#5C5C58]">{mod.description}</p>

                <div className="mt-4 flex items-center gap-2.5">
                  <div className="h-1.5 flex-1 bg-[#EEEEEB]">
                    <div className="h-full bg-[#C7A42E]" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[#141414]">{pct}%</span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#EEEEEB] pt-4 text-[11px]">
                  <div className="text-[#5C5C58]">
                    Lessons:{' '}
                    <strong className="font-mono text-[#141414]">
                      {mod.lessons.filter((l) => progress.completedLessons.includes(l.lessonId)).length}/{mod.lessons.length}
                    </strong>
                  </div>
                  <div className="text-[#5C5C58]">
                    Labs:{' '}
                    <strong className="font-mono text-[#141414]">
                      {mod.practicalActivities.filter((p) => progress.completedPracticals.includes(p.practicalId)).length}/
                      {mod.practicalActivities.length}
                    </strong>
                  </div>
                  <div className="text-[#5C5C58]">
                    Assess:{' '}
                    <strong className="font-mono text-[#141414]">
                      {assessPassed ? 'PASS' : `${(progress.assessmentAttemptHistory[mod.assessment.assessmentId] ?? []).length}/2`}
                    </strong>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => onOpenLesson(mod, mod.lessons[0])}
                    className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
                  >
                    Open Lessons
                  </button>
                  <button
                    onClick={() => onOpenPractical(mod, mod.practicalActivities[0])}
                    className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
                  >
                    <FlaskConical className="h-3.5 w-3.5" />
                    Lab 01
                  </button>
                  <button
                    onClick={() => onOpenAssessment(mod)}
                    className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
                    title="Open assessment"
                  >
                    Assessment
                  </button>
                  <button
                    onClick={() => onOpenProject(mod)}
                    className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
                    title="Open mini project"
                  >
                    {projDone && <CheckCircle2 className="h-3 w-3 text-[#1D6E48]" />}
                    Mini Project
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[#DCDCD6] pt-4 text-[11px] text-[#8E8E88]">
        Progress, attempt history, and saved workbench circuits are persisted locally in browser storage (`localStorage`).
      </footer>
    </div>
  );
}
