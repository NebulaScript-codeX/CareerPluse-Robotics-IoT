import XPRewardConfig from '../models/XPRewardConfig.js';
import XPTransaction from '../models/XPTransaction.js';
import StudentXPProfile from '../models/StudentXPProfile.js';
import DailyXPClaim from '../models/DailyXPClaim.js';

export const STUDENT_RANKS = [
  { level: 1, name: 'Robotics Explorer', threshold: 0 },
  { level: 2, name: 'Electronics Technician', threshold: 1000 },
  { level: 3, name: 'Embedded Developer', threshold: 2500 },
  { level: 4, name: 'IoT Developer', threshold: 5000 },
  { level: 5, name: 'Robotics Engineer', threshold: 8000 },
  { level: 6, name: 'Automation Specialist', threshold: 12000 },
  { level: 7, name: 'Autonomous Systems Architect', threshold: 18000 },
];

export function getISTDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getPreviousISTDate(istDateStr) {
  const [y, m, d] = istDateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() - 1);
  return utc.toISOString().slice(0, 10);
}

export async function recordStreakActivity(studentId, enrollmentId = `enr_${studentId}`, date = new Date()) {
  const todayIST = getISTDate(date);
  const yesterdayIST = getPreviousISTDate(todayIST);
  const profile = await getOrCreateProfile(studentId, enrollmentId);

  if (profile.lastStreakDate === todayIST) {
    return {
      updated: false,
      currentStreak: profile.currentStreak || 0,
      longestStreak: profile.longestStreak || 0,
      lastStreakDate: profile.lastStreakDate,
      activeToday: true,
    };
  }

  let nextStreak = 1;
  if (profile.lastStreakDate === yesterdayIST) {
    nextStreak = (profile.currentStreak || 0) + 1;
  }

  profile.currentStreak = nextStreak;
  profile.longestStreak = Math.max(profile.longestStreak || 0, nextStreak);
  profile.lastStreakDate = todayIST;

  const history = Array.isArray(profile.streakHistory) ? profile.streakHistory : [];
  if (!history.includes(todayIST)) {
    history.push(todayIST);
    if (history.length > 180) {
      history.splice(0, history.length - 180);
    }
    profile.streakHistory = history;
  }

  await profile.save();
  return {
    updated: true,
    currentStreak: profile.currentStreak,
    longestStreak: profile.longestStreak,
    lastStreakDate: profile.lastStreakDate,
    activeToday: true,
  };
}

export async function getStreakStatus(studentId, enrollmentId = `enr_${studentId}`) {
  const todayIST = getISTDate();
  const yesterdayIST = getPreviousISTDate(todayIST);
  const profile = await getOrCreateProfile(studentId, enrollmentId);

  const isActiveToday = profile.lastStreakDate === todayIST;
  const isAlive = isActiveToday || profile.lastStreakDate === yesterdayIST;
  const effectiveStreak = isAlive ? (profile.currentStreak || 0) : 0;

  return {
    istDate: todayIST,
    currentStreak: effectiveStreak,
    longestStreak: profile.longestStreak || 0,
    lastStreakDate: profile.lastStreakDate || null,
    activeToday: isActiveToday,
    history: Array.isArray(profile.streakHistory) ? profile.streakHistory.slice(-30) : [],
  };
}

export function getRank(xpBalance = 0) {
  let current = STUDENT_RANKS[0];
  for (const r of STUDENT_RANKS) {
    if (xpBalance >= r.threshold) current = r;
  }
  return current;
}

export function getNextRankProgress(xpBalance = 0) {
  const current = getRank(xpBalance);
  const next = STUDENT_RANKS.find((r) => r.threshold > current.threshold) || null;
  if (!next) {
    return {
      currentRank: current.name,
      currentLevel: current.level,
      currentXP: xpBalance,
      nextRank: null,
      nextRankThreshold: current.threshold,
      xpRemaining: 0,
      progressPercentage: 100,
    };
  }
  const span = next.threshold - current.threshold;
  const gained = Math.max(0, xpBalance - current.threshold);
  return {
    currentRank: current.name,
    currentLevel: current.level,
    currentXP: xpBalance,
    nextRank: next.name,
    nextRankThreshold: next.threshold,
    xpRemaining: Math.max(0, next.threshold - xpBalance),
    progressPercentage: Math.min(100, Math.round((gained / span) * 100)),
  };
}

export async function seedXPConfig() {
  // Drop stale legacy index on xptransactions if present (avoids null sourceType/sourceId collisions)
  try {
    await XPTransaction.collection.dropIndex('studentId_1_sourceType_1_sourceId_1');
    console.log('Dropped stale index studentId_1_sourceType_1_sourceId_1 on xptransactions');
  } catch {
    // Index does not exist — ignore
  }
  const existing = await XPRewardConfig.findOne({ key: 'default_18000' });
  if (existing) return existing;
  const created = await XPRewardConfig.create({ key: 'default_18000' });
  const total =
    created.daily.totalXP +
    created.lessons.totalXP +
    created.labs.totalXP +
    (created.assessments?.totalXP || 0) +
    created.miniProjects.totalXP +
    created.capstones.totalXP +
    (created.badges?.totalXP || 0);
  if (total !== 18000) {
    throw new Error(`XPRewardConfig total mismatch: expected 18000, got ${total}`);
  }
  return created;
}

export async function getOrCreateProfile(studentId, enrollmentId = `enr_${studentId}`) {
  let profile = await StudentXPProfile.findOne({ studentId, enrollmentId });
  if (!profile) {
    profile = await StudentXPProfile.create({ studentId, enrollmentId });
  }
  return profile;
}

export async function awardXP({
  studentId,
  enrollmentId = `enr_${studentId}`,
  category,
  activityId,
  activityType,
  amount,
  description,
  idempotencyKey,
  verificationDetails = {},
}) {
  if (!amount || amount <= 0) throw new Error('Award amount must be positive');

  const existingTx = await XPTransaction.findOne({ idempotencyKey });
  if (existingTx) {
    const profile = await getOrCreateProfile(studentId, enrollmentId);
    return { duplicate: true, transaction: existingTx, profile };
  }

  const profile = await getOrCreateProfile(studentId, enrollmentId);
  if (profile.lifetimeXPEarned + amount > 18000) {
    throw new Error('Maximum 18,000 XP ceiling exceeded');
  }

  let tx;
  try {
    tx = await XPTransaction.create({
      studentId,
      enrollmentId,
      transactionType: 'EARNED',
      category,
      activityId,
      activityType,
      amount,
      description,
      idempotencyKey,
      verificationDetails,
    });
  } catch (err) {
    if (err?.code === 11000 && String(err?.message || '').includes('studentId_1_sourceType_1_sourceId_1')) {
      await XPTransaction.collection.dropIndex('studentId_1_sourceType_1_sourceId_1').catch(() => {});
      tx = await XPTransaction.create({
        studentId,
        enrollmentId,
        transactionType: 'EARNED',
        category,
        activityId,
        activityType,
        amount,
        description,
        idempotencyKey,
        verificationDetails,
      });
    } else if (err?.code === 11000) {
      const dup = await XPTransaction.findOne({ idempotencyKey });
      if (dup) {
        return { duplicate: true, transaction: dup, profile };
      }
      throw err;
    } else {
      throw err;
    }
  }

  const categoryFieldMap = {
    DAILY: 'dailyXPEarned',
    LESSON: 'lessonXPEarned',
    LAB: 'labXPEarned',
    MINI_PROJECT: 'miniProjectXPEarned',
    CAPSTONE: 'capstoneXPEarned',
    FINAL_ASSESSMENT: 'finalAssessmentXPEarned',
  };

  profile.lifetimeXPEarned += amount;
  profile.currentXPBalance += amount;
  if (categoryFieldMap[category]) {
    profile[categoryFieldMap[category]] += amount;
  }

  const rankInfo = getNextRankProgress(profile.currentXPBalance);
  profile.currentRank = rankInfo.currentRank;
  profile.nextRank = rankInfo.nextRank || rankInfo.currentRank;
  profile.xpToNextRank = rankInfo.xpRemaining;
  await profile.save();

  await recordStreakActivity(studentId, enrollmentId);
  const updatedProfile = await getOrCreateProfile(studentId, enrollmentId);

  return { duplicate: false, transaction: tx, profile: updatedProfile };
}

export async function deductXP({
  studentId,
  enrollmentId = `enr_${studentId}`,
  amount,
  reason,
  idempotencyKey,
}) {
  if (!reason) throw new Error('Deduction reason is required');
  if (!amount || amount <= 0) throw new Error('Deduction amount must be positive');

  const profile = await getOrCreateProfile(studentId, enrollmentId);
  if (profile.currentXPBalance - amount < 0) {
    throw new Error('Insufficient XP balance for deduction');
  }

  const tx = await XPTransaction.create({
    studentId,
    enrollmentId,
    transactionType: 'DEDUCTED',
    category: 'ADMIN',
    activityId: `deduct_${Date.now()}`,
    activityType: 'ADMIN_DEDUCTION',
    amount,
    description: reason,
    idempotencyKey,
  });

  profile.currentXPBalance -= amount;
  profile.totalXPDeducted += amount;
  const rankInfo = getNextRankProgress(profile.currentXPBalance);
  profile.currentRank = rankInfo.currentRank;
  profile.nextRank = rankInfo.nextRank || rankInfo.currentRank;
  profile.xpToNextRank = rankInfo.xpRemaining;
  await profile.save();

  return { transaction: tx, profile };
}

export async function claimDailyXP(studentId, enrollmentId = `enr_${studentId}`) {
  const istDate = getISTDate();
  const existing = await DailyXPClaim.findOne({ studentId, enrollmentId, istDate });
  if (existing) {
    return { alreadyClaimed: true, istDate, claim: existing };
  }

  const totalClaims = await DailyXPClaim.countDocuments({ studentId, enrollmentId });
  if (totalClaims >= 840) {
    throw new Error('Maximum 840 daily XP claims reached');
  }

  const idempotencyKey = `daily_${studentId}_${enrollmentId}_${istDate}`;
  const { transaction, profile } = await awardXP({
    studentId,
    enrollmentId,
    category: 'DAILY',
    activityId: `daily_${istDate}`,
    activityType: 'DAILY_MANUAL_CLAIM',
    amount: 1,
    description: `Daily manual XP claim for ${istDate} (IST)`,
    idempotencyKey,
    verificationDetails: { istDate },
  });

  const existingClaim = await DailyXPClaim.findOne({ studentId, enrollmentId, istDate });
  if (existingClaim) {
    return { alreadyClaimed: true, istDate, claim: existingClaim };
  }

  let claim;
  try {
    claim = await DailyXPClaim.create({
      studentId,
      enrollmentId,
      istDate,
      amount: 1,
      transactionId: transaction._id,
    });
  } catch (err) {
    if (err?.code === 11000) {
      const race = await DailyXPClaim.findOne({ studentId, enrollmentId, istDate });
      return { alreadyClaimed: true, istDate, claim: race };
    }
    throw err;
  }

  return { alreadyClaimed: false, istDate, claim, profile };
}

export async function getDailyClaimStatus(studentId, enrollmentId = `enr_${studentId}`) {
  const istDate = getISTDate();
  const todayClaim = await DailyXPClaim.findOne({ studentId, enrollmentId, istDate });
  const totalClaims = await DailyXPClaim.countDocuments({ studentId, enrollmentId });

  return {
    istDate,
    collectedToday: Boolean(todayClaim),
    claimAvailable: !todayClaim && totalClaims < 840,
    totalClaimsCompleted: totalClaims,
    totalDailyXPEarned: totalClaims,
    remainingClaims: Math.max(0, 840 - totalClaims),
  };
}
