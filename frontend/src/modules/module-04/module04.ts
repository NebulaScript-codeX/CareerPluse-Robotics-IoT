import type { CourseModule } from '../../platform/types/platform';

export const MODULE_04: CourseModule = {
  moduleId: 'module-04',
  number: '04',
  title: 'Motors & Actuators',
  shortTitle: 'Motors',
  description:
    'Master brushed DC motors, SG90 servo positioning, stepper coil sequencing, L298N H-bridge drivers, PWM speed control, and closed-loop PID feedback.',
  duration: '5 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm4-l1',
      moduleId: 'module-04',
      number: '01',
      title: 'DC Motors',
      duration: '35 min',
      summary:
        'Inspect the internal permanent-magnet stator, copper armature coil, brushes, and split-ring commutator of a brushed DC motor while experimenting with polarity, load torque, and back-EMF.',
      learningObjectives: [
        'Explain how Lorentz force and a split-ring commutator produce continuous rotation.',
        'Predict how supply polarity flips shaft rotation direction.',
        'Analyze how mechanical load increases armature current and reduces back-EMF and RPM.',
      ],
      learningMission: 'Drive the 3D cutaway DC motor from −12V to +12V, flip polarity, and load the shaft until stall current peaks.',
      realWorldApplications: ['Wheeled mobile robot drivetrains', 'Drone cooling fans & pumps', 'Automated linear actuators'],
      commonMistakes: ['Driving a DC motor straight from a 20 mA Arduino pin', 'Ignoring stall current spikes when sizing power supplies'],
      contentSections: [
        {
          heading: 'Back-EMF & Armature Physics',
          body: 'As a spinning rotor cuts through stator magnetic flux, it generates a counter-voltage called back-EMF (E_b) proportional to RPM. Effective armature current is therefore I = (V − E_b) / R_a — which explains why a stalled motor draws dangerously high current.',
          formula: {
            label: 'Armature Voltage Balance',
            expression: 'V_supply = I_a · R_a + E_b',
            note: 'At zero speed (stall), E_b = 0 so I_stall = V_supply / R_a.',
          },
        },
      ],
      componentReferences: ['dc_motor', 'dc_bench_psu', 'diode_1n4007'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Complete all interactive DC Motor cutaway activities.',
      xpReward: 70,
    },
    {
      lessonId: 'm4-l2',
      moduleId: 'module-04',
      number: '02',
      title: 'Servo Motors',
      duration: '35 min',
      summary:
        'Control an SG90 micro servo with a 50 Hz PWM frame (500–2500 µs pulse width) and observe its translucent gear train and internal closed-loop potentiometer.',
      learningObjectives: [
        'Map pulse widths from 500 µs (0°) through 1500 µs (90°) to 2500 µs (180°).',
        'Distinguish standard 50 Hz servo control pulses from variable-duty DC motor PWM.',
        'Explain why servos hold position using an internal potentiometer feedback loop.',
      ],
      learningMission: 'Sweep the 3D SG90 servo across 0°, 90°, and 180°, watch the live PWM waveform, then launch Practical Lab 01.',
      realWorldApplications: ['Robotic arm joints and grippers', 'Camera pan-tilt gimbals', 'RC aircraft control surfaces'],
      commonMistakes: ['Powering multiple high-torque servos straight off the Arduino 5V pin', 'Confusing analogWrite(0..255) with 50 Hz servo pulses'],
      contentSections: [
        {
          heading: '50 Hz Pulse-Position Encoding',
          body: 'Hobby servos expect a fresh pulse every 20 ms (50 Hz). The HIGH pulse duration — not the overall voltage — commands the shaft angle between 0° and 180°.',
        },
      ],
      componentReferences: ['servo_sg90', 'arduino_uno', 'supply_5v'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      associatedPracticalId: 'm4-lab-01',
      completionCriteria: 'Complete the 3D Servo Motor lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm4-l3',
      moduleId: 'module-04',
      number: '03',
      title: 'Stepper Motors',
      duration: '35 min',
      summary:
        'Energize four copper stator coils in Full-Step, Half-Step, and Microstep sequences to rotate a toothed rotor with deterministic open-loop precision.',
      learningObjectives: [
        'Contrast Full-Step (4 states), Half-Step (8 states), and Microstep coil excitation.',
        'Trigger single-step increments and reverse shaft direction by reversing the coil table.',
        'Identify when steppers outperform brushed DC or hobby servo motors.',
      ],
      learningMission: 'Step the 3D stator/rotor ring one coil at a time, switch between Full/Half/Microstep, then launch Practical Lab 02.',
      realWorldApplications: ['3D printer X/Y/Z axes', 'CNC milling gantries', 'Automated telescope mounts'],
      commonMistakes: ['Driving stepper coils without a driver board', 'Stepping too fast and causing skipped steps under load'],
      contentSections: [
        {
          heading: 'Deterministic Step Sequencing',
          body: 'Steppers divide a full revolution into discrete magnetic pole states. By energizing coils A→B→C→D in sequence — or blending adjacent coils smoothly in microstepping — the controller tracks angular position accurately without an encoder.',
        },
      ],
      componentReferences: ['stepper_28byj', 'l298n_driver', 'arduino_uno'],
      interactiveDemoType: 'gpio_toggle',
      knowledgeChecks: [],
      associatedPracticalId: 'm4-lab-02',
      completionCriteria: 'Complete the 3D Stepper Motor sequencing lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm4-l4',
      moduleId: 'module-04',
      number: '04',
      title: 'Motor Drivers',
      duration: '35 min',
      summary:
        'Inspect the 3D L298N Dual H-Bridge driver board and toggle its four internal switches across Forward, Reverse, Active Brake, and Coast states.',
      learningObjectives: [
        'Trace H-bridge current flow through S1–S4 for Forward, Reverse, Active Brake, and Coast.',
        'Verify the ENA / IN1 / IN2 truth table required to command direction safely.',
        'Explain why flyback diodes and separate motor supply rails protect microcontrollers.',
      ],
      learningMission: 'Switch all four H-bridge modes and click terminals on the 3D L298N PCB to map power, logic, and motor outputs.',
      realWorldApplications: ['Differential-drive mobile robots', 'Motorized camera sliders', 'Bidirectional conveyor belts'],
      commonMistakes: ['Forgetting to share GND between the motor battery and Arduino UNO', 'Shorting high-side and low-side switches on the same leg (shoot-through)'],
      contentSections: [
        {
          heading: 'Why Microcontrollers Need an H-Bridge',
          body: 'Microcontroller pins output only ~20 mA at 3.3V–5V and cannot reverse polarity directly. An H-bridge driver like the L298N isolates high-current motor power while letting low-power logic pins flip current direction cleanly.',
        },
      ],
      componentReferences: ['l298n_driver', 'dc_motor', 'battery_9v', 'arduino_uno'],
      interactiveDemoType: 'component_gallery',
      knowledgeChecks: [],
      completionCriteria: 'Complete the 3D L298N H-Bridge lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm4-l5',
      moduleId: 'module-04',
      number: '05',
      title: 'Speed & Direction Control',
      duration: '35 min',
      summary:
        'Combine PWM duty cycle modulation, direction logic, and soft acceleration ramps with live Arduino C++ code driving a spinning 3D rotor.',
      learningObjectives: [
        'Use analogWrite(ENA, 0..255) to vary effective motor voltage and RPM.',
        'Apply controlled acceleration ramps to limit inrush current and mechanical jerk.',
        'Edit and execute real embedded C++ code controlling speed and direction.',
      ],
      learningMission: 'Edit speedPwm and direction pins in the embedded C++ workspace, run the sketch, then launch Practical Lab 03.',
      realWorldApplications: ['Electric vehicle throttle ramping', 'Warehouse AGV smooth docking', 'Precision pump flow control'],
      commonMistakes: ['Commanding instant +100% to −100% reversals without ramping', 'Applying analogWrite to a non-PWM digital pin'],
      contentSections: [
        {
          heading: 'PWM Velocity Control + Soft Ramping',
          body: 'Fast square-wave switching controls average power delivered to the motor windings with very low heat loss. Ramping duty cycle smoothly prevents traction loss and reduces current spikes.',
        },
      ],
      componentReferences: ['l298n_driver', 'dc_motor', 'arduino_uno'],
      interactiveDemoType: 'pwm_adc',
      knowledgeChecks: [],
      associatedPracticalId: 'm4-lab-03',
      completionCriteria: 'Run the motor control sketch and complete the station.',
      xpReward: 75,
    },
    {
      lessonId: 'm4-l6',
      moduleId: 'module-04',
      number: '06',
      title: 'Feedback Control Systems',
      duration: '40 min',
      summary:
        'Compare open-loop driving against closed-loop PID feedback control on a live first-order motor plant with load disturbance impulses and real-time step response plotting.',
      learningObjectives: [
        'Contrast open-loop speed drift against closed-loop error rejection during load disturbances.',
        'Explain the distinct roles of Proportional (Kp), Integral (Ki), and Derivative (Kd) gains.',
        'Tune PID parameters to achieve fast settling with minimal overshoot.',
      ],
      learningMission: 'Hit Apply Load Disturbance in Open-Loop mode, switch to Closed-Loop PID, and tune Kp/Ki/Kd to hold target RPM.',
      realWorldApplications: ['Self-balancing robots and gimbals', 'Drone attitude stabilization', 'Cruise control and industrial CNC servos'],
      commonMistakes: ['Setting Ki too high causing slow oscillation/windup', 'Operating without derivative damping on aggressive Kp gains'],
      contentSections: [
        {
          heading: 'The PID Control Law',
          body: 'Closed-loop controllers continuously compute error e(t) = target − measured and blend three corrective terms: Proportional reacts to present error, Integral removes steady-state offset over time, and Derivative anticipates rapid change to damp overshoot.',
          formula: {
            label: 'Parallel PID Equation',
            expression: 'u(t) = Kp·e(t) + Ki·∫e(t)dt + Kd·de(t)/dt',
            note: 'Measured speed feeds back continuously to reject load drops.',
          },
        },
      ],
      componentReferences: ['dc_motor', 'l298n_driver', 'arduino_uno', 'oscilloscope'],
      interactiveDemoType: 'cpp_structure',
      knowledgeChecks: [],
      completionCriteria: 'Complete the PID tuning and disturbance recovery lab.',
      xpReward: 80,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm4-lab-01',
      moduleId: 'module-04',
      lessonId: 'm4-l2',
      number: 'Lab 01',
      title: 'Set DC Motor Speed and Direction',
      objective: 'Wire a DC motor through an L298N H-bridge driver to Arduino UNO, command PWM speed on ENA (D9) and direction on IN1/IN2 (D7/D8), and run the sketch.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 01 — DC Motor Speed & Direction (L298N)
const int ENA = 9;
const int IN1 = 7;
const int IN2 = 8;

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void loop() {
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 180);
  Serial.println("Forward 70% PWM");
  delay(900);
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, 140);
  Serial.println("Reverse 55% PWM");
  delay(900);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.6, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'drv-1', typeId: 'l298n_driver', label: 'L298N Driver', position: [0.3, 0, 0], rotationY: 0 },
          { instanceId: 'mot-1', typeId: 'dc_motor', label: 'DC Motor', position: [2.9, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'l298n_driver', 'l293d_ic', 'dc_motor', 'tt_gear_motor', 'robot_wheel', 'motor_mount', 'rotary_encoder', 'battery_9v', 'dc_bench_psu', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm4l1-s1',
          title: 'Wire L298N Control Pins',
          instruction: 'Wire Arduino D9 → ENA, D7 → IN1, and D8 → IN2 on the L298N driver.',
          nexoLine: 'Connect the PWM speed pin (D9) to ENA and direction pins (D7/D8) to IN1/IN2.',
          targetInstanceId: 'drv-1',
          cameraPreset: 'closeup',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'Logic control pins wired to L298N.',
          mistakeHint: 'Wire at least 3 connections between Arduino UNO and L298N.',
        },
        {
          id: 'm4l1-s2',
          title: 'Connect Motor Outputs',
          instruction: 'Connect L298N OUT1/OUT2 to the DC Motor terminals A/B.',
          nexoLine: 'Now link L298N OUT1 and OUT2 to the DC Motor terminals so current can reverse smoothly.',
          targetInstanceId: 'mot-1',
          cameraPreset: 'overview',
          checkType: 'wire_between_types',
          checkArg: 'l298n_driver:dc_motor',
          successLine: 'H-bridge output wired to DC motor!',
          mistakeHint: 'Connect a wire between L298N OUT1/OUT2 and DC Motor A/B.',
        },
        {
          id: 'm4l1-s3',
          title: 'Run Speed & Direction Sketch',
          instruction: 'Run the embedded C++ motor control program.',
          nexoLine: 'Open Code and press Run Code to cycle Forward and Reverse PWM speeds.',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Step completed: DC motor sketch running. Verify all remaining requirements to finish.',
          mistakeHint: 'Press Run Code in the Code tab.',
        },
      ],
      freeBuildNotes: ['Try switching analogWrite(ENA, 255) for full speed and adding a Brake state (IN1=HIGH, IN2=HIGH).'],
      simulationRules: ['Never drive a DC motor directly from Arduino GPIO pins.', 'Share common GND between motor driver and MCU.'],
      validationCriteria: [
        { id: 'v-m4l1-drv', label: 'L298N driver & DC motor present', checkKey: 'has_l298n_dc' },
        { id: 'v-m4l1-link', label: 'Driver wired to motor & MCU (≥4 wires)', checkKey: 'wire_count_4' },
        { id: 'v-m4l1-sim', label: 'Simulation running cleanly', checkKey: 'sim_running' },
      ],
      skills: ['H-Bridge Wiring', 'PWM Speed Control', 'Direction Logic'],
      xpReward: 120,
    },
    {
      practicalId: 'm4-lab-02',
      moduleId: 'module-04',
      lessonId: 'm4-l3',
      number: 'Lab 02',
      title: 'Set Servo Angle',
      objective: 'Wire an SG90 servo motor to Arduino UNO (5V, GND, SIG→D9) and execute a sweep sketch positioning the horn across target angles.',
      duration: '20 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 02 — SG90 Servo Angle Positioning
const int SERVO_PIN = 9;

void setup() {
  Serial.begin(9600);
  pinMode(SERVO_PIN, OUTPUT);
}

void loop() {
  analogWrite(SERVO_PIN, 64);
  Serial.println("Servo -> 45 deg");
  delay(800);
  analogWrite(SERVO_PIN, 128);
  Serial.println("Servo -> 90 deg");
  delay(800);
  analogWrite(SERVO_PIN, 210);
  Serial.println("Servo -> 150 deg");
  delay(800);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.1, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'srv-1', typeId: 'servo_sg90', label: 'SG90 Servo', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'servo_sg90', 'servo_mg996r', 'supply_5v', 'potentiometer', 'motor_mount', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm4l2-s1',
          title: 'Wire SG90 Power & Signal',
          instruction: 'Connect SG90 VCC→5V, GND→GND, and SIG→D9.',
          nexoLine: 'Wire the red (+5V), brown (GND), and orange signal lead (D9) to our SG90 servo.',
          targetInstanceId: 'srv-1',
          cameraPreset: 'closeup',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'SG90 servo harness connected.',
          mistakeHint: 'Connect all 3 terminals on SG90 (vcc, gnd, sig) to Arduino UNO.',
        },
        {
          id: 'm4l2-s2',
          title: 'Execute Servo Sweep',
          instruction: 'Run the servo positioning sketch.',
          nexoLine: 'Click Run Code to step the servo horn smoothly through 45°, 90°, and 150°!',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Servo positioning active!',
          mistakeHint: 'Open Code and click Run Code.',
        },
      ],
      freeBuildNotes: ['Try wiring a potentiometer to A0 to command servo angles interactively.'],
      simulationRules: ['SG90 operates at 4.8–6V DC.', 'Always tie servo ground to Arduino ground.'],
      validationCriteria: [
        { id: 'v-m4l2-srv', label: 'SG90 Servo & UNO present', checkKey: 'has_uno_servo' },
        { id: 'v-m4l2-wires', label: '3 servo wires connected', checkKey: 'wire_count_3' },
        { id: 'v-m4l2-sim', label: 'Simulation running cleanly', checkKey: 'sim_running' },
      ],
      skills: ['Servo PWM', 'Angle Positioning', 'Closed-Loop Actuators'],
      xpReward: 120,
    },
    {
      practicalId: 'm4-lab-03',
      moduleId: 'module-04',
      lessonId: 'm4-l5',
      number: 'Lab 03',
      title: 'Drive a Stepper Sequence',
      objective: 'Interface a 28BYJ-48 stepper motor to Arduino UNO through an L298N coil driver and run a four-phase energizing sequence.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 03 — Four-Phase Stepper Sequence
const int IN1 = 7;
const int IN2 = 8;
const int IN3 = 9;
const int IN4 = 10;

void setup() {
  Serial.begin(9600);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
}

void loop() {
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW); digitalWrite(IN3, LOW); digitalWrite(IN4, LOW);
  Serial.println("Step 1: Coil A"); delay(300);
  digitalWrite(IN1, LOW); digitalWrite(IN2, HIGH); digitalWrite(IN3, LOW); digitalWrite(IN4, LOW);
  Serial.println("Step 2: Coil B"); delay(300);
  digitalWrite(IN1, LOW); digitalWrite(IN2, LOW); digitalWrite(IN3, HIGH); digitalWrite(IN4, LOW);
  Serial.println("Step 3: Coil C"); delay(300);
  digitalWrite(IN1, LOW); digitalWrite(IN2, LOW); digitalWrite(IN3, LOW); digitalWrite(IN4, HIGH);
  Serial.println("Step 4: Coil D"); delay(300);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.6, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'drv-1', typeId: 'l298n_driver', label: 'L298N Driver', position: [0.3, 0, 0], rotationY: 0 },
          { instanceId: 'stp-1', typeId: 'stepper_28byj', label: '28BYJ-48 Stepper', position: [2.9, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'l298n_driver', 'a4988_driver', 'drv8825_driver', 'stepper_28byj', 'stepper_nema17', 'rotary_encoder', 'supply_5v', 'dc_bench_psu', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm4l3-s1',
          title: 'Wire Stepper Coils',
          instruction: 'Connect L298N OUT1–OUT4 to Stepper IN1–IN4.',
          nexoLine: 'Link the driver output channels to all four coils of the 28BYJ-48 stepper motor.',
          targetInstanceId: 'stp-1',
          cameraPreset: 'overview',
          checkType: 'wire_between_types',
          checkArg: 'l298n_driver:stepper_28byj',
          successLine: 'Stepper phase coil connected!',
          mistakeHint: 'Run wires between L298N and the 28BYJ-48 stepper terminals.',
        },
        {
          id: 'm4l3-s2',
          title: 'Complete Control Harness',
          instruction: 'Wire Arduino D7–D10 to L298N IN1–IN4 (at least 4 wires total).',
          nexoLine: 'Add your Arduino control leads to trigger each coil phase in sequence.',
          targetInstanceId: 'drv-1',
          cameraPreset: 'closeup',
          checkType: 'wire_count',
          checkArg: 4,
          successLine: 'Control harness ready.',
          mistakeHint: 'Connect at least 4 wires across the controller, driver, and stepper.',
        },
        {
          id: 'm4l3-s3',
          title: 'Run Step Sequence',
          instruction: 'Start the four-phase coil energizing sketch.',
          nexoLine: 'Hit Run Code to step through coils A → B → C → D!',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Stepper sequence running smoothly!',
          mistakeHint: 'Click Run Code in the Code tab.',
        },
      ],
      freeBuildNotes: ['Modify the loop to implement Half-Step (8-state) sequencing for smoother torque.'],
      simulationRules: ['Drive stepper phases through a dedicated driver IC, never raw MCU pins.'],
      validationCriteria: [
        { id: 'v-m4l3-stp', label: 'Stepper motor & L298N driver present', checkKey: 'has_stepper_driver' },
        { id: 'v-m4l3-wires', label: 'Coil & logic wires connected (≥4)', checkKey: 'wire_count_4' },
        { id: 'v-m4l3-sim', label: 'Sequence simulation active', checkKey: 'sim_running' },
      ],
      skills: ['Stepper Sequencing', 'Phase Control', 'Driver Interfacing'],
      xpReward: 120,
    },
  ],
  assessment: {
    assessmentId: 'm4-assessment',
    moduleId: 'module-04',
    title: 'Module 04 Assessment — Motors & Actuators',
    description:
      'Complete 5 engineering assessment items covering DC motor back-EMF, servo pulse timing, stepper modes, H-bridge switching, and PID feedback tuning.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 200,
    questions: [
      { id: 'm4-q1', number: 'Q1', title: 'DC Motor Stall Current Behavior', kind: 'calculate_verify', prompt: 'A brushed DC motor has armature resistance Ra = 2.4 Ω and is supplied with 12 V. When mechanically stalled (back-EMF = 0 V), what is the stall current in Amps?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'm1', typeId: 'dc_motor', label: 'DC Motor', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'Stall current', expected: 5.0, tolerance: 0.2, unit: 'A' }, maxPoints: 20, hints: [{ level: 1, title: 'Use Ohm’s Law at stall', clue: 'When the rotor cannot spin, back-EMF drops to zero.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'At stall, E_b = 0 V so I_stall = V / Ra = 12 / 2.4 = 5.0 A.', recommendation: 'Review Lesson 01 — DC Motors back-EMF and stall physics.' },
      { id: 'm4-q2', number: 'Q2', title: 'SG90 Servo Center Pulse Width', kind: 'select_component', prompt: 'On a standard 50 Hz (20 ms frame) SG90 servo motor, which HIGH pulse width commands the shaft straight to center (90°)?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 's1', typeId: 'servo_sg90', label: 'SG90', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: '500', label: '500 µs (0.5 ms)', detail: 'Far left stop (0°).' }, { id: '1500', label: '1,500 µs (1.5 ms)', detail: 'Center neutral (90°).' }, { id: '2500', label: '2,500 µs (2.5 ms)', detail: 'Far right stop (180°).' }, { id: '10000', label: '10,000 µs (10 ms)', detail: '50% duty cycle — out of range.' }], correctOptionId: '1500', maxPoints: 20, hints: [{ level: 1, title: 'Halfway between 500 and 2500', clue: 'Midpoint of the 500–2500 µs pulse range equals 90°.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: '1500 µs centers a standard 0–180° hobby servo inside the 20 ms (50 Hz) frame.', recommendation: 'Review Lesson 02 — Servo Motors PWM timing.' },
      { id: 'm4-q3', number: 'Q3', title: 'H-Bridge Active Brake State', kind: 'select_component', prompt: 'On an L298N H-bridge channel (ENA = HIGH), which IN1/IN2 combination applies Active Brake to stop the DC motor rapidly?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'd1', typeId: 'l298n_driver', label: 'L298N', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'hl', label: 'IN1 = HIGH, IN2 = LOW', detail: 'Drives forward.' }, { id: 'lh', label: 'IN1 = LOW, IN2 = HIGH', detail: 'Drives reverse.' }, { id: 'hh', label: 'IN1 = HIGH, IN2 = HIGH', detail: 'Shorts motor terminals together for dynamic braking.' }, { id: 'ena0', label: 'ENA = LOW', detail: 'High-Z freewheeling coast.' }], correctOptionId: 'hh', maxPoints: 20, hints: [{ level: 1, title: 'Opposing back-EMF', clue: 'Connecting both motor terminals to the same rail dissipates rotational energy.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'Setting both IN1 and IN2 HIGH (with ENA HIGH) connects both motor leads to +V, creating immediate dynamic braking.', recommendation: 'Review Lesson 04 — Motor Drivers H-bridge states.' },
      { id: 'm4-q4', number: 'Q4', title: 'Stepper Half-Step Resolution', kind: 'select_component', prompt: 'Why does switching a 4-phase stepper motor from Full-Step (4 states) to Half-Step (8 states) improve motion quality?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'st1', typeId: 'stepper_28byj', label: '28BYJ-48', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'res', label: 'Doubles angular resolution and smooths transitions', detail: 'Alternates single-coil and dual-coil excitation.' }, { id: 'volt', label: 'Doubles battery voltage automatically', detail: 'Acts like a boost converter.' }, { id: 'wire', label: 'Reduces required wires from 4 to 1', detail: 'Single-wire bus.' }, { id: 'emf', label: 'Eliminates all electrical inductance', detail: 'Zero coil reactance.' }], correctOptionId: 'res', maxPoints: 20, hints: [{ level: 1, title: 'Count the states per cycle', clue: 'Half-step interleaves two-coil states between single-coil states.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'Half-stepping doubles steps per revolution by alternating 1 and 2 energized coils, producing smoother, finer motion.', recommendation: 'Review Lesson 03 — Stepper Motors drive modes.' },
      { id: 'm4-q5', number: 'Q5', title: 'PID Integral Term Purpose', kind: 'select_component', prompt: 'When a closed-loop DC motor holds slightly below its target RPM under constant friction load, which PID term specifically accumulates past error to eliminate that steady-state droop?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'm1', typeId: 'dc_motor', label: 'DC Motor', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'kp', label: 'Proportional (Kp)', detail: 'Reacts strictly to instantaneous error.' }, { id: 'ki', label: 'Integral (Ki)', detail: 'Accumulates persistent error over time.' }, { id: 'kd', label: 'Derivative (Kd)', detail: 'Damps rapid rate-of-change.' }, { id: 'open', label: 'Open-Loop feedforward only', detail: 'Ignores measured RPM.' }], correctOptionId: 'ki', maxPoints: 20, hints: [{ level: 1, title: 'Memory of error', clue: 'The integral integrates e(t) over time to push residual error to zero.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'The Integral (Ki) term sums persistent error so drive effort keeps climbing until steady-state droop vanishes.', recommendation: 'Review Lesson 06 — Feedback Control Systems.' },
    ],
  },
  miniProject: {
    projectId: 'm4-project',
    moduleId: 'module-04',
    title: 'Automatic Robotics Motor Controller',
    subtitle: 'Unified actuator controller driving a DC motor, SG90 servo, or stepper through an L298N H-bridge with embedded PWM & direction firmware.',
    projectBrief:
      'Build a complete robotics motor controller bench combining an Arduino UNO, an L298N dual H-bridge driver, a DC drive motor, and an auxiliary SG90 steering servo (or stepper motor). Wire power, ground, PWM speed, and direction pins cleanly, then execute automated drive-cycle firmware.',
    availableInventory: [
      'arduino_uno',
      'esp32_devkit',
      'l298n_driver',
      'l293d_ic',
      'a4988_driver',
      'drv8825_driver',
      'dc_motor',
      'tt_gear_motor',
      'servo_sg90',
      'servo_mg996r',
      'stepper_28byj',
      'stepper_nema17',
      'rotary_encoder',
      'robot_wheel',
      'motor_mount',
      'potentiometer',
      'push_button',
      'battery_9v',
      'dc_bench_psu',
      'led_green',
      'resistor_220',
      'wire_mm',
      'wire_mf',
    ],
    initialScene: {
      mcuType: 'arduino_uno',
      components: [
        { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.8, 0, 0], rotationY: 0, locked: true },
        { instanceId: 'drv-1', typeId: 'l298n_driver', label: 'L298N Driver', position: [0.0, 0, -0.3], rotationY: 0 },
      ],
      wires: [],
    },
    defaultCode: `// Mini Project 04 — Automatic Robotics Motor Controller
const int ENA = 9;
const int IN1 = 7;
const int IN2 = 8;
const int SERVO_PIN = 6;

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(SERVO_PIN, OUTPUT);
  Serial.println("Motor Controller Armed.");
}

void loop() {
  // Forward cruise
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 200);
  analogWrite(SERVO_PIN, 128);
  Serial.println("Drive FWD 78% | Steer 90 deg");
  delay(900);

  // Active brake + steer check
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, 255);
  analogWrite(SERVO_PIN, 180);
  Serial.println("Brake | Steer 130 deg");
  delay(600);
}`,
    technicalRequirements: [
      'Include an Arduino UNO or ESP32 controller.',
      'Include an L298N dual H-bridge motor driver.',
      'Integrate a DC Motor plus an SG90 Servo or 28BYJ-48 Stepper.',
      'Wire logic, power, and motor outputs (≥5 wires total).',
    ],
    codingRequirements: [
      'Configure ENA, IN1, IN2, and steering/step pins as OUTPUT.',
      'Modulate motor speed via analogWrite() PWM.',
      'Log actuator state changes over Serial.',
    ],
    optionalHints: [
      { title: 'Common ground', detail: 'Link motor driver GND to Arduino GND so logic switching thresholds stay referenced.' },
      { title: 'Active brake', detail: 'Setting IN1 = HIGH and IN2 = HIGH stops the DC motor rapidly before reversing.' },
    ],
    validationRuleKeys: [
      { id: 'm4p-mcu', label: 'Controller board present', description: 'Arduino UNO or ESP32 placed on workbench.' },
      { id: 'm4p-drv', label: 'L298N motor driver present', description: 'H-bridge driver mounted to handle motor current.' },
      { id: 'm4p-mot', label: 'Primary drive motor present', description: 'DC Motor or Stepper integrated.' },
      { id: 'm4p-aux', label: 'Steering / auxiliary actuator present', description: 'SG90 Servo or second motor mounted.' },
      { id: 'm4p-wires', label: 'Motor harness complete (≥5 wires)', description: 'Control and output wires connected.' },
      { id: 'm4p-sim', label: 'Controller firmware verified', description: 'Simulation running cleanly.' },
    ],
    guidedSteps: [
      {
        id: 'm4p-s1',
        title: 'Place DC Drive Motor',
        instruction: 'Add a DC Motor from the inventory to connect to L298N OUT1/OUT2.',
        nexoLine: 'Welcome to the Automatic Robotics Motor Controller! Place a DC Motor beside the L298N driver.',
        highlightInventoryId: 'dc_motor',
        targetTypeId: 'dc_motor',
        checkType: 'component_placed',
        checkArg: 'dc_motor',
        successLine: 'DC drive motor placed!',
        mistakeHint: 'Choose DC Motor from the inventory.',
      },
      {
        id: 'm4p-s2',
        title: 'Add SG90 Steering Servo',
        instruction: 'Place an SG90 Servo for directional steering.',
        nexoLine: 'Now add an SG90 Servo motor so your robot controller can steer and drive together.',
        highlightInventoryId: 'servo_sg90',
        targetTypeId: 'servo_sg90',
        checkType: 'component_placed',
        checkArg: 'servo_sg90',
        successLine: 'SG90 servo added!',
        mistakeHint: 'Select SG90 Servo from the inventory.',
      },
      {
        id: 'm4p-s3',
        title: 'Wire H-Bridge & Actuator Harness',
        instruction: 'Wire Arduino D9/D7/D8 → L298N, L298N OUT1/OUT2 → DC Motor, and D6 → Servo (≥5 wires).',
        nexoLine: 'Connect the PWM/direction lines to L298N and output leads to your motors (at least 5 wires).',
        cameraPreset: 'overview',
        checkType: 'wire_count',
        checkArg: 5,
        successLine: 'Actuator harness connected!',
        mistakeHint: 'Connect at least 5 terminal-to-terminal wires across the MCU, L298N, and motors.',
      },
      {
        id: 'm4p-s4',
        title: 'Run Controller Firmware',
        instruction: 'Execute the PWM drive & brake cycle sketch.',
        nexoLine: 'Open the Code tab and hit Run Code to test your Automatic Robotics Motor Controller!',
        cameraPreset: 'mcu',
        checkType: 'code_ran',
        successLine: 'Step completed: Motor controller firmware running. Run final project verification when ready.',
        mistakeHint: 'Press Run Code to start the controller simulation.',
      },
    ],
    skills: ['H-Bridge Drivers', 'PWM Speed Control', 'Servo Steering', 'Embedded Robotics'],
    milestones: ['Drive Motor', 'Steering Servo', 'Power Harness', 'Drive Cycle Code'],
    xpReward: 0,
  },
};
