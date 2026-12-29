import mongoose from 'mongoose';

const labSchema = new mongoose.Schema(
  {
    moduleId: { type: Number, required: true, index: true },
    labNumber: { type: Number, required: true },
    title: { type: String, required: true },
    environment: { type: String, required: true },
    objective: { type: String, required: true },
    validationRules: [{ type: String }],
  },
  { timestamps: true }
);

labSchema.index({ moduleId: 1, labNumber: 1 }, { unique: true });

export default mongoose.model('Lab', labSchema);
