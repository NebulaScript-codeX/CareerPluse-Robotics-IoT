import mongoose from 'mongoose';

const studentProfileSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, default: '' },
    email: { type: String, default: '' },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    skills: { type: [String], default: ['Robotics', 'IoT', 'Embedded Systems'] },
    interests: { type: [String], default: ['Autonomous Systems', 'Sensors'] },
    githubUrl: { type: String, default: '' },
    linkedinUrl: { type: String, default: '' },
    portfolioUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('StudentProfile', studentProfileSchema);
