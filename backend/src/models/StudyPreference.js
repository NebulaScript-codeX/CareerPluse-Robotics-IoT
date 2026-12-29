import mongoose from 'mongoose';

const studyPreferenceSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    dailyMinutes: { type: Number, default: 60, min: 15, max: 480 },
    daysPerWeek: { type: Number, default: 5, min: 1, max: 7 },
    preferredTimeSlot: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'night'],
      default: 'evening',
    },
    reminderEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('StudyPreference', studyPreferenceSchema);
