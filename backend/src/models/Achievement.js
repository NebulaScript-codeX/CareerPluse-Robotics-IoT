import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  targetCount: { type: Number, required: true, min: 1 },
});

export const Achievement = mongoose.model('Achievement', achievementSchema);

const studentAchievementSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    achievementCode: { type: String, required: true },
    progress: { type: Number, default: 0 },
    unlocked: { type: Boolean, default: false },
    unlockedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

studentAchievementSchema.index({ studentId: 1, achievementCode: 1 }, { unique: true });

export const StudentAchievement = mongoose.model('StudentAchievement', studentAchievementSchema);
