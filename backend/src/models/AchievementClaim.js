import mongoose from 'mongoose';

const achievementClaimSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    achievementId: { type: String, required: true, index: true },
    awardedXp: { type: Number, required: true, min: 0 },
    claimedAt: { type: Date, default: Date.now },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'XPTransaction', default: null },
    certificateId: { type: String, required: true, unique: true },
    verificationHash: { type: String, required: true },
  },
  { timestamps: true }
);

achievementClaimSchema.index({ studentId: 1, achievementId: 1 }, { unique: true });

export default mongoose.model('AchievementClaim', achievementClaimSchema);
