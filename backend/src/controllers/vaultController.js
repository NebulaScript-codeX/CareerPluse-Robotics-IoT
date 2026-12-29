import crypto from 'node:crypto';
import LessonProgress from '../models/LessonProgress.js';
import LabProgress from '../models/LabProgress.js';
import ProjectSubmission from '../models/ProjectSubmission.js';
import CapstoneSubmission from '../models/CapstoneSubmission.js';
import StudentXPProfile from '../models/StudentXPProfile.js';
import XPTransaction from '../models/XPTransaction.js';
import AchievementClaim from '../models/AchievementClaim.js';
import Certificate from '../models/Certificate.js';
import { ACHIEVEMENT_CATALOG, MAX_COURSE_XP } from '../config/achievementCatalog.js';
import {
  STUDENT_RANKS,
  awardXP,
  getOrCreateProfile,
  getStreakStatus,
} from '../services/xpEngine.js';

function toEngineeringRankObj(xp) {
  const clamped = Math.max(0, Math.min(MAX_COURSE_XP, xp || 0));
  const ranks = STUDENT_RANKS.map((r, idx) => ({
    level: r.level,
    id: r.name.toLowerCase().replace(/\s+/g, '-'),
    name: r.name,
    minXp: r.threshold,
    maxXp: idx < STUDENT_RANKS.length - 1 ? STUDENT_RANKS[idx + 1].threshold - 1 : null,
    tagline: '',
  }));

  let currentRank = ranks[0];
  let nextRank = ranks[1] || null;
  for (let i = ranks.length - 1; i >= 0; i -= 1) {
    if (clamped >= ranks[i].minXp) {
      currentRank = ranks[i];
      nextRank = ranks[i + 1] || null;
      break;
    }
  }
  if (!nextRank) {
    return { currentRank, nextRank: null, xpToNextRank: 0, rankProgressPercent: 100 };
  }
  const span = nextRank.minXp - currentRank.minXp;
  const into = clamped - currentRank.minXp;
  return {
    currentRank,
    nextRank,
    xpToNextRank: Math.max(0, nextRank.minXp - clamped),
    rankProgressPercent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
  };
}

async function computeStudentMetrics(studentId) {
  const [completedLessons, completedLabs, completedProjects, completedCapstones, streak, claims] =
    await Promise.all([
      LessonProgress.find({ studentId, status: 'completed' }).lean(),
      LabProgress.find({ studentId, passed: true }).lean(),
      ProjectSubmission.find({ studentId, status: 'completed' }).lean(),
      CapstoneSubmission.find({ studentId, status: 'completed' }).lean(),
      getStreakStatus(studentId),
      AchievementClaim.find({ studentId }).lean(),
    ]);

  const iotModules = completedProjects.filter((p) => p.moduleId >= 10 && p.moduleId <= 12).length;
  const rosModules = completedLessons.filter((l) => l.moduleId >= 13 && l.moduleId <= 15).length;
  const aiModules = completedLabs.filter((l) => l.moduleId >= 14 && l.moduleId <= 16).length;
  const twinModules = completedLabs.filter((l) => l.moduleId >= 15 && l.moduleId <= 18).length;

  return {
    metrics: {
      lessonsCompleted: completedLessons.length,
      virtualLabsCompleted: completedLabs.length,
      miniProjectsSubmitted: completedProjects.length,
      iotPipelinesDeployed: iotModules,
      rosModulesCompleted: rosModules,
      aiModelsTrained: aiModules,
      digitalTwinsBuilt: twinModules,
      capstoneSubmitted: completedCapstones.length,
      streakDays: streak.currentStreak || 0,
    },
    claims,
    streakDays: streak.currentStreak || 0,
  };
}

function evaluateAchievements(metrics, claims) {
  const claimMap = new Map(claims.map((c) => [c.achievementId, c]));
  const totalClaimed = claims.length;

  return ACHIEVEMENT_CATALOG.map((def) => {
    const claim = claimMap.get(def.id);
    const requirementProgress = def.requirements.map((req) => {
      const current =
        req.metric === 'totalAchievementsClaimed'
          ? totalClaimed
          : Number(metrics[req.metric] || 0);
      return {
        ...req,
        current,
        met: current >= req.required,
      };
    });

    const allMet = requirementProgress.every((r) => r.met);
    const someProgress = requirementProgress.some((r) => r.current > 0);
    const overallRequired = requirementProgress.reduce((a, r) => a + r.required, 0);
    const overallCurrent = requirementProgress.reduce((a, r) => a + Math.min(r.current, r.required), 0);
    const progressPercent =
      overallRequired > 0 ? Math.min(100, Math.round((overallCurrent / overallRequired) * 100)) : 0;

    let status = 'locked';
    if (claim) status = 'claimed';
    else if (allMet) status = 'ready';
    else if (someProgress) status = 'in_progress';

    return {
      ...def,
      status,
      progressPercent: claim ? 100 : progressPercent,
      overallCurrent: claim ? overallRequired : overallCurrent,
      overallRequired,
      requirementProgress,
      claimedAt: claim?.claimedAt ? new Date(claim.claimedAt).toISOString() : null,
      awardedXp: claim?.awardedXp ?? null,
      certificateId: claim?.certificateId ?? null,
      verificationHash: claim?.verificationHash ?? null,
    };
  });
}

function makeCertificateId(achievementId, studentId) {
  const stamp = Date.now().toString(36).toUpperCase();
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  const tag = achievementId.slice(0, 4).toUpperCase();
  return `CP-RIOT-${tag}-${studentId.slice(-4).toUpperCase()}-${stamp}${rnd}`;
}

export async function getAchievementVault(req, res) {
  try {
    const studentId = req.student.id;
    const [profile, { metrics, claims, streakDays }, recentTx] = await Promise.all([
      getOrCreateProfile(studentId),
      computeStudentMetrics(studentId),
      XPTransaction.find({ studentId }).sort({ timestamp: -1 }).limit(15).lean(),
    ]);

    const achievements = evaluateAchievements(metrics, claims);
    const totalXp = profile.currentXPBalance || 0;
    const rankInfo = toEngineeringRankObj(totalXp);

    const summary = {
      studentId,
      studentName: req.student.fullName || req.student.name || 'Student',
      cohort: 'Robotics & IoT Cohort',
      totalXp,
      courseMaxXp: MAX_COURSE_XP,
      remainingXpBudget: Math.max(0, MAX_COURSE_XP - totalXp),
      achievementXpEarned: claims.reduce((a, c) => a + (c.awardedXp || 0), 0),
      claimedCount: achievements.filter((a) => a.status === 'claimed').length,
      readyCount: achievements.filter((a) => a.status === 'ready').length,
      inProgressCount: achievements.filter((a) => a.status === 'in_progress').length,
      lockedCount: achievements.filter((a) => a.status === 'locked').length,
      totalBadges: achievements.length,
      streakDays,
      currentRank: rankInfo.currentRank,
      nextRank: rankInfo.nextRank,
      xpToNextRank: rankInfo.xpToNextRank,
      rankProgressPercent: rankInfo.rankProgressPercent,
    };

    const recentTransactions = recentTx.map((tx) => ({
      id: String(tx._id),
      studentId: tx.studentId,
      sourceType:
        tx.category === 'LESSON'
          ? 'lesson'
          : tx.category === 'LAB'
          ? 'virtual_lab'
          : tx.category === 'MINI_PROJECT'
          ? 'mini_project'
          : tx.category === 'CAPSTONE'
          ? 'capstone'
          : 'achievement',
      sourceId: tx.activityId,
      label: tx.description,
      xpDelta: tx.transactionType === 'DEDUCTED' ? -tx.amount : tx.amount,
      createdAt: new Date(tx.timestamp || tx.createdAt || Date.now()).toISOString(),
    }));

    return res.status(200).json({
      success: true,
      summary,
      progress: metrics,
      achievements,
      recentTransactions,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function claimAchievement(req, res) {
  try {
    const studentId = req.student.id;
    const achievementId = String(req.params.achievementId || req.body.achievementId || '').trim();
    const def = ACHIEVEMENT_CATALOG.find((a) => a.id === achievementId);
    if (!def) {
      return res.status(404).json({ success: false, message: 'Achievement not found.' });
    }

    const existingClaim = await AchievementClaim.findOne({ studentId, achievementId }).lean();
    const profileBefore = await getOrCreateProfile(studentId);
    const prevXp = profileBefore.currentXPBalance || 0;
    const prevRank = toEngineeringRankObj(prevXp).currentRank;

    if (existingClaim) {
      const { metrics, claims } = await computeStudentMetrics(studentId);
      const view = evaluateAchievements(metrics, claims).find((a) => a.id === achievementId);
      const cert = await Certificate.findOne({ certificateId: existingClaim.certificateId }).lean();
      return res.status(409).json({
        success: false,
        alreadyClaimed: true,
        message: 'Achievement already claimed.',
        achievement: view,
        xpAwarded: existingClaim.awardedXp,
        previousTotalXp: prevXp,
        newTotalXp: prevXp,
        cappedByBudget: false,
        previousRank: prevRank,
        newRank: prevRank,
        rankedUp: false,
        transaction: null,
        certificate: cert,
      });
    }

    const { metrics, claims } = await computeStudentMetrics(studentId);
    const currentView = evaluateAchievements(metrics, claims).find((a) => a.id === achievementId);
    if (!currentView || currentView.status !== 'ready') {
      return res.status(400).json({
        success: false,
        message: 'Achievement requirements are not yet satisfied.',
        achievement: currentView,
      });
    }

    const remainingBudget = Math.max(0, MAX_COURSE_XP - prevXp);
    const xpAwarded = Math.min(def.xpReward, remainingBudget);
    const cappedByBudget = xpAwarded < def.xpReward;

    let tx = null;
    let newXp = prevXp;
    if (xpAwarded > 0) {
      const xpRes = await awardXP({
        studentId,
        category: 'MINI_PROJECT',
        activityId: `achievement_${achievementId}`,
        activityType: 'ACHIEVEMENT_CLAIM',
        amount: xpAwarded,
        description: `Claimed achievement: ${def.title}`,
        idempotencyKey: `achievement_${studentId}_${achievementId}`,
      });
      tx = xpRes.transaction;
      newXp = xpRes.profile.currentXPBalance;
    }

    const newRankInfo = toEngineeringRankObj(newXp);
    const certificateId = makeCertificateId(achievementId, studentId);
    const verificationHash = crypto
      .createHash('sha256')
      .update(`${certificateId}|${studentId}|${achievementId}|${xpAwarded}`)
      .digest('hex')
      .slice(0, 24)
      .toUpperCase();

    const claimedAt = new Date();
    const claim = await AchievementClaim.create({
      studentId,
      achievementId,
      awardedXp: xpAwarded,
      claimedAt,
      transactionId: tx?._id || null,
      certificateId,
      verificationHash,
    });

    const certificate = await Certificate.create({
      certificateId,
      verificationHash,
      studentId,
      studentName: req.student.fullName || req.student.name || 'Student',
      cohort: 'Robotics & IoT Cohort',
      location: 'India',
      achievementId: def.id,
      achievementTitle: def.title,
      category: def.category,
      rarity: def.rarity,
      syllabusModule: def.syllabusModule,
      description: def.description,
      xpAwarded,
      claimedAt,
      engineeringRankName: newRankInfo.currentRank.name,
      engineeringRankLevel: newRankInfo.currentRank.level,
      totalXpAtIssuance: newXp,
    });

    const updatedView = {
      ...currentView,
      status: 'claimed',
      progressPercent: 100,
      claimedAt: claimedAt.toISOString(),
      awardedXp: xpAwarded,
      certificateId,
      verificationHash,
    };

    return res.status(200).json({
      success: true,
      alreadyClaimed: false,
      achievement: updatedView,
      xpAwarded,
      previousTotalXp: prevXp,
      newTotalXp: newXp,
      cappedByBudget,
      previousRank: prevRank,
      newRank: newRankInfo.currentRank,
      rankedUp: newRankInfo.currentRank.level > prevRank.level,
      transaction: tx
        ? {
            id: String(tx._id),
            studentId,
            sourceType: 'achievement',
            sourceId: achievementId,
            label: tx.description,
            xpDelta: xpAwarded,
            createdAt: claimedAt.toISOString(),
          }
        : null,
      certificate: {
        ...certificate.toObject(),
        claimedAt: claimedAt.toISOString(),
      },
      claimId: String(claim._id),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getLeaderboardVault(req, res) {
  try {
    const period = ['all', 'monthly', 'weekly'].includes(req.query.period) ? req.query.period : 'all';
    const currentUserId = req.student.id;

    // Ensure the logged-in student always has a live profile matching the dashboard XP
    await getOrCreateProfile(currentUserId);

    const profiles = await StudentXPProfile.find()
      .sort({ currentXPBalance: -1, updatedAt: 1 })
      .lean();

    const claims = await AchievementClaim.find().lean();
    const claimCounts = new Map();
    for (const c of claims) {
      claimCounts.set(c.studentId, (claimCounts.get(c.studentId) || 0) + 1);
    }

    let periodXpMap = null;
    if (period !== 'all') {
      const days = period === 'weekly' ? 7 : 30;
      const since = new Date(Date.now() - days * 86400000);
      const txs = await XPTransaction.find({
        transactionType: 'EARNED',
        timestamp: { $gte: since },
      }).lean();
      periodXpMap = new Map();
      for (const tx of txs) {
        periodXpMap.set(tx.studentId, (periodXpMap.get(tx.studentId) || 0) + (tx.amount || 0));
      }
    }

    const mapped = profiles.map((p) => {
      const totalXp = p.currentXPBalance || 0;
      const periodXp = periodXpMap ? (periodXpMap.get(p.studentId) || 0) : totalXp;
      const rankInfo = toEngineeringRankObj(totalXp);
      const isCurrentUser = p.studentId === currentUserId;
      const displayName = isCurrentUser
        ? req.student.fullName || req.student.name || p.studentId
        : p.studentId;
      const initials = displayName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      return {
        position: 0,
        studentId: p.studentId,
        name: displayName,
        initials,
        cohort: 'Robotics & IoT Cohort',
        location: 'India',
        avatarTone: isCurrentUser ? '#0a0a0c' : '#374151',
        isCurrentUser,
        periodXp,
        totalXp,
        engineeringRank: rankInfo.currentRank,
        nextRank: rankInfo.nextRank,
        rankProgressPercent: rankInfo.rankProgressPercent,
        claimedBadgesCount: claimCounts.get(p.studentId) || 0,
        rankMovement: 0,
      };
    });

    mapped.sort((a, b) => b.periodXp - a.periodXp || b.totalXp - a.totalXp);
    mapped.forEach((e, i) => {
      e.position = i + 1;
    });

    const currentUser =
      mapped.find((e) => e.isCurrentUser) ||
      {
        position: mapped.length + 1,
        studentId: currentUserId,
        name: req.student.fullName || req.student.name || 'Student',
        initials: 'ST',
        cohort: 'Robotics & IoT Cohort',
        location: 'India',
        avatarTone: '#0a0a0c',
        isCurrentUser: true,
        periodXp: 0,
        totalXp: 0,
        engineeringRank: toEngineeringRankObj(0).currentRank,
        nextRank: toEngineeringRankObj(0).nextRank,
        rankProgressPercent: 0,
        claimedBadgesCount: 0,
        rankMovement: 0,
      };

    const userIdx = Math.max(0, currentUser.position - 1);
    const nearbyCompetitors = mapped.slice(Math.max(0, userIdx - 2), userIdx + 3);

    return res.status(200).json({
      period,
      totalStudents: mapped.length,
      entries: mapped.slice(0, 50),
      podium: mapped.slice(0, 3),
      currentUser,
      nearbyCompetitors,
      xpToNextRank: toEngineeringRankObj(currentUser.totalXp).xpToNextRank,
      courseMaxXp: MAX_COURSE_XP,
      periodWindowLabel:
        period === 'weekly' ? 'Last 7 Days (IST)' : period === 'monthly' ? 'Last 30 Days (IST)' : 'All-Time Program',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function verifyCertificate(req, res) {
  try {
    const certificateId = String(req.params.certificateId || '').trim();
    const studentId = String(req.query.studentId || '').trim();
    const cert = await Certificate.findOne({ certificateId }).lean();
    if (!cert) {
      return res.status(404).json({
        valid: false,
        error: 'Certificate could not be verified. Please check both IDs.',
      });
    }
    if (studentId && cert.studentId !== studentId) {
      return res.status(404).json({
        valid: false,
        error: 'Certificate could not be verified. Please check both IDs.',
      });
    }
    if (cert.status === 'revoked') {
      return res.status(403).json({
        valid: false,
        revoked: true,
        error: 'Certificate Revoked',
      });
    }
    return res.status(200).json({
      valid: true,
      status: cert.status || 'valid',
      certificate: {
        ...cert,
        claimedAt: new Date(cert.claimedAt).toISOString(),
      },
    });
  } catch (err) {
    return res.status(500).json({ valid: false, error: err.message });
  }
}

export async function getMyCertificates(req, res) {
  try {
    const certs = await Certificate.find({ studentId: req.student.id })
      .sort({ claimedAt: -1 })
      .lean();
    return res.status(200).json({ success: true, certificates: certs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
