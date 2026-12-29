import type { LessonExperience } from '../types/lessonActivities';
import { EXPERIENCES_M14_M15 } from './experiences/m14m15';
import { EXPERIENCES_M16_M17 } from './experiences/m16m17';
import { EXPERIENCES_M18 } from '../../modules/module-18/m18Experiences';

export const LESSON_EXPERIENCES_M14_TO_M18: Record<string, LessonExperience> = {
  ...EXPERIENCES_M14_M15,
  ...EXPERIENCES_M16_M17,
  ...EXPERIENCES_M18,
};
