import mongoose from 'mongoose';

const lessonProgressSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    moduleId: { type: Number, required: true },
    lessonNumber: { type: Number, required: true },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

lessonProgressSchema.index({ studentId: 1, moduleId: 1, lessonNumber: 1 }, { unique: true });

export default mongoose.model('LessonProgress', lessonProgressSchema);
