import careerPluseLogo from '../../landing/assets/careerpluse-logo.jpg';

export const MAX_COURSE_XP = 18000;

export const CAREERPLUSE_LOGO_URL = careerPluseLogo;

export type AchievementCategory =
  | 'electronics'
  | 'robotics'
  | 'sensors'
  | 'iot'
  | 'advanced';

export type AchievementRarity =
  | 'common'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'master';

export const RARITY_ORDER: readonly AchievementRarity[] = [
  'common',
  'rare',
  'epic',
  'legendary',
  'master',
] as const;

export const RARITY_META: Record<
  AchievementRarity,
  { label: string; dotColor: string; textColor: string; description: string }
> = {
  common: {
    label: 'Common',
    dotColor: '#8a93a2',
    textColor: '#5a6270',
    description: 'Core engineering milestones and foundational lab builds.',
  },
  rare: {
    label: 'Rare',
    dotColor: '#3f6a8a',
    textColor: '#2f536e',
    description: 'Applied circuit, firmware, motion, and networked builds.',
  },
  epic: {
    label: 'Epic',
    dotColor: '#a66232',
    textColor: '#874d24',
    description: 'Multi-system electronics, robotics, and automation benchmarks.',
  },
  legendary: {
    label: 'Legendary',
    dotColor: '#c99400',
    textColor: '#8f6700',
    description: 'Advanced AI, digital twin, and autonomous navigation honors.',
  },
  master: {
    label: 'Master',
    dotColor: '#0d0f12',
    textColor: '#0d0f12',
    description: 'Highest program-level capstone and complete mastery distinctions.',
  },
};

export type AchievementStatus = 'locked' | 'in_progress' | 'ready' | 'claimed';

export type MiniProjectTab =
  | 'overview'
  | 'simulator'
  | 'workspace'
  | 'repository'
  | 'submission';

export interface StudentProfileRankResponse {
  studentId: string;
  name: string;
  initials: string;
  cohort: string;
  location: string;
  totalXp: number;
  courseMaxXp: number;
  currentRank: EngineeringRank;
  nextRank: EngineeringRank | null;
  xpToNextRank: number;
  rankProgressPercent: number;
  xpRewardsEnabledForMiniProjects: false;
}

export interface MiniProjectItem {
  id: string;
  code: string;
  title: string;
  module: string;
  difficulty: 'Core' | 'Applied' | 'Advanced';
  summary: string;
  components: string[];
  requiredConnections: string[];
  firmwareTemplate: string;
  documentationTemplate: string;
  repoName: string;
  submissionStatus: 'not_started' | 'in_progress' | 'submitted' | 'resubmitted';
  submissionCount: number;
  lastSubmittedAt: string | null;
  lastUpdatedAt: string | null;
  githubUrl: string | null;
}

export type RequirementMetric =
  | 'lessonsCompleted'
  | 'virtualLabsCompleted'
  | 'miniProjectsSubmitted'
  | 'iotPipelinesDeployed'
  | 'rosModulesCompleted'
  | 'aiModelsTrained'
  | 'digitalTwinsBuilt'
  | 'capstoneSubmitted'
  | 'streakDays'
  | 'totalAchievementsClaimed';

export interface EngineeringRank {
  level: number;
  id: string;
  name: string;
  minXp: number;
  maxXp: number | null;
  tagline: string;
}

/**
 * Exact 7 engineering ranks defined by the CareerPluse Robotics & IoT specification.
 * DO NOT rename, reorder, add, or modify thresholds.
 */
export const ENGINEERING_RANKS: readonly EngineeringRank[] = [
  {
    level: 1,
    id: 'robotics-explorer',
    name: 'Robotics Explorer',
    minXp: 0,
    maxXp: 999,
    tagline: 'Foundations of circuits, tools, and robotic anatomy',
  },
  {
    level: 2,
    id: 'electronics-technician',
    name: 'Electronics Technician',
    minXp: 1000,
    maxXp: 2499,
    tagline: 'Multi-layer schematics, signal integrity, and soldering',
  },
  {
    level: 3,
    id: 'embedded-developer',
    name: 'Embedded Developer',
    minXp: 2500,
    maxXp: 4999,
    tagline: 'Firmware, interrupts, sensor buses, and MCU architecture',
  },
  {
    level: 4,
    id: 'iot-developer',
    name: 'IoT Developer',
    minXp: 5000,
    maxXp: 7999,
    tagline: 'Connected telemetry, edge gateways, and automation protocols',
  },
  {
    level: 5,
    id: 'robotics-engineer',
    name: 'Robotics Engineer',
    minXp: 8000,
    maxXp: 11999,
    tagline: 'Kinematics, actuator control, ROS graphs, and motion planning',
  },
  {
    level: 6,
    id: 'automation-specialist',
    name: 'Automation Specialist',
    minXp: 12000,
    maxXp: 17999,
    tagline: 'Digital twins, perception pipelines, and closed-loop orchestration',
  },
  {
    level: 7,
    id: 'autonomous-systems-architect',
    name: 'Autonomous Systems Architect',
    minXp: 18000,
    maxXp: null,
    tagline: 'Full-stack autonomy mastery across hardware, firmware, and AI',
  },
] as const;

export const CATEGORY_META: Record<
  AchievementCategory,
  { label: string; shortLabel: string; description: string }
> = {
  electronics: {
    label: 'Electronics & Circuits',
    shortLabel: 'Electronics',
    description: 'PCB architecture, analog & digital signal design, and power electronics.',
  },
  robotics: {
    label: 'Robotics',
    shortLabel: 'Robotics',
    description: 'Mechanical assemblies, servo actuation, kinematics, and motion engineering.',
  },
  sensors: {
    label: 'Sensors & Embedded Systems',
    shortLabel: 'Sensors & MCU',
    description: 'Ultrasonic arrays, microcontroller firmware, and real-time embedded control.',
  },
  iot: {
    label: 'Internet of Things',
    shortLabel: 'IoT',
    description: 'Connected globes, telemetry protocols, edge gateways, and smart automation.',
  },
  advanced: {
    label: 'Advanced Engineering',
    shortLabel: 'Advanced',
    description: 'ROS ecosystems, neural processors, digital twins, and autonomous systems.',
  },
};

export interface AchievementRequirement {
  metric: RequirementMetric;
  label: string;
  required: number;
}

export interface AchievementDefinition {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xpReward: number;
  syllabusModule: string;
  silhouette: string;
  materialNote: string;
  requirements: AchievementRequirement[];
}

export interface StudentProgressMetrics {
  lessonsCompleted: number;
  virtualLabsCompleted: number;
  miniProjectsSubmitted: number;
  iotPipelinesDeployed: number;
  rosModulesCompleted: number;
  aiModelsTrained: number;
  digitalTwinsBuilt: number;
  capstoneSubmitted: number;
  streakDays: number;
}

export interface AchievementRequirementProgress extends AchievementRequirement {
  current: number;
  met: boolean;
}

export interface AchievementView extends AchievementDefinition {
  status: AchievementStatus;
  progressPercent: number;
  overallCurrent: number;
  overallRequired: number;
  requirementProgress: AchievementRequirementProgress[];
  claimedAt: string | null;
  awardedXp: number | null;
  certificateId: string | null;
  verificationHash: string | null;
}

export interface CertificateRecord {
  certificateId: string;
  verificationHash: string;
  studentId: string;
  studentName: string;
  cohort: string;
  location: string;
  achievementId: string;
  achievementTitle: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  syllabusModule: string;
  description: string;
  xpAwarded: number;
  claimedAt: string;
  engineeringRankName: string;
  engineeringRankLevel: number;
  totalXpAtIssuance: number;
  issuer: string;
  program: string;
}

export interface CertificateVerifyResponse {
  valid: boolean;
  certificate?: CertificateRecord;
  error?: string;
}

export interface XpTransaction {
  id: string;
  studentId: string;
  sourceType: 'lesson' | 'virtual_lab' | 'mini_project' | 'achievement' | 'capstone';
  sourceId: string;
  label: string;
  xpDelta: number;
  createdAt: string;
}

export interface StudentRecord {
  id: string;
  name: string;
  initials: string;
  cohort: string;
  location: string;
  avatarTone: string;
  streakDays: number;
  progress: StudentProgressMetrics;
  claimedAchievements: Record<
    string,
    {
      claimedAt: string;
      awardedXp: number;
      certificateId?: string;
      verificationHash?: string;
    }
  >;
  previousPositionAll: number;
  previousPositionMonthly: number;
  previousPositionWeekly: number;
}

export interface VaultSummary {
  studentId: string;
  studentName: string;
  cohort: string;
  totalXp: number;
  courseMaxXp: number;
  remainingXpBudget: number;
  achievementXpEarned: number;
  claimedCount: number;
  readyCount: number;
  inProgressCount: number;
  lockedCount: number;
  totalBadges: number;
  streakDays: number;
  currentRank: EngineeringRank;
  nextRank: EngineeringRank | null;
  xpToNextRank: number;
  rankProgressPercent: number;
}

export interface VaultResponse {
  summary: VaultSummary;
  progress: StudentProgressMetrics;
  achievements: AchievementView[];
  recentTransactions: XpTransaction[];
}

export type LeaderboardPeriod = 'all' | 'monthly' | 'weekly';

export interface LeaderboardEntry {
  position: number;
  studentId: string;
  name: string;
  initials: string;
  cohort: string;
  location: string;
  avatarTone: string;
  isCurrentUser: boolean;
  periodXp: number;
  totalXp: number;
  engineeringRank: EngineeringRank;
  nextRank: EngineeringRank | null;
  rankProgressPercent: number;
  claimedBadgesCount: number;
  rankMovement: number; // positive = moved up, negative = moved down, 0 = steady
}

export interface LeaderboardResponse {
  period: LeaderboardPeriod;
  totalStudents: number;
  entries: LeaderboardEntry[];
  podium: LeaderboardEntry[];
  currentUser: LeaderboardEntry;
  nearbyCompetitors: LeaderboardEntry[];
  xpToNextRank: number;
  courseMaxXp: number;
  periodWindowLabel: string;
}

export interface ClaimResponse {
  success: boolean;
  alreadyClaimed: boolean;
  achievement: AchievementView;
  xpAwarded: number;
  previousTotalXp: number;
  newTotalXp: number;
  cappedByBudget: boolean;
  previousRank: EngineeringRank;
  newRank: EngineeringRank;
  rankedUp: boolean;
  transaction: XpTransaction | null;
  certificate: CertificateRecord | null;
}

export function getEngineeringRankForXp(xp: number): {
  currentRank: EngineeringRank;
  nextRank: EngineeringRank | null;
  xpToNextRank: number;
  rankProgressPercent: number;
} {
  const clampedXp = Math.max(0, Math.min(MAX_COURSE_XP, xp));
  let currentRank = ENGINEERING_RANKS[0];
  let nextRank: EngineeringRank | null = ENGINEERING_RANKS[1];

  for (let i = ENGINEERING_RANKS.length - 1; i >= 0; i--) {
    if (clampedXp >= ENGINEERING_RANKS[i].minXp) {
      currentRank = ENGINEERING_RANKS[i];
      nextRank = ENGINEERING_RANKS[i + 1] ?? null;
      break;
    }
  }

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      xpToNextRank: 0,
      rankProgressPercent: 100,
    };
  }

  const span = nextRank.minXp - currentRank.minXp;
  const into = clampedXp - currentRank.minXp;
  return {
    currentRank,
    nextRank,
    xpToNextRank: Math.max(0, nextRank.minXp - clampedXp),
    rankProgressPercent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
  };
}
