import { StudioState } from '../types/studio';
import { createInitialStudioState } from '../data/capstones';

const STORAGE_KEY = 'careerpluse_engineering_studio_v1';
const AUTH_KEY = 'careerpluse_engineering_studio_auth_v1';

/**
 * Demo persistence service using localStorage.
 * Designed as an isolated repository interface so future Express + MongoDB
 * API endpoints can replace these methods without touching UI components.
 */
export const storageService = {
  loadState(): StudioState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialStudioState();
      const parsed = JSON.parse(raw) as StudioState;
      if (!parsed || !parsed.projects || !parsed.projects.warehouse) {
        return createInitialStudioState();
      }
      return parsed;
    } catch {
      return createInitialStudioState();
    }
  },

  saveState(state: StudioState): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },

  resetState(): StudioState {
    const fresh = createInitialStudioState();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore quota errors in restricted frames
    }
    return fresh;
  },

  loadSession(): boolean {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  },

  saveSession(isAuthenticated: boolean): void {
    try {
      localStorage.setItem(AUTH_KEY, isAuthenticated ? 'true' : 'false');
    } catch {
      // Ignore storage errors
    }
  },
};
