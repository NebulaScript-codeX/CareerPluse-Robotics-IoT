import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    certificateId: { type: String, required: true, unique: true, index: true },
    verificationHash: { type: String, required: true, unique: true },
    studentId: { type: String, required: true, index: true },
    studentName: { type: String, required: true },
    cohort: { type: String, default: 'Robotics & IoT Cohort' },
    location: { type: String, default: 'India' },
    achievementId: { type: String, required: true },
    achievementTitle: { type: String, required: true },
    category: { type: String, required: true },
    rarity: { type: String, required: true },
    syllabusModule: { type: String, required: true },
    description: { type: String, required: true },
    xpAwarded: { type: Number, required: true },
    claimedAt: { type: Date, default: Date.now },
    engineeringRankName: { type: String, required: true },
    engineeringRankLevel: { type: Number, required: true },
    totalXpAtIssuance: { type: Number, required: true },
    issuer: { type: String, default: 'CareerPluse Robotics & IoT Academy' },
    program: { type: String, default: 'Robotics & IoT Master Engineering Program' },
    status: { type: String, enum: ['valid', 'revoked'], default: 'valid' },
  },
  { timestamps: true }
);

certificateSchema.index({ studentId: 1, achievementId: 1 }, { unique: true });

export default mongoose.model('Certificate', certificateSchema);
