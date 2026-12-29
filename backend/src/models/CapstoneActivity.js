import mongoose from 'mongoose';

const capstoneActivitySchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, index: true },
    projectId: {
      type: String,
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      enum: [
        'project_started',
        'workspace_opened',
        'component_updated',
        'code_saved',
        'schematic_updated',
        'simulation_run',
        'test_passed',
        'test_failed',
        'validation_completed',
        'report_generated',
        'project_submitted',
        'review_updated',
        'showcase_published',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    detail: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

capstoneActivitySchema.index({ studentId: 1, projectId: 1, timestamp: -1 });

export default mongoose.model('CapstoneActivity', capstoneActivitySchema);
