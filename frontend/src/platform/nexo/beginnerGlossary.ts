import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { EvaluatedWireSpec } from '../engine/wiringGuideEngine';
import type { ComponentTypeId, GuidedStep, PlacedComponent } from '../types/platform';

export interface BeginnerConcept {
  id: string;
  term: string;
  pattern: RegExp;
  shortDef: string;
  tip: string;
}

/**
 * Plain-English engineering glossary taught dynamically by Nexo whenever
 * a concept first appears in a step, wiring link, or error diagnosis.
 */
export const BEGINNER_GLOSSARY: BeginnerConcept[] = [
  {
    id: 'vcc',
    term: 'VCC / 5V / 3.3V (Power)',
    pattern: /\b(vcc|5v|3\.3v|3v3|\+5v|power rail|supply)\b/i,
    shortDef: 'The positive electricity supply that powers a component (like the + end of a battery).',
    tip: 'Never connect a power pin directly to GND without a load or resistor — that causes a short circuit.',
  },
  {
    id: 'gnd',
    term: 'GND (Ground)',
    pattern: /\b(gnd|ground|0v|return path|negative)\b/i,
    shortDef: 'The 0 V reference return path that completes every electrical loop back to the power source.',
    tip: 'Almost every board, sensor, and LED needs its GND connected together so they share the same reference.',
  },
  {
    id: 'resistor',
    term: 'Resistor',
    pattern: /\b(resistor|ohm|Ω|220|330|current[- ]limit)\b/i,
    shortDef: 'A passive safety part that slows down electric current so delicate parts like LEDs do not burn out.',
    tip: 'Resistors have no polarity — either leg can point toward power or toward the LED.',
  },
  {
    id: 'led',
    term: 'LED (Anode & Cathode)',
    pattern: /\b(led|anode|cathode)\b/i,
    shortDef: 'A tiny light-emitting diode. Electricity only flows one way: IN at Anode (+) and OUT at Cathode (−).',
    tip: 'If your LED stays dark, check whether Anode (+) and Cathode (−) are swapped.',
  },
  {
    id: 'polarity',
    term: 'Polarity',
    pattern: /\b(polarity|reverse[- ]bias|anode|cathode)\b/i,
    shortDef: 'Direction matters: some components (like LEDs and power supplies) have a + side and a − side.',
    tip: 'Always match + to power/signal and − to GND.',
  },
  {
    id: 'breadboard',
    term: 'Breadboard',
    pattern: /\b(breadboard|row|column|rail)\b/i,
    shortDef: 'A solderless prototyping board with hidden metal clips underneath. Long +/− side strips run sideways; center holes are linked in 5-hole vertical columns.',
    tip: 'Hover any hole on the 3D breadboard to see all other holes connected to it underneath.',
  },
  {
    id: 'gpio',
    term: 'GPIO (Digital Pin)',
    pattern: /\b(gpio|digital\s*pin|pinmode|digitalwrite|d\d{1,2})\b/i,
    shortDef: 'A General-Purpose Input/Output pin your code can turn ON (HIGH / 5 V or 3.3 V) or OFF (LOW / 0 V), or read a button/sensor.',
    tip: 'Always configure output pins with pinMode(pin, OUTPUT) before calling digitalWrite().',
  },
  {
    id: 'pwm',
    term: 'PWM (Dimming / Speed)',
    pattern: /\b(pwm|analogwrite|duty\s*cycle)\b/i,
    shortDef: 'Pulse-Width Modulation switches a pin ON and OFF very fast to dim LEDs or control DC motor speed (0 = off, 128 ≈ half, 255 = full).',
    tip: 'On Arduino UNO, PWM works on pins marked ~ (D3, D5, D6, D9, D10, D11).',
  },
  {
    id: 'adc',
    term: 'ADC (Analog Input)',
    pattern: /\b(adc|analogread|analog\s*sensor|a0|gpio34)\b/i,
    shortDef: 'An Analog-to-Digital Converter turns a smooth voltage (like from a knob or light sensor) into a number your code can read (0–1023 on UNO, 0–4095 on ESP32).',
    tip: 'Wire the sensor middle/SIG pin to an analog pin like A0 or GPIO34.',
  },
  {
    id: 'short_circuit',
    term: 'Short Circuit',
    pattern: /\b(short\s*circuit|shorted)\b/i,
    shortDef: 'When power connects straight to GND with no resistor or load in between, creating dangerous excess current.',
    tip: 'Remove any jumper bridging VCC/5V/3.3V directly to GND before running the simulation.',
  },
  {
    id: 'serial',
    term: 'Serial Monitor',
    pattern: /\b(serial|println|telemetry|baud)\b/i,
    shortDef: 'A live text screen where your microcontroller prints measurements and status messages while your code runs.',
    tip: 'Open the Serial tab at the bottom to watch real-time numbers arrive.',
  },
  {
    id: 'motor_driver',
    term: 'Motor Driver (H-Bridge)',
    pattern: /\b(l298n|l293d|motor\s*driver|h[- ]bridge)\b/i,
    shortDef: 'A power amplifier board that lets a tiny microcontroller safely spin heavy motors forward, backward, and at variable speed.',
    tip: 'Never wire a DC motor straight to an Arduino GPIO pin — always route through a driver.',
  },
  {
    id: 'servo',
    term: 'Servo Motor',
    pattern: /\b(servo|sg90)\b/i,
    shortDef: 'A smart motor that rotates to an exact angle (0°–180°) based on a timed control pulse on its signal wire.',
    tip: 'A servo needs three wires: Power (Red), GND (Black/Brown), and Signal (Amber/Orange).',
  },
  {
    id: 'stepper',
    term: 'Stepper Motor',
    pattern: /\b(stepper|28byj|coil)\b/i,
    shortDef: 'A motor that rotates in exact tiny steps when its 4 coils are energized in sequence.',
    tip: 'Connect all 4 control inputs (IN1–IN4) in order so the rotor turns smoothly.',
  },
  {
    id: 'ultrasonic',
    term: 'Ultrasonic Sensor (HC-SR04)',
    pattern: /\b(hc-?sr04|ultrasonic|trig|echo)\b/i,
    shortDef: 'Measures distance by sending an invisible sound pulse from TRIG and timing its bounce back on ECHO.',
    tip: 'Always connect VCC, GND, TRIG, and ECHO/SIG.',
  },
  {
    id: 'pir',
    term: 'PIR Motion Sensor',
    pattern: /\b(pir|motion)\b/i,
    shortDef: 'Detects movement by sensing changes in warm infrared heat radiating from people or pets.',
    tip: 'When motion occurs, its SIG pin switches HIGH.',
  },
  {
    id: 'dht',
    term: 'DHT Temperature & Humidity',
    pattern: /\b(dht11|dht22|humidity)\b/i,
    shortDef: 'A digital sensor that reports both air temperature and relative humidity over a single data wire.',
    tip: 'Connect VCC (power), GND (ground), and SIG (data).',
  },
  {
    id: 'mqtt',
    term: 'MQTT Publish / Subscribe',
    pattern: /\b(mqtt|broker|topic|pub\/sub)\b/i,
    shortDef: 'A lightweight IoT messaging system where devices publish sensor readings to named topics and dashboards subscribe to receive them.',
    tip: 'Connect your device through a gateway or broker so messages can flow cleanly.',
  },
  {
    id: 'ac_mains',
    term: 'AC Live & Neutral (230 V)',
    pattern: /\b(ac\s*live|neutral|pzem|230\s*v|mains|l\s*out|n\s*out)\b/i,
    shortDef: 'Household AC wiring uses Live (Brown) to carry energy in and Neutral (Blue) as the return path.',
    tip: 'Always route mains through the meter OUTPUT (L OUT / N OUT) to the plug/load — never bridge Live directly to Neutral.',
  },
  {
    id: 'ros2',
    term: 'ROS 2 & DDS',
    pattern: /\b(ros\s*2|dds|urdf|tf2|nav2|pointcloud)\b/i,
    shortDef: 'Robot Operating System 2 lets sensors, planners, and motors talk cleanly over named topics using the DDS data bus.',
    tip: 'Wire sensors into the DDS switch or compute host so topic data reaches navigation nodes.',
  },
  {
    id: 'lidar',
    term: 'LiDAR Scanner',
    pattern: /\b(lidar|scan|costmap)\b/i,
    shortDef: 'Spins a laser beam to measure distances all around a robot, building a live 2D/3D obstacle map.',
    tip: 'Connect LiDAR data output to your robot controller or DDS switch.',
  },
  {
    id: 'plc',
    term: 'PLC & Fieldbus',
    pattern: /\b(plc|scada|hmi|ladder|fieldbus)\b/i,
    shortDef: 'A Programmable Logic Controller is a rugged industrial computer built to read factory sensors and run conveyors or motors reliably.',
    tip: 'Wire sensors to PLC inputs (I0/I1) and actuators to outputs (Q0).',
  },
  {
    id: 'mtls',
    term: 'mTLS & Secure Element',
    pattern: /\b(mtls|tls|atecc|hsm|certificate|ota|siem)\b/i,
    shortDef: 'Security hardware stores private digital keys safely so devices prove their real identity before exchanging data or updates.',
    tip: 'Link the security chip or firewall into your gateway before trusting network traffic.',
  },
  {
    id: 'digital_twin',
    term: 'Digital Twin',
    pattern: /\b(digital\s*twin|mirror|spindle|turbine)\b/i,
    shortDef: 'A live virtual copy of a real machine updated continuously by sensor readings to spot faults before breakdowns happen.',
    tip: 'Connect machine sensors through the sync gateway into the mirror console.',
  },
  {
    id: 'swarm',
    term: 'Swarm Mesh & RTK',
    pattern: /\b(swarm|mesh|rtk|uav|quadcopter)\b/i,
    shortDef: 'Multiple robots or drones coordinate over a wireless mesh link; RTK adds centimeter-accurate GPS corrections for safe landing.',
    tip: 'Connect the leader or RTK base link to the follower or UAV node.',
  },
];

/** Returns up to 2 most relevant beginner glossary definitions for the current step text */
export function detectBeginnerConcepts(text: string): BeginnerConcept[] {
  if (!text) return [];
  const matches: BeginnerConcept[] = [];
  for (const c of BEGINNER_GLOSSARY) {
    if (c.pattern.test(text)) {
      matches.push(c);
      if (matches.length >= 2) break;
    }
  }
  return matches;
}

/**
 * Turns a terse step + live wiring state into a patient, beginner-friendly
 * teacher explanation specifying WHERE to click, WHAT the part does, and
 * HOW to make the exact connection.
 */
export function buildBeginnerStepGuidance(
  step: GuidedStep,
  wiringNext: EvaluatedWireSpec | null,
  components: PlacedComponent[]
): string {
  // 1. Placement step -> explain where to look in the left Inventory + what the component is
  if ((step.checkType === 'component_placed' || step.checkType === 'inventory_selected') && step.highlightInventoryId) {
    const spec = COMPONENT_CATALOG[step.highlightInventoryId as ComponentTypeId];
    if (spec) {
      return `Look at the Components Inventory on the left panel for **${spec.shortName}** (${spec.category}). ${spec.summary} Click or drag it onto the 3D workbench to place it.`;
    }
  }

  // 2. Wiring step -> give exact source pin -> destination pin instruction
  if (
    (step.checkType === 'wire_count' || step.checkType === 'wire_between_types') &&
    wiringNext &&
    !wiringNext.connected
  ) {
    if (wiringNext.missingComponentTypeId) {
      const mSpec = COMPONENT_CATALOG[wiringNext.missingComponentTypeId];
      return `Before wiring, place **${mSpec?.shortName ?? wiringNext.missingComponentTypeId}** from the Components Inventory on the left onto the workbench.`;
    }
    return `Select the Wire tool in the top toolbar (pick ${wiringNext.wireLabel} if you like). Click the glowing **${wiringNext.fromTerminalLabel}** pin on **${wiringNext.fromLabel}**, then click the **${wiringNext.toTerminalLabel}** pin on **${wiringNext.toLabel}**. Why: ${wiringNext.purpose}`;
  }

  // 3. Code step -> explain Code Editor + Run button clearly
  if (step.checkType === 'code_ran' || step.checkType === 'pwm_active' || step.checkType === 'adc_read') {
    return `${step.nexoLine || step.instruction} Open the Code tab on the right panel, review the highlighted program, and press Compile & Run to test it against your 3D circuit.`;
  }

  // 4. Simulation step -> point straight at Run Simulation
  if (step.checkType === 'simulation_running' || step.checkType === 'led_lit') {
    const hasParts = components.length > 0;
    return hasParts
      ? `${step.nexoLine || step.instruction} Press the Run Simulation button in the toolbar to energize your circuit and watch current pulses and outputs respond live.`
      : step.instruction;
  }

  return step.nexoLine || step.instruction;
}
