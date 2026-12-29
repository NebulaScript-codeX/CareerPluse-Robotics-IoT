export type PhaseId = 1 | 2 | 3;

export type MiniProjectStatus = 'not_started' | 'in_progress' | 'completed';

export type ModuleStatus = 'completed' | 'current' | 'unlocked' | 'locked';

export interface CurriculumPhase {
  id: PhaseId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  moduleRange: string;
  accentHex: string;
  icon: 'arm' | 'signal' | 'chip';
}

export interface CurriculumModule {
  id: number;
  code: string;
  phaseId: PhaseId;
  title: string;
  summary: string;
  lessonsTotal: number;
  labsTotal: number;
  miniProjectTitle: string;
  isCapstone: boolean;
  capstoneLabel?: string;
  estimatedHours: number;
  topics: string[];
  labTitles: string[];
  lessonTitles: string[];
}

export interface CurriculumResponse {
  programTitle: string;
  programSubtitle: string;
  totalModules: number;
  totalCapstones: number;
  totalVirtualLabs: number;
  phases: CurriculumPhase[];
  modules: CurriculumModule[];
}

export interface MergedModuleState extends CurriculumModule {
  phase: CurriculumPhase;
  status: ModuleStatus;
  lessonsCompleted: number;
  labsCompleted: number;
  completedLessons: number[];
  completedLabs: number[];
  miniProjectStatus: MiniProjectStatus;
  completionPercent: number;
  isCurrent: boolean;
  updatedAt: string | null;
}
