import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  FolderGit2,
  LayoutDashboard,
  Map,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { getLabStatus, getModuleCompletionPercent } from '../engine/progressStore';
import type { ModuleCatalogItem } from '../lib/projectApi';
import type { CourseLesson, CourseModule, PracticalActivity, StudentProgress } from '../types/platform';

export type SidebarSection = 'dashboard' | 'course-map' | 'common-labs' | 'projects' | 'capstones';

interface AppSidebarProps {
  modules: CourseModule[];
  catalogModules?: ModuleCatalogItem[];
  progress: StudentProgress;
  activeSection: SidebarSection;
  activeItemId?: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (section: SidebarSection) => void;
  onOpenLesson: (mod: CourseModule, lesson: CourseLesson) => void;
  onOpenPractical: (mod: CourseModule, prac: PracticalActivity) => void;
  onOpenAssessment: (mod: CourseModule) => void;
  onOpenProject: (mod: CourseModule) => void;
  onOpenCatalogModule?: (moduleId: number) => void;
  onResetProgress: () => void;
}

export function AppSidebar({
  modules,
  progress,
  activeSection,
  activeItemId,
  collapsed,
  onToggleCollapse,
  onNavigate,
  onOpenLesson,
  onOpenPractical,
  onOpenAssessment,
  onOpenProject,
  onResetProgress,
}: AppSidebarProps) {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    'module-01': true,
    'module-02': false,
    'module-03': false,
    'module-04': false,
    'module-05': false,
    'module-06': false,
    'module-07': false,
    'module-08': false,
    'module-09': true,
    'module-10': false,
    'module-11': false,
    'module-12': false,
    'module-13': false,
    'module-14': false,
    'module-15': false,
    'module-16': false,
    'module-17': false,
    'module-18': false,
  });
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isGroupOpen = (key: string) => expandedGroups[key] !== false;
  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: prev[key] === false }));
  };

  if (collapsed) {
    return (
      <aside className="flex h-screen w-12 shrink-0 flex-col items-center border-r border-[#DCDCD6] bg-white py-3">
        <button
          onClick={onToggleCollapse}
          aria-label="Expand sidebar"
          className="mb-4 flex h-8 w-8 items-center justify-center border border-[#DCDCD6] text-[#141414] hover:bg-[#EEEEEB]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="flex flex-1 flex-col items-center gap-2">
          <button
            onClick={() => onNavigate('dashboard')}
            title="Dashboard"
            className={`flex h-8 w-8 items-center justify-center ${activeSection === 'dashboard' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'}`}
          >
            <LayoutDashboard className="h-4 w-4" />
          </button>
          <button
            onClick={() => onNavigate('course-map')}
            title="All 18 Modules"
            className={`flex h-8 w-8 items-center justify-center ${activeSection === 'course-map' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'}`}
          >
            <Map className="h-4 w-4" />
          </button>
          <button
            onClick={() => onNavigate('projects')}
            title="Mini Projects (18)"
            className={`flex h-8 w-8 items-center justify-center ${activeSection === 'projects' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'}`}
          >
            <FolderGit2 className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={onResetProgress}
          title="Reset local progress"
          className="flex h-8 w-8 items-center justify-center text-[#8E8E88] hover:bg-[#FEF3F2] hover:text-[#B42318]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-screen w-[276px] shrink-0 flex-col border-r border-[#DCDCD6] bg-white">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#DCDCD6] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#141414] font-mono text-[11px] font-bold tracking-tight text-white">
            CP
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold tracking-[-0.01em] text-[#141414]">CareerPluse</div>
            <div className="truncate text-[10px] text-[#5C5C58]">Engineering Lab · Robotics &amp; IoT</div>
          </div>
        </div>
        <button
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          className="p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable navigation */}
      <nav className="cp-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {/* WORKSPACE */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E88]">
            Workspace
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors ${
                activeSection === 'dashboard'
                  ? 'bg-[#141414] text-white'
                  : 'text-[#3F3F3B] hover:bg-[#F2F2EE] hover:text-[#141414]'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              Dashboard
            </button>
            <button
              onClick={() => onNavigate('course-map')}
              className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors ${
                activeSection === 'course-map'
                  ? 'bg-[#141414] text-white'
                  : 'text-[#3F3F3B] hover:bg-[#F2F2EE] hover:text-[#141414]'
              }`}
            >
              <Map className="h-4 w-4 shrink-0" />
              All 18 Modules
            </button>
          </div>
        </div>

        {/* CURRICULUM (All modules unlocked and clickable) */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E88]">
            Curriculum · Modules
          </div>
          <div className="space-y-2">
            {modules.map((mod) => {
              const pct = getModuleCompletionPercent(progress, mod);
              const expanded = Boolean(expandedModules[mod.moduleId]);
              const assessmentPassed = Boolean(progress.assessments[mod.assessment.assessmentId]?.passed);
              const miniDone = progress.completedProjects.includes(mod.miniProject.projectId);

              const lessonsDoneCount = mod.lessons.filter((l) => progress.completedLessons.includes(l.lessonId)).length;
              const labsDoneCount = mod.practicalActivities.filter(
                (p) => getLabStatus(progress, p.practicalId, 'practical') === 'COMPLETED'
              ).length;
              const lessonsGroupKey = `${mod.moduleId}:lessons`;
              const labsGroupKey = `${mod.moduleId}:labs`;

              return (
                <div key={mod.moduleId} className="border border-[#DCDCD6] bg-[#FAFAF8]">
                  <button
                    onClick={() => toggleModule(mod.moduleId)}
                    title={`${mod.shortTitle} (${pct}% complete)`}
                    className="flex w-full items-start justify-between gap-2 px-2.5 py-2 text-left hover:bg-[#F2F2EE]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-semibold text-[#5C5C58]">{mod.number}</span>
                        <span className="truncate text-[11.5px] font-semibold text-[#141414]">
                          {mod.shortTitle}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 flex-1 bg-[#E3E3DC]">
                          <div className={`h-full ${pct === 100 ? 'bg-[#1D6E48]' : 'bg-[#C7A42E]'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="font-mono text-[9.5px] tabular-nums text-[#5C5C58]">{pct}%</span>
                      </div>
                    </div>
                    <ChevronDown
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5C5C58] transition-transform ${
                        expanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>

                  {expanded && (
                    <div className="border-t border-[#DCDCD6] bg-white">
                      {/* LESSONS SECTION */}
                      <div className="border-b border-[#ECECE6]">
                        <button
                          onClick={() => toggleGroup(lessonsGroupKey)}
                          className="flex w-full items-center justify-between bg-[#FAFAF8] px-2.5 py-1 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.07em] text-[#5C5C58] hover:bg-[#F2F2EE]"
                        >
                          <span>Lessons ({lessonsDoneCount}/{mod.lessons.length})</span>
                          <ChevronDown className={`h-3 w-3 transition-transform ${isGroupOpen(lessonsGroupKey) ? 'rotate-0' : '-rotate-90'}`} />
                        </button>
                        {isGroupOpen(lessonsGroupKey) && (
                          <div className="divide-y divide-[#F0F0EB]">
                            {mod.lessons.map((l) => {
                              const done = progress.completedLessons.includes(l.lessonId);
                              const inProg = !done && progress.readLessons.includes(l.lessonId);
                              const isActive = activeItemId === l.lessonId;
                              return (
                                <button
                                  key={l.lessonId}
                                  onClick={() => onOpenLesson(mod, l)}
                                  className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                                    isActive ? 'bg-[#141414] text-white' : 'hover:bg-[#F6F6F4]'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#86EFAC]' : 'text-[#1D6E48]'}`} />
                                  ) : (
                                    <BookOpen className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-white' : inProg ? 'text-[#C7A42E]' : 'text-[#8E8E88]'}`} />
                                  )}
                                  <span className={`min-w-0 flex-1 truncate ${isActive ? 'font-semibold text-white' : 'text-[#141414]'}`}>
                                    {l.number}: {l.title}
                                  </span>
                                  <span
                                    className={`shrink-0 font-mono text-[8.5px] uppercase ${
                                      isActive ? 'text-[#E5E7EB]' : done ? 'text-[#1D6E48]' : inProg ? 'text-[#855B14]' : 'text-[#8E8E88]'
                                    }`}
                                  >
                                    {done ? 'Done' : inProg ? 'Read' : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* PRACTICAL LABS SECTION */}
                      <div className="border-b border-[#ECECE6]">
                        <button
                          onClick={() => toggleGroup(labsGroupKey)}
                          className="flex w-full items-center justify-between bg-[#FBF7EB] px-2.5 py-1 text-left font-mono text-[9px] font-semibold uppercase tracking-[0.07em] text-[#855B14] hover:bg-[#F5EED6]"
                        >
                          <span>Practical Labs ({labsDoneCount}/{mod.practicalActivities.length})</span>
                          <ChevronDown className={`h-3 w-3 transition-transform ${isGroupOpen(labsGroupKey) ? 'rotate-0' : '-rotate-90'}`} />
                        </button>
                        {isGroupOpen(labsGroupKey) && (
                          <div className="divide-y divide-[#F0ECE0]">
                            {mod.practicalActivities.map((p) => {
                              const status = getLabStatus(progress, p.practicalId, 'practical');
                              const done = status === 'COMPLETED';
                              const isActive = activeItemId === p.practicalId;
                              const statusBadge =
                                status === 'COMPLETED'
                                  ? 'Done'
                                  : status === 'READY_TO_COMPLETE'
                                    ? 'Ready'
                                    : status === 'VALIDATING'
                                      ? 'Check'
                                      : status === 'IN_PROGRESS'
                                        ? 'Prog'
                                        : 'Open';
                              return (
                                <button
                                  key={p.practicalId}
                                  onClick={() => onOpenPractical(mod, p)}
                                  className={`flex w-full items-center gap-2 py-1.5 pl-3 pr-2.5 text-left text-[10.5px] transition-colors ${
                                    isActive ? 'bg-[#141414] text-white' : 'bg-[#FEFCF6] hover:bg-[#F3EFE2]'
                                  }`}
                                >
                                  {done ? (
                                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#86EFAC]' : 'text-[#1D6E48]'}`} />
                                  ) : (
                                    <FlaskConical className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#FDE68A]' : status === 'IN_PROGRESS' || status === 'READY_TO_COMPLETE' ? 'text-[#C7A42E]' : 'text-[#9A7A17]'}`} />
                                  )}
                                  <span className={`min-w-0 flex-1 truncate font-medium ${isActive ? 'text-white' : 'text-[#141414]'}`}>
                                    {p.number.toUpperCase()}: {p.title}
                                  </span>
                                  <span
                                    className={`shrink-0 font-mono text-[8.5px] font-semibold uppercase ${
                                      isActive
                                        ? 'text-[#FDE68A]'
                                        : done
                                          ? 'text-[#1D6E48]'
                                          : status === 'READY_TO_COMPLETE'
                                            ? 'text-[#855B14]'
                                            : status === 'IN_PROGRESS'
                                              ? 'text-[#141414]'
                                              : 'text-[#8E8E88]'
                                    }`}
                                  >
                                    {statusBadge}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* ASSESSMENT SECTION */}
                      <div className="border-b border-[#ECECE6]">
                        <div className="bg-[#FAFAF8] px-2.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.07em] text-[#8E8E88]">
                          Assessment
                        </div>
                        {(() => {
                          const isActive = activeItemId === mod.assessment.assessmentId;
                          return (
                            <button
                              onClick={() => onOpenAssessment(mod)}
                              className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                                isActive ? 'bg-[#141414] text-white' : 'hover:bg-[#F6F6F4]'
                              }`}
                              title="Open module assessment"
                            >
                              {assessmentPassed ? (
                                <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#86EFAC]' : 'text-[#1D6E48]'}`} />
                              ) : (
                                <Award className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#141414]'}`} />
                              )}
                              <span className={`min-w-0 flex-1 truncate font-medium ${isActive ? 'text-white' : 'text-[#141414]'}`}>
                                Module Assessment
                              </span>
                              <span className={`font-mono text-[8.5px] font-semibold uppercase ${isActive ? 'text-[#E5E7EB]' : assessmentPassed ? 'text-[#1D6E48]' : 'text-[#5C5C58]'}`}>
                                {assessmentPassed ? 'Passed' : 'Open'}
                              </span>
                            </button>
                          );
                        })()}
                      </div>

                      {/* MINI PROJECT SECTION */}
                      <div>
                        <div className="bg-[#FAFAF8] px-2.5 py-0.5 font-mono text-[8.5px] font-semibold uppercase tracking-[0.07em] text-[#8E8E88]">
                          Mini Project
                        </div>
                        {(() => {
                          const projStatus = getLabStatus(progress, mod.miniProject.projectId, 'project');
                          const isActive = activeItemId === mod.miniProject.projectId;
                          const projBadge = miniDone
                            ? 'Done'
                            : projStatus === 'READY_TO_COMPLETE'
                              ? 'Ready'
                              : projStatus === 'VALIDATING'
                                ? 'Check'
                                : projStatus === 'IN_PROGRESS'
                                  ? 'Prog'
                                  : 'Open';
                          return (
                            <button
                              onClick={() => onOpenProject(mod)}
                              className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                                isActive ? 'bg-[#141414] text-white' : 'hover:bg-[#F6F6F4]'
                              }`}
                              title="Open mini project (Guided Build or Free Build)"
                            >
                              {miniDone ? (
                                <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#86EFAC]' : 'text-[#1D6E48]'}`} />
                              ) : (
                                <Wrench className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#141414]'}`} />
                              )}
                              <span className={`min-w-0 flex-1 truncate font-medium ${isActive ? 'text-white' : 'text-[#141414]'}`}>
                                {mod.miniProject.title}
                              </span>
                              <span className={`font-mono text-[8.5px] font-semibold uppercase ${isActive ? 'text-[#FDE68A]' : miniDone ? 'text-[#1D6E48]' : projStatus === 'READY_TO_COMPLETE' ? 'text-[#855B14]' : 'text-[#5C5C58]'}`}>
                                {projBadge}
                              </span>
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PROJECTS */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8E88]">
            Projects
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => onNavigate('projects')}
              className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors ${
                activeSection === 'projects'
                  ? 'bg-[#141414] text-white'
                  : 'text-[#3F3F3B] hover:bg-[#F2F2EE] hover:text-[#141414]'
              }`}
            >
              <FolderGit2 className="h-4 w-4 shrink-0" />
              Mini Projects (18)
            </button>
          </div>
        </div>
      </nav>

      {/* Footer Reset */}
      <div className="shrink-0 border-t border-[#DCDCD6] bg-[#FAFAF8] px-4 py-3">
        <button
          onClick={onResetProgress}
          className="flex items-center gap-1 text-[10.5px] text-[#8E8E88] hover:text-[#B42318]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset local progress
        </button>
      </div>
    </aside>
  );
}
