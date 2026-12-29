import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema(
  {
    moduleId: { type: Number, required: true, unique: true },
    code: { type: String, required: true },
    phaseId: { type: Number, required: true, index: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    estimatedHours: { type: Number, default: 5 },
    lessonsTotal: { type: Number, default: 6 },
    labsTotal: { type: Number, default: 3 },
    miniProjectTitle: { type: String, required: true },
    isCapstone: { type: Boolean, default: false },
    capstoneLabel: { type: String, default: '' },
    topics: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Module', moduleSchema);
