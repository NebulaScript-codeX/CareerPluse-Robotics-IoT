import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    subtitle: { type: String, required: true },
    totalDays: { type: Number, default: 90 },
    totalModules: { type: Number, default: 18 },
    totalLessons: { type: Number, default: 108 },
    totalLabs: { type: Number, default: 54 },
    totalMiniProjects: { type: Number, default: 18 },
    totalCapstones: { type: Number, default: 3 },
    phases: [
      {
        id: { type: Number, required: true },
        code: { type: String, required: true },
        title: { type: String, required: true },
        shortTitle: { type: String, required: true },
        subtitle: { type: String, required: true },
        moduleRange: { type: String, required: true },
        accentHex: { type: String, required: true },
        icon: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Course', courseSchema);
