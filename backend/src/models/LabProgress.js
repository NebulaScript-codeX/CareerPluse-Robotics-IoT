import mongoose from 'mongoose';

const labProgressSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    moduleId: { type: Number, required: true },
    labNumber: { type: Number, required: true },
    attempts: { type: Number, default: 0 },
    lastInputs: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastResult: { type: mongoose.Schema.Types.Mixed, default: {} },
    passed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

labProgressSchema.index({ studentId: 1, moduleId: 1, labNumber: 1 }, { unique: true });

export default mongoose.model('LabProgress', labProgressSchema);
