export type WorkshopMode = 'guided' | 'free';

export type PinKind =
  | 'vcc_12v'
  | 'vcc_5v'
  | 'vcc_bat'
  | 'gnd'
  | 'pwm'
  | 'digital_out'
  | 'digital_in'
  | 'analog'
  | 'motor_pos'
  | 'motor_neg'
  | 'trig'
  | 'echo'
  | 'net_link';

export type PinRole = 'POWER' | 'GROUND' | 'INPUT' | 'OUTPUT' | 'SIGNAL';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  spec: string;
  massKg?: number;
  whyNeeded: string;
  acceptsSockets: string[];
  accentColor: string;
  maxQty?: number;
}

export interface SnapSocket {
  id: string;
  label: string;
  position: [number, number, number];
  size: [number, number, number];
  accepts: string[];
  dependsOn?: string[];
  required?: boolean;
}

export interface TerminalPin {
  id: string;
  componentId: string;
  label: string;
  kind: PinKind;
  voltage?: number;
  position: [number, number, number];
  color: number;
  cssColor: string;
}

export interface WireConnection {
  id: string;
  fromPinId: string;
  toPinId: string;
  color: number;
  cssColor: string;
  valid: boolean;
  faultTitle?: string;
  faultReason?: string;
}

export interface GuidedStep<S> {
  id: string;
  title: string;
  instruction: string;
  why: string;
  hint: string;
  targetLabel?: string;
  expectedOutcome?: string;
  targetSocketId?: string;
  targetItemId?: string;
  targetPins?: [string, string];
  check: (state: S) => { ok: boolean; status?: string };
}

export interface LabStation {
  id: string;
  label: string;
}
