import mongoose from 'mongoose';

const projectSubmissionSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    moduleId: { type: Number, required: true },
    projectTitle: { type: String, required: true },
    submissionUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'completed',
    },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

projectSubmissionSchema.index({ studentId: 1, moduleId: 1 }, { unique: true });

export default mongoose.model('ProjectSubmission', projectSubmissionSchema);
