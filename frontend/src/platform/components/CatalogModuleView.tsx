import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Wrench,
  X,
} from 'lucide-react';
import {
  projectApi,
  type LabCatalogItem,
  type LessonCatalogItem,
  type ModuleCatalogItem,
} from '../lib/projectApi';
import type { StudentProgress } from '../types/platform';

interface CatalogModuleViewProps {
  moduleId: number;
  progress: StudentProgress;
  onCompleteLesson: (lessonId: string) => void;
  onLaunchLab: (lab: LabCatalogItem) => void;
  onOpenMiniProject: (moduleId: number, meta: { title: string; objective: string; deliverables: string[] }) => void;
  onBack: () => void;
}

export function CatalogModuleView({
  moduleId,
  progress,
  onCompleteLesson,
  onLaunchLab,
  onOpenMiniProject,
  onBack,
}: CatalogModuleViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mod, setMod] = useState<ModuleCatalogItem | null>(null);
  const [lessons, setLessons] = useState<LessonCatalogItem[]>([]);
  const [labs, setLabs] = useState<LabCatalogItem[]>([]);
  const [miniProject, setMiniProject] = useState<{
    moduleId: number;
    title: string;
    objective: string;
    deliverables: string[];
  } | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonCatalogItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    projectApi
      .getModuleDetail(moduleId)
      .then((res) => {
        if (cancelled) return;
        setMod(res.module);
        setLessons(res.lessons);
        setLabs(res.labs);
        setMiniProject(res.miniProject);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Could not load module content.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [moduleId]);

  const code = mod?.code || String(moduleId).padStart(2, '0');

  return (
    <div className="mx-auto max-w-[1120px] space-y-6 px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Course Roadmap
      </button>

      {loading ? (
        <div className="border border-[#DCDCD6] bg-white p-8 text-[13px] text-[#5C5C58]">
          Loading Module {code} from MongoDB Atlas...
        </div>
      ) : error || !mod ? (
        <div className="border border-[#F3C6C3] bg-[#FEF3F2] p-5 text-[13px] text-[#B42318]">
          {error || 'Module not found.'}
        </div>
      ) : (
        <>
          <header className="border border-[#141414] bg-white p-6">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
              <span>Module {code}</span>
              <span>·</span>
              <span>Phase {mod.phaseId}</span>
              <span>·</span>
              <span>{mod.estimatedHours} hrs</span>
              <span className="border border-[#C7A42E] bg-[#FBF7EB] px-2 py-0.5 text-[#855B14]">
                Open Access
              </span>
            </div>
            <h1 className="mt-2 text-[28px] font-bold tracking-[-0.02em] text-[#141414]">{mod.title}</h1>
            <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-[#3F3F3B]">{mod.summary}</p>
            {mod.topics.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {mod.topics.map((t) => (
                  <span key={t} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] text-[#3F3F3B]">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </header>

          {/* Lessons */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-[14px] font-bold text-[#141414]">
              <BookOpen className="h-4 w-4" />
              Lessons ({lessons.length}) — Open in Any Order
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {lessons.map((lesson) => {
                const lessonId = `m${moduleId}-lesson-${String(lesson.lessonNumber).padStart(2, '0')}`;
                const done = progress.completedLessons.includes(lessonId);
                return (
                  <div
                    key={lessonId}
                    className="flex flex-col border border-[#DCDCD6] bg-white p-4 transition-colors hover:border-[#141414]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-semibold text-[#5C5C58]">
                        LESSON {String(lesson.lessonNumber).padStart(2, '0')}
                      </span>
                      {done ? (
                        <span className="flex items-center gap-1 text-[10.5px] font-semibold text-[#1D6E48]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                        </span>
                      ) : (
                        <span className="text-[10.5px] text-[#8E8E88]">Not Completed</span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-[15px] font-semibold text-[#141414]">{lesson.title}</h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#5C5C58]">{lesson.objective}</p>
                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => setActiveLesson(lesson)}
                        className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
                      >
                        Open Lesson
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Practical Labs */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-[14px] font-bold text-[#141414]">
              <FlaskConical className="h-4 w-4 text-[#9A7A17]" />
              Practical Labs ({labs.length}) — Launch Directly
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {labs.map((lab) => {
                const labId = `m${moduleId}-lab-${String(lab.labNumber).padStart(2, '0')}`;
                const labStatus = progress.completedPracticals.includes(labId)
                  ? 'COMPLETED'
                  : progress.labProgress?.[labId]?.status ?? 'NOT_STARTED';
                const labPct = progress.labProgress?.[labId]?.percent ?? 0;
                return (
                  <div key={labId} className="flex flex-col border border-[#DCDCD6] bg-white p-4">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#5C5C58]">
                      <span className="font-mono">LAB {String(lab.labNumber).padStart(2, '0')}</span>
                      {labStatus === 'COMPLETED' ? (
                        <span className="text-[#1D6E48]">Completed</span>
                      ) : labStatus === 'READY_TO_COMPLETE' ? (
                        <span className="text-[#855B14]">Ready · {labPct}%</span>
                      ) : labStatus === 'IN_PROGRESS' || labStatus === 'VALIDATING' ? (
                        <span className="text-[#141414]">In Progress · {labPct}%</span>
                      ) : (
                        <span className="text-[#8E8E88]">Not Started</span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-[14.5px] font-semibold text-[#141414]">{lab.title}</h3>
                    <div className="mt-1 font-mono text-[10.5px] text-[#855B14]">{lab.environment}</div>
                    <p className="mt-2 text-[12px] leading-relaxed text-[#5C5C58]">{lab.objective}</p>
                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => onLaunchLab(lab)}
                        className="flex items-center gap-1.5 border border-[#141414] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Launch 3D Lab
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Assessment & Mini Project */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col border border-[#DCDCD6] bg-white p-5">
              <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                <Award className="h-4 w-4 text-[#141414]" />
                Module {code} Assessment · Open Access
              </div>
              <h3 className="mt-2 text-[17px] font-bold text-[#141414]">Module Assessment</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#5C5C58]">
                Accessible directly with no prerequisite restrictions. Passing score remains 60% with standard 2-attempt
                tracking. Full interactive assessments are currently authored for Modules 01 and 02.
              </p>
              <div className="mt-3 font-mono text-[11px] text-[#5C5C58]">
                Status: {progress.assessments[`m${moduleId}-assessment`]?.passed ? 'Passed' : 'Ready (0/2 attempts used)'}
              </div>
            </div>

            {miniProject && (
              <div className="flex flex-col border border-[#141414] bg-white p-5">
                <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                  <Wrench className="h-4 w-4 text-[#141414]" />
                  CP-M{code}-MP01 · Mini Project
                </div>
                <h3 className="mt-2 text-[17px] font-bold text-[#141414]">{miniProject.title}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#5C5C58]">{miniProject.objective}</p>
                {miniProject.deliverables.length > 0 && (
                  <ul className="mt-3 space-y-1 text-[11.5px] text-[#3F3F3B]">
                    {miniProject.deliverables.slice(0, 3).map((d) => (
                      <li key={d}>· {d}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMiniProject(moduleId, {
                        title: miniProject.title,
                        objective: miniProject.objective,
                        deliverables: miniProject.deliverables,
                      })
                    }
                    className="flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2E2E2E]"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Open 10-Tab Project Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Lesson Reader Modal */}
      {activeLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="flex max-h-[88vh] w-full max-w-[760px] flex-col border border-[#141414] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#DCDCD6] px-6 py-4">
              <div>
                <div className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                  Module {code} · Lesson {String(activeLesson.lessonNumber).padStart(2, '0')}
                </div>
                <h2 className="mt-1 text-[20px] font-bold text-[#141414]">{activeLesson.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="p-1 text-[#5C5C58] hover:text-[#141414]"
                aria-label="Close lesson"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="cp-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5 text-[13.5px] leading-relaxed text-[#2C2C29]">
              <div className="border-l-2 border-[#C7A42E] bg-[#FAFAF8] px-4 py-3 text-[12.5px]">
                <strong>Objective:</strong> {activeLesson.objective}
              </div>
              <div className="whitespace-pre-wrap">{activeLesson.content}</div>
              {activeLesson.keyTakeaways.length > 0 && (
                <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-4">
                  <div className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">Key Takeaways</div>
                  <ul className="mt-2 space-y-1.5 text-[12.5px]">
                    {activeLesson.keyTakeaways.map((kt) => (
                      <li key={kt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                        <span>{kt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {activeLesson.interactionPrompt && (
                <div className="border border-[#DCDCD6] bg-white p-4 text-[12.5px]">
                  <div className="font-mono text-[10.5px] font-semibold uppercase text-[#855B14]">Practice Prompt</div>
                  <p className="mt-1">{activeLesson.interactionPrompt}</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-[#DCDCD6] bg-[#FAFAF8] px-6 py-3">
              {(() => {
                const lessonId = `m${moduleId}-lesson-${String(activeLesson.lessonNumber).padStart(2, '0')}`;
                const done = progress.completedLessons.includes(lessonId);
                return done ? (
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D6E48]">
                    <CheckCircle2 className="h-4 w-4" /> Completed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCompleteLesson(lessonId)}
                    className="bg-[#1D6E48] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#175B3B]"
                  >
                    Mark Lesson Complete
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="border border-[#DCDCD6] bg-white px-4 py-1.5 text-[12px] font-medium hover:bg-[#EEEEEB]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
