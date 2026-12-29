import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  completeLesson,
  enrollStudent,
  getAchievementsAndRanks,
  getCapstones,
  getCourseMapProgress,
  getCurriculum,
  getLeaderboard,
  getMiniProjects,
  getModuleDetails,
  getStudentProfile,
  getStudentProgress,
  getVirtualLabs,
  startLesson,
  submitCapstone,
  submitLabAttempt,
  submitMiniProject,
} from '../controllers/courseController.js';

const router = Router();

router.get('/curriculum', requireAuth, getCurriculum);
router.get('/modules/:moduleId', requireAuth, getModuleDetails);
router.post('/enroll', requireAuth, enrollStudent);
router.post('/lessons/start', requireAuth, startLesson);
router.post('/lessons/complete', requireAuth, completeLesson);
router.post('/labs/attempt', requireAuth, submitLabAttempt);
router.post('/projects/submit', requireAuth, submitMiniProject);
router.post('/capstones/submit', requireAuth, submitCapstone);
router.get('/progress', requireAuth, getStudentProgress);
router.get('/map', requireAuth, getCourseMapProgress);
router.get('/labs', requireAuth, getVirtualLabs);
router.get('/projects', requireAuth, getMiniProjects);
router.get('/capstones', requireAuth, getCapstones);
router.get('/achievements', requireAuth, getAchievementsAndRanks);
router.get('/leaderboard', requireAuth, getLeaderboard);
router.get('/profile', requireAuth, getStudentProfile);

export default router;
