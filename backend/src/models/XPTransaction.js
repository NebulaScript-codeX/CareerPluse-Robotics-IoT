import mongoose from 'mongoose';

const xpTransactionSchema = new mongoose.Schema({
  studentId: { type: String, required: true, index: true },
  enrollmentId: { type: String, required: true, index: true },
  transactionType: {
    type: String,
    enum: ['EARNED', 'DEDUCTED', 'REVERSAL'],
    required: true,
  },
  category: {
    type: String,
    enum: ['DAILY', 'LESSON', 'LAB', 'MINI_PROJECT', 'CAPSTONE', 'FINAL_ASSESSMENT', 'ADMIN'],
    required: true,
  },
  activityId: { type: String, required: true, index: true },
  activityType: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  description: { type: String, required: true },
  idempotencyKey: { type: String, required: true, unique: true },
  referenceTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'XPTransaction', default: null },
  verificationDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, default: Date.now },
  status: { type: String, enum: ['COMPLETED', 'REVERSED'], default: 'COMPLETED' },
});

export default mongoose.model('XPTransaction', xpTransactionSchema);
