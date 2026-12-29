import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  claimDailyXP,
  getDailyClaimStatus,
  getNextRankProgress,
  getOrCreateProfile,
} from '../services/xpEngine.js';
import XPTransaction from '../models/XPTransaction.js';
import StudentXPProfile from '../models/StudentXPProfile.js';
import { Achievement, StudentAchievement } from '../models/Achievement.js';

const router = Router();

router.get('/xp/summary', requireAuth, async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.student.id);
    const rank = getNextRankProgress(profile.currentXPBalance);
    res.json({ success: true, profile, rank });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/xp/history', requireAuth, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const transactions = await XPTransaction.find({ studentId: req.student.id })
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ success: true, page, limit, transactions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/xp/breakdown', requireAuth, async (req, res) => {
  try {
    const p = await getOrCreateProfile(req.student.id);
    res.json({
      success: true,
      breakdown: {
        daily: p.dailyXPEarned,
        lessons: p.lessonXPEarned,
        labs: p.labXPEarned,
        miniProjects: p.miniProjectXPEarned,
        capstones: p.capstoneXPEarned,
        finalAssessment: p.finalAssessmentXPEarned,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/xp/daily-claim', requireAuth, async (req, res) => {
  try {
    const result = await claimDailyXP(req.student.id);
    if (result.alreadyClaimed) {
      return res.status(409).json({
        success: false,
        message: 'Daily 1 XP already collected for today (IST)',
        ...result,
      });
    }
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/xp/daily-claim/status', requireAuth, async (req, res) => {
  try {
    const status = await getDailyClaimStatus(req.student.id);
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/xp/rank', requireAuth, async (req, res) => {
  try {
    const profile = await getOrCreateProfile(req.student.id);
    res.json({ success: true, ...getNextRankProgress(profile.currentXPBalance) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/achievements', requireAuth, async (req, res) => {
  try {
    const achievements = await Achievement.find();
    res.json({ success: true, achievements });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/achievements/progress', requireAuth, async (req, res) => {
  try {
    const progress = await StudentAchievement.find({ studentId: req.student.id });
    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/leaderboard', requireAuth, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const leaders = await StudentXPProfile.find({}, 'studentId currentXPBalance currentRank')
      .sort({ currentXPBalance: -1, updatedAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json({ success: true, page, limit, leaders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
