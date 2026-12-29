import mongoose from 'mongoose';

const studentEnrollmentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true },
    courseCode: { type: String, default: 'ROBOTICS_IOT_90D' },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    enrolledAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('StudentEnrollment', studentEnrollmentSchema);
