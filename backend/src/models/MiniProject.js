import mongoose from 'mongoose';

const miniProjectSchema = new mongoose.Schema(
  {
    moduleId: { type: Number, required: true, unique: true },
    title: { type: String, required: true },
    objective: { type: String, required: true },
    deliverables: [{ type: String }],
    passCondition: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('MiniProject', miniProjectSchema);
