import mongoose from 'mongoose';

const studentXPProfileSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    enrollmentId: { type: String, required: true, unique: true },
    enrollmentStartDate: { type: Date, default: Date.now },
    lifetimeXPEarned: { type: Number, default: 0, min: 0 },
    currentXPBalance: { type: Number, default: 0, min: 0 },
    totalXPDeducted: { type: Number, default: 0, min: 0 },
    totalXPReversed: { type: Number, default: 0, min: 0 },
    dailyXPEarned: { type: Number, default: 0, min: 0 },
    lessonXPEarned: { type: Number, default: 0, min: 0 },
    labXPEarned: { type: Number, default: 0, min: 0 },
    miniProjectXPEarned: { type: Number, default: 0, min: 0 },
    capstoneXPEarned: { type: Number, default: 0, min: 0 },
    finalAssessmentXPEarned: { type: Number, default: 0, min: 0 },
    currentRank: { type: String, default: 'Robotics Explorer' },
    nextRank: { type: String, default: 'Electronics Technician' },
    xpToNextRank: { type: Number, default: 1000 },
    currentStreak: { type: Number, default: 0, min: 0 },
    longestStreak: { type: Number, default: 0, min: 0 },
    lastStreakDate: { type: String, default: null },
    streakHistory: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('StudentXPProfile', studentXPProfileSchema);
