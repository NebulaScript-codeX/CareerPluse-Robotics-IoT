export type LabId =
  | 'robot-builder'
  | 'electronics'
  | 'microcontroller'
  | 'navigation'
  | 'iot'
  | 'smart-home'
  | 'robotic-arm'
  | 'digital-twin';

export type MissionTier = 'Guided' | 'Intermediate' | 'Advanced';

export interface MissionDef {
  id: string;
  tier: MissionTier;
  title: string;
  objective: string;
  modules: string;
  hint: string;
  failureGuide: string;
  xp: number;
  simulationNote?: string;
}

export interface LabMeta {
  id: LabId;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  modulesCovered: string;
  simulationType: string;
  missions: MissionDef[];
}

export interface TelemetryMetric {
  label: string;
  value: string;
  unit?: string;
  state?: 'nominal' | 'warning' | 'fault' | 'neutral';
}

export interface LabAlert {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  title: string;
  detail: string;
}
