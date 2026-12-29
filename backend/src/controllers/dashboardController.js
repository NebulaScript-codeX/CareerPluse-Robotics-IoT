import Course from '../models/Course.js';
import Module from '../models/Module.js';
import Lesson from '../models/Lesson.js';
import MiniProject from '../models/MiniProject.js';
import Capstone from '../models/Capstone.js';
import LessonProgress from '../models/LessonProgress.js';
import LabProgress from '../models/LabProgress.js';
import ProjectSubmission from '../models/ProjectSubmission.js';
import CapstoneSubmission from '../models/CapstoneSubmission.js';
import XPTransaction from '../models/XPTransaction.js';
import StudyPreference from '../models/StudyPreference.js';
import {
  STUDENT_RANKS,
  getDailyClaimStatus,
  getISTDate,
  getNextRankProgress,
  getOrCreateProfile,
  getStreakStatus,
} from '../services/xpEngine.js';

const MAX_COURSE_XP = 18000;

const SKILL_TRACKS = [
  { id: 'electronics', label: 'Electronics & Circuits', modules: [1, 2, 3], color: '#0a0a0c' },
  { id: 'embedded', label: 'Microcontrollers & Embedded C', modules: [4, 5, 6], color: '#f5c518' },
  { id: 'sensors', label: 'Sensors & Actuators', modules: [7, 8, 9], color: '#374151' },
  { id: 'iot', label: 'IoT Connectivity & Cloud', modules: [10, 11, 12], color: '#0a0a0c' },
  { id: 'robotics', label: 'Control Systems & Robotics', modules: [13, 14, 15], color: '#d4a300' },
  { id: 'autonomy', label: 'Autonomous Navigation & AI', modules: [16, 17, 18], color: '#1f2937' },
];

function getLastNDaysIST(days = 7) {
  const out = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86400000);
    const istDate = getISTDate(d);
    const label = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
    }).format(d);
    out.push({ date: istDate, label });
  }
  return out;
}

export async function getDashboardOverview(req, res) {
  try {
    const studentId = req.student.id;

    const [
      course,
      modules,
      lessons,
      miniProjects,
      capstones,
      lessonProgressList,
      labProgressList,
      projectSubmissions,
      capstoneSubmissions,
      xpProfile,
      dailyClaimStatus,
      streakStatus,
      recentTransactions,
      allTransactions,
      studyPrefDoc,
    ] = await Promise.all([
      Course.findOne({ code: 'ROBOTICS_IOT_90D' }).lean(),
      Module.find().sort({ moduleId: 1 }).lean(),
      Lesson.find().sort({ moduleId: 1, lessonNumber: 1 }).lean(),
      MiniProject.find().sort({ moduleId: 1 }).lean(),
      Capstone.find().sort({ capstoneNumber: 1 }).lean(),
      LessonProgress.find({ studentId }).lean(),
      LabProgress.find({ studentId }).lean(),
      ProjectSubmission.find({ studentId }).lean(),
      CapstoneSubmission.find({ studentId }).lean(),
      getOrCreateProfile(studentId),
      getDailyClaimStatus(studentId),
      getStreakStatus(studentId),
      XPTransaction.find({ studentId }).sort({ timestamp: -1 }).limit(10).lean(),
      XPTransaction.find({ studentId }).sort({ timestamp: -1 }).limit(300).lean(),
      StudyPreference.findOne({ studentId }).lean(),
    ]);

    const completedLessons = lessonProgressList.filter((l) => l.status === 'completed');
    const inProgressLessons = lessonProgressList
      .filter((l) => l.status === 'in_progress')
      .sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0));
    const completedLabs = labProgressList.filter((lb) => lb.passed);
    const completedProjects = projectSubmissions.filter((p) => p.status === 'completed');
    const completedCapstones = capstoneSubmissions.filter((c) => c.status === 'completed');

    // Module-level progress map
    const moduleMap = {};
    for (let i = 1; i <= 18; i += 1) {
      moduleMap[i] = {
        lessonsCompleted: 0,
        labsCompleted: 0,
        miniProjectStatus: 'not_started',
      };
    }
    for (const l of completedLessons) {
      if (moduleMap[l.moduleId]) moduleMap[l.moduleId].lessonsCompleted += 1;
    }
    for (const lb of completedLabs) {
      if (moduleMap[lb.moduleId]) moduleMap[lb.moduleId].labsCompleted += 1;
    }
    for (const p of completedProjects) {
      if (moduleMap[p.moduleId]) moduleMap[p.moduleId].miniProjectStatus = 'completed';
    }

    let completedModules = 0;
    let currentModuleId = 1;
    let foundCurrent = false;
    for (let i = 1; i <= 18; i += 1) {
      const m = moduleMap[i];
      const isDone = m.lessonsCompleted >= 6 && m.labsCompleted >= 3 && m.miniProjectStatus === 'completed';
      if (isDone) {
        completedModules += 1;
      } else if (!foundCurrent) {
        currentModuleId = i;
        foundCurrent = true;
      }
    }
    if (!foundCurrent && completedModules === 18) {
      currentModuleId = 18;
    }

    const totalLessons = course?.totalLessons || 108;
    const totalLabs = course?.totalLabs || 54;
    const totalProjects = course?.totalMiniProjects || 18;
    const totalCapstones = course?.totalCapstones || 3;
    const totalUnits = totalLessons + totalLabs + totalProjects;
    const doneUnits = completedLessons.length + completedLabs.length + completedProjects.length;
    const overallPercent = Math.min(100, Math.round((doneUnits / totalUnits) * 100));

    // Dynamic Skills linked to real course modules
    const skills = SKILL_TRACKS.map((track) => {
      let trackDone = 0;
      const trackTotal = track.modules.length * 10; // 6 lessons + 3 labs + 1 mini project per module
      let lessonsDone = 0;
      let labsDone = 0;
      let projectsDone = 0;

      for (const modId of track.modules) {
        const entry = moduleMap[modId] || { lessonsCompleted: 0, labsCompleted: 0, miniProjectStatus: 'not_started' };
        lessonsDone += entry.lessonsCompleted;
        labsDone += entry.labsCompleted;
        projectsDone += entry.miniProjectStatus === 'completed' ? 1 : 0;
        trackDone += entry.lessonsCompleted + entry.labsCompleted + (entry.miniProjectStatus === 'completed' ? 1 : 0);
      }

      const percent = trackTotal > 0 ? Math.min(100, Math.round((trackDone / trackTotal) * 100)) : 0;
      return {
        id: track.id,
        label: track.label,
        modules: track.modules,
        percent,
        completedUnits: trackDone,
        totalUnits: trackTotal,
        lessonsDone,
        labsDone,
        projectsDone,
        color: track.color,
      };
    });

    // Study planner & dynamic completion estimates
    const studyPreferences = {
      dailyMinutes: studyPrefDoc?.dailyMinutes || 60,
      daysPerWeek: studyPrefDoc?.daysPerWeek || 5,
      preferredTimeSlot: studyPrefDoc?.preferredTimeSlot || 'evening',
      reminderEnabled: studyPrefDoc?.reminderEnabled ?? true,
    };

    const remainingLessons = Math.max(0, totalLessons - completedLessons.length);
    const remainingLabs = Math.max(0, totalLabs - completedLabs.length);
    const remainingProjects = Math.max(0, totalProjects - completedProjects.length);
    const remainingCapstones = Math.max(0, totalCapstones - completedCapstones.length);
    // Realistic engineering estimate: 30m lesson, 45m lab, 90m mini-project, 300m capstone
    const remainingMinutes = remainingLessons * 30 + remainingLabs * 45 + remainingProjects * 90 + remainingCapstones * 300;
    const weeklyMinutes = studyPreferences.dailyMinutes * studyPreferences.daysPerWeek;
    const estimatedWeeks = weeklyMinutes > 0 ? Math.ceil(remainingMinutes / weeklyMinutes) : 0;
    const estimatedDays = weeklyMinutes > 0 ? Math.ceil((remainingMinutes / weeklyMinutes) * 7) : 0;
    const estimatedCompletionDate = new Date(Date.now() + estimatedDays * 86400000).toISOString();

    // Weekly Learning Activity (last 7 days IST) & 28-day heatmap
    const txByDate = new Map();
    const xpByDate = new Map();
    for (const tx of allTransactions) {
      if (tx.transactionType !== 'EARNED') continue;
      const d = getISTDate(new Date(tx.timestamp || tx.createdAt || Date.now()));
      txByDate.set(d, (txByDate.get(d) || 0) + 1);
      xpByDate.set(d, (xpByDate.get(d) || 0) + (tx.amount || 0));
    }

    const weeklyActivity = getLastNDaysIST(7).map(({ date, label }) => ({
      date,
      label,
      activities: txByDate.get(date) || 0,
      xpEarned: xpByDate.get(date) || 0,
      active: (txByDate.get(date) || 0) > 0 || streakStatus.history.includes(date),
    }));

    const heatmap28Days = getLastNDaysIST(28).map(({ date, label }) => ({
      date,
      label,
      activities: txByDate.get(date) || 0,
      xpEarned: xpByDate.get(date) || 0,
      level:
        (txByDate.get(date) || 0) === 0
          ? 0
          : (txByDate.get(date) || 0) === 1
          ? 1
          : (txByDate.get(date) || 0) <= 3
          ? 2
          : (txByDate.get(date) || 0) <= 5
          ? 3
          : 4,
    }));

    // Upcoming Milestones (real incomplete modules & capstones)
    const upcomingMilestones = [];
    let cumulativeMinutes = 0;
    for (const mod of modules) {
      const m = moduleMap[mod.moduleId];
      const isDone = m.lessonsCompleted >= 6 && m.labsCompleted >= 3 && m.miniProjectStatus === 'completed';
      if (!isDone && upcomingMilestones.length < 4) {
        const modRemMin =
          Math.max(0, 6 - m.lessonsCompleted) * 30 +
          Math.max(0, 3 - m.labsCompleted) * 45 +
          (m.miniProjectStatus === 'completed' ? 0 : 90);
        cumulativeMinutes += modRemMin;
        const estDays = weeklyMinutes > 0 ? Math.max(1, Math.ceil((cumulativeMinutes / weeklyMinutes) * 7)) : 7;
        upcomingMilestones.push({
          id: `mod-${mod.moduleId}`,
          type: 'module',
          moduleId: mod.moduleId,
          title: `Complete Module ${mod.moduleId}: ${mod.title}`,
          progressPercent: Math.round(((m.lessonsCompleted + m.labsCompleted + (m.miniProjectStatus === 'completed' ? 1 : 0)) / 10) * 100),
          estimatedDate: new Date(Date.now() + estDays * 86400000).toISOString(),
          status: m.lessonsCompleted > 0 || m.labsCompleted > 0 ? 'in_progress' : 'upcoming',
        });
      }
    }

    for (const cap of capstones) {
      const sub = capstoneSubmissions.find((c) => c.capstoneNumber === cap.capstoneNumber);
      if (!sub && upcomingMilestones.length < 6) {
        upcomingMilestones.push({
          id: `cap-${cap.capstoneNumber}`,
          type: 'capstone',
          capstoneNumber: cap.capstoneNumber,
          title: `Capstone ${cap.capstoneNumber}: ${cap.title}`,
          progressPercent: 0,
          estimatedDate: estimatedCompletionDate,
          status: 'upcoming',
        });
      }
    }

    // Recent Projects (real statuses from ProjectSubmission & CapstoneSubmission)
    const recentProjects = [];
    const subByMod = new Map(projectSubmissions.map((s) => [s.moduleId, s]));
    const submittedSorted = [...projectSubmissions]
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
      .slice(0, 4);

    for (const sub of submittedSorted) {
      const mp = miniProjects.find((p) => p.moduleId === sub.moduleId);
      recentProjects.push({
        id: `mp-${sub.moduleId}`,
        moduleId: sub.moduleId,
        type: 'Mini Project',
        title: sub.projectTitle || mp?.title || `Module ${sub.moduleId} Mini Project`,
        status: sub.status || 'completed',
        updatedAt: sub.submittedAt || sub.updatedAt || null,
        submissionUrl: sub.submissionUrl || '',
      });
    }

    // Fill with active/next mini projects if fewer than 4 submitted
    if (recentProjects.length < 4) {
      for (const mp of miniProjects) {
        if (recentProjects.length >= 4) break;
        if (!subByMod.has(mp.moduleId)) {
          const m = moduleMap[mp.moduleId];
          recentProjects.push({
            id: `mp-${mp.moduleId}`,
            moduleId: mp.moduleId,
            type: 'Mini Project',
            title: mp.title || `Module ${mp.moduleId} Mini Project`,
            status: m.lessonsCompleted > 0 || m.labsCompleted > 0 ? 'in_progress' : 'not_started',
            updatedAt: null,
            submissionUrl: '',
          });
        }
      }
    }

    // Continue Learning (actual last in-progress lesson or next uncompleted lesson)
    let continueLearning = null;
    if (inProgressLessons.length > 0) {
      const lp = inProgressLessons[0];
      const mod = modules.find((m) => m.moduleId === lp.moduleId);
      const lesson = lessons.find((l) => l.moduleId === lp.moduleId && l.lessonNumber === lp.lessonNumber);
      continueLearning = {
        moduleId: lp.moduleId,
        moduleTitle: mod?.title || `Module ${lp.moduleId}`,
        lessonNumber: lp.lessonNumber,
        lessonTitle: lesson?.title || `Lesson ${lp.lessonNumber}`,
        status: 'in_progress',
        startedAt: lp.startedAt || null,
      };
    } else {
      const completedSet = new Set(completedLessons.map((l) => `${l.moduleId}:${l.lessonNumber}`));
      const nextLesson = lessons.find((l) => !completedSet.has(`${l.moduleId}:${l.lessonNumber}`)) || lessons[0];
      if (nextLesson) {
        const mod = modules.find((m) => m.moduleId === nextLesson.moduleId);
        continueLearning = {
          moduleId: nextLesson.moduleId,
          moduleTitle: mod?.title || `Module ${nextLesson.moduleId}`,
          lessonNumber: nextLesson.lessonNumber,
          lessonTitle: nextLesson.title || `Lesson ${nextLesson.lessonNumber}`,
          status: 'next_up',
          startedAt: null,
        };
      }
    }

    const rankInfo = getNextRankProgress(xpProfile.currentXPBalance);
    const todayIST = getISTDate();
    const dailyXPToday = xpByDate.get(todayIST) || 0;

    return res.status(200).json({
      success: true,
      data: {
        student: req.student,
        xp: {
          totalXP: xpProfile.currentXPBalance,
          lifetimeXP: xpProfile.lifetimeXPEarned,
          maxXP: MAX_COURSE_XP,
          overallXPPercent: Math.min(100, Math.round((xpProfile.currentXPBalance / MAX_COURSE_XP) * 1000) / 10),
          dailyXP: dailyXPToday,
          breakdown: {
            daily: xpProfile.dailyXPEarned || 0,
            lessons: xpProfile.lessonXPEarned || 0,
            labs: xpProfile.labXPEarned || 0,
            miniProjects: xpProfile.miniProjectXPEarned || 0,
            capstones: xpProfile.capstoneXPEarned || 0,
            finalAssessment: xpProfile.finalAssessmentXPEarned || 0,
          },
          rank: rankInfo,
          ranks: STUDENT_RANKS,
          dailyClaim: dailyClaimStatus,
          recentTransactions,
        },
        streak: streakStatus,
        courseProgress: {
          title: course?.title || 'Robotics & IoT Master Engineering Program',
          overallPercent,
          currentModuleId,
          completedModules,
          totalModules: course?.totalModules || 18,
          completedLessons: completedLessons.length,
          totalLessons,
          completedLabs: completedLabs.length,
          totalLabs,
          completedProjects: completedProjects.length,
          totalProjects,
          completedCapstones: completedCapstones.length,
          totalCapstones,
        },
        skills,
        upcomingMilestones,
        recentProjects,
        weeklyActivity,
        heatmap28Days,
        learningAnalytics: {
          totalActiveDays: streakStatus.history.length,
          weeklyActiveDays: weeklyActivity.filter((d) => d.active).length,
          weeklyXPEarned: weeklyActivity.reduce((acc, d) => acc + d.xpEarned, 0),
          avgXPPerActiveDay:
            weeklyActivity.filter((d) => d.active).length > 0
              ? Math.round(
                  weeklyActivity.reduce((acc, d) => acc + d.xpEarned, 0) /
                    weeklyActivity.filter((d) => d.active).length
                )
              : 0,
        },
        studyPlanner: {
          ...studyPreferences,
          remainingHours: Math.round((remainingMinutes / 60) * 10) / 10,
          estimatedWeeks,
          estimatedDays,
          estimatedCompletionDate,
        },
        continueLearning,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function updateStudyPreferences(req, res) {
  try {
    const studentId = req.student.id;
    const dailyMinutes = Number(req.body.dailyMinutes);
    const daysPerWeek = Number(req.body.daysPerWeek);
    const preferredTimeSlot = String(req.body.preferredTimeSlot || 'evening');
    const reminderEnabled = Boolean(req.body.reminderEnabled ?? true);

    if (!Number.isFinite(dailyMinutes) || dailyMinutes < 15 || dailyMinutes > 480) {
      return res.status(400).json({ success: false, message: 'Daily study minutes must be between 15 and 480.' });
    }
    if (!Number.isFinite(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) {
      return res.status(400).json({ success: false, message: 'Days per week must be between 1 and 7.' });
    }
    if (!['morning', 'afternoon', 'evening', 'night'].includes(preferredTimeSlot)) {
      return res.status(400).json({ success: false, message: 'Invalid preferred time slot.' });
    }

    const updated = await StudyPreference.findOneAndUpdate(
      { studentId },
      {
        $set: {
          studentId,
          dailyMinutes: Math.round(dailyMinutes),
          daysPerWeek: Math.round(daysPerWeek),
          preferredTimeSlot,
          reminderEnabled,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
