import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import { seedDemoStudent } from "./config/seedDemoStudent.js";
import { seedXPConfig } from "./services/xpEngine.js";
import authRoutes from "./routes/authRoutes.js";
import xpRoutes from "./routes/xpRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import { requireAuth } from "./middleware/authMiddleware.js";
import { seedCurriculum } from "./config/seedCurriculum.js";
import { seedDemoLeaderboard } from "./config/seedDemoLeaderboard.js";
import { getAllModules, getCourseMapProgress, getModuleDetails, getSidebarData } from "./controllers/courseController.js";
import { getDashboardOverview, updateStudyPreferences } from "./controllers/dashboardController.js";
import {
  claimAchievement,
  getAchievementVault,
  getLeaderboardVault,
  getMyCertificates,
  verifyCertificate,
} from "./controllers/vaultController.js";
import {
  getCapstoneActivity,
  getCapstoneAnalytics,
  getCapstoneProgress,
  getCapstoneProjectProgress,
  recordCapstoneEvent,
} from "./controllers/capstoneProgressController.js";
import {
  getCertificationEligibility,
  getStudentProfileFull,
  issueProgramCertificate,
  listStudentCertifications,
  updateStudentProfile,
  verifyPublicCertificate,
} from "./controllers/profileCertController.js";
import { getActivityHeatmap } from "./controllers/settingsController.js";

dotenv.config();
seedDemoStudent();
connectDB()
  .then(() => {
    seedXPConfig();
    seedCurriculum();
    seedDemoLeaderboard();
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB on startup:", err.message);
  });

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/v1", xpRoutes);
app.use("/api/course", courseRoutes);

app.get("/api/course/dashboard", requireAuth, getDashboardOverview);
app.get("/api/dashboard", requireAuth, getDashboardOverview);
app.put("/api/dashboard/study-preferences", requireAuth, updateStudyPreferences);

app.get("/api/course/sidebar-data", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    student: req.student,
    counts: {
      modules: 18,
      virtualLabs: 8,
      miniProjects: 18,
      capstones: 3,
    },
    progression: {
      rank: "Cadet Engineer",
      xp: 0,
      completedModules: 0,
    },
  });
});

app.get("/api/dashboard/course-map", requireAuth, getCourseMapProgress);
app.get("/api/dashboard/sidebar", requireAuth, getSidebarData);
app.get("/api/vault", requireAuth, getAchievementVault);
app.post("/api/vault/claim/:achievementId", requireAuth, claimAchievement);
app.get("/api/vault/leaderboard", requireAuth, getLeaderboardVault);
app.get("/api/certificates/verify/:certificateId", verifyCertificate);
app.get("/api/certificates/mine", requireAuth, getMyCertificates);
app.get("/api/capstone/progress", requireAuth, getCapstoneProgress);
app.get("/api/capstone/progress/projects/:projectId", requireAuth, getCapstoneProjectProgress);
app.get("/api/capstone/progress/activity", requireAuth, getCapstoneActivity);
app.get("/api/capstone/progress/analytics", requireAuth, getCapstoneAnalytics);
app.post("/api/capstone/progress/event", requireAuth, recordCapstoneEvent);
app.get("/api/student/profile", requireAuth, getStudentProfileFull);
app.put("/api/student/profile", requireAuth, updateStudentProfile);
app.get("/api/student/activity-heatmap", requireAuth, getActivityHeatmap);
app.get("/api/certifications", requireAuth, listStudentCertifications);
app.get("/api/certifications/eligibility", requireAuth, getCertificationEligibility);
app.post("/api/certifications/issue", requireAuth, issueProgramCertificate);
app.get("/api/certifications/verify/:certificateId", verifyPublicCertificate);
app.get("/api/modules", requireAuth, getAllModules);
app.get("/api/modules/:moduleId", requireAuth, getModuleDetails);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CareerPluse Robotics & IoT API is running!",
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`Robotics & IoT Backend running on port ${PORT}`);
});
