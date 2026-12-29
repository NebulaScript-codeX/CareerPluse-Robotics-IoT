import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    moduleId: { type: Number, required: true, index: true },
    lessonNumber: { type: Number, required: true },
    title: { type: String, required: true },
    objective: { type: String, required: true },
    content: { type: String, required: true },
    interactionPrompt: { type: String, required: true },
    keyTakeaways: [{ type: String }],
  },
  { timestamps: true }
);

lessonSchema.index({ moduleId: 1, lessonNumber: 1 }, { unique: true });

export default mongoose.model('Lesson', lessonSchema);
