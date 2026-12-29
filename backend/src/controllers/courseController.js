import Course from '../models/Course.js';
import Module from '../models/Module.js';
import Lesson from '../models/Lesson.js';
import Lab from '../models/Lab.js';
import MiniProject from '../models/MiniProject.js';
import Capstone from '../models/Capstone.js';
import StudentEnrollment from '../models/StudentEnrollment.js';
import LessonProgress from '../models/LessonProgress.js';
import LabProgress from '../models/LabProgress.js';
import ProjectSubmission from '../models/ProjectSubmission.js';
import CapstoneSubmission from '../models/CapstoneSubmission.js';
import CourseProgress from '../models/CourseProgress.js';
import StudentXPProfile from '../models/StudentXPProfile.js';
import { Achievement } from '../models/Achievement.js';
import { awardXP, recordStreakActivity } from '../services/xpEngine.js';

// Authoritative Unified 18,000 XP Allocation helpers
// Lessons: 108 × 25 = 2,700 XP
function getLessonXP() {
  return 25;
}
// Labs: 54 × 100 = 5,400 XP
function getLabXP() {
  return 100;
}
// Mini Projects: 18 × 180 = 3,240 XP
function getMiniProjectXP() {
  return 180;
}

async function recomputeCourseProgress(studentId) {
  const [lessons, labs, projects] = await Promise.all([
    LessonProgress.find({ studentId, status: 'completed' }).lean(),
    LabProgress.find({ studentId, passed: true }).lean(),
    ProjectSubmission.find({ studentId, status: 'completed' }).lean(),
  ]);

  const moduleProgress = {};
  for (let i = 1; i <= 18; i += 1) {
    moduleProgress[i] = {
      lessonsCompleted: 0,
      labsCompleted: 0,
      completedLessons: [],
      completedLabs: [],
      miniProjectStatus: 'not_started',
      updatedAt: null,
    };
  }

  for (const l of lessons) {
    const entry = moduleProgress[l.moduleId];
    if (entry && !entry.completedLessons.includes(l.lessonNumber)) {
      entry.completedLessons.push(l.lessonNumber);
      entry.lessonsCompleted = entry.completedLessons.length;
      entry.updatedAt = l.completedAt || entry.updatedAt;
    }
  }

  for (const lb of labs) {
    const entry = moduleProgress[lb.moduleId];
    if (entry && !entry.completedLabs.includes(lb.labNumber)) {
      entry.completedLabs.push(lb.labNumber);
      entry.labsCompleted = entry.completedLabs.length;
      entry.updatedAt = lb.completedAt || entry.updatedAt;
    }
  }

  for (const p of projects) {
    const entry = moduleProgress[p.moduleId];
    if (entry) {
      entry.miniProjectStatus = p.status;
      entry.updatedAt = p.submittedAt || entry.updatedAt;
    }
  }

  let currentModuleId = 1;
  let completedModules = 0;
  let totalDoneUnits = 0;

  for (let i = 1; i <= 18; i += 1) {
    const e = moduleProgress[i];
    totalDoneUnits += e.lessonsCompleted + e.labsCompleted + (e.miniProjectStatus === 'completed' ? 1 : 0);
    const isDone = e.lessonsCompleted >= 6 && e.labsCompleted >= 3 && e.miniProjectStatus === 'completed';
    if (isDone) {
      completedModules += 1;
      if (currentModuleId === i) {
        currentModuleId = Math.min(18, i + 1);
      }
    }
  }

  const overallPercent = Math.min(100, Math.round((totalDoneUnits / 180) * 100));

  await CourseProgress.updateOne(
    { studentId },
    { $set: { studentId, currentModuleId, completedModules, overallPercent } },
    { upsert: true }
  );

  return { currentModuleId, completedModules, overallPercent, moduleProgress };
}

export async function getCurriculum(req, res) {
  try {
    const [course, modules, capstones] = await Promise.all([
      Course.findOne({ code: 'ROBOTICS_IOT_90D' }).lean(),
      Module.find().sort({ moduleId: 1 }).lean(),
      Capstone.find().sort({ capstoneNumber: 1 }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { course, modules, capstones } });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getModuleDetails(req, res) {
  try {
    const moduleId = Number(req.params.moduleId);
    if (!moduleId || moduleId < 1 || moduleId > 18) {
      return res.status(400).json({ success: false, message: 'Invalid moduleId (1-18)' });
    }

    const studentId = req.student.id;
    const [mod, lessons, labs, miniProject, lessonProg, labProg, projectSub] = await Promise.all([
      Module.findOne({ moduleId }).lean(),
      Lesson.find({ moduleId }).sort({ lessonNumber: 1 }).lean(),
      Lab.find({ moduleId }).sort({ labNumber: 1 }).lean(),
      MiniProject.findOne({ moduleId }).lean(),
      LessonProgress.find({ studentId, moduleId }).lean(),
      LabProgress.find({ studentId, moduleId }).lean(),
      ProjectSubmission.findOne({ studentId, moduleId }).lean(),
    ]);

    if (!mod) {
      return res.status(404).json({ success: false, message: 'Module not found' });
    }

    const lessonMap = new Map(lessonProg.map((lp) => [lp.lessonNumber, lp]));
    const labMap = new Map(labProg.map((lb) => [lb.labNumber, lb]));

    const enrichedLessons = lessons.map((l) => {
      const prog = lessonMap.get(l.lessonNumber);
      return {
        ...l,
        status: prog?.status || 'not_started',
        unlocked: true,
        startedAt: prog?.startedAt || null,
        completedAt: prog?.completedAt || null,
      };
    });

    const enrichedLabs = labs.map((lb) => {
      const prog = labMap.get(lb.labNumber);
      return {
        ...lb,
        attempts: prog?.attempts || 0,
        passed: Boolean(prog?.passed),
        lastInputs: prog?.lastInputs || {},
        lastResult: prog?.lastResult || {},
        completedAt: prog?.completedAt || null,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        module: mod,
        lessons: enrichedLessons,
        labs: enrichedLabs,
        completedLabNumbers: labProg.filter((lb) => lb.passed).map((lb) => lb.labNumber),
        miniProject: {
          ...miniProject,
          submission: projectSub || null,
          status: projectSub?.status || 'not_started',
        },
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function enrollStudent(req, res) {
  try {
    const studentId = req.student.id;
    const enrollment = await StudentEnrollment.findOneAndUpdate(
      { studentId },
      { $setOnInsert: { studentId, courseCode: 'ROBOTICS_IOT_90D', status: 'active', enrolledAt: new Date() } },
      { upsert: true, new: true }
    ).lean();

    const progress = await recomputeCourseProgress(studentId);
    return res.status(200).json({ success: true, data: { enrollment, progress } });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function startLesson(req, res) {
  try {
    const studentId = req.student.id;
    const moduleId = Number(req.body.moduleId);
    const lessonNumber = Number(req.body.lessonNumber);
    if (!moduleId || !lessonNumber || lessonNumber < 1 || lessonNumber > 6) {
      return res.status(400).json({ success: false, message: 'Valid moduleId and lessonNumber (1-6) required' });
    }

    const existing = await LessonProgress.findOne({ studentId, moduleId, lessonNumber }).lean();
    if (existing?.status === 'completed') {
      return res.status(200).json({ success: true, data: existing });
    }

    const updated = await LessonProgress.findOneAndUpdate(
      { studentId, moduleId, lessonNumber },
      {
        $set: { status: 'in_progress' },
        $setOnInsert: { studentId, moduleId, lessonNumber, startedAt: new Date() },
      },
      { upsert: true, new: true }
    ).lean();

    return res.status(200).json({ success: true, data: updated });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function completeLesson(req, res) {
  try {
    const studentId = req.student.id;
    const moduleId = Number(req.body.moduleId);
    const lessonNumber = Number(req.body.lessonNumber);
    if (!moduleId || !lessonNumber || lessonNumber < 1 || lessonNumber > 6) {
      return res.status(400).json({ success: false, message: 'Valid moduleId and lessonNumber (1-6) required' });
    }

    const existing = await LessonProgress.findOne({ studentId, moduleId, lessonNumber }).lean();
    if (existing?.status === 'completed') {
      const progress = await recomputeCourseProgress(studentId);
      return res.status(200).json({
        success: true,
        alreadyCompleted: true,
        data: { lessonProgress: existing, courseProgress: progress },
      });
    }

    const now = new Date();
    const updated = await LessonProgress.findOneAndUpdate(
      { studentId, moduleId, lessonNumber },
      {
        $set: { status: 'completed', completedAt: now },
        $setOnInsert: { studentId, moduleId, lessonNumber, startedAt: now },
      },
      { upsert: true, new: true }
    ).lean();

    const progress = await recomputeCourseProgress(studentId);
    let xpAwarded = null;
    const lessonXP = getLessonXP(moduleId);
    try {
      const xpRes = await awardXP({
        studentId,
        category: 'LESSON',
        activityId: `lesson_${moduleId}_${lessonNumber}`,
        activityType: 'LESSON_COMPLETED',
        amount: lessonXP,
        description: `Completed Module ${moduleId} Lesson ${lessonNumber}`,
        idempotencyKey: `lesson_${studentId}_${moduleId}_${lessonNumber}`,
      });
      if (!xpRes.duplicate) xpAwarded = lessonXP;
    } catch {
      // Best-effort XP award; keep lesson completion persisted
      await recordStreakActivity(studentId).catch(() => {});
    }
    return res.status(200).json({
      success: true,
      alreadyCompleted: false,
      xpAwarded,
      data: { lessonProgress: updated, courseProgress: progress },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function submitLabAttempt(req, res) {
  try {
    const studentId = req.student.id;
    const moduleId = Number(req.body.moduleId);
    const labNumber = Number(req.body.labNumber);
    const inputs = req.body.inputs || {};
    const result = req.body.result || {};
    const passed = Boolean(req.body.passed);

    if (!moduleId || !labNumber || labNumber < 1 || labNumber > 3) {
      return res.status(400).json({ success: false, message: 'Valid moduleId and labNumber (1-3) required' });
    }

    const existing = await LabProgress.findOne({ studentId, moduleId, labNumber }).lean();
    const alreadyCompleted = Boolean(existing?.passed);
    const nowPassed = Boolean(alreadyCompleted || passed);

    let updated;
    if (existing) {
      updated = await LabProgress.findByIdAndUpdate(
        existing._id,
        {
          $inc: { attempts: 1 },
          $set: {
            lastInputs: inputs,
            lastResult: result,
            passed: nowPassed,
            completedAt: nowPassed ? existing.completedAt || new Date() : null,
          },
        },
        { returnDocument: 'after' }
      ).lean();
    } else {
      try {
        const created = await LabProgress.create({
          studentId,
          moduleId,
          labNumber,
          attempts: 1,
          lastInputs: inputs,
          lastResult: result,
          passed: nowPassed,
          completedAt: nowPassed ? new Date() : null,
        });
        updated = created.toObject();
      } catch (createErr) {
        if (createErr?.code === 11000) {
          const raced = await LabProgress.findOne({ studentId, moduleId, labNumber }).lean();
          const racedPassed = Boolean(raced?.passed || passed);
          updated = await LabProgress.findOneAndUpdate(
            { studentId, moduleId, labNumber },
            {
              $inc: { attempts: 1 },
              $set: {
                lastInputs: inputs,
                lastResult: result,
                passed: racedPassed,
                completedAt: racedPassed ? raced?.completedAt || new Date() : null,
              },
            },
            { returnDocument: 'after' }
          ).lean();
        } else {
          throw createErr;
        }
      }
    }

    if (!updated) {
      return res.status(500).json({
        success: false,
        message: 'Failed to persist lab progress record in MongoDB.',
      });
    }

    const progress = await recomputeCourseProgress(studentId);
    let xpAwarded = null;
    if (nowPassed) {
      const labXP = getLabXP(moduleId);
      try {
        const xpRes = await awardXP({
          studentId,
          category: 'LAB',
          activityId: `lab_${moduleId}_${labNumber}`,
          activityType: 'LAB_PASSED',
          amount: labXP,
          description: `Passed Module ${moduleId} Lab ${labNumber}`,
          idempotencyKey: `lab_${studentId}_${moduleId}_${labNumber}`,
        });
        if (!xpRes.duplicate) xpAwarded = labXP;
      } catch {
        await recordStreakActivity(studentId).catch(() => {});
      }
    }
    return res.status(200).json({
      success: true,
      alreadyCompleted,
      xpAwarded,
      data: { labProgress: updated, courseProgress: progress },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function submitMiniProject(req, res) {
  try {
    const studentId = req.student.id;
    const moduleId = Number(req.body.moduleId);
    const submissionUrl = String(req.body.submissionUrl || '').trim();
    const notes = String(req.body.notes || '').trim();

    if (!moduleId || moduleId < 1 || moduleId > 18) {
      return res.status(400).json({ success: false, message: 'Valid moduleId (1-18) required' });
    }

    const miniProject = await MiniProject.findOne({ moduleId }).lean();
    const updated = await ProjectSubmission.findOneAndUpdate(
      { studentId, moduleId },
      {
        $set: {
          studentId,
          moduleId,
          projectTitle: miniProject?.title || `Module ${moduleId} Mini Project`,
          submissionUrl,
          notes,
          status: 'completed',
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    ).lean();

    const progress = await recomputeCourseProgress(studentId);
    let xpAwarded = null;
    const projectXP = getMiniProjectXP(moduleId);
    try {
      const xpRes = await awardXP({
        studentId,
        category: 'MINI_PROJECT',
        activityId: `mini_project_${moduleId}`,
        activityType: 'MINI_PROJECT_COMPLETED',
        amount: projectXP,
        description: `Submitted Module ${moduleId} Mini Project`,
        idempotencyKey: `mini_project_${studentId}_${moduleId}`,
      });
      if (!xpRes.duplicate) xpAwarded = projectXP;
    } catch {
      await recordStreakActivity(studentId).catch(() => {});
    }
    return res.status(200).json({
      success: true,
      xpAwarded,
      data: { submission: updated, courseProgress: progress },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function submitCapstone(req, res) {
  try {
    const studentId = req.student.id;
    const capstoneNumber = Number(req.body.capstoneNumber);
    const submissionUrl = String(req.body.submissionUrl || '').trim();
    const notes = String(req.body.notes || '').trim();

    if (!capstoneNumber || capstoneNumber < 1 || capstoneNumber > 3) {
      return res.status(400).json({ success: false, message: 'Valid capstoneNumber (1-3) required' });
    }

    const updated = await CapstoneSubmission.findOneAndUpdate(
      { studentId, capstoneNumber },
      {
        $set: {
          studentId,
          capstoneNumber,
          submissionUrl,
          notes,
          status: 'completed',
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    ).lean();

    let xpAwarded = null;
    try {
      const xpRes = await awardXP({
        studentId,
        category: 'CAPSTONE',
        activityId: `capstone_${capstoneNumber}`,
        activityType: 'CAPSTONE_COMPLETED',
        amount: 900,
        description: `Submitted Capstone ${capstoneNumber}`,
        idempotencyKey: `capstone_${studentId}_${capstoneNumber}`,
      });
      if (!xpRes.duplicate) xpAwarded = 900;
    } catch {
      await recordStreakActivity(studentId).catch(() => {});
    }
    return res.status(200).json({ success: true, xpAwarded, data: updated });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getStudentProgress(req, res) {
  try {
    const studentId = req.student.id;
    const [enrollment, progress, capstones] = await Promise.all([
      StudentEnrollment.findOne({ studentId }).lean(),
      recomputeCourseProgress(studentId),
      CapstoneSubmission.find({ studentId }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        enrolled: Boolean(enrollment),
        enrollment,
        ...progress,
        capstoneSubmissions: capstones,
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getCourseMapProgress(req, res) {
  try {
    const studentId = req.student.id;
    const progress = await recomputeCourseProgress(studentId);
    return res.status(200).json({
      success: true,
      data: {
        currentModuleId: progress.currentModuleId,
        completedModulesCount: progress.completedModules,
        overallPercent: progress.overallPercent,
        moduleProgress: progress.moduleProgress,
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getAllModules(req, res) {
  try {
    const studentId = req.student.id;
    const [course, modules, progress] = await Promise.all([
      Course.findOne({ code: 'ROBOTICS_IOT_90D' }).lean(),
      Module.find().sort({ moduleId: 1 }).lean(),
      recomputeCourseProgress(studentId),
    ]);
    const phaseMap = new Map((course?.phases || []).map((p) => [p.id, p]));
    const enriched = modules.map((m) => ({
      ...m,
      phase: phaseMap.get(m.phaseId) || null,
      progress: progress.moduleProgress[m.moduleId] || {
        lessonsCompleted: 0,
        labsCompleted: 0,
        miniProjectStatus: 'not_started',
      },
    }));
    return res.status(200).json({ success: true, data: enriched });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getSidebarData(req, res) {
  try {
    const studentId = req.student.id;
    const [course, progress, completedLessonsCount, completedLabsCount, completedProjectsCount, completedCapstonesCount] =
      await Promise.all([
        Course.findOne({ code: 'ROBOTICS_IOT_90D' }).lean(),
        recomputeCourseProgress(studentId),
        LessonProgress.countDocuments({ studentId, status: 'completed' }),
        LabProgress.countDocuments({ studentId, passed: true }),
        ProjectSubmission.countDocuments({ studentId, status: 'completed' }),
        CapstoneSubmission.countDocuments({ studentId, status: 'completed' }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        student: req.student,
        dashboard: {
          title: course?.title || 'Robotics & IoT Master Engineering Program',
          overallPercent: progress.overallPercent,
        },
        courseMap: {
          currentModuleId: progress.currentModuleId,
        },
        counts: {
          modules: { total: course?.totalModules || 18, completed: progress.completedModules },
          lessons: { total: course?.totalLessons || 108, completed: completedLessonsCount },
          labs: { total: course?.totalLabs || 54, completed: completedLabsCount },
          miniProjects: { total: course?.totalMiniProjects || 18, completed: completedProjectsCount },
          capstones: { total: course?.totalCapstones || 3, completed: completedCapstonesCount },
          simulationStudio: { total: 8 },
        },
        progressSummary: {
          currentModuleId: progress.currentModuleId,
          completedModules: progress.completedModules,
          overallPercent: progress.overallPercent,
        },
        navigation: [
          { id: 'dashboard', label: 'Dashboard', route: '/dashboard', icon: 'dashboard', visible: true },
          { id: 'course-map', label: 'Course Map', route: '/dashboard/course-map', icon: 'map', visible: true },
          { id: 'modules', label: 'Modules', route: '/dashboard/modules', icon: 'modules', visible: true },
          { id: 'virtual-labs', label: 'Practical Labs', route: '/dashboard/virtual-labs', icon: 'labs', visible: true },
          { id: 'mini-projects', label: 'Mini Projects', route: '/dashboard/mini-projects', icon: 'mini', visible: true },
          { id: 'capstones', label: 'Capstone Projects', route: '/dashboard/capstones', icon: 'capstone', visible: true },
          { id: 'simulation-studio', label: 'Simulation Studio', route: '/dashboard/simulation-studio', icon: 'studio', visible: true },
          { id: 'achievements', label: 'Achievements & Ranks', route: '/dashboard/achievements', icon: 'achievements', visible: true },
          { id: 'leaderboard', label: 'Leaderboard', route: '/dashboard/leaderboard', icon: 'leaderboard', visible: true },
          { id: 'my-progress', label: 'My Progress', route: '/dashboard/my-progress', icon: 'progress', visible: true },
          { id: 'profile', label: 'Student Profile', route: '/dashboard/profile', icon: 'profile', visible: true },
        ],
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getVirtualLabs(req, res) {
  try {
    const studentId = req.student.id;
    const [labs, progress] = await Promise.all([
      Lab.find().sort({ moduleId: 1, labNumber: 1 }).lean(),
      LabProgress.find({ studentId }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { labs, progress } });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getMiniProjects(req, res) {
  try {
    const studentId = req.student.id;
    const [projects, submissions] = await Promise.all([
      MiniProject.find().sort({ moduleId: 1 }).lean(),
      ProjectSubmission.find({ studentId }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { projects, submissions } });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getCapstones(req, res) {
  try {
    const studentId = req.student.id;
    const [capstones, submissions] = await Promise.all([
      Capstone.find().sort({ capstoneNumber: 1 }).lean(),
      CapstoneSubmission.find({ studentId }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { capstones, submissions } });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getAchievementsAndRanks(req, res) {
  try {
    const studentId = req.student.id;
    const [xpProfile, achievements] = await Promise.all([
      StudentXPProfile.findOne({ studentId }).lean(),
      Achievement.find({ studentId }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        rank: xpProfile?.currentRank || 'Robotics Explorer',
        nextRank: xpProfile?.nextRank || 'Electronics Technician',
        lifetimeXPEarned: xpProfile?.lifetimeXPEarned || 0,
        achievements,
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getLeaderboard(req, res) {
  try {
    const leaders = await StudentXPProfile.find()
      .sort({ lifetimeXPEarned: -1 })
      .limit(20)
      .select('studentId currentRank lifetimeXPEarned')
      .lean();
    return res.status(200).json({ success: true, data: leaders });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getStudentProfile(req, res) {
  try {
    const studentId = req.student.id;
    const enrollment = await StudentEnrollment.findOne({ studentId }).lean();
    return res.status(200).json({
      success: true,
      data: {
        student: req.student,
        enrollment,
      },
    });
  } catch (err) {
    console.error('[submitLabAttempt] error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}
