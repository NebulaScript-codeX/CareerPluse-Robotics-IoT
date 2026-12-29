import mongoose from 'mongoose';

const dailyXPClaimSchema = new mongoose.Schema({
  studentId: { type: String, required: true, index: true },
  enrollmentId: { type: String, required: true, index: true },
  istDate: { type: String, required: true }, // YYYY-MM-DD in Asia/Kolkata
  amount: { type: Number, default: 1 },
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'XPTransaction', required: true },
  claimedAtUTC: { type: Date, default: Date.now },
});

dailyXPClaimSchema.index({ studentId: 1, enrollmentId: 1, istDate: 1 }, { unique: true });

export default mongoose.model('DailyXPClaim', dailyXPClaimSchema);
