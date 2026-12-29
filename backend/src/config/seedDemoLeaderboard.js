import StudentXPProfile from '../models/StudentXPProfile.js';
import XPTransaction from '../models/XPTransaction.js';
import AchievementClaim from '../models/AchievementClaim.js';
import { getRank, getNextRankProgress } from '../services/xpEngine.js';

const DEMO_LEADERBOARD_STUDENTS = [
  { studentId: 'Aarav Sharma', xp: 14850, weeklyXp: 1120, monthlyXp: 3650, badges: 11, streak: 28 },
  { studentId: 'Priya Nair', xp: 12400, weeklyXp: 980, monthlyXp: 3100, badges: 9, streak: 21 },
  { studentId: 'Rohan Verma', xp: 10950, weeklyXp: 860, monthlyXp: 2840, badges: 8, streak: 17 },
  { studentId: 'Ananya Iyer', xp: 8750, weeklyXp: 740, monthlyXp: 2290, badges: 6, streak: 14 },
  { studentId: 'Kabir Patel', xp: 6400, weeklyXp: 610, monthlyXp: 1850, badges: 5, streak: 11 },
  { studentId: 'Sneha Kulkarni', xp: 4950, weeklyXp: 490, monthlyXp: 1420, badges: 4, streak: 9 },
  { studentId: 'Vikram Reddy', xp: 3200, weeklyXp: 380, monthlyXp: 1100, badges: 3, streak: 6 },
  { studentId: 'Meera Joshi', xp: 1850, weeklyXp: 260, monthlyXp: 760, badges: 2, streak: 4 },
];

export async function seedDemoLeaderboard() {
  for (const s of DEMO_LEADERBOARD_STUDENTS) {
    const enrollmentId = `enr_demo_${s.studentId.toLowerCase().replace(/\s+/g, '_')}`;
    const existing = await StudentXPProfile.findOne({ enrollmentId });
    if (existing) continue;

    const rankInfo = getNextRankProgress(s.xp);
    const rank = getRank(s.xp);

    await StudentXPProfile.create({
      studentId: s.studentId,
      enrollmentId,
      lifetimeXPEarned: s.xp,
      currentXPBalance: s.xp,
      lessonXPEarned: Math.round(s.xp * 0.35),
      labXPEarned: Math.round(s.xp * 0.3),
      miniProjectXPEarned: Math.round(s.xp * 0.2),
      capstoneXPEarned: Math.round(s.xp * 0.15),
      currentRank: rank.name,
      nextRank: rankInfo.nextRank || rank.name,
      xpToNextRank: rankInfo.xpRemaining,
      currentStreak: s.streak,
      longestStreak: s.streak + 3,
    });

    const now = Date.now();
    const txs = [
      {
        studentId: s.studentId,
        enrollmentId,
        transactionType: 'EARNED',
        category: 'LAB',
        activityId: `demo_week_${enrollmentId}`,
        activityType: 'DEMO_SEED',
        amount: s.weeklyXp,
        description: 'Weekly verified robotics lab & lesson XP',
        idempotencyKey: `demo_week_${enrollmentId}`,
        timestamp: new Date(now - 2 * 86400000),
      },
      {
        studentId: s.studentId,
        enrollmentId,
        transactionType: 'EARNED',
        category: 'MINI_PROJECT',
        activityId: `demo_month_${enrollmentId}`,
        activityType: 'DEMO_SEED',
        amount: Math.max(0, s.monthlyXp - s.weeklyXp),
        description: 'Monthly verified mini-project XP',
        idempotencyKey: `demo_month_${enrollmentId}`,
        timestamp: new Date(now - 14 * 86400000),
      },
    ];

    await XPTransaction.insertMany(txs, { ordered: false }).catch(() => {});

    for (let i = 1; i <= s.badges; i += 1) {
      await AchievementClaim.updateOne(
        { studentId: s.studentId, achievementId: `demo-badge-${i}` },
        {
          $setOnInsert: {
            studentId: s.studentId,
            achievementId: `demo-badge-${i}`,
            awardedXp: 200,
            claimedAt: new Date(now - i * 3 * 86400000),
            certificateId: `CP-DEMO-${enrollmentId.slice(-6).toUpperCase()}-${i}`,
            verificationHash: `DEMO${enrollmentId.slice(-4).toUpperCase()}${i}00000`,
          },
        },
        { upsert: true }
      );
    }
  }
  console.log('Seeded demo leaderboard students (if not already present).');
}
