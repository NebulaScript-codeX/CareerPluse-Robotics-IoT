import type { CourseModule } from '../../platform/types/platform';

export const MODULE_06: CourseModule = {
  moduleId: 'module-06',
  number: '06',
  title: 'Robotics Programming',
  shortTitle: 'Programming',
  description:
    'Program virtual robots with Python, Embedded C++, and MicroPython, read live simulated sensors, write obstacle-avoidance control loops, and debug real execution errors systematically.',
  duration: '6 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm6-l1',
      moduleId: 'module-06',
      number: '01',
      title: 'Python for Robotics',
      duration: '40 min',
      summary:
        'Write and execute safe robotics Python scripts using variables, conditionals, loops, functions, and live sensor reads that visibly drive a virtual mobile robot.',
      learningObjectives: [
        'Use variables, conditionals, loops, and functions to structure robot movement scripts.',
        'Read simulated distance sensor values and branch robot behavior accordingly.',
        'Inspect live runtime variables and console output after executing Python code.',
      ],
      learningMission: 'Modify the Python movement script, drag the obstacle distance slider above and below 20 cm, and run both paths inside the virtual robot preview.',
      realWorldApplications: ['ROS 2 Python robot nodes', 'Automated lab test scripting', 'Rapid autonomy prototyping'],
      commonMistakes: ['Ignoring indentation inside if/else blocks', 'Using undefined variable names inside f-strings'],
      contentSections: [
        {
          heading: 'Event-Driven Robot Scripting',
          body: 'Robotics scripts follow a clear sense–decide–act loop: sample sensor data into variables, evaluate threshold conditions, and command linear or turning motions.',
        },
      ],
      componentReferences: ['mobile_robot_base', 'esp32_devkit', 'hc_sr04'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Execute your Python robotics script and observe robot motion.',
      xpReward: 75,
    },
    {
      lessonId: 'm6-l2',
      moduleId: 'module-06',
      number: '02',
      title: 'Embedded C++',
      duration: '40 min',
      summary:
        'Write Arduino-compatible C++ using setup(), loop(), pinMode(), digitalWrite(), analogWrite() PWM, and Serial debugging inside the CareerPluse hardware emulator.',
      learningObjectives: [
        'Structure bare-metal firmware around one-time setup() and cyclic loop() execution.',
        'Drive simulated LEDs and PWM motor speed lines from Embedded C++.',
        'Interpret Serial Monitor telemetry to confirm pin timing and duty cycles.',
      ],
      learningMission: 'Edit the D9 motor PWM duty cycle in Embedded C++, click Compile & Step, and confirm both hardware bar and Serial output update.',
      realWorldApplications: ['Real-time motor controllers', 'Industrial PLC & servo firmware', 'Low-latency sensor hubs'],
      commonMistakes: ['Forgetting pinMode(pin, OUTPUT) inside setup()', 'Passing values above 255 into 8-bit analogWrite()'],
      contentSections: [
        {
          heading: 'setup() vs loop() Lifecycle',
          body: 'Microcontrollers have no desktop OS exit; setup() configures pin directions and Serial baud rate once at boot, then loop() repeats deterministically until power-off.',
        },
      ],
      componentReferences: ['arduino_uno', 'l298n_driver', 'dc_motor', 'voltage_regulator_5v'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Compile and step the Embedded C++ workstation sketch.',
      xpReward: 75,
    },
    {
      lessonId: 'm6-l3',
      moduleId: 'module-06',
      number: '03',
      title: 'MicroPython',
      duration: '40 min',
      summary:
        'Control ESP32 DevKit V1 hardware using MicroPython machine.Pin, PWM, and 12-bit ADC objects while visualizing live square-wave PWM output and status LEDs.',
      learningObjectives: [
        'Instantiate ESP32 Pin, PWM, and ADC objects in MicroPython syntax.',
        'Scale 12-bit ADC inputs (0–4095) cleanly to 10-bit PWM duty cycles (0–1023).',
        'Verify GPIO34 input voltage limits (strictly 3.3V max on ESP32).',
      ],
      learningMission: 'Sweep the 12-bit GPIO34 analog slider across low and high values, execute MicroPython, and watch the PWM waveform and GPIO2 LED respond.',
      realWorldApplications: ['Wi-Fi IoT sensor nodes', 'Interactive ESP32 robotics controllers', 'Fast hardware bring-up in REPL'],
      commonMistakes: ['Feeding 5V signals straight into 3.3V ESP32 GPIO pins', 'Mixing Arduino 8-bit PWM (0–255) with MicroPython 10-bit duty (0–1023)'],
      contentSections: [
        {
          heading: '12-Bit ADC to 10-Bit PWM Scaling',
          body: 'Dividing the ESP32 12-bit ADC reading (0–4095) by 4 maps smoothly onto the 10-bit PWM duty register (0–1023) without clipping.',
        },
      ],
      componentReferences: ['esp32_devkit', 'voltage_regulator_5v', 'potentiometer'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Execute MicroPython GPIO/PWM/ADC code on ESP32.',
      xpReward: 75,
    },
    {
      lessonId: 'm6-l4',
      moduleId: 'module-06',
      number: '04',
      title: 'Sensor Programming',
      duration: '40 min',
      summary:
        'Sample live simulated ultrasonic distance, DHT22 temperature, LDR light, PIR motion, and 5-channel IR line array readings, apply threshold alerts, and plot live telemetry charts.',
      learningObjectives: [
        'Read digital and analog simulated sensors directly from program code.',
        'Combine multiple sensor conditions with logical `or` / `and` alerts.',
        'Monitor time-series sensor behavior on a live telemetry chart.',
      ],
      learningMission: 'Adjust HC-SR04 distance below 18 cm or toggle PIR motion, run your sensor script, and verify live alert triggering and chart updates.',
      realWorldApplications: ['Environmental telemetry stations', 'Smart home safety monitors', 'Autonomous robot perception pipelines'],
      commonMistakes: ['Using static hardcoded constants instead of reading live sensor inputs', 'Forgetting debounce or hysteresis near switching thresholds'],
      contentSections: [
        {
          heading: 'Live Perception Loops',
          body: 'Robust robotics code validates every reading against safe bounds before acting, preventing false emergency stops from transient noise spikes.',
        },
      ],
      componentReferences: ['hc_sr04', 'dht22_sensor', 'line_sensor_array', 'pir_sensor', 'ldr_module'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      associatedPracticalId: 'm6-lab-01',
      completionCriteria: 'Execute live multi-sensor reading code and plot telemetry.',
      xpReward: 75,
    },
    {
      lessonId: 'm6-l5',
      moduleId: 'module-06',
      number: '05',
      title: 'Robot Control Algorithms',
      duration: '45 min',
      summary:
        'Design and execute autonomous obstacle-avoidance control loops inside a live 3D mobile robot arena with movable obstacles and trajectory tracking.',
      learningObjectives: [
        'Translate ultrasonic clearance readings into differential-drive steering maneuvers.',
        'Explain open-loop vs closed-loop sensor feedback behavior.',
        'Test robot navigation against changing obstacle positions.',
      ],
      learningMission: 'Slide the golden obstacle block close and far along the 3D arena, execute the control loop, and verify the robot reacts autonomously.',
      realWorldApplications: ['Autonomous mobile robot (AMR) navigation', 'Line-following PID controllers', 'Warehouse collision avoidance'],
      commonMistakes: ['Writing long blocking delays that blind sensors during turns', 'Commanding forward motion without checking minimum stopping distance'],
      contentSections: [
        {
          heading: 'Sense–Plan–Act Autonomy',
          body: 'Autonomous robots continuously compare measured sensor clearance against safety setpoints, choosing straight motion when clear and reversing/pivoting when blocked.',
        },
      ],
      componentReferences: ['mobile_robot_base', 'hc_sr04', 'line_sensor_array', 'l298n_driver'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      associatedPracticalId: 'm6-lab-02',
      completionCriteria: 'Run the 3D obstacle-avoidance loop against multiple obstacle positions.',
      xpReward: 85,
    },
    {
      lessonId: 'm6-l6',
      moduleId: 'module-06',
      number: '06',
      title: 'Programming and Debugging',
      duration: '40 min',
      summary:
        'Diagnose syntax, runtime, and logical control-loop bugs using structured error diagnostics, variable inspection, and step-by-step execution tracing.',
      learningObjectives: [
        'Distinguish syntax errors, runtime exceptions (e.g. ZeroDivisionError), and silent logic errors.',
        'Trace line-by-line execution to isolate where actual behavior diverges from intent.',
        'Verify every bug fix against realistic sensor test cases.',
      ],
      learningMission: 'Solve all 3 debugging cases (inverted condition, divide-by-zero, and undefined variable typo) inside the Debugging Workstation.',
      realWorldApplications: ['Firmware bring-up & field triage', 'Automated CI regression checks', 'Control-loop fault isolation'],
      commonMistakes: ['Guessing random edits instead of reading line numbers and error types', 'Assuming zero syntax errors means zero logic bugs'],
      contentSections: [
        {
          heading: 'Systematic Robotics Fault Isolation',
          body: 'Always read the exact error line and type first, verify variable values right before branching decisions, and test boundary conditions such as zero speed or minimum distance.',
        },
      ],
      componentReferences: ['arduino_uno', 'esp32_devkit', 'mobile_robot_base'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      associatedPracticalId: 'm6-lab-03',
      completionCriteria: 'Identify and fix all 3 real debugging cases.',
      xpReward: 80,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm6-lab-01',
      moduleId: 'module-06',
      lessonId: 'm6-l4',
      number: 'Lab 01',
      title: 'Read Simulated Sensor Data',
      objective: 'Wire an HC-SR04 or 5-channel line array to Arduino UNO/ESP32, write sensor-reading code, execute it, and monitor live Serial telemetry.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 01 — Read Simulated Sensor Telemetry
const int TRIG_PIN = 9;
const int ECHO_PIN = 10;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.println("Sensor Telemetry Ready");
}

void loop() {
  int raw = analogRead(A0);
  Serial.print("Sensor Raw: ");
  Serial.println(raw);
  delay(500);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.6, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'usr-1', typeId: 'hc_sr04', label: 'HC-SR04 Sensor', position: [0.5, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'arduino_nano', 'arduino_mega', 'esp32_devkit', 'nodemcu_esp8266', 'rpi_pico', 'hc_sr04', 'line_sensor_array', 'ir_obstacle_module', 'pir_sensor', 'dht22_sensor', 'mpu6050_imu', 'lcd_16x2', 'keypad_4x4', 'supply_3v3', 'resistor_1k', 'logic_analyzer', 'breadboard', 'wire_mm', 'wire_mf', 'wire_ff'],
      guidedSteps: [
        {
          id: 'm6l1-s1',
          title: 'Wire Sensor Power & Signal',
          instruction: 'Connect at least 3 wires between the MCU and sensor (VCC, GND, Signal).',
          nexoLine: 'Wire VCC, GND, and signal pins between your Arduino UNO and sensor module.',
          targetInstanceId: 'usr-1',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'Sensor wiring complete!',
          mistakeHint: 'Connect at least 3 jumper wires.',
        },
        {
          id: 'm6l1-s2',
          title: 'Execute Sensor Code',
          instruction: 'Open Code tab and click Run Code to read live Serial telemetry.',
          nexoLine: 'Click Run Code to stream simulated sensor values onto the Serial Monitor!',
          checkType: 'code_ran',
          successLine: 'Step completed: Sensor code executed. Check remaining requirements and run final verification.',
          mistakeHint: 'Click Run Code to execute your sketch.',
        },
      ],
      freeBuildNotes: ['Try adding the 5-channel Line Sensor Array or switching to ESP32 DevKit.'],
      simulationRules: ['Validate sensor connections before trusting Serial values.'],
      validationCriteria: [
        { id: 'v-m6l1-sen', label: 'Controller & sensor present', checkKey: 'has_sensor_mcu' },
        { id: 'v-m6l1-w', label: 'Sensor wired (≥3 connections)', checkKey: 'wire_count_3' },
        { id: 'v-m6l1-c', label: 'Code executed & running', checkKey: 'sim_running' },
      ],
      skills: ['Sensor Interfacing', 'Serial Telemetry', 'Embedded I/O'],
      xpReward: 120,
    },
    {
      practicalId: 'm6-lab-02',
      moduleId: 'module-06',
      lessonId: 'm6-l5',
      number: 'Lab 02',
      title: 'Program Robot Movement',
      objective: 'Wire a 2WD Mobile Robot platform through an L298N driver to your microcontroller and run autonomous PWM movement commands.',
      duration: '30 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 02 — Program Mobile Robot Movement
const int ENA = 9;
const int IN1 = 7;
const int IN2 = 8;

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  Serial.println("Mobile Robot Ready");
}

void loop() {
  // Drive Forward
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 200);
  Serial.println("CMD: FORWARD 78%");
  delay(900);
  // Pivot Turn
  analogWrite(ENA, 120);
  Serial.println("CMD: TURN 47%");
  delay(600);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.8, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'drv-1', typeId: 'l298n_driver', label: 'L298N Driver', position: [-0.2, 0, 0], rotationY: 0 },
          { instanceId: 'bot-1', typeId: 'mobile_robot_base', label: 'Mobile Robot', position: [2.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'arduino_mega', 'esp32_devkit', 'stm32_bluepill', 'rpi_4', 'mobile_robot_base', 'l298n_driver', 'tb6612fng_driver', 'pca9685_servo_driver', 'l293d_ic', 'relay_module_5v', 'continuous_servo', 'voltage_regulator_5v', 'boost_converter', 'terminal_block', 'toggle_switch', 'diode_1n4007', 'hc_sr04', 'line_sensor_array', 'mpu6050_imu', 'battery_4aa', 'battery_9v', 'jst_connector', 'pin_header', 'wire_mm', 'wire_mf', 'wire_ff'],
      guidedSteps: [
        {
          id: 'm6l2-s1',
          title: 'Wire Driver & Robot Motors',
          instruction: 'Connect at least 4 wires linking MCU → L298N → Mobile Robot motors.',
          nexoLine: 'Connect the PWM/direction pins to L298N and drive leads to your mobile robot base.',
          checkType: 'wire_count',
          checkArg: 4,
          successLine: 'Drive harness wired!',
          mistakeHint: 'Connect at least 4 wires across MCU, driver, and robot.',
        },
        {
          id: 'm6l2-s2',
          title: 'Run Movement Firmware',
          instruction: 'Compile & Run the robot movement sketch.',
          nexoLine: 'Now hit Run Code to test forward and turn commands!',
          checkType: 'code_ran',
          successLine: 'Robot movement firmware running!',
          mistakeHint: 'Press Run Code to start the simulation.',
        },
      ],
      freeBuildNotes: ['Add an LM2596 Buck Regulator to model a dedicated regulated 5V logic rail.'],
      simulationRules: ['Always drive robot DC motors through an H-bridge driver.'],
      validationCriteria: [
        { id: 'v-m6l2-bot', label: 'Mobile robot & driver present', checkKey: 'has_robot_driver' },
        { id: 'v-m6l2-w', label: 'Motor harness wired (≥4)', checkKey: 'wire_count_4' },
        { id: 'v-m6l2-c', label: 'Movement firmware running', checkKey: 'sim_running' },
      ],
      skills: ['Robot Control', 'PWM Drive', 'Hardware Wiring'],
      xpReward: 120,
    },
    {
      practicalId: 'm6-lab-03',
      moduleId: 'module-06',
      lessonId: 'm6-l6',
      number: 'Lab 03',
      title: 'Debug a Control Loop',
      objective: 'Inspect a faulty motor control sketch missing proper pin configuration, correct the error, compile cleanly, and verify active hardware output.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 03 — Debug This Control Loop
const int MOTOR_PIN = 9;
const int STATUS_LED = 13;

void setup() {
  Serial.begin(9600);
  // BUG: Verify pinMode declarations and PWM range (0..255)
  pinMode(STATUS_LED, OUTPUT);
  Serial.println("Debug target loaded");
}

void loop() {
  digitalWrite(STATUS_LED, HIGH);
  analogWrite(MOTOR_PIN, 180);
  Serial.println("Loop active");
  delay(600);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.4, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'led-1', typeId: 'led_green', label: 'Status LED', position: [0.6, 0, 0], rotationY: 0 },
          { instanceId: 'r-1', typeId: 'resistor_220', label: '220Ω Resistor', position: [2.0, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'esp32_devkit', 'led_green', 'led_yellow', 'led_red', 'resistor_100', 'resistor_220', 'resistor_330', 'logic_analyzer', 'breadboard', 'wire_mm'],
      guidedSteps: [
        {
          id: 'm6l3-s1',
          title: 'Wire Status Output',
          instruction: 'Wire D13 → Resistor → LED → GND (≥3 wires).',
          nexoLine: 'Wire up the status LED so you can visually verify your corrected control loop.',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'Debug status indicator wired!',
          mistakeHint: 'Connect at least 3 wires.',
        },
        {
          id: 'm6l3-s2',
          title: 'Fix & Execute Loop',
          instruction: 'Add pinMode(MOTOR_PIN, OUTPUT); and press Run Code.',
          nexoLine: 'Fix the missing pinMode line inside setup() and hit Run Code!',
          checkType: 'code_ran',
          successLine: 'Step completed: Control loop executed cleanly. Run final verification to complete the lab.',
          mistakeHint: 'Execute your corrected code.',
        },
      ],
      freeBuildNotes: ['Try injecting a syntax error to observe clear line-level diagnostics in the console.'],
      simulationRules: ['Check pinMode(), PWM limits, and variable names before validating.'],
      validationCriteria: [
        { id: 'v-m6l3-w', label: 'Status circuit wired (≥3)', checkKey: 'wire_count_3' },
        { id: 'v-m6l3-c', label: 'Debugged sketch runs cleanly', checkKey: 'sim_running' },
      ],
      skills: ['Debugging', 'Control Loops', 'Fault Isolation'],
      xpReward: 120,
    },
  ],
  assessment: {
    assessmentId: 'm6-assessment',
    moduleId: 'module-06',
    title: 'Module 06 Assessment — Robotics Programming',
    description:
      'Complete 5 programming & debugging assessment items covering Arduino PWM scaling, ESP32 12-bit ADC mapping, sensor thresholds, control logic, and live wiring validation.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 200,
    questions: [
      { id: 'm6-q1', number: 'Q1', title: 'Arduino 8-Bit PWM Duty Cycle', kind: 'calculate_verify', prompt: 'You call analogWrite(9, 128) on an Arduino UNO (8-bit PWM range 0–255). What approximate duty cycle percentage is produced?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'u1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'PWM duty cycle', expected: 50, tolerance: 2, unit: '%' }, maxPoints: 20, hints: [{ level: 1, title: '8-Bit Scaling', clue: 'Compute (128 / 255) × 100%.', diagnosticAction: 'highlight_principle', penaltyPoints: 4 }], explanation: '128 / 255 ≈ 50.2% duty cycle.', recommendation: 'Review Lesson 02 — Embedded C++.', skillsTested: ['PWM Programming'] },
      { id: 'm6-q2', number: 'Q2', title: 'ESP32 MicroPython ADC to PWM Scaling', kind: 'calculate_verify', prompt: 'An ESP32 12-bit ADC reads 2048. When mapped to a 10-bit MicroPython PWM duty value via int(raw / 4), what duty value is written?', scenario: { mcuType: 'esp32_devkit', components: [{ instanceId: 'e1', typeId: 'esp32_devkit', label: 'ESP32 DevKit', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'PWM duty value', expected: 512, tolerance: 4, unit: '/ 1023' }, maxPoints: 20, hints: [{ level: 1, title: 'Bit Shift Scaling', clue: 'Divide 12-bit ADC reading (2048) by 4 to map to 10-bit PWM.', diagnosticAction: 'highlight_principle', penaltyPoints: 4 }], explanation: 'int(2048 / 4) = 512 (≈ 50% duty cycle).', recommendation: 'Review Lesson 03 — MicroPython.', skillsTested: ['MicroPython'] },
      { id: 'm6-q3', number: 'Q3', title: 'Ultrasonic Stopping Margin', kind: 'calculate_verify', prompt: 'A robot traveling at 40 cm/s needs 0.5 s to react and pivot. What minimum sensor alert threshold (in cm) prevents collision?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 's1', typeId: 'hc_sr04', label: 'HC-SR04', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'Min threshold', expected: 20, tolerance: 1, unit: 'cm' }, maxPoints: 20, hints: [{ level: 1, title: 'Kinematic Formula', clue: 'Use Distance = speed × reaction time.', diagnosticAction: 'highlight_principle', penaltyPoints: 4 }], explanation: '40 cm/s × 0.5 s = 20 cm minimum reaction clearance.', recommendation: 'Review Lesson 05 — Robot Control Algorithms.', skillsTested: ['Control Algorithms'] },
      { id: 'm6-q4', number: 'Q4', title: 'ESP32 Logic Voltage Safety Limit', kind: 'calculate_verify', prompt: 'What is the maximum safe continuous GPIO input voltage for an ESP32 DevKit V1 in Volts?', scenario: { mcuType: 'esp32_devkit', components: [{ instanceId: 'e2', typeId: 'esp32_devkit', label: 'ESP32', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'Max GPIO voltage', expected: 3.3, tolerance: 0.15, unit: 'V' }, maxPoints: 20, hints: [{ level: 1, title: 'Logic Level Check', clue: 'ESP32 is strictly a 3.3V logic microcontroller.', diagnosticAction: 'highlight_principle', penaltyPoints: 4 }], explanation: 'ESP32 GPIOs tolerate 3.3V max; use a resistor divider for 5V sensor echo pins.', recommendation: 'Review Lesson 03 — MicroPython.', skillsTested: ['Hardware Interfacing'] },
      { id: 'm6-q5', number: 'Q5', title: 'Build Programmable Robot Hardware Stack', kind: 'build_verify', prompt: 'Place a Mobile Robot Base, an L298N Motor Driver, and an HC-SR04 Sensor alongside the Arduino UNO.', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'u1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.4, 0, 0], rotationY: 0, locked: true }], wires: [] }, availableInventory: ['mobile_robot_base', 'l298n_driver', 'hc_sr04', 'wire_mm'], requiredComponents: [{ id: 'm6q5-base', label: 'Mobile Robot Base placed', acceptedTypes: ['mobile_robot_base'], minCount: 1 }, { id: 'm6q5-drv', label: 'L298N Driver placed', acceptedTypes: ['l298n_driver'], minCount: 1 }, { id: 'm6q5-sr', label: 'HC-SR04 Sensor placed', acceptedTypes: ['hc_sr04'], minCount: 1 }], maxPoints: 20, hints: [{ level: 1, title: 'Required Hardware Stack', clue: 'Add Mobile Robot Base, L298N Driver, and HC-SR04 from the inventory.', diagnosticAction: 'pulse_region', penaltyPoints: 4 }], explanation: 'A programmable mobile robot pairs a controller with an H-bridge motor driver, mobile base, and perception sensor.', recommendation: 'Review Practical Lab 02 — Program Robot Movement.', skillsTested: ['Hardware Stack Assembly'] },
    ],
  },
  miniProject: {
    projectId: 'm6-project',
    moduleId: 'module-06',
    title: 'Programmable Virtual Mobile Robot',
    subtitle: 'Assemble, wire, program, and validate a complete autonomous mobile robot with MCU, motor driver, sensors, regulated power, and embedded control firmware.',
    projectBrief:
      'Integrate an Arduino UNO, Nano, or ESP32 DevKit with an L298N/L293D driver, 2WD mobile robot platform, ultrasonic or line-following sensors, regulated 5V buck power, and embedded control firmware. Execute, debug, and validate full hardware + code behavior.',
    availableInventory: [
      'arduino_uno',
      'arduino_nano',
      'arduino_mega',
      'esp32_devkit',
      'nodemcu_esp8266',
      'rpi_pico',
      'stm32_bluepill',
      'rpi_4',
      'mobile_robot_base',
      'chassis_acrylic',
      'tt_gear_motor',
      'continuous_servo',
      'robot_wheel',
      'caster_wheel',
      'ball_caster',
      'motor_mount',
      'bracket_l',
      'l298n_driver',
      'tb6612fng_driver',
      'pca9685_servo_driver',
      'l293d_ic',
      'relay_module_5v',
      'hc_sr04',
      'ir_obstacle_module',
      'line_sensor_array',
      'pir_sensor',
      'dht22_sensor',
      'mpu6050_imu',
      'rotary_encoder',
      'lcd_16x2',
      'keypad_4x4',
      'supply_3v3',
      'battery_4aa',
      'battery_9v',
      'dc_bench_psu',
      'voltage_regulator_5v',
      'boost_converter',
      'toggle_switch',
      'diode_1n4007',
      'terminal_block',
      'pin_header',
      'jst_connector',
      'breadboard',
      'led_green',
      'led_yellow',
      'buzzer',
      'push_button',
      'resistor_100',
      'resistor_220',
      'resistor_330',
      'resistor_1k',
      'logic_analyzer',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: {
      mcuType: 'arduino_uno',
      components: [
        { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.8, 0, 0], rotationY: 0, locked: true },
      ],
      wires: [],
    },
    defaultCode: `// Mini Project 06 — Programmable Virtual Mobile Robot
const int ENA = 9;
const int IN1 = 7;
const int IN2 = 8;
const int STATUS_LED = 13;

void setup() {
  Serial.begin(9600);
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  Serial.println("Autonomous Mobile Robot Boot OK");
}

void loop() {
  digitalWrite(STATUS_LED, HIGH);
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 190);
  Serial.println("MODE: CRUISE FORWARD");
  delay(800);
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, 130);
  Serial.println("MODE: OBSTACLE AVOID TURN");
  delay(500);
}`,
    technicalRequirements: [
      'Integrate an Arduino UNO, Nano, or ESP32 DevKit controller',
      'Mount a Mobile Robot Base platform and L298N/L293D motor driver',
      'Add a perception sensor (HC-SR04, Line Array, IR, PIR, or Encoder)',
      'Wire at least 5 clean harness connections with zero short circuits',
    ],
    codingRequirements: [
      'Configure pinMode() and Serial telemetry in setup()',
      'Drive PWM speed and direction control cleanly inside loop()',
    ],
    optionalHints: [
      { title: 'Include a Dedicated Driver', detail: 'Route MCU PWM/direction pins to L298N or L293D — never directly to motors.' },
      { title: 'Add Live Perception', detail: 'Include HC-SR04 or 5-Channel Line Array for obstacle avoidance or line tracking.' },
      { title: 'Test Power Regulation', detail: 'Use the LM2596 5V Buck Regulator between high-voltage battery packs and logic boards.' },
    ],
    validationRuleKeys: [
      { id: 'm6p-mcu', label: 'Programmable controller active', description: 'Arduino UNO, Nano, or ESP32 placed.' },
      { id: 'm6p-bot', label: 'Mobile robot platform & driver integrated', description: 'Robot base and H-bridge driver mounted.' },
      { id: 'm6p-sen', label: 'Perception sensor mounted', description: 'Ultrasonic, IR, PIR, Line Array, or Encoder present.' },
      { id: 'm6p-wires', label: 'Control & sensor harness wired (≥5)', description: 'Five or more valid connections.' },
      { id: 'm6p-sim', label: 'Control firmware verified live', description: 'Sketch compiles and runs cleanly.' },
    ],
    guidedSteps: [
      {
        id: 'm6p-s1',
        title: 'Place Mobile Robot Base',
        instruction: 'Add the 2WD Mobile Robot Base platform beside the controller.',
        nexoLine: 'Welcome to the Programmable Virtual Mobile Robot project! Place the Mobile Robot Base now.',
        highlightInventoryId: 'mobile_robot_base',
        targetTypeId: 'mobile_robot_base',
        checkType: 'component_placed',
        checkArg: 'mobile_robot_base',
        successLine: 'Mobile robot platform added!',
        mistakeHint: 'Select Mobile Robot from inventory.',
      },
      {
        id: 'm6p-s2',
        title: 'Add Motor Driver & Sensor',
        instruction: 'Place an L298N motor driver and an HC-SR04 or Line Array sensor.',
        nexoLine: 'Add an L298N Driver so your controller can safely command both drive motors.',
        highlightInventoryId: 'l298n_driver',
        targetTypeId: 'l298n_driver',
        checkType: 'component_placed',
        checkArg: 'l298n_driver',
        successLine: 'Motor driver added!',
        mistakeHint: 'Select L298N Driver from inventory.',
      },
      {
        id: 'm6p-s3',
        title: 'Wire Control & Sensor Harness',
        instruction: 'Connect at least 5 wires linking MCU, driver, sensor, and robot base.',
        nexoLine: 'Wire the control, power, and sensor connections across your mobile robot (≥5 wires).',
        checkType: 'wire_count',
        checkArg: 5,
        successLine: 'Autonomous harness wired!',
        mistakeHint: 'Connect at least 5 wires.',
      },
      {
        id: 'm6p-s4',
        title: 'Execute Control Firmware',
        instruction: 'Compile & Run your control algorithm sketch to validate live output.',
        nexoLine: 'Open the Code tab and hit Run Code to verify your Programmable Virtual Mobile Robot!',
        checkType: 'code_ran',
        successLine: 'Step completed: Control sketch executed. Run final project verification when ready.',
        mistakeHint: 'Press Run Code to execute your firmware.',
      },
    ],
    skills: ['Robotics Programming', 'Python & C++', 'Autonomous Navigation', 'Debugging'],
    milestones: ['Platform & Driver', 'Sensor Perception', 'Control Wiring', 'Firmware Validation'],
    xpReward: 0,
  },
};
