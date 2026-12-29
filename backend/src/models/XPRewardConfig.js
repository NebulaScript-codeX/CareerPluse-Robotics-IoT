import mongoose from 'mongoose';

const xpRewardConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default_18000' },
    totalMaxXP: { type: Number, required: true, default: 18000 },
    daily: {
      perClaim: { type: Number, default: 1 },
      maxClaims: { type: Number, default: 90 },
      totalXP: { type: Number, default: 90 },
    },
    lessons: {
      standardCount: { type: Number, default: 102 },
      standardXP: { type: Number, default: 27 },
      adjustedCount: { type: Number, default: 6 },
      adjustedXP: { type: Number, default: 26 },
      totalXP: { type: Number, default: 2910 },
    },
    labs: {
      standardCount: { type: Number, default: 48 },
      standardXP: { type: Number, default: 111 },
      adjustedCount: { type: Number, default: 6 },
      adjustedXP: { type: Number, default: 112 },
      totalXP: { type: Number, default: 6000 },
    },
    miniProjects: {
      standardCount: { type: Number, default: 12 },
      standardXP: { type: Number, default: 208 },
      adjustedCount: { type: Number, default: 6 },
      adjustedXP: { type: Number, default: 209 },
      totalXP: { type: Number, default: 3750 },
    },
    capstones: {
      count: { type: Number, default: 3 },
      perCapstoneXP: { type: Number, default: 1250 },
      totalXP: { type: Number, default: 3750 },
    },
    finalAssessment: {
      totalXP: { type: Number, default: 1500 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('XPRewardConfig', xpRewardConfigSchema);
