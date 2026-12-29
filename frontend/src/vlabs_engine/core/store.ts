import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { computeVerifiedXp } from './catalog';
import type { LabId } from './types';
import { labAudio } from './audio';

export interface SharedRobotBlueprint {
  chassisType: '2wd' | '4wd';
  motorsCount: number;
  hasWheels: boolean;
  hasBattery: boolean;
  hasController: boolean;
  hasUltrasonic: boolean;
  hasIrSensor: boolean;
  powerWired: boolean;
  sensorWired: boolean;
  totalMassKg: number;
  maxSpeedMs: number;
  verified: boolean;
}

interface CareerPulseState {
  activeLab: LabId;
  activeMissions: Record<LabId, number>;
  completedMissions: Record<string, boolean>;
  completedSteps: Record<string, boolean>;
  revealedHints: Record<string, boolean>;
  xp: number;
  muted: boolean;
  robotBlueprint: SharedRobotBlueprint;
  setActiveLab: (lab: LabId) => void;
  setActiveMission: (lab: LabId, index: number) => void;
  markMissionComplete: (missionId: string) => void;
  markStepComplete: (stepKey: string) => void;
  toggleHint: (missionId: string) => void;
  toggleMuted: () => void;
  updateRobotBlueprint: (bp: SharedRobotBlueprint) => void;
  resetAllProgress: () => void;
}

const DEFAULT_MISSIONS: Record<LabId, number> = {
  'robot-builder': 0,
  electronics: 0,
  microcontroller: 0,
  navigation: 0,
  iot: 0,
  'smart-home': 0,
  'robotic-arm': 0,
  'digital-twin': 0,
};

const DEFAULT_BLUEPRINT: SharedRobotBlueprint = {
  chassisType: '2wd',
  motorsCount: 0,
  hasWheels: false,
  hasBattery: false,
  hasController: false,
  hasUltrasonic: false,
  hasIrSensor: false,
  powerWired: false,
  sensorWired: false,
  totalMassKg: 0,
  maxSpeedMs: 2.4,
  verified: false,
};

export const useLabStore = create<CareerPulseState>()(
  persist(
    (set, get) => ({
      activeLab: 'robot-builder',
      activeMissions: { ...DEFAULT_MISSIONS },
      completedMissions: {},
      completedSteps: {},
      revealedHints: {},
      xp: 0,
      muted: false,
      robotBlueprint: { ...DEFAULT_BLUEPRINT },
      setActiveLab: (lab) => {
        labAudio.click();
        set({ activeLab: lab });
      },
      setActiveMission: (lab, index) => {
        labAudio.click();
        set((s) => ({
          activeMissions: { ...s.activeMissions, [lab]: index },
        }));
      },
      // XP is derived strictly from validated missions present in LAB_CATALOG — zero step/click farming.
      markMissionComplete: (missionId) => {
        const current = get().completedMissions;
        if (!current[missionId]) {
          const nextCompleted = { ...current, [missionId]: true };
          labAudio.pass();
          set({
            completedMissions: nextCompleted,
            xp: computeVerifiedXp(nextCompleted),
          });
        }
      },
      // Steps track Guided Build progress only; they never inflate XP.
      markStepComplete: (stepKey) => {
        if (!get().completedSteps[stepKey]) {
          labAudio.snap();
          set((s) => ({
            completedSteps: { ...s.completedSteps, [stepKey]: true },
          }));
        }
      },
      toggleHint: (missionId) => {
        labAudio.click();
        set((s) => ({
          revealedHints: { ...s.revealedHints, [missionId]: !s.revealedHints[missionId] },
        }));
      },
      toggleMuted: () => {
        const next = !get().muted;
        labAudio.muted = next;
        set({ muted: next });
      },
      updateRobotBlueprint: (bp) => set({ robotBlueprint: bp }),
      resetAllProgress: () => {
        labAudio.click();
        set({
          activeMissions: { ...DEFAULT_MISSIONS },
          completedMissions: {},
          completedSteps: {},
          revealedHints: {},
          xp: 0,
          robotBlueprint: { ...DEFAULT_BLUEPRINT },
        });
      },
    }),
    {
      name: 'careerpulse-labs-v3',
      onRehydrateStorage: () => (state) => {
        if (state) {
          labAudio.muted = state.muted;
          // Always recompute authoritative XP from validated missions on startup.
          state.xp = computeVerifiedXp(state.completedMissions);
        }
      },
    }
  )
);
