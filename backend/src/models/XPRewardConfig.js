import mongoose from 'mongoose';

const xpRewardConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default_18000' },
    totalMaxXP: { type: Number, required: true, default: 18000 },
    daily: {
      perClaim: { type: Number, default: 1 },
      maxClaims: { type: Number, default: 840 },
      totalXP: { type: Number, default: 840 },
    },
    lessons: {
      standardCount: { type: Number, default: 108 },
      standardXP: { type: Number, default: 25 },
      adjustedCount: { type: Number, default: 0 },
      adjustedXP: { type: Number, default: 0 },
      totalXP: { type: Number, default: 2700 },
    },
    labs: {
      standardCount: { type: Number, default: 54 },
      standardXP: { type: Number, default: 100 },
      adjustedCount: { type: Number, default: 0 },
      adjustedXP: { type: Number, default: 0 },
      totalXP: { type: Number, default: 5400 },
    },
    assessments: {
      standardCount: { type: Number, default: 18 },
      standardXP: { type: Number, default: 80 },
      adjustedCount: { type: Number, default: 0 },
      adjustedXP: { type: Number, default: 0 },
      totalXP: { type: Number, default: 1440 },
    },
    miniProjects: {
      standardCount: { type: Number, default: 18 },
      standardXP: { type: Number, default: 180 },
      adjustedCount: { type: Number, default: 0 },
      adjustedXP: { type: Number, default: 0 },
      totalXP: { type: Number, default: 3240 },
    },
    capstones: {
      count: { type: Number, default: 3 },
      perCapstoneXP: { type: Number, default: 900 },
      totalXP: { type: Number, default: 2700 },
    },
    badges: {
      totalXP: { type: Number, default: 1680 },
    },
    finalAssessment: {
      totalXP: { type: Number, default: 1500 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('XPRewardConfig', xpRewardConfigSchema);
