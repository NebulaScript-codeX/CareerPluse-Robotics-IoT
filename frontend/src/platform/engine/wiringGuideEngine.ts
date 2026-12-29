import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { buildNetlist, terminalKey } from './circuitSolver';
import type { ComponentTypeId, PlacedComponent, WireConnection } from '../types/platform';

/**
 * Global Guided Wiring Engine — Domain-Accurate Connection Plans Across All Labs
 *
 * Provides:
 *  - Consistent electrical wire color standards (AC Mains vs DC Low-Voltage vs Signal/Data)
 *  - Step-by-step wiring plans tailored to every lab domain (Smart Home AC, Electronics,
 *    MCU, Sensors, Motors, Robotics, IoT Cloud, Industrial IIoT, Security, AMR)
 *  - Automatic matching against live placed components & wires
 *  - Clear, engineering-grade error explanations when a student connects wrong terminals
 */

export type WiringDomain = 'ac_mains' | 'dc_lv' | 'mixed' | 'data';

export interface DomainWireColor {
  name: string;
  role: string;
  value: string;
  stripe?: string;
}

export const AC_WIRE_COLOR_PRESETS: DomainWireColor[] = [
  { name: 'Live (Brown)', role: 'live', value: '#7C431C' },
  { name: 'Neutral (Blue)', role: 'neutral', value: '#1D4ED8' },
  { name: 'Earth (G/Y)', role: 'earth', value: '#4D7C0F', stripe: '#FACC15' },
  { name: 'Signal (Amber)', role: 'signal', value: '#D97706' },
  { name: 'UART/Data (Teal)', role: 'data', value: '#0F766E' },
];

export const DC_WIRE_COLOR_PRESETS: DomainWireColor[] = [
  { name: '+V Power (Red)', role: 'power', value: '#C0392B' },
  { name: 'GND (Black)', role: 'ground', value: '#1E1E1E' },
  { name: 'Signal (Amber)', role: 'signal', value: '#C7A42E' },
  { name: 'Data/I2C (Blue)', role: 'data', value: '#2563EB' },
  { name: 'PWM/Control (Violet)', role: 'pwm', value: '#7C3AED' },
  { name: 'Enable/Aux (Green)', role: 'aux', value: '#15803D' },
];

export interface GuidedWireSpec {
  id: string;
  fromTypeId: ComponentTypeId;
  fromTerminalId: string;
  toTypeId: ComponentTypeId;
  toTerminalId: string;
  wireLabel: string;
  wireColor: string;
  domain: 'ac_live' | 'ac_neutral' | 'ac_earth' | 'dc_power' | 'dc_ground' | 'signal' | 'data';
  purpose: string;
  stepHint: string;
  /** Alternative valid destination types if the lab accepts interchangeable loads/nodes */
  altToTypeIds?: { typeId: ComponentTypeId; terminalId: string }[];
}

export interface EvaluatedWireSpec extends GuidedWireSpec {
  connected: boolean;
  fromInstanceId: string | null;
  toInstanceId: string | null;
  fromLabel: string;
  toLabel: string;
  fromTerminalLabel: string;
  toTerminalLabel: string;
  missingComponentTypeId: ComponentTypeId | null;
  matchedWireId: string | null;
}

export interface LabWiringPlan {
  labId: string;
  domain: WiringDomain;
  domainLabel: string;
  title: string;
  summary: string;
  colorPresets: DomainWireColor[];
  connections: GuidedWireSpec[];
}

const AC_TYPES = new Set<ComponentTypeId>([
  'energy_meter_pzem',
  'smart_plug',
  'smart_bulb',
  'smart_ceiling_fan',
  'smart_ac_unit',
]);

export function detectWiringDomain(
  labId: string | undefined,
  components: PlacedComponent[]
): WiringDomain {
  if (labId === 'm10-lab-03' || labId === 'm10-project') return 'mixed';
  const hasAc = components.some((c) => AC_TYPES.has(c.typeId));
  const hasMcu = components.some((c) =>
    ['arduino_uno', 'esp32_devkit', 'arduino_nano', 'nodemcu_esp8266', 'rpi_pico'].includes(c.typeId)
  );
  if (hasAc && hasMcu) return 'mixed';
  if (hasAc) return 'ac_mains';
  if (labId && /^m(7|8|9|12)-/.test(labId)) return 'data';
  return 'dc_lv';
}

export function getWireColorPresetsForDomain(domain: WiringDomain): DomainWireColor[] {
  if (domain === 'ac_mains') return AC_WIRE_COLOR_PRESETS;
  if (domain === 'mixed') return [...AC_WIRE_COLOR_PRESETS.slice(0, 3), ...DC_WIRE_COLOR_PRESETS.slice(0, 3)];
  return DC_WIRE_COLOR_PRESETS;
}

/** Explicit engineering wiring plans across labs — never reuses generic instructions */
const EXPLICIT_PLANS: Record<string, Omit<LabWiringPlan, 'colorPresets'>> = {
  'm10-lab-03': {
    labId: 'm10-lab-03',
    domain: 'mixed',
    domainLabel: '230 V AC Metering + 3.3 V Logic',
    title: 'PZEM-004T Energy Metering Circuit',
    summary: 'Route AC Live (Brown) and Neutral (Blue) from the PZEM Meter output through the Smart Plug to power and measure your appliance.',
    connections: [
      {
        id: 'm10l3-w1',
        fromTypeId: 'energy_meter_pzem',
        fromTerminalId: 'l_out',
        toTypeId: 'smart_plug',
        toTerminalId: 'l_in',
        wireLabel: 'Live (Brown)',
        wireColor: '#7C431C',
        domain: 'ac_live',
        purpose: 'Carries metered 230 V AC Live phase from the PZEM internal shunt output to the Smart Plug input.',
        stepHint: 'Select L OUT on the PZEM Meter, then connect it to L IN on the Smart Plug using a Brown wire.',
      },
      {
        id: 'm10l3-w2',
        fromTypeId: 'energy_meter_pzem',
        fromTerminalId: 'n_out',
        toTypeId: 'smart_plug',
        toTerminalId: 'n_in',
        wireLabel: 'Neutral (Blue)',
        wireColor: '#1D4ED8',
        domain: 'ac_neutral',
        purpose: 'Provides the Neutral return path through the meter so voltage and current can be measured safely.',
        stepHint: 'Select N OUT on the PZEM Meter, then connect it to N IN on the Smart Plug using a Blue wire.',
      },
      {
        id: 'm10l3-w3',
        fromTypeId: 'smart_plug',
        fromTerminalId: 'load_l',
        toTypeId: 'smart_bulb',
        toTerminalId: 'l_in',
        altToTypeIds: [
          { typeId: 'smart_ac_unit', terminalId: 'live' },
          { typeId: 'smart_ceiling_fan', terminalId: 'pwr' },
        ],
        wireLabel: 'Load Live (Brown)',
        wireColor: '#7C431C',
        domain: 'ac_live',
        purpose: 'Feeds switched AC Live from the Smart Plug relay directly to the monitored appliance.',
        stepHint: 'Connect LOAD L on the Smart Plug to L (Live) on your Smart Bulb, Smart AC Unit, or Smart Fan.',
      },
      {
        id: 'm10l3-w4',
        fromTypeId: 'smart_plug',
        fromTerminalId: 'load_n',
        toTypeId: 'smart_bulb',
        toTerminalId: 'gnd',
        altToTypeIds: [
          { typeId: 'smart_ac_unit', terminalId: 'neutral' },
          { typeId: 'smart_ceiling_fan', terminalId: 'neutral' },
        ],
        wireLabel: 'Load Neutral (Blue)',
        wireColor: '#1D4ED8',
        domain: 'ac_neutral',
        purpose: 'Completes the AC loop from the appliance back through the Smart Plug to the PZEM meter.',
        stepHint: 'Connect LOAD N on the Smart Plug to N (Neutral) on your monitored appliance to close the circuit.',
      },
    ],
  },
  'm1-lab-01': {
    labId: 'm1-lab-01',
    domain: 'dc_lv',
    domainLabel: '5 V DC Low-Voltage Circuit',
    title: 'Series Resistor & LED Circuit',
    summary: 'Complete the safe current-limited DC loop from +5V through a series resistor and LED anode to GND.',
    connections: [
      {
        id: 'm1l1-w1',
        fromTypeId: 'supply_5v',
        fromTerminalId: 'pos',
        toTypeId: 'resistor_220',
        toTerminalId: 'a',
        altToTypeIds: [
          { typeId: 'resistor_330', terminalId: 'a' },
          { typeId: 'resistor_1k', terminalId: 'a' },
        ],
        wireLabel: '+5V Power (Red)',
        wireColor: '#C0392B',
        domain: 'dc_power',
        purpose: 'Delivers regulated 5V DC into the current-limiting resistor to protect the LED.',
        stepHint: 'Connect +5V on the power supply to one leg of the resistor.',
      },
      {
        id: 'm1l1-w2',
        fromTypeId: 'resistor_220',
        fromTerminalId: 'b',
        toTypeId: 'led_red',
        toTerminalId: 'anode',
        altToTypeIds: [
          { typeId: 'led_green', terminalId: 'anode' },
          { typeId: 'led_yellow', terminalId: 'anode' },
        ],
        wireLabel: 'Signal (Amber)',
        wireColor: '#C7A42E',
        domain: 'signal',
        purpose: 'Feeds current-limited positive voltage directly to the LED anode (+).',
        stepHint: 'Connect the other resistor leg to the LED Anode (+) terminal.',
      },
      {
        id: 'm1l1-w3',
        fromTypeId: 'led_red',
        fromTerminalId: 'cathode',
        toTypeId: 'supply_5v',
        toTerminalId: 'neg',
        altToTypeIds: [{ typeId: 'ground_node', terminalId: 'gnd' }],
        wireLabel: 'GND (Black)',
        wireColor: '#1E1E1E',
        domain: 'dc_ground',
        purpose: 'Returns current from the LED cathode (−) back to ground, closing the DC loop.',
        stepHint: 'Connect the LED Cathode (−) terminal back to GND / − on the supply.',
      },
    ],
  },
  'm2-lab-01': {
    labId: 'm2-lab-01',
    domain: 'dc_lv',
    domainLabel: '5 V DC Microcontroller I/O',
    title: 'Arduino Digital Output LED',
    summary: 'Drive a current-limited LED from Arduino digital output pin D9 (or D13) back to GND.',
    connections: [
      {
        id: 'm2l1-w1',
        fromTypeId: 'arduino_uno',
        fromTerminalId: 'D9',
        toTypeId: 'resistor_220',
        toTerminalId: 'a',
        altToTypeIds: [{ typeId: 'resistor_330', terminalId: 'a' }],
        wireLabel: 'GPIO Signal (Amber)',
        wireColor: '#C7A42E',
        domain: 'signal',
        purpose: 'Routes the MCU digital output pulse (0V/5V) into the current-limiting resistor.',
        stepHint: 'Connect D9 on Arduino UNO to the resistor input terminal.',
      },
      {
        id: 'm2l1-w2',
        fromTypeId: 'resistor_220',
        fromTerminalId: 'b',
        toTypeId: 'led_red',
        toTerminalId: 'anode',
        wireLabel: 'Current-Limited (Red)',
        wireColor: '#C0392B',
        domain: 'dc_power',
        purpose: 'Supplies safe forward current (~10–14 mA) to the LED anode.',
        stepHint: 'Connect the resistor output to the LED Anode (+).',
      },
      {
        id: 'm2l1-w3',
        fromTypeId: 'led_red',
        fromTerminalId: 'cathode',
        toTypeId: 'arduino_uno',
        toTerminalId: 'GND',
        wireLabel: 'GND Return (Black)',
        wireColor: '#1E1E1E',
        domain: 'dc_ground',
        purpose: 'Provides the common ground reference for the Arduino digital output circuit.',
        stepHint: 'Connect LED Cathode (−) back to GND on the Arduino UNO.',
      },
    ],
  },
  'm1-lab-02': {
    labId: 'm1-lab-02',
    domain: 'dc_lv',
    domainLabel: '5 V DC Resistance Network',
    title: 'Series & Parallel Resistor Network',
    summary: 'Wire two resistors between +5V and GND, run the simulation, and measure with the Digital Multimeter.',
    connections: [
      {
        id: 'm1l2-w1',
        fromTypeId: 'supply_5v',
        fromTerminalId: 'pos',
        toTypeId: 'resistor_220',
        toTerminalId: 'a',
        altToTypeIds: [{ typeId: 'resistor_330', terminalId: 'a' }, { typeId: 'resistor_1k', terminalId: 'a' }],
        wireLabel: '+5V Power (Red)',
        wireColor: '#C0392B',
        domain: 'dc_power',
        purpose: 'Feeds regulated +5 V DC into the first resistor network input.',
        stepHint: 'Connect +5V on the power supply to terminal A on the 220 Ω resistor.',
      },
      {
        id: 'm1l2-w2',
        fromTypeId: 'resistor_220',
        fromTerminalId: 'b',
        toTypeId: 'resistor_330',
        toTerminalId: 'a',
        wireLabel: 'Node Link (Amber)',
        wireColor: '#C7A42E',
        domain: 'signal',
        purpose: 'Links the two resistors together to form a measurable series resistance node.',
        stepHint: 'Connect terminal B on the 220 Ω resistor to terminal A on the 330 Ω resistor.',
      },
      {
        id: 'm1l2-w3',
        fromTypeId: 'resistor_330',
        fromTerminalId: 'b',
        toTypeId: 'supply_5v',
        toTerminalId: 'neg',
        wireLabel: 'GND Return (Black)',
        wireColor: '#1E1E1E',
        domain: 'dc_ground',
        purpose: 'Returns current to 0 V GND so the solver calculates total current and equivalent resistance.',
        stepHint: 'Connect terminal B on the 330 Ω resistor back to GND (−) on the supply.',
      },
    ],
  },
  'm1-lab-03': {
    labId: 'm1-lab-03',
    domain: 'dc_lv',
    domainLabel: '5 V DC Fault Diagnosis',
    title: 'Repair Open-Circuit LED Loop',
    summary: 'Locate the broken dashed jumper using continuity/voltage probes and restore the complete +5V → R → LED → GND loop.',
    connections: [
      {
        id: 'm1l3-w1',
        fromTypeId: 'supply_5v',
        fromTerminalId: 'pos',
        toTypeId: 'resistor_220',
        toTerminalId: 'a',
        wireLabel: '+5V Power (Red)',
        wireColor: '#C0392B',
        domain: 'dc_power',
        purpose: 'Feeds current-limited supply power into the protective resistor.',
        stepHint: 'Verify an intact wire connects +5V to resistor terminal A.',
      },
      {
        id: 'm1l3-w2',
        fromTypeId: 'resistor_220',
        fromTerminalId: 'b',
        toTypeId: 'led_red',
        toTerminalId: 'anode',
        wireLabel: 'Signal (Amber)',
        wireColor: '#C7A42E',
        domain: 'signal',
        purpose: 'Carries limited current into the LED anode (+).',
        stepHint: 'Repair or connect resistor terminal B to LED Anode (+).',
      },
      {
        id: 'm1l3-w3',
        fromTypeId: 'led_red',
        fromTerminalId: 'cathode',
        toTypeId: 'supply_5v',
        toTerminalId: 'neg',
        wireLabel: 'GND Return (Black)',
        wireColor: '#1E1E1E',
        domain: 'dc_ground',
        purpose: 'Returns current from the LED cathode (−) back to GND.',
        stepHint: 'Verify an intact wire connects LED Cathode (−) to GND (−).',
      },
    ],
  },
  'm2-lab-02': {
    labId: 'm2-lab-02',
    domain: 'dc_lv',
    domainLabel: '5 V DC PWM Control',
    title: 'PWM Dimming Output Circuit',
    summary: 'Drive a yellow LED smoothly using Arduino PWM pin D9 through a series resistor to GND.',
    connections: [
      { id: 'm2l2-w1', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'resistor_220', toTerminalId: 'a', wireLabel: 'PWM D9 (Violet)', wireColor: '#7C3AED', domain: 'signal', purpose: 'Outputs the rapid PWM pulse train from D9.', stepHint: 'Connect D9 on Arduino UNO to resistor leg A.' },
      { id: 'm2l2-w2', fromTypeId: 'resistor_220', fromTerminalId: 'b', toTypeId: 'led_yellow', toTerminalId: 'anode', altToTypeIds: [{ typeId: 'led_red', terminalId: 'anode' }, { typeId: 'led_green', terminalId: 'anode' }], wireLabel: 'LED Feed (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Limits current into the LED anode (+).', stepHint: 'Connect resistor leg B to LED Anode (+).' },
      { id: 'm2l2-w3', fromTypeId: 'led_yellow', fromTerminalId: 'cathode', altToTypeIds: [{ typeId: 'arduino_uno', terminalId: 'GND2' }], toTypeId: 'arduino_uno', toTerminalId: 'GND', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Completes the return loop back to Arduino GND.', stepHint: 'Connect LED Cathode (−) to GND on Arduino UNO.' },
    ],
  },
  'm2-lab-03': {
    labId: 'm2-lab-03',
    domain: 'dc_lv',
    domainLabel: '5 V DC Analog ADC',
    title: 'Analog Sensor to A0 Interface',
    summary: 'Power the analog sensor from 5V/GND and connect its SIG output to Arduino analog input A0.',
    connections: [
      { id: 'm2l3-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'analog_sensor', toTerminalId: 'vcc', altToTypeIds: [{ typeId: 'potentiometer', terminalId: 'vcc' }], wireLabel: '+5V (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Powers the analog sensor element.', stepHint: 'Connect 5V on Arduino UNO to VCC on the analog sensor.' },
      { id: 'm2l3-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'analog_sensor', toTerminalId: 'gnd', altToTypeIds: [{ typeId: 'potentiometer', terminalId: 'gnd' }], wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Provides the 0 V measurement reference.', stepHint: 'Connect GND on Arduino UNO to GND on the analog sensor.' },
      { id: 'm2l3-w3', fromTypeId: 'analog_sensor', fromTerminalId: 'sig', toTypeId: 'arduino_uno', toTerminalId: 'A0', wireLabel: 'ADC Signal (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Feeds the variable sensor voltage into the A0 analog-to-digital converter.', stepHint: 'Connect SIG on the analog sensor to A0 on Arduino UNO.' },
    ],
  },
  'm3-lab-01': {
    labId: 'm3-lab-01',
    domain: 'dc_lv',
    domainLabel: '5 V DC Ultrasonic Sensor',
    title: 'HC-SR04 Distance Sensor Harness',
    summary: 'Connect 5V, GND, TRIG (D9), and ECHO/SIG (D10) between Arduino UNO and HC-SR04.',
    connections: [
      { id: 'm3l1-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'hc_sr04', toTerminalId: 'vcc', wireLabel: '+5V Power (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Supplies 5 V to drive the ultrasonic transducer.', stepHint: 'Connect 5V on Arduino UNO to VCC on HC-SR04.' },
      { id: 'm3l1-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'hc_sr04', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Common ground return for accurate pulse timing.', stepHint: 'Connect GND on Arduino UNO to GND on HC-SR04.' },
      { id: 'm3l1-w3', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'hc_sr04', toTerminalId: 'trig', wireLabel: 'TRIG (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Triggers each 10 µs ultrasonic ping.', stepHint: 'Connect D9 on Arduino UNO to TRIG on HC-SR04.' },
      { id: 'm3l1-w4', fromTypeId: 'hc_sr04', fromTerminalId: 'sig', toTypeId: 'arduino_uno', toTerminalId: 'D10', wireLabel: 'ECHO/SIG (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Returns the echo pulse width so code computes distance in cm.', stepHint: 'Connect SIG (Echo) on HC-SR04 to D10 on Arduino UNO.' },
    ],
  },
  'm3-lab-02': {
    labId: 'm3-lab-02',
    domain: 'dc_lv',
    domainLabel: '5 V DC Climate Sensor',
    title: 'DHT22 Temperature & Humidity Harness',
    summary: 'Wire VCC, GND, and SIG data pin from DHT22 to Arduino UNO.',
    connections: [
      { id: 'm3l2-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'dht22_sensor', toTerminalId: 'vcc', altToTypeIds: [{ typeId: 'dht11_sensor', terminalId: 'vcc' }], wireLabel: '+5V (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Supplies power to the digital climate sensor.', stepHint: 'Connect 5V on Arduino UNO to VCC on DHT22.' },
      { id: 'm3l2-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'dht22_sensor', toTerminalId: 'gnd', altToTypeIds: [{ typeId: 'dht11_sensor', terminalId: 'gnd' }], wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Shared 0 V ground return.', stepHint: 'Connect GND on Arduino UNO to GND on DHT22.' },
      { id: 'm3l2-w3', fromTypeId: 'dht22_sensor', fromTerminalId: 'sig', toTypeId: 'arduino_uno', toTerminalId: 'D2', wireLabel: 'DATA (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Streams digital temperature and humidity readings to pin D2.', stepHint: 'Connect SIG on DHT22 to D2 on Arduino UNO.' },
    ],
  },
  'm3-lab-03': {
    labId: 'm3-lab-03',
    domain: 'dc_lv',
    domainLabel: '5 V DC Motion Alert',
    title: 'PIR Sensor + LED Alert Circuit',
    summary: 'Power the PIR sensor, read its motion SIG on D2, and drive an alert LED via D9 and a 220 Ω resistor.',
    connections: [
      { id: 'm3l3-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'pir_sensor', toTerminalId: 'vcc', wireLabel: '+5V (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Energizes the PIR infrared motion detector.', stepHint: 'Connect 5V on Arduino UNO to VCC on the PIR sensor.' },
      { id: 'm3l3-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'pir_sensor', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Provides the sensor ground return.', stepHint: 'Connect GND on Arduino UNO to GND on the PIR sensor.' },
      { id: 'm3l3-w3', fromTypeId: 'pir_sensor', fromTerminalId: 'sig', toTypeId: 'arduino_uno', toTerminalId: 'D2', wireLabel: 'Motion SIG (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Alerts the Arduino whenever motion is detected.', stepHint: 'Connect SIG on the PIR sensor to D2 on Arduino UNO.' },
      { id: 'm3l3-w4', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'resistor_220', toTerminalId: 'a', wireLabel: 'Alert Out (Green)', wireColor: '#15803D', domain: 'signal', purpose: 'Drives the warning LED through a protective resistor.', stepHint: 'Connect D9 on Arduino UNO to resistor terminal A.' },
      { id: 'm3l3-w5', fromTypeId: 'resistor_220', fromTerminalId: 'b', toTypeId: 'led_red', toTerminalId: 'anode', wireLabel: 'LED+ (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Feeds safe limited current into the alert LED anode.', stepHint: 'Connect resistor terminal B to LED Anode (+).' },
      { id: 'm3l3-w6', fromTypeId: 'led_red', fromTerminalId: 'cathode', toTypeId: 'arduino_uno', toTerminalId: 'GND2', wireLabel: 'LED GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Returns alert LED current to GND.', stepHint: 'Connect LED Cathode (−) to GND2 on Arduino UNO.' },
    ],
  },
  'm4-lab-01': {
    labId: 'm4-lab-01',
    domain: 'dc_lv',
    domainLabel: 'Motor Control H-Bridge',
    title: 'L298N DC Motor Driver Harness',
    summary: 'Wire PWM/direction signals from Arduino UNO to L298N, share GND, and connect OUT1/OUT2 to the DC motor.',
    connections: [
      { id: 'm4l1-w1', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'l298n_driver', toTerminalId: 'gnd', wireLabel: 'Common GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Links MCU and driver ground references.', stepHint: 'Connect GND on Arduino UNO to GND on L298N.' },
      { id: 'm4l1-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'l298n_driver', toTerminalId: 'ena', wireLabel: 'PWM ENA (Violet)', wireColor: '#7C3AED', domain: 'signal', purpose: 'Controls DC motor speed via PWM.', stepHint: 'Connect D9 on Arduino UNO to ENA on L298N.' },
      { id: 'm4l1-w3', fromTypeId: 'arduino_uno', fromTerminalId: 'D7', toTypeId: 'l298n_driver', toTerminalId: 'in1', wireLabel: 'IN1 Dir (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Selects forward/reverse motor direction.', stepHint: 'Connect D7 on Arduino UNO to IN1 on L298N.' },
      { id: 'm4l1-w4', fromTypeId: 'l298n_driver', fromTerminalId: 'out1', toTypeId: 'dc_motor', toTerminalId: 'a', wireLabel: 'Motor A (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Delivers amplified drive current to motor terminal A.', stepHint: 'Connect OUT1 on L298N to terminal A on the DC Motor.' },
      { id: 'm4l1-w5', fromTypeId: 'l298n_driver', fromTerminalId: 'out2', toTypeId: 'dc_motor', toTerminalId: 'b', wireLabel: 'Motor B (Blue)', wireColor: '#2563EB', domain: 'dc_ground', purpose: 'Completes the reversible H-bridge path to motor terminal B.', stepHint: 'Connect OUT2 on L298N to terminal B on the DC Motor.' },
    ],
  },
  'm4-lab-02': {
    labId: 'm4-lab-02',
    domain: 'dc_lv',
    domainLabel: '5 V Servo Control',
    title: 'SG90 Servo 3-Wire Harness',
    summary: 'Connect 5V power, GND, and PWM signal D9 from Arduino UNO to the SG90 servo.',
    connections: [
      { id: 'm4l2-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'servo_sg90', toTerminalId: 'vcc', wireLabel: '+5V (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Powers the servo motor and internal gear controller.', stepHint: 'Connect 5V on Arduino UNO to VCC on SG90 Servo.' },
      { id: 'm4l2-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'servo_sg90', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Completes the servo power and signal ground reference.', stepHint: 'Connect GND on Arduino UNO to GND on SG90 Servo.' },
      { id: 'm4l2-w3', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'servo_sg90', toTerminalId: 'sig', wireLabel: 'Servo SIG (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Commands exact servo angle (0°–180°) with timed pulses.', stepHint: 'Connect D9 on Arduino UNO to SIG on SG90 Servo.' },
    ],
  },
  'm4-lab-03': {
    labId: 'm4-lab-03',
    domain: 'dc_lv',
    domainLabel: '4-Phase Stepper Control',
    title: '28BYJ-48 Stepper Sequence Harness',
    summary: 'Wire all four stepper coil control inputs (IN1–IN4) from the L298N driver to the 28BYJ-48 stepper.',
    connections: [
      { id: 'm4l3-w1', fromTypeId: 'l298n_driver', fromTerminalId: 'out1', toTypeId: 'stepper_28byj', toTerminalId: 'in1', wireLabel: 'Coil 1 (Red)', wireColor: '#C0392B', domain: 'signal', purpose: 'Drives stepper coil phase A.', stepHint: 'Connect OUT1 on L298N to IN1 on the Stepper Motor.' },
      { id: 'm4l3-w2', fromTypeId: 'l298n_driver', fromTerminalId: 'out2', toTypeId: 'stepper_28byj', toTerminalId: 'in2', wireLabel: 'Coil 2 (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Drives stepper coil phase B.', stepHint: 'Connect OUT2 on L298N to IN2 on the Stepper Motor.' },
      { id: 'm4l3-w3', fromTypeId: 'l298n_driver', fromTerminalId: 'out3', toTypeId: 'stepper_28byj', toTerminalId: 'in3', wireLabel: 'Coil 3 (Blue)', wireColor: '#2563EB', domain: 'signal', purpose: 'Drives stepper coil phase C.', stepHint: 'Connect OUT3 on L298N to IN3 on the Stepper Motor.' },
      { id: 'm4l3-w4', fromTypeId: 'l298n_driver', fromTerminalId: 'out4', toTypeId: 'stepper_28byj', toTerminalId: 'in4', wireLabel: 'Coil 4 (Green)', wireColor: '#15803D', domain: 'signal', purpose: 'Drives stepper coil phase D to complete the step sequence.', stepHint: 'Connect OUT4 on L298N to IN4 on the Stepper Motor.' },
    ],
  },
  'm6-lab-01': {
    labId: 'm6-lab-01',
    domain: 'dc_lv',
    domainLabel: 'Sensor Input Programming',
    title: 'HC-SR04 Perception Harness',
    summary: 'Wire VCC, GND, and TRIG/ECHO from Arduino UNO to the HC-SR04 ultrasonic sensor.',
    connections: [
      { id: 'm6l1-w1', fromTypeId: 'arduino_uno', fromTerminalId: '5V', toTypeId: 'hc_sr04', toTerminalId: 'vcc', wireLabel: '+5V (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Powers the ultrasonic range sensor.', stepHint: 'Connect 5V on Arduino UNO to VCC on HC-SR04.' },
      { id: 'm6l1-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'hc_sr04', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Provides ground return.', stepHint: 'Connect GND on Arduino UNO to GND on HC-SR04.' },
      { id: 'm6l1-w3', fromTypeId: 'hc_sr04', fromTerminalId: 'sig', toTypeId: 'arduino_uno', toTerminalId: 'D10', wireLabel: 'ECHO/SIG (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Sends measured distance pulse width back to D10.', stepHint: 'Connect SIG on HC-SR04 to D10 on Arduino UNO.' },
    ],
  },
  'm6-lab-02': {
    labId: 'm6-lab-02',
    domain: 'dc_lv',
    domainLabel: 'Autonomous Drive Loop',
    title: 'Robot Base + L298N Harness',
    summary: 'Connect Arduino GND/PWM to L298N and drive the mobile robot base left/right motors.',
    connections: [
      { id: 'm6l2-w1', fromTypeId: 'arduino_uno', fromTerminalId: 'GND', toTypeId: 'l298n_driver', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Shared ground reference.', stepHint: 'Connect GND on Arduino UNO to GND on L298N.' },
      { id: 'm6l2-w2', fromTypeId: 'arduino_uno', fromTerminalId: 'D9', toTypeId: 'l298n_driver', toTerminalId: 'ena', wireLabel: 'ENA PWM (Violet)', wireColor: '#7C3AED', domain: 'signal', purpose: 'Sets forward drive speed.', stepHint: 'Connect D9 on Arduino UNO to ENA on L298N.' },
      { id: 'm6l2-w3', fromTypeId: 'l298n_driver', fromTerminalId: 'out1', toTypeId: 'mobile_robot_base', toTerminalId: 'm_left_p', wireLabel: 'Left+ (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Drives left wheel motor positive.', stepHint: 'Connect OUT1 on L298N to Left+ on Mobile Robot Base.' },
      { id: 'm6l2-w4', fromTypeId: 'l298n_driver', fromTerminalId: 'out2', toTypeId: 'mobile_robot_base', toTerminalId: 'm_left_n', wireLabel: 'Left− (Blue)', wireColor: '#2563EB', domain: 'dc_ground', purpose: 'Completes left motor drive path.', stepHint: 'Connect OUT2 on L298N to Left− on Mobile Robot Base.' },
    ],
  },
  'm6-lab-03': {
    labId: 'm6-lab-03',
    domain: 'dc_lv',
    domainLabel: 'Firmware Debug Indicator',
    title: 'Debug Status LED Harness',
    summary: 'Wire a green status LED from Arduino pin D13 through a 220 Ω resistor to GND.',
    connections: [
      { id: 'm6l3-w1', fromTypeId: 'arduino_uno', fromTerminalId: 'D13', toTypeId: 'resistor_220', toTerminalId: 'a', wireLabel: 'D13 Signal (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Carries status heartbeat from pin D13.', stepHint: 'Connect D13 on Arduino UNO to resistor leg A.' },
      { id: 'm6l3-w2', fromTypeId: 'resistor_220', fromTerminalId: 'b', toTypeId: 'led_green', toTerminalId: 'anode', wireLabel: 'LED+ (Green)', wireColor: '#15803D', domain: 'dc_power', purpose: 'Limits current into status LED.', stepHint: 'Connect resistor leg B to LED Anode (+).' },
      { id: 'm6l3-w3', fromTypeId: 'led_green', fromTerminalId: 'cathode', toTypeId: 'arduino_uno', toTerminalId: 'GND', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Completes status LED return path.', stepHint: 'Connect LED Cathode (−) to GND on Arduino UNO.' },
    ],
  },
  'm10-lab-01': {
    labId: 'm10-lab-01',
    domain: 'mixed',
    domainLabel: 'Smart Home Lighting Control',
    title: 'PIR + Ambient Lux Lighting Link',
    summary: 'Connect motion sensing and ambient lux sensing to your Smart Bulb lighting control circuit.',
    connections: [
      {
        id: 'm10l1-w1',
        fromTypeId: 'pir_sensor',
        fromTerminalId: 'sig',
        toTypeId: 'smart_bulb',
        toTerminalId: 'l_in',
        wireLabel: 'Control Trigger (Amber)',
        wireColor: '#D97706',
        domain: 'signal',
        purpose: 'Sends occupancy trigger signal to energize the Smart Bulb when motion is detected.',
        stepHint: 'Connect the PIR SIG pin to L (Live/CTRL) on the Smart Bulb.',
      },
      {
        id: 'm10l1-w2',
        fromTypeId: 'pir_sensor',
        fromTerminalId: 'gnd',
        toTypeId: 'smart_bulb',
        toTerminalId: 'gnd',
        wireLabel: 'Neutral / GND (Blue)',
        wireColor: '#1D4ED8',
        domain: 'ac_neutral',
        purpose: 'Shares a clean reference return between sensor and lighting controller.',
        stepHint: 'Connect GND on the PIR sensor to N (Neutral) on the Smart Bulb.',
      },
    ],
  },
  'm10-lab-02': {
    labId: 'm10-lab-02',
    domain: 'mixed',
    domainLabel: 'Smart Home Access & Climate',
    title: 'Appliance Automation Bus',
    summary: 'Link the access control lock/RFID node to the smart climate appliances.',
    connections: [
      {
        id: 'm10l2-w1',
        fromTypeId: 'smart_door_lock',
        fromTerminalId: 'unl',
        toTypeId: 'smart_ac_unit',
        toTerminalId: 'cmd',
        altToTypeIds: [{ typeId: 'smart_ceiling_fan', terminalId: 'spd' }],
        wireLabel: 'Welcome Rule (Amber)',
        wireColor: '#D97706',
        domain: 'signal',
        purpose: 'Carries entry unlock events to trigger the climate welcome automation rule.',
        stepHint: 'Connect UNLK on the Smart Door Lock to CMD on the Smart AC Unit.',
      },
      {
        id: 'm10l2-w2',
        fromTypeId: 'smart_door_lock',
        fromTerminalId: 'gnd',
        toTypeId: 'smart_ceiling_fan',
        toTerminalId: 'neutral',
        wireLabel: 'Common Ref (Blue)',
        wireColor: '#1D4ED8',
        domain: 'ac_neutral',
        purpose: 'Ties the automation reference between access lock and circulation fan.',
        stepHint: 'Connect GND on the Smart Door Lock to N (Neutral) on the Smart Ceiling Fan.',
      },
    ],
  },
  'm13-lab-03': {
    labId: 'm13-lab-03',
    domain: 'dc_lv',
    domainLabel: 'Autonomous Warehouse AMR Bus',
    title: 'AMR Navigation & Dock Harness',
    summary: 'Connect the charging dock to the AMR robot command and odometry terminals.',
    connections: [
      {
        id: 'm13l3-w1',
        fromTypeId: 'charging_dock',
        fromTerminalId: 'pwr',
        toTypeId: 'differential_robot_bot',
        toTerminalId: 'cmd',
        wireLabel: 'Dock Signal (Red)',
        wireColor: '#C0392B',
        domain: 'dc_power',
        purpose: 'Links the autonomous charging dock handshake to the AMR command interface.',
        stepHint: 'Connect PWR on the Charging Dock to CMD on the Differential Robot.',
      },
      {
        id: 'm13l3-w2',
        fromTypeId: 'charging_dock',
        fromTerminalId: 'gnd',
        toTypeId: 'differential_robot_bot',
        toTerminalId: 'odom',
        wireLabel: 'Dock Ref (Blue)',
        wireColor: '#2563EB',
        domain: 'data',
        purpose: 'Shares docking reference feedback with the AMR odometry interface.',
        stepHint: 'Connect GND on the Charging Dock to ODOM on the Differential Robot.',
      },
    ],
  },
  'm14-lab-01': {
    labId: 'm14-lab-01', domain: 'dc_lv', domainLabel: 'ROS 2 DDS Bus', title: 'DDS Switch & LiDAR Harness',
    summary: 'Route PointCloud2 scan packets from 3D LiDAR through the DDS switch into the ROS 2 compute unit.',
    connections: [
      { id: 'm14l1-w1', fromTypeId: 'ros2_compute_unit', fromTerminalId: 'dds', toTypeId: 'dds_broker_switch', toTerminalId: 'p1', wireLabel: 'DDS Trunk (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Multicast discovery & topic trunk.', stepHint: 'Connect DDS on ROS 2 Host to P1 on DDS Switch.' },
      { id: 'm14l1-w2', fromTypeId: 'dds_broker_switch', fromTerminalId: 'p2', toTypeId: 'ros2_lidar_3d', toTerminalId: 'eth', wireLabel: 'Scan Feed (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Streams 3D PointCloud2 packets.', stepHint: 'Connect P2 on DDS Switch to SCAN on 3D LiDAR.' },
    ],
  },
  'm14-lab-02': {
    labId: 'm14-lab-02', domain: 'dc_lv', domainLabel: 'URDF & TF2 Bus', title: 'URDF JointState & /clock Harness',
    summary: 'Link the TF2 anchor and URDF 6-DOF arm into the ROS 2 compute node.',
    connections: [
      { id: 'm14l2-w1', fromTypeId: 'ros2_compute_unit', fromTerminalId: 'tf', toTypeId: 'gazebo_sim_beacon', toTerminalId: 'tf', wireLabel: 'TF2 Ref (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Broadcasts static world frame.', stepHint: 'Connect TF2 on ROS 2 Host to TF on TF Anchor.' },
      { id: 'm14l2-w2', fromTypeId: 'ros2_compute_unit', fromTerminalId: 'dds', toTypeId: 'ros2_urdf_arm', toTerminalId: 'jnt', wireLabel: 'JointState (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Streams revolute joint angles.', stepHint: 'Connect DDS on ROS 2 Host to JNT on URDF Arm.' },
    ],
  },
  'm14-lab-03': {
    labId: 'm14-lab-03', domain: 'dc_lv', domainLabel: 'Nav2 Sensor Deck', title: 'Nav2 Base, IMU & LiDAR Links',
    summary: 'Connect IMU heading and LiDAR scans into the Nav2 differential mobile base.',
    connections: [
      { id: 'm14l3-w1', fromTypeId: 'ros2_mobile_base', fromTerminalId: 'odom', toTypeId: 'imu_9dof_sensor', toTerminalId: 'bus', wireLabel: 'IMU Bus (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Fuses quaternion heading with wheel odom.', stepHint: 'Connect ODOM on Nav2 Base to IMU on 9-DOF IMU.' },
      { id: 'm14l3-w2', fromTypeId: 'ros2_mobile_base', fromTerminalId: 'cmd', toTypeId: 'ros2_lidar_3d', toTerminalId: 'eth', wireLabel: 'LiDAR Scan (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Feeds obstacle costmap updates.', stepHint: 'Connect CMD on Nav2 Base to SCAN on 3D LiDAR.' },
    ],
  },
  'm15-lab-01': {
    labId: 'm15-lab-01', domain: 'dc_lv', domainLabel: 'Vision Station', title: 'Depth Camera & Ring Light Power',
    summary: 'Tie ground and 5V/12V rails cleanly across the optical vision rig.',
    connections: [
      { id: 'm15l1-w1', fromTypeId: 'stereo_depth_camera', fromTerminalId: 'gnd', toTypeId: 'vision_ring_light', toTerminalId: 'gnd', wireLabel: 'GND Ref (Black)', wireColor: '#222222', domain: 'dc_ground', purpose: 'Common optical reference.', stepHint: 'Connect GND on Depth Cam to GND on Ring Light.' },
      { id: 'm15l1-w2', fromTypeId: 'stereo_depth_camera', fromTerminalId: 'vcc', toTypeId: 'vision_ring_light', toTerminalId: 'vcc', wireLabel: 'Light Pwr (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Powers daylight ring LEDs.', stepHint: 'Connect 5V on Depth Cam to 12V on Ring Light.' },
    ],
  },
  'm15-lab-02': {
    labId: 'm15-lab-02', domain: 'dc_lv', domainLabel: 'Edge AI Sorting', title: 'Camera → NPU → Sorting Bin',
    summary: 'Wire smart camera input and drop-bin confirmation to the Edge AI Jetson.',
    connections: [
      { id: 'm15l2-w1', fromTypeId: 'smart_camera_sensor', fromTerminalId: 'res', toTypeId: 'edge_ai_jetson', toTerminalId: 'cam', wireLabel: 'CSI Stream (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Sends frame detections to NPU.', stepHint: 'Connect DET on Smart Cam to CSI on Edge NPU.' },
      { id: 'm15l2-w2', fromTypeId: 'edge_ai_jetson', fromTerminalId: 'out', toTypeId: 'ai_sorting_bin', toTerminalId: 'sig', wireLabel: 'Sort Cmd (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Triggers bin routing gate.', stepHint: 'Connect ACT on Edge NPU to GATE on Sorting Bin.' },
    ],
  },
  'm15-lab-03': {
    labId: 'm15-lab-03', domain: 'dc_lv', domainLabel: 'Closed-Loop Sorting', title: 'Depth Camera & NPU Sorting Loop',
    summary: 'Connect RGB-D camera stream and bin count feedback to the Edge AI unit.',
    connections: [
      { id: 'm15l3-w1', fromTypeId: 'stereo_depth_camera', fromTerminalId: 'csi', toTypeId: 'edge_ai_jetson', toTerminalId: 'cam', wireLabel: 'RGB-D (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Feeds depth & color tensors.', stepHint: 'Connect USB3 on Depth Cam to CSI on Edge NPU.' },
      { id: 'm15l3-w2', fromTypeId: 'edge_ai_jetson', fromTerminalId: 'out', toTypeId: 'ai_sorting_bin', toTerminalId: 'sig', wireLabel: 'Gate Out (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Signals drop gate count.', stepHint: 'Connect ACT on Edge NPU to GATE on Bin A.' },
    ],
  },
  'm16-lab-01': {
    labId: 'm16-lab-01', domain: 'dc_lv', domainLabel: '24V Industrial Cell', title: 'RC Cabinet, Arm & EOAT Harness',
    summary: 'Wire motion controller umbilical and pneumatic suction EOAT signal.',
    connections: [
      { id: 'm16l1-w1', fromTypeId: 'robot_controller_cab', fromTerminalId: 'arm', toTypeId: 'industrial_arm_6axis', toTerminalId: 'ctl', wireLabel: 'Arm Bus (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Real-time 6-axis motion bus.', stepHint: 'Connect ARM on RC Cabinet to CTL on 6-Axis Arm.' },
      { id: 'm16l1-w2', fromTypeId: 'industrial_arm_6axis', fromTerminalId: 'eoat', toTypeId: 'vacuum_gripper_tool', toTerminalId: 'sol', wireLabel: 'EOAT Trigger (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Actuates vacuum solenoid.', stepHint: 'Connect EOAT on Arm to SOL on Vacuum Gripper.' },
    ],
  },
  'm16-lab-02': {
    labId: 'm16-lab-02', domain: 'dc_lv', domainLabel: 'Palletizing Cell', title: 'Arm, Controller & Pallet Fixture',
    summary: 'Verify servo control link and pallet presence handshake.',
    connections: [
      { id: 'm16l2-w1', fromTypeId: 'robot_controller_cab', fromTerminalId: 'arm', toTypeId: 'industrial_arm_6axis', toTerminalId: 'ctl', wireLabel: 'Motion Bus (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Drives pick/place waypoints.', stepHint: 'Connect ARM on RC Cabinet to CTL on 6-Axis Arm.' },
      { id: 'm16l2-w2', fromTypeId: 'pallet_workcell_table', fromTerminalId: 'occ', toTypeId: 'robot_controller_cab', toTerminalId: 'saf', wireLabel: 'Pallet Ready (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Confirms fixture presence.', stepHint: 'Connect PRES on Pallet Table to SAFE on RC Cabinet.' },
    ],
  },
  'm16-lab-03': {
    labId: 'm16-lab-03', domain: 'dc_lv', domainLabel: 'Safety Interlock Loop', title: 'Dual-Channel NC E-Stop & Curtain',
    summary: 'Wire E-Stop and OSSD light curtain into the RC Cabinet safety loop.',
    connections: [
      { id: 'm16l3-w1', fromTypeId: 'estop_pedestal', fromTerminalId: 'nc1', toTypeId: 'robot_controller_cab', toTerminalId: 'saf', wireLabel: 'NC Loop (Red)', wireColor: '#C0392B', domain: 'dc_power', purpose: 'Fail-safe Category-0 stop.', stepHint: 'Connect NC1 on E-Stop Box to SAFE on RC Cabinet.' },
      { id: 'm16l3-w2', fromTypeId: 'safety_light_curtain', fromTerminalId: 'ossd', toTypeId: 'estop_pedestal', toTerminalId: 'nc2', wireLabel: 'OSSD Chain (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Chains optical curtain stop.', stepHint: 'Connect OSSD on Light Curtain to NC2 on E-Stop Box.' },
    ],
  },
  'm17-lab-01': {
    labId: 'm17-lab-01', domain: 'dc_lv', domainLabel: 'Digital Twin Telemetry', title: 'Turbine → Gateway → Mirror Bus',
    summary: 'Stream live RPM and temperature tags to the state mirror console.',
    connections: [
      { id: 'm17l1-w1', fromTypeId: 'dt_turbine_asset', fromTerminalId: 'vib', toTypeId: 'dt_sync_gateway', toTerminalId: 'phy', wireLabel: 'OPC-UA In (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Physical sensor ingestion.', stepHint: 'Connect VIB on Turbine to PHY on DT Gateway.' },
      { id: 'm17l1-w2', fromTypeId: 'dt_sync_gateway', fromTerminalId: 'twin', toTypeId: 'dt_telemetry_mirror', toTerminalId: 'in', wireLabel: 'Mirror Sync (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Updates live 3D KPIs.', stepHint: 'Connect TWIN on DT Gateway to SYNC on Twin Console.' },
    ],
  },
  'm17-lab-02': {
    labId: 'm17-lab-02', domain: 'dc_lv', domainLabel: 'Twin Diagnostics', title: 'Thermal & Current Health Feeds',
    summary: 'Combine thermal IR hotspots and phase current into asset diagnostics.',
    connections: [
      { id: 'm17l2-w1', fromTypeId: 'dt_turbine_asset', fromTerminalId: 'tmp', toTypeId: 'dt_thermal_camera', toTerminalId: 'ir', wireLabel: 'Thermal Ref (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Calibrates hotspot offset.', stepHint: 'Connect TMP on Turbine to THERM on Thermal Cam.' },
      { id: 'm17l2-w2', fromTypeId: 'dt_current_clamp', fromTerminalId: 'sig', toTypeId: 'dt_turbine_asset', toTerminalId: 'vib', wireLabel: 'Amp Tap (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Correlates load current.', stepHint: 'Connect AMP on CT Clamp to VIB on Turbine.' },
    ],
  },
  'm17-lab-03': {
    labId: 'm17-lab-03', domain: 'dc_lv', domainLabel: 'Twin Optimization', title: 'CNC Spindle Optimizer Loop',
    summary: 'Link spindle diagnostic tags through the gateway to the mirror console.',
    connections: [
      { id: 'm17l3-w1', fromTypeId: 'dt_cnc_spindle', fromTerminalId: 'tel', toTypeId: 'dt_sync_gateway', toTerminalId: 'phy', wireLabel: 'Spindle Feed (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Streams load & wear data.', stepHint: 'Connect TEL on CNC Spindle to PHY on DT Gateway.' },
      { id: 'm17l3-w2', fromTypeId: 'dt_sync_gateway', fromTerminalId: 'twin', toTypeId: 'dt_telemetry_mirror', toTerminalId: 'in', wireLabel: 'KPI Out (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Displays optimal speed.', stepHint: 'Connect TWIN on DT Gateway to SYNC on Twin Console.' },
    ],
  },
  'm18-lab-01': {
    labId: 'm18-lab-01', domain: 'dc_lv', domainLabel: 'Swarm Mesh', title: 'Leader-to-Follower Mesh Links',
    summary: 'Connect formation offset beacons across leader and follower units.',
    connections: [
      { id: 'm18l1-w1', fromTypeId: 'swarm_leader_bot', fromTerminalId: 'mesh', toTypeId: 'swarm_follower_bot', toTerminalId: 'mesh', wireLabel: 'Mesh Link (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Broadcasts wedge formation offsets.', stepHint: 'Connect MESH on Swarm Lead to MESH on Follower.' },
      { id: 'm18l1-w2', fromTypeId: 'swarm_leader_bot', fromTerminalId: 'pwr', toTypeId: 'swarm_follower_bot', toTerminalId: 'mesh', wireLabel: 'Sync Ref (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Confirms peer discovery.', stepHint: 'Connect 12V on Swarm Lead to MESH on second Follower.' },
    ],
  },
  'm18-lab-02': {
    labId: 'm18-lab-02', domain: 'dc_lv', domainLabel: 'City & Agri IoT', title: 'Weather, Irrigation & Traffic Bus',
    summary: 'Feed solar weather readings to irrigation and adaptive traffic nodes.',
    connections: [
      { id: 'm18l2-w1', fromTypeId: 'solar_weather_mast', fromTerminalId: 'tel', toTypeId: 'agri_valve_actuator', toTerminalId: 'cmd', wireLabel: 'Rain Gate (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Triggers rain-delay shutoff.', stepHint: 'Connect ENV on Weather Mast to VALV on Agri Valve.' },
      { id: 'm18l2-w2', fromTypeId: 'solar_weather_mast', fromTerminalId: 'pwr', toTypeId: 'smart_traffic_node', toTerminalId: 'v2x', wireLabel: 'V2X Feed (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Shares weather visibility.', stepHint: 'Connect SOL on Weather Mast to V2X on Traffic Node.' },
    ],
  },
  'm18-lab-03': {
    labId: 'm18-lab-03', domain: 'dc_lv', domainLabel: 'UAV & RTK Dock', title: 'Quadcopter, Pad & Weather Links',
    summary: 'Wire RTK correction signals and wind safety telemetry to the UAV.',
    connections: [
      { id: 'm18l3-w1', fromTypeId: 'drone_landing_pad', fromTerminalId: 'rtk', toTypeId: 'quadcopter_uav', toTerminalId: 'mav', wireLabel: 'RTK/MAV (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Precision ±5cm landing guidance.', stepHint: 'Connect RTK on Landing Pad to MAV on Quadcopter.' },
      { id: 'm18l3-w2', fromTypeId: 'solar_weather_mast', fromTerminalId: 'tel', toTypeId: 'drone_landing_pad', toTerminalId: 'rtk', wireLabel: 'Wind Gate (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Blocks launch in high wind.', stepHint: 'Connect ENV on Weather Mast to RTK on Landing Pad.' },
    ],
  },
  'm7-lab-01': {
    labId: 'm7-lab-01', domain: 'data', domainLabel: 'IoT Field & Gateway Link', title: 'ESP32 to IoT Gateway',
    summary: 'Connect power/return or UART telemetry from the ESP32 node to the IoT Gateway.',
    connections: [
      { id: 'm7l1-w1', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO17', toTypeId: 'iot_gateway', toTerminalId: 'rx', wireLabel: 'TX → RX (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Sends device identity and sensor telemetry frames to the gateway.', stepHint: 'Connect GPIO17 on ESP32 DevKit to RX on IoT Gateway.' },
      { id: 'm7l1-w2', fromTypeId: 'esp32_devkit', fromTerminalId: 'GND', toTypeId: 'iot_gateway', toTerminalId: 'gnd', wireLabel: 'GND (Black)', wireColor: '#1E1E1E', domain: 'dc_ground', purpose: 'Shared ground reference for reliable serial telemetry.', stepHint: 'Connect GND on ESP32 DevKit to GND on IoT Gateway.' },
    ],
  },
  'm7-lab-02': {
    labId: 'm7-lab-02', domain: 'data', domainLabel: 'Sensor → Gateway → Cloud', title: 'Three-Tier Telemetry Pipeline',
    summary: 'Route DHT22 readings into the IoT Gateway and forward validated packets to the Cloud Server.',
    connections: [
      { id: 'm7l2-w1', fromTypeId: 'dht22_sensor', fromTerminalId: 'sig', toTypeId: 'iot_gateway', toTerminalId: 'rx', wireLabel: 'Sensor Data (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Feeds temperature and humidity readings into the gateway.', stepHint: 'Connect SIG on DHT22 Sensor to RX on IoT Gateway.' },
      { id: 'm7l2-w2', fromTypeId: 'iot_gateway', fromTerminalId: 'lan', toTypeId: 'cloud_server', toTerminalId: 'in', wireLabel: 'Cloud Uplink (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Forwards aggregated telemetry to the Cloud Server.', stepHint: 'Connect LAN on IoT Gateway to IN on Cloud Server.' },
    ],
  },
  'm7-lab-03': {
    labId: 'm7-lab-03', domain: 'data', domainLabel: 'Offline Buffering & Recovery', title: 'Resilient Gateway Recovery Links',
    summary: 'Link the ESP32 field node through the IoT Gateway to the Cloud Server for offline store-and-forward.',
    connections: [
      { id: 'm7l3-w1', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO17', toTypeId: 'iot_gateway', toTerminalId: 'rx', wireLabel: 'Edge Stream (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Buffers field telemetry inside the gateway FIFO during outages.', stepHint: 'Connect GPIO17 on ESP32 DevKit to RX on IoT Gateway.' },
      { id: 'm7l3-w2', fromTypeId: 'iot_gateway', fromTerminalId: 'lan', toTypeId: 'cloud_server', toTerminalId: 'in', wireLabel: 'WAN Sync (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Replays buffered packets once the cloud uplink recovers.', stepHint: 'Connect LAN on IoT Gateway to IN on Cloud Server.' },
    ],
  },
  'm8-lab-01': {
    labId: 'm8-lab-01', domain: 'data', domainLabel: 'MQTT Pub/Sub Bus', title: 'ESP32 Publisher → MQTT Broker',
    summary: 'Connect the ESP32 publisher node to the MQTT Broker pub/sub interface.',
    connections: [
      { id: 'm8l1-w1', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO17', toTypeId: 'mqtt_broker_node', toTerminalId: 'pub', wireLabel: 'MQTT PUB (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Streams published sensor topics into the broker.', stepHint: 'Connect GPIO17 on ESP32 DevKit to PUB on MQTT Broker.' },
      { id: 'm8l1-w2', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO16', toTypeId: 'mqtt_broker_node', toTerminalId: 'sub', wireLabel: 'MQTT SUB (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Delivers subscribed command topics back to the ESP32.', stepHint: 'Connect GPIO16 on ESP32 DevKit to SUB on MQTT Broker.' },
    ],
  },
  'm8-lab-02': {
    labId: 'm8-lab-02', domain: 'data', domainLabel: 'HTTP / REST Telemetry', title: 'Wi-Fi Router → Cloud Server',
    summary: 'Wire the local Wi-Fi Router uplink into the Cloud Server HTTP endpoint.',
    connections: [
      { id: 'm8l2-w1', fromTypeId: 'wifi_router', fromTerminalId: 'wan', toTypeId: 'cloud_server', toTerminalId: 'in', wireLabel: 'HTTP Uplink (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Carries REST POST payloads to the cloud endpoint.', stepHint: 'Connect WAN on Wi-Fi Router to IN on Cloud Server.' },
      { id: 'm8l2-w2', fromTypeId: 'wifi_router', fromTerminalId: 'lan1', toTypeId: 'cloud_server', toTerminalId: 'out', wireLabel: 'HTTP ACK (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Returns server acknowledgement status.', stepHint: 'Connect LAN1 on Wi-Fi Router to OUT on Cloud Server.' },
    ],
  },
  'm8-lab-03': {
    labId: 'm8-lab-03', domain: 'data', domainLabel: 'Protocol Benchmark', title: 'LoRa, Zigbee & MQTT Links',
    summary: 'Connect low-power wireless nodes to the MQTT Broker and Wi-Fi Router for comparison.',
    connections: [
      { id: 'm8l3-w1', fromTypeId: 'lora_node', fromTerminalId: 'dio', toTypeId: 'mqtt_broker_node', toTerminalId: 'pub', wireLabel: 'LoRa Telemetry (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Routes long-range LoRa payloads into the broker.', stepHint: 'Connect DIO on LoRa Node to PUB on MQTT Broker.' },
      { id: 'm8l3-w2', fromTypeId: 'zigbee_coordinator', fromTerminalId: 'uart', toTypeId: 'wifi_router', toTerminalId: 'lan1', wireLabel: 'Zigbee Backhaul (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Bridges mesh traffic onto the local IP network.', stepHint: 'Connect UART on Zigbee Coordinator to LAN1 on Wi-Fi Router.' },
    ],
  },
  'm9-lab-01': {
    labId: 'm9-lab-01', domain: 'data', domainLabel: 'Cloud Ingestion Pipeline', title: 'Edge → Streamer → REST API',
    summary: 'Route ESP32 telemetry through the Telemetry Streamer into the REST API Server.',
    connections: [
      { id: 'm9l1-w1', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO17', toTypeId: 'telemetry_streamer', toTerminalId: 'data', wireLabel: 'Stream In (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Feeds sensor samples into the telemetry streamer.', stepHint: 'Connect GPIO17 on ESP32 DevKit to DATA on Telemetry Streamer.' },
      { id: 'm9l1-w2', fromTypeId: 'telemetry_streamer', fromTerminalId: 'data', toTypeId: 'rest_api_server', toTerminalId: 'lan', wireLabel: 'POST API (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Delivers JSON batches to the REST API Server.', stepHint: 'Connect DATA on Telemetry Streamer to LAN on REST API Server.' },
    ],
  },
  'm9-lab-02': {
    labId: 'm9-lab-02', domain: 'data', domainLabel: 'Time-Series & Dashboard', title: 'API → Database → Dashboard',
    summary: 'Connect the REST API Server to the Time-Series DB and out to the Dashboard Display.',
    connections: [
      { id: 'm9l2-w1', fromTypeId: 'rest_api_server', fromTerminalId: 'db', toTypeId: 'timeseries_db_node', toTerminalId: 'in', wireLabel: 'DB Write (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Persists timestamped samples inside the time-series store.', stepHint: 'Connect DB on REST API Server to IN on Time-Series DB.' },
      { id: 'm9l2-w2', fromTypeId: 'timeseries_db_node', fromTerminalId: 'qry', toTypeId: 'dashboard_display', toTerminalId: 'feed', wireLabel: 'Chart Query (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Feeds live charts and KPIs on the dashboard.', stepHint: 'Connect QRY on Time-Series DB to FEED on Dashboard Display.' },
    ],
  },
  'm9-lab-03': {
    labId: 'm9-lab-03', domain: 'data', domainLabel: 'Cloud Alerting Pipeline', title: 'Streamer → Dashboard & Alert Notifier',
    summary: 'Wire live telemetry from the streamer to the Dashboard Display and Alert Notifier.',
    connections: [
      { id: 'm9l3-w1', fromTypeId: 'telemetry_streamer', fromTerminalId: 'data', toTypeId: 'dashboard_display', toTerminalId: 'feed', wireLabel: 'Live Feed (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Streams threshold readings to the operator dashboard.', stepHint: 'Connect DATA on Telemetry Streamer to FEED on Dashboard Display.' },
      { id: 'm9l3-w2', fromTypeId: 'telemetry_streamer', fromTerminalId: 'data', toTypeId: 'alert_notifier', toTerminalId: 'trig', wireLabel: 'Alert Trigger (Red)', wireColor: '#C0392B', domain: 'data', purpose: 'Triggers alerts when thresholds are exceeded.', stepHint: 'Connect DATA on Telemetry Streamer to TRIG on Alert Notifier.' },
    ],
  },
  'm11-lab-01': {
    labId: 'm11-lab-01', domain: 'data', domainLabel: 'Industrial Sensor Bus', title: 'Motor Condition Telemetry',
    summary: 'Link vibration and pressure condition sensors for machine health monitoring.',
    connections: [
      { id: 'm11l1-w1', fromTypeId: 'industrial_motor_3ph', fromTerminalId: 'vib', toTypeId: 'vibration_sensor', toTerminalId: 'out', wireLabel: 'Vibration Tap (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Monitors bearing vibration levels on the 3-phase motor.', stepHint: 'Connect VIB on 3-Phase Motor to OUT on Vibration Sensor.' },
      { id: 'm11l1-w2', fromTypeId: 'industrial_motor_3ph', fromTerminalId: 'run', toTypeId: 'pressure_sensor_ind', toTerminalId: 'sig', wireLabel: 'Load Ref (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Pairs operating load status with line pressure telemetry.', stepHint: 'Connect RUN on 3-Phase Motor to SIG on Pressure Sensor.' },
    ],
  },
  'm11-lab-02': {
    labId: 'm11-lab-02', domain: 'data', domainLabel: 'PLC Ladder Control', title: 'Proximity Sensor → PLC → Conveyor',
    summary: 'Connect the inductive proximity sensor to PLC input I0 and PLC output Q0 to the conveyor drive.',
    connections: [
      { id: 'm11l2-w1', fromTypeId: 'proximity_inductive', fromTerminalId: 'sig', toTypeId: 'plc_controller', toTerminalId: 'i0', wireLabel: 'Input I0 (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Triggers ladder logic when a part crosses the gate.', stepHint: 'Connect SIG on Proximity Sensor to I0 on PLC Controller.' },
      { id: 'm11l2-w2', fromTypeId: 'plc_controller', fromTerminalId: 'q0', toTypeId: 'conveyor_belt_unit', toTerminalId: 'drv', wireLabel: 'Output Q0 (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Drives the conveyor belt based on PLC output Q0.', stepHint: 'Connect Q0 on PLC Controller to DRV on Conveyor Belt.' },
    ],
  },
  'm11-lab-03': {
    labId: 'm11-lab-03', domain: 'data', domainLabel: 'SCADA Predictive Maintenance', title: 'Motor & Vibration → SCADA HMI',
    summary: 'Route motor vibration and status telemetry into the SCADA HMI panel.',
    connections: [
      { id: 'm11l3-w1', fromTypeId: 'industrial_motor_3ph', fromTerminalId: 'vib', toTypeId: 'vibration_sensor', toTerminalId: 'out', wireLabel: 'Bearing Signal (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Captures ISO vibration readings from the drive bearing.', stepHint: 'Connect VIB on 3-Phase Motor to OUT on Vibration Sensor.' },
      { id: 'm11l3-w2', fromTypeId: 'vibration_sensor', fromTerminalId: 'out', toTypeId: 'scada_hmi_panel', toTerminalId: 'bus', wireLabel: 'SCADA Bus (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Displays live maintenance thresholds on the HMI.', stepHint: 'Connect OUT on Vibration Sensor to BUS on SCADA HMI Panel.' },
    ],
  },
  'm12-lab-01': {
    labId: 'm12-lab-01', domain: 'data', domainLabel: 'Zero-Trust PKI Gate', title: 'Secure Element → Firewall → CA',
    summary: 'Connect device identity authentication through the TLS Firewall to the Certificate Authority.',
    connections: [
      { id: 'm12l1-w1', fromTypeId: 'secure_element_atecc', fromTerminalId: 'sda', toTypeId: 'tls_firewall_gw', toTerminalId: 'in', wireLabel: 'TLS Handshake (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Presents hardware-backed device identity to the gateway.', stepHint: 'Connect SDA on Secure Element to IN on TLS Firewall.' },
      { id: 'm12l1-w2', fromTypeId: 'tls_firewall_gw', fromTerminalId: 'out', toTypeId: 'cert_authority_node', toTerminalId: 'pki', wireLabel: 'PKI Verify (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Verifies certificates and CRL revocation status.', stepHint: 'Connect OUT on TLS Firewall to PKI on CA Node.' },
    ],
  },
  'm12-lab-02': {
    labId: 'm12-lab-02', domain: 'data', domainLabel: 'Signed OTA Integrity', title: 'OTA Server → HSM Vault → Secure Element',
    summary: 'Chain firmware signing and verification across the OTA Server, HSM Vault, and ATECC secure element.',
    connections: [
      { id: 'm12l2-w1', fromTypeId: 'ota_update_server', fromTerminalId: 'ota', toTypeId: 'hsm_key_vault', toTerminalId: 'sig', wireLabel: 'Sign Request (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Signs firmware images with protected root keys.', stepHint: 'Connect OTA on OTA Server to SIG on HSM Key Vault.' },
      { id: 'm12l2-w2', fromTypeId: 'hsm_key_vault', fromTerminalId: 'sig', toTypeId: 'secure_element_atecc', toTerminalId: 'sda', wireLabel: 'Verify Key (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Verifies firmware signature on the edge device.', stepHint: 'Connect SIG on HSM Key Vault to SDA on Secure Element.' },
    ],
  },
  'm12-lab-03': {
    labId: 'm12-lab-03', domain: 'data', domainLabel: 'SOC & SIEM Triage', title: 'Firewall & CA → SIEM Monitor',
    summary: 'Stream defensive telemetry from the TLS Firewall and CA Node into the SIEM Monitor.',
    connections: [
      { id: 'm12l3-w1', fromTypeId: 'tls_firewall_gw', fromTerminalId: 'out', toTypeId: 'siem_monitor_node', toTerminalId: 'log', wireLabel: 'Firewall Logs (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Streams blocked connection and anomaly alerts.', stepHint: 'Connect OUT on TLS Firewall to LOG on SIEM Monitor.' },
      { id: 'm12l3-w2', fromTypeId: 'cert_authority_node', fromTerminalId: 'pki', toTypeId: 'siem_monitor_node', toTerminalId: 'log', wireLabel: 'PKI Audit (Amber)', wireColor: '#C7A42E', domain: 'data', purpose: 'Audits revoked and rejected device certificates.', stepHint: 'Connect PKI on CA Node to LOG on SIEM Monitor.' },
    ],
  },
  'm13-lab-01': {
    labId: 'm13-lab-01', domain: 'dc_lv', domainLabel: 'AMR Line-Following Bus', title: 'IR Array → Controller → Robot Drive',
    summary: 'Wire the IR line sensor array into the L298N/controller and drive commands into the differential robot.',
    connections: [
      { id: 'm13l1-w1', fromTypeId: 'line_sensor_array', fromTerminalId: 's3', toTypeId: 'l298n_driver', toTerminalId: 'in1', wireLabel: 'Center IR (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Feeds center-line error signal into the drive stage.', stepHint: 'Connect S3 on IR Array to IN1 on L298N Driver.' },
      { id: 'm13l1-w2', fromTypeId: 'l298n_driver', fromTerminalId: 'out1', toTypeId: 'differential_robot_bot', toTerminalId: 'cmd', wireLabel: 'Drive CMD (Blue)', wireColor: '#2563EB', domain: 'signal', purpose: 'Sends differential steering commands to the robot base.', stepHint: 'Connect OUT1 on L298N Driver to CMD on AMR Robot.' },
    ],
  },
  'm13-lab-02': {
    labId: 'm13-lab-02', domain: 'dc_lv', domainLabel: 'AMR Safety Sensors', title: 'LiDAR & Ultrasonic Safety Links',
    summary: 'Connect 2D LiDAR and HC-SR04 ultrasonic rangefinder to the AMR robot command input.',
    connections: [
      { id: 'm13l2-w1', fromTypeId: 'lidar_scanner_2d', fromTerminalId: 'tx', toTypeId: 'differential_robot_bot', toTerminalId: 'cmd', wireLabel: 'LiDAR Scan (Blue)', wireColor: '#2563EB', domain: 'data', purpose: 'Feeds range sweeps for graduated braking and stop control.', stepHint: 'Connect TX on 2D LiDAR to CMD on AMR Robot.' },
      { id: 'm13l2-w2', fromTypeId: 'hc_sr04', fromTerminalId: 'sig', toTypeId: 'differential_robot_bot', toTerminalId: 'odom', wireLabel: 'Sonar Stop (Amber)', wireColor: '#C7A42E', domain: 'signal', purpose: 'Adds close-range ultrasonic bumper redundancy.', stepHint: 'Connect SIG on HC-SR04 to ODOM on AMR Robot.' },
    ],
  },
};

/** Fallback plan builder so every single one of the 54+ labs has accurate domain-specific guidance */
function buildDynamicPlan(
  labId: string,
  components: PlacedComponent[]
): LabWiringPlan {
  const domain = detectWiringDomain(labId, components);
  const colorPresets = getWireColorPresetsForDomain(domain);
  const connections: GuidedWireSpec[] = [];

  if (components.length >= 2) {
    // Pair components sensibly based on their real roles (power -> load, sensor -> controller, meter -> plug -> load)
    const meter = components.find((c) => c.typeId === 'energy_meter_pzem');
    const plug = components.find((c) => c.typeId === 'smart_plug');
    const bulb = components.find((c) => c.typeId === 'smart_bulb');
    const mcu = components.find((c) => ['arduino_uno', 'esp32_devkit', 'plc_controller', 'iot_gateway'].includes(c.typeId));
    const others = components.filter((c) => c !== mcu && c !== meter);

    if (meter && plug) {
      return { ...EXPLICIT_PLANS['m10-lab-03'], colorPresets };
    }
    if (mcu && others.length >= 1) {
      const mcuSpec = COMPONENT_CATALOG[mcu.typeId];
      const outTerm = mcuSpec.terminals.find((t) => t.role === 'signal' || t.role === 'pwm' || t.role === 'gpio' || t.role === 'power') ?? mcuSpec.terminals[0];
      const gndTerm = mcuSpec.terminals.find((t) => t.role === 'ground');
      others.slice(0, 3).forEach((other, idx) => {
        const oSpec = COMPONENT_CATALOG[other.typeId];
        const targetSig = oSpec.terminals.find((t) => t.role === 'signal' || t.role === 'gpio' || t.role === 'pwm' || t.role === 'power') ?? oSpec.terminals[0];
        const targetGnd = oSpec.terminals.find((t) => t.role === 'ground');
        if (outTerm && targetSig) {
          connections.push({
            id: `${labId}-auto-sig-${idx}`,
            fromTypeId: mcu.typeId,
            fromTerminalId: outTerm.id,
            toTypeId: other.typeId,
            toTerminalId: targetSig.id,
            wireLabel: domain === 'ac_mains' ? 'Live (Brown)' : 'Signal (Amber)',
            wireColor: domain === 'ac_mains' ? '#7C431C' : '#C7A42E',
            domain: domain === 'ac_mains' ? 'ac_live' : 'signal',
            purpose: `Links ${mcuSpec.shortName} ${outTerm.label} to ${oSpec.shortName} ${targetSig.label} for control/telemetry.`,
            stepHint: `Connect ${outTerm.label} on ${mcuSpec.shortName} to ${targetSig.label} on ${oSpec.shortName}.`,
          });
        }
        if (idx === 0 && gndTerm && targetGnd) {
          connections.push({
            id: `${labId}-auto-gnd-${idx}`,
            fromTypeId: mcu.typeId,
            fromTerminalId: gndTerm.id,
            toTypeId: other.typeId,
            toTerminalId: targetGnd.id,
            wireLabel: domain === 'ac_mains' ? 'Neutral (Blue)' : 'GND (Black)',
            wireColor: domain === 'ac_mains' ? '#1D4ED8' : '#1E1E1E',
            domain: domain === 'ac_mains' ? 'ac_neutral' : 'dc_ground',
            purpose: `Establishes a shared reference return path between ${mcuSpec.shortName} and ${oSpec.shortName}.`,
            stepHint: `Connect ${gndTerm.label} on ${mcuSpec.shortName} to ${targetGnd.label} on ${oSpec.shortName}.`,
          });
        }
      });
    } else {
      const a = components[0];
      const b = components[1];
      const aSpec = COMPONENT_CATALOG[a.typeId];
      const bSpec = COMPONENT_CATALOG[b.typeId];
      const aTerm = aSpec.terminals.find((t) => t.role === 'power' || t.role === 'signal' || t.role === 'gpio') ?? aSpec.terminals[0];
      const bTerm = bSpec.terminals.find((t) => t.role === 'power' || t.role === 'signal' || t.role === 'gpio') ?? bSpec.terminals[0];
      const aRef = aSpec.terminals.find((t) => t.role === 'ground');
      const bRef = bSpec.terminals.find((t) => t.role === 'ground');
      if (aTerm && bTerm) {
        connections.push({
          id: `${labId}-pair-1`,
          fromTypeId: a.typeId,
          fromTerminalId: aTerm.id,
          toTypeId: b.typeId,
          toTerminalId: bTerm.id,
          wireLabel: domain === 'ac_mains' ? 'Live (Brown)' : 'Signal (Amber)',
          wireColor: domain === 'ac_mains' ? '#7C431C' : '#C7A42E',
          domain: domain === 'ac_mains' ? 'ac_live' : 'signal',
          purpose: `Connects ${aSpec.shortName} output (${aTerm.label}) directly to ${bSpec.shortName} input (${bTerm.label}).`,
          stepHint: `Select ${aTerm.label} on ${aSpec.shortName}, then select ${bTerm.label} on ${bSpec.shortName}.`,
        });
      }
      if (aRef && bRef) {
        connections.push({
          id: `${labId}-pair-2`,
          fromTypeId: a.typeId,
          fromTerminalId: aRef.id,
          toTypeId: b.typeId,
          toTerminalId: bRef.id,
          wireLabel: domain === 'ac_mains' ? 'Neutral (Blue)' : 'GND (Black)',
          wireColor: domain === 'ac_mains' ? '#1D4ED8' : '#1E1E1E',
          domain: domain === 'ac_mains' ? 'ac_neutral' : 'dc_ground',
          purpose: `Provides a closed electrical return between ${aSpec.shortName} and ${bSpec.shortName}.`,
          stepHint: `Select ${aRef.label} on ${aSpec.shortName}, then select ${bRef.label} on ${bSpec.shortName}.`,
        });
      }
      if (bulb && components.length > 2) {
        // Keep bulb hint implicit via dynamic pair
      }
    }
  }

  return {
    labId,
    domain,
    domainLabel:
      domain === 'ac_mains'
        ? '230 V AC Mains Wiring'
        : domain === 'mixed'
          ? 'Mixed AC Power + DC Logic'
          : domain === 'data'
            ? 'Network & Telemetry Links'
            : 'Low-Voltage DC Circuit',
    title: 'Guided Connection Plan',
    summary: 'Follow the highlighted terminals step by step to build a clean, fault-free circuit.',
    colorPresets,
    connections,
  };
}

export function getLabWiringPlan(
  labId: string | undefined,
  components: PlacedComponent[]
): LabWiringPlan {
  if (labId && EXPLICIT_PLANS[labId]) {
    const base = EXPLICIT_PLANS[labId];
    return {
      ...base,
      colorPresets: getWireColorPresetsForDomain(base.domain),
    };
  }
  return buildDynamicPlan(labId ?? 'workbench', components);
}

export function evaluateWiringPlan(
  plan: LabWiringPlan,
  components: PlacedComponent[],
  wires: WireConnection[]
): {
  items: EvaluatedWireSpec[];
  nextPending: EvaluatedWireSpec | null;
  completedCount: number;
  totalCount: number;
} {
  const items: EvaluatedWireSpec[] = plan.connections.map((spec) => {
    const fromComp = components.find((c) => c.typeId === spec.fromTypeId) ?? null;
    // Match primary destination type or any accepted alternative destination type placed on bench
    let toComp = components.find((c) => c.typeId === spec.toTypeId) ?? null;
    let resolvedToTermId = spec.toTerminalId;
    let resolvedToTypeId = spec.toTypeId;
    if (!toComp && spec.altToTypeIds) {
      for (const alt of spec.altToTypeIds) {
        const match = components.find((c) => c.typeId === alt.typeId);
        if (match) {
          toComp = match;
          resolvedToTermId = alt.terminalId;
          resolvedToTypeId = alt.typeId;
          break;
        }
      }
    }

    const fromSpec = COMPONENT_CATALOG[spec.fromTypeId];
    const toSpec = COMPONENT_CATALOG[resolvedToTypeId];
    const fromTerm = fromSpec?.terminals.find((t) => t.id === spec.fromTerminalId);
    const toTerm = toSpec?.terminals.find((t) => t.id === resolvedToTermId);

    // Also allow matching any alt destination wire if multiple alternatives are placed
    const candidateEnds: { typeId: ComponentTypeId; terminalId: string }[] = [
      { typeId: spec.toTypeId, terminalId: spec.toTerminalId },
      ...(spec.altToTypeIds ?? []),
    ];

    const { netByTerminal } = buildNetlist(components, wires);
    let matchedWireId: string | null = null;
    for (const w of wires) {
      if (w.broken) continue;
      const aComp = components.find((c) => c.instanceId === w.fromInstanceId);
      const bComp = components.find((c) => c.instanceId === w.toInstanceId);
      if (!aComp || !bComp) continue;
      for (const end of candidateEnds) {
        const fwd =
          aComp.typeId === spec.fromTypeId &&
          w.fromTerminalId === spec.fromTerminalId &&
          bComp.typeId === end.typeId &&
          w.toTerminalId === end.terminalId;
        const rev =
          bComp.typeId === spec.fromTypeId &&
          w.toTerminalId === spec.fromTerminalId &&
          aComp.typeId === end.typeId &&
          w.fromTerminalId === end.terminalId;
        if (fwd || rev) {
          matchedWireId = w.id;
          toComp = fwd ? bComp : aComp;
          resolvedToTermId = end.terminalId;
          resolvedToTypeId = end.typeId;
          break;
        }
      }
      if (matchedWireId) break;
    }

    // Also accept indirect electrical continuity through breadboard columns/rails
    let connectedViaNet = Boolean(matchedWireId);
    if (!connectedViaNet && fromComp) {
      const fromNet = netByTerminal[terminalKey(fromComp.instanceId, spec.fromTerminalId)];
      if (fromNet) {
        for (const end of candidateEnds) {
          const candComp = components.find((c) => c.typeId === end.typeId);
          if (!candComp) continue;
          const toNet = netByTerminal[terminalKey(candComp.instanceId, end.terminalId)];
          if (toNet && toNet === fromNet) {
            connectedViaNet = true;
            toComp = candComp;
            resolvedToTermId = end.terminalId;
            resolvedToTypeId = end.typeId;
            break;
          }
        }
      }
    }

    const missingComponentTypeId = !fromComp ? spec.fromTypeId : !toComp ? spec.toTypeId : null;

    return {
      ...spec,
      toTypeId: resolvedToTypeId,
      toTerminalId: resolvedToTermId,
      connected: connectedViaNet,
      fromInstanceId: fromComp?.instanceId ?? null,
      toInstanceId: toComp?.instanceId ?? null,
      fromLabel: fromComp?.label ?? fromSpec?.shortName ?? spec.fromTypeId,
      toLabel: toComp?.label ?? toSpec?.shortName ?? resolvedToTypeId,
      fromTerminalLabel: fromTerm?.label ?? spec.fromTerminalId,
      toTerminalLabel: toTerm?.label ?? resolvedToTermId,
      missingComponentTypeId,
      matchedWireId,
    };
  });

  const completedCount = items.filter((i) => i.connected).length;
  const nextPending = items.find((i) => !i.connected) ?? null;
  return { items, nextPending, completedCount, totalCount: items.length };
}

/** Contextual explanation when a student picks a wrong terminal during Guided Wiring */
export function diagnoseWrongConnection(
  fromComp: PlacedComponent,
  fromTermId: string,
  toComp: PlacedComponent,
  toTermId: string,
  expected: EvaluatedWireSpec | null
): string | null {
  const fromSpec = COMPONENT_CATALOG[fromComp.typeId];
  const toSpec = COMPONENT_CATALOG[toComp.typeId];
  const fT = fromSpec?.terminals.find((t) => t.id === fromTermId);
  const tT = toSpec?.terminals.find((t) => t.id === toTermId);
  if (!fT || !tT) return null;

  // AC Live connected directly to AC Neutral on same or paired component
  if (
    (fT.voltage === 230 && tT.role === 'ground' && toTermId.includes('n')) ||
    (tT.voltage === 230 && fT.role === 'ground' && fromTermId.includes('n'))
  ) {
    if (fromComp.instanceId === toComp.instanceId && fromComp.typeId === 'energy_meter_pzem') {
      return `Incorrect connection: ${fT.label} is Live and ${tT.label} is Neutral on the same meter. Connecting them creates a 230 V AC short circuit! Connect ${fT.label} to L IN on the Smart Plug instead.`;
    }
  }

  // Connecting meter INPUT instead of OUTPUT to downstream plug (either click order)
  if (
    (fromComp.typeId === 'energy_meter_pzem' && (fromTermId === 'l_in' || fromTermId === 'n_in') && toComp.typeId === 'smart_plug') ||
    (toComp.typeId === 'energy_meter_pzem' && (toTermId === 'l_in' || toTermId === 'n_in') && fromComp.typeId === 'smart_plug')
  ) {
    const meterTermLabel = fromComp.typeId === 'energy_meter_pzem' ? fT.label : tT.label;
    return `Incorrect connection: ${meterTermLabel} is the mains INPUT side of the Energy Meter. Downstream loads must connect to the designated OUTPUT terminals (L OUT / N OUT) so current passes through the meter shunt.`;
  }

  // Mixing AC mains 230 V into low-voltage DC MCU pin
  if ((fT.voltage === 230 && tT.role !== 'power' && toSpec.category === 'boards') || (tT.voltage === 230 && fT.role !== 'power' && fromSpec.category === 'boards')) {
    return `Safety warning: Never wire a 230 V AC Live terminal directly to a low-voltage microcontroller pin (${fromSpec.shortName} / ${toSpec.shortName}). Connect AC loads only through isolated metering/relay terminals.`;
  }

  // If guided wiring has a specific pending expectation that differs
  if (expected && !expected.connected && expected.fromInstanceId && expected.toInstanceId) {
    const matchesRight =
      (fromComp.instanceId === expected.fromInstanceId && fromTermId === expected.fromTerminalId && toComp.instanceId === expected.toInstanceId && toTermId === expected.toTerminalId) ||
      (toComp.instanceId === expected.fromInstanceId && toTermId === expected.fromTerminalId && fromComp.instanceId === expected.toInstanceId && fromTermId === expected.toTerminalId);
    if (!matchesRight) {
      return `Connected ${fromComp.label} (${fT.label}) → ${toComp.label} (${tT.label}), which isn't the expected step link. For this step, connect ${expected.fromLabel} (${expected.fromTerminalLabel}) to ${expected.toLabel} (${expected.toTerminalLabel}) using a ${expected.wireLabel} wire.`;
    }
  }

  return null;
}
