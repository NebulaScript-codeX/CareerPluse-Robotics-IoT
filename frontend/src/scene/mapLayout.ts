import * as THREE from 'three';
import type { PhaseId } from '../types/course';

export interface ModuleNodeLayout {
  moduleId: number;
  phaseId: PhaseId;
  position: THREE.Vector3;
  isCapstone: boolean;
  labelOffsetY: number;
}

export interface CameraPreset {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Spatial blueprint for all 18 curriculum checkpoints across three elevated
 * floating engineering islands, arranged in a sweeping isometric S-curve.
 */
export const MODULE_NODE_LAYOUTS: ModuleNodeLayout[] = [
  // Phase 01 — Robotics & Electronics Foundation (Front-Left rising toward Center)
  { moduleId: 1, phaseId: 1, position: new THREE.Vector3(-15.0, 0.4, 9.6), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 2, phaseId: 1, position: new THREE.Vector3(-10.8, 0.42, 9.4), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 3, phaseId: 1, position: new THREE.Vector3(-6.8, 0.52, 8.6), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 4, phaseId: 1, position: new THREE.Vector3(-3.8, 0.78, 5.4), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 5, phaseId: 1, position: new THREE.Vector3(-1.4, 1.08, 1.8), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 6, phaseId: 1, position: new THREE.Vector3(0.8, 1.4, -2.0), isCapstone: true, labelOffsetY: 1.65 },

  // Phase 02 — Internet of Things Engineering (Back-Center sweeping to Back-Right)
  { moduleId: 7, phaseId: 2, position: new THREE.Vector3(-3.0, 2.55, -7.8), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 8, phaseId: 2, position: new THREE.Vector3(1.1, 2.65, -9.2), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 9, phaseId: 2, position: new THREE.Vector3(5.0, 2.75, -7.1), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 10, phaseId: 2, position: new THREE.Vector3(8.9, 2.95, -8.5), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 11, phaseId: 2, position: new THREE.Vector3(12.8, 3.12, -6.5), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 12, phaseId: 2, position: new THREE.Vector3(15.2, 3.25, -2.3), isCapstone: true, labelOffsetY: 1.65 },

  // Phase 03 — Advanced Robotics & Future Technologies (Mid-Right to Front-Right Trophy Deck)
  { moduleId: 13, phaseId: 3, position: new THREE.Vector3(12.1, 2.15, 1.8), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 14, phaseId: 3, position: new THREE.Vector3(8.2, 1.65, 3.3), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 15, phaseId: 3, position: new THREE.Vector3(5.0, 1.25, 6.2), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 16, phaseId: 3, position: new THREE.Vector3(7.1, 0.85, 10.2), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 17, phaseId: 3, position: new THREE.Vector3(11.3, 0.72, 10.8), isCapstone: false, labelOffsetY: 1.5 },
  { moduleId: 18, phaseId: 3, position: new THREE.Vector3(15.8, 0.92, 9.2), isCapstone: true, labelOffsetY: 1.7 },
];

export const ISLAND_CENTERS = {
  phase1: new THREE.Vector3(-6.2, 0.2, 5.2),
  phase2: new THREE.Vector3(6.2, 2.4, -6.8),
  phase3: new THREE.Vector3(10.2, 0.7, 7.0),
};

export const CAMERA_PRESETS: Record<'overview' | 'phase1' | 'phase2' | 'phase3', CameraPreset> = {
  overview: {
    position: new THREE.Vector3(-2.0, 22.0, 31.5),
    target: new THREE.Vector3(1.8, 1.1, 1.2),
  },
  phase1: {
    position: new THREE.Vector3(-12.0, 12.2, 21.8),
    target: new THREE.Vector3(-6.5, 0.8, 5.8),
  },
  phase2: {
    position: new THREE.Vector3(4.5, 13.8, 9.8),
    target: new THREE.Vector3(6.4, 2.9, -6.8),
  },
  phase3: {
    position: new THREE.Vector3(13.8, 11.8, 22.5),
    target: new THREE.Vector3(10.4, 1.2, 7.0),
  },
};

export function getModuleLayout(moduleId: number): ModuleNodeLayout {
  return MODULE_NODE_LAYOUTS.find((n) => n.moduleId === moduleId) ?? MODULE_NODE_LAYOUTS[0];
}

export interface CoursePathData {
  curve: THREE.CatmullRomCurve3;
  nodeTs: Record<number, number>;
}

/**
 * Build a smooth continuous curve passing directly through all 18 checkpoint centers
 * and record each module's normalized arc-length parameter `t` for robot walking.
 */
export function buildCoursePathData(): CoursePathData {
  const controlPoints: THREE.Vector3[] = [];
  const sampleIndices: Record<number, number> = {};

  MODULE_NODE_LAYOUTS.forEach((node) => {
    sampleIndices[node.moduleId] = controlPoints.length;
    controlPoints.push(node.position.clone().add(new THREE.Vector3(0, 0.14, 0)));
  });

  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.35);

  // Numerically find closest t on curve for each module node
  const nodeTs: Record<number, number> = {};
  const samples = 540;
  const cachedPts = curve.getSpacedPoints(samples);

  for (const node of MODULE_NODE_LAYOUTS) {
    let bestIdx = 0;
    let bestDistSq = Infinity;
    for (let i = 0; i <= samples; i++) {
      const p = cachedPts[i];
      const dx = p.x - node.position.x;
      const dz = p.z - node.position.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = i;
      }
    }
    nodeTs[node.moduleId] = bestIdx / samples;
  }

  return { curve, nodeTs };
}
