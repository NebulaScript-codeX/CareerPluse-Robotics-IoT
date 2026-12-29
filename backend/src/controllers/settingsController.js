import XPTransaction from '../models/XPTransaction.js';
import { getISTDate, getStreakStatus } from '../services/xpEngine.js';

export async function getActivityHeatmap(req, res) {
  try {
    const studentId = req.student.id;
    const currentYear = Number(getISTDate().slice(0, 4));
    const year = Number(req.query.year) || currentYear;

    const [txs, streak] = await Promise.all([
      XPTransaction.find({ studentId, transactionType: 'EARNED' }).sort({ timestamp: -1 }).lean(),
      getStreakStatus(studentId),
    ]);

    const days = {};
    for (const tx of txs) {
      const istDate = getISTDate(new Date(tx.timestamp || tx.createdAt || Date.now()));
      if (!istDate.startsWith(`${year}-`)) continue;
      if (!days[istDate]) {
        days[istDate] = { total: 0, lessons: 0, labs: 0, projects: 0, capstones: 0, daily: 0 };
      }
      days[istDate].total += 1;
      if (tx.category === 'LESSON') days[istDate].lessons += 1;
      else if (tx.category === 'LAB') days[istDate].labs += 1;
      else if (tx.category === 'MINI_PROJECT') days[istDate].projects += 1;
      else if (tx.category === 'CAPSTONE') days[istDate].capstones += 1;
      else if (tx.category === 'DAILY') days[istDate].daily += 1;
    }

    return res.status(200).json({
      success: true,
      data: {
        year,
        todayIST: getISTDate(),
        currentStreak: streak.currentStreak || 0,
        longestStreak: streak.longestStreak || 0,
        totalActiveDays: Object.keys(days).length,
        totalActivities: Object.values(days).reduce((a, d) => a + d.total, 0),
        days,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
