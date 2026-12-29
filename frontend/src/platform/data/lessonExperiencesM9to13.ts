import type { LessonExperience } from '../types/lessonActivities';
import { EXPERIENCES_M09_M10 } from './experiences/m9m10';
import { EXPERIENCES_M11_M12 } from './experiences/m11m12';
import { EXPERIENCES_M13 } from '../../modules/module-13/m13Experiences';

/**
 * Merged interactive engineering studio experiences for all 30 lessons
 * across Modules 09, 10, 11, 12, and 13.
 */
export const LESSON_EXPERIENCES_M9_TO_M13: Record<string, LessonExperience> = {
  ...EXPERIENCES_M09_M10,
  ...EXPERIENCES_M11_M12,
  ...EXPERIENCES_M13,
};
