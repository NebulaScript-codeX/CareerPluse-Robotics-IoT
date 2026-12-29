import mongoose from 'mongoose';

const capstoneSchema = new mongoose.Schema(
  {
    capstoneNumber: { type: Number, required: true, unique: true },
    phaseId: { type: Number, required: true },
    title: { type: String, required: true },
    objective: { type: String, required: true },
    deliverables: [{ type: String }],
    passCondition: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Capstone', capstoneSchema);
