import mongoose from 'mongoose';

const courseProgressSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true },
    currentModuleId: { type: Number, default: 1 },
    completedModules: { type: Number, default: 0 },
    overallPercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('CourseProgress', courseProgressSchema);
