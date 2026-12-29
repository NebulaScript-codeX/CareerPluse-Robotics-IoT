import mongoose from 'mongoose';

const capstoneSubmissionSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    capstoneNumber: { type: Number, required: true },
    submissionUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['submitted', 'completed'],
      default: 'completed',
    },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

capstoneSubmissionSchema.index({ studentId: 1, capstoneNumber: 1 }, { unique: true });

export default mongoose.model('CapstoneSubmission', capstoneSubmissionSchema);
