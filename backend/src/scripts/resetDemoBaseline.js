import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Student from '../models/Student.js';
import LessonProgress from '../models/LessonProgress.js';
import LabProgress from '../models/LabProgress.js';
import ProjectSubmission from '../models/ProjectSubmission.js';
import CourseProgress from '../models/CourseProgress.js';

const emailArg = process.argv.find((a) => a.startsWith('--email='));
const targetEmail = emailArg ? emailArg.split('=')[1].trim().toLowerCase() : 'demo@careerpluse.edu';

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in .env');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const student = await Student.findOne({ email: targetEmail }).lean();
  if (!student) {
    throw new Error(`Student not found for email: ${targetEmail}`);
  }
  const studentId = String(student._id);
  console.log(`Target student: ${student.name} (${student.email}) · studentId=${studentId}`);

  // 1. Back up affected records for this student only
  const [lessons, labs, projects, courseProg] = await Promise.all([
    LessonProgress.find({ studentId }).lean(),
    LabProgress.find({ studentId }).lean(),
    ProjectSubmission.find({ studentId }).lean(),
    CourseProgress.find({ studentId }).lean(),
  ]);

  const backupDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(backupDir, `baseline-backup-${Date.now()}.json`);
  fs.writeFileSync(
    backupPath,
    JSON.stringify({ studentId, email: targetEmail, lessons, labs, projects, courseProg }, null, 2)
  );
  console.log(`Backup written to: ${backupPath}`);
  console.log(
    `BEFORE: lessons=${lessons.length}, labs=${labs.length}, projects=${projects.length}`
  );

  // 2. Delete everything except Module 1 Lesson 1, Lab 1, Mini Project 1
  const delLessons = await LessonProgress.deleteMany({
    studentId,
    $nor: [{ moduleId: 1, lessonNumber: 1 }],
  });
  const delLabs = await LabProgress.deleteMany({
    studentId,
    $nor: [{ moduleId: 1, labNumber: 1 }],
  });
  const delProjects = await ProjectSubmission.deleteMany({
    studentId,
    moduleId: { $ne: 1 },
  });

  // 3. Also reset any capstone progress/events for this student if those collections exist
  const db = mongoose.connection.db;
  const colNames = (await db.listCollections().toArray()).map((c) => c.name);
  let delCapstones = 0;
  for (const name of ['capstoneprogresses', 'capstoneevents', 'capstonesubmissions']) {
    if (colNames.includes(name)) {
      const r = await db.collection(name).deleteMany({ studentId });
      delCapstones += r.deletedCount || 0;
    }
  }

  console.log(
    `DELETED: lessons=${delLessons.deletedCount}, labs=${delLabs.deletedCount}, projects=${delProjects.deletedCount}, capstones=${delCapstones}`
  );

  // 4. Recompute CourseProgress for the student from the cleaned DB state
  const [remLessons, remLabs, remProjects] = await Promise.all([
    LessonProgress.find({ studentId, status: 'completed' }).lean(),
    LabProgress.find({ studentId, passed: true }).lean(),
    ProjectSubmission.find({ studentId, status: 'completed' }).lean(),
  ]);

  const totalDoneUnits = remLessons.length + remLabs.length + remProjects.length;
  const overallPercent = Math.min(100, Math.round((totalDoneUnits / 180) * 100));

  await CourseProgress.updateOne(
    { studentId },
    {
      $set: {
        studentId,
        currentModuleId: 1,
        completedModules: 0,
        overallPercent,
      },
    },
    { upsert: true }
  );

  console.log('--- FINAL VERIFICATION ---');
  console.log('Completed Lessons:', remLessons.map((l) => `M${l.moduleId}:L${l.lessonNumber}`));
  console.log('Completed Labs:', remLabs.map((l) => `M${l.moduleId}:Lab${l.labNumber}`));
  console.log('Completed Projects:', remProjects.map((p) => `M${p.moduleId}`));
  console.log(`CourseProgress: currentModuleId=1, completedModules=0, overallPercent=${overallPercent}%`);
  console.log('No other students or course definitions were modified.');

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Baseline reset failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
