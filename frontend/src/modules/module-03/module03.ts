import type { CourseModule } from '../../platform/types/platform';

export const MODULE_03: CourseModule = {
  moduleId: 'module-03',
  number: '03',
  title: 'Sensors & Smart Detection',
  shortTitle: 'Sensors',
  description:
    'Interface ultrasonic rangefinders, infrared proximity modules, DHT11/DHT22 climate sensors, PIR motion detectors, and LDR light dividers with calibration and alert logic.',
  duration: '5 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm3-l1',
      moduleId: 'module-03',
      number: '01',
      title: 'Ultrasonic Sensors',
      duration: '35 min',
      summary:
        'Measure non-contact distance using the HC-SR04 40 kHz transmitter/receiver pair, acoustic Time-of-Flight physics, and surface angle deflection.',
      learningObjectives: [
        'Explain how a 10 µs TRIG pulse initiates an eight-cycle 40 kHz ultrasonic burst.',
        'Compute distance accurately using d = (t_echo × 0.0343 cm/µs) / 2.',
        'Predict echo timeout faults caused by steep target deflection angles or out-of-range surfaces.',
      ],
      learningMission: 'Explore the 3D HC-SR04 wave chamber, test target angles, and launch Practical Lab 01 to measure obstacle distance live.',
      realWorldApplications: ['Autonomous robot obstacle avoidance', 'Liquid tank level sensing', 'Smart parking bay detectors'],
      commonMistakes: ['Forgetting to divide round-trip echo time by 2', 'Expecting reliable echoes from steeply angled soft foam surfaces'],
      contentSections: [
        {
          heading: 'Acoustic Time-of-Flight (TOF)',
          body: 'The HC-SR04 emits an inaudible 40 kHz burst from the TX transducer and listens on RX until the reflection returns. Because sound travels at roughly 343 m/s (0.0343 cm/µs) at 20 °C, dividing the round-trip duration by 2 yields one-way distance.',
          keyPoints: [
            'Operating range: 2 cm to 400 cm.',
            'Minimum trigger pulse width: 10 µs HIGH on TRIG.',
            'ECHO pin stays HIGH for the exact round-trip travel duration.',
          ],
          formula: {
            label: 'One-Way Distance',
            expression: 'distance_cm = (echo_us × 0.0343) / 2',
            note: 'Speed of sound varies slightly with air temperature (~0.6 m/s per °C).',
          },
        },
      ],
      componentReferences: ['hc_sr04', 'arduino_uno', 'supply_5v', 'breadboard'],
      interactiveDemoType: 'pwm_adc',
      knowledgeChecks: [],
      associatedPracticalId: 'm3-lab-01',
      completionCriteria: 'Complete all interactive activities in the Ultrasonic Sensor lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm3-l2',
      moduleId: 'module-03',
      number: '02',
      title: 'Infrared Sensors',
      duration: '30 min',
      summary:
        'Master IR emitter/photodiode reflection, surface reflectivity effects, comparator potentiometer tuning, and digital vs analog output behavior.',
      learningObjectives: [
        'Distinguish the clear IR LED emitter from the dark photodiode receiver.',
        'Predict how matte black, cardboard, white paper, and foil alter reflected signal strength.',
        'Tune an LM393 comparator threshold to produce clean digital obstacle triggers.',
      ],
      learningMission: 'Test four surface materials in the 3D IR lab and tune the comparator threshold pot to eliminate false triggers.',
      realWorldApplications: ['Line-following robot arrays', 'Factory conveyor object counters', 'Automated hand sanitizers and faucets'],
      commonMistakes: ['Treating matte black absorption surfaces like bright white reflectors', 'Ignoring ambient sunlight IR interference'],
      contentSections: [
        {
          heading: 'Reflection Intensity & Comparator Threshold',
          body: 'Active IR obstacle sensors illuminate a target with 940 nm infrared light. The returning beam strikes a photodiode whose voltage rises with reflectivity. An onboard LM393 comparator converts that analog level (AO) against a potentiometer threshold into a crisp digital alert (DO).',
          keyPoints: [
            'White paper and foil reflect strongly; matte black absorbs IR energy.',
            'Turning the threshold potentiometer shifts the DO trigger point.',
          ],
        },
      ],
      componentReferences: ['digital_sensor', 'analog_sensor', 'arduino_uno'],
      interactiveDemoType: 'component_gallery',
      knowledgeChecks: [],
      completionCriteria: 'Complete all interactive IR sensor activities.',
      xpReward: 65,
    },
    {
      lessonId: 'm3-l3',
      moduleId: 'module-03',
      number: '03',
      title: 'Temperature & Humidity Sensors',
      duration: '35 min',
      summary:
        'Compare DHT11 and DHT22 single-wire climate sensors across range, accuracy, resolution, and sampling stability on a live telemetry chart.',
      learningObjectives: [
        'Compare operating ranges and tolerances between DHT11 and DHT22.',
        'Recognize range clamping when conditions exceed DHT11 limits (0–50 °C, 20–80 %RH).',
        'Respect single-wire polling intervals (1 Hz for DHT11, 0.5 Hz for DHT22).',
      ],
      learningMission: 'Push temperature and humidity outside DHT11 limits in the 3D comparison lab, then launch Practical Lab 02.',
      realWorldApplications: ['Smart greenhouse climate automation', 'Cold-chain warehouse logging', 'Server rack thermal alarms'],
      commonMistakes: ['Polling a DHT22 faster than once every 2 seconds', 'Using DHT11 for freezing sub-zero monitoring'],
      contentSections: [
        {
          heading: 'Choosing Between DHT11 and DHT22',
          body: 'Both modules pair a capacitive humidity element with a thermistor behind a protective perforated housing. The white DHT22 resolves 0.1 °C across −40 °C to +80 °C and 0–100 %RH, while the lower-cost blue DHT11 is limited to 0–50 °C and 20–80 %RH.',
        },
      ],
      componentReferences: ['dht11_sensor', 'dht22_sensor', 'arduino_uno'],
      interactiveDemoType: 'series_parallel',
      knowledgeChecks: [],
      associatedPracticalId: 'm3-lab-02',
      completionCriteria: 'Complete the DHT11 vs DHT22 comparison lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm3-l4',
      moduleId: 'module-03',
      number: '04',
      title: 'Motion Detection',
      duration: '30 min',
      summary:
        'Visualize passive infrared (PIR HC-SR501) Fresnel lens cones, sensitivity tuning, hold-time latching, and thermal false triggers.',
      learningObjectives: [
        'Explain how a dual-element pyroelectric sensor detects moving infrared gradients.',
        'Analyze how the faceted Fresnel dome widens the coverage cone.',
        'Mitigate false positives caused by heaters, HVAC vents, and direct sunlight.',
      ],
      learningMission: 'Walk the articulated figure through the PIR cone and test what happens when a background heater turns on.',
      realWorldApplications: ['Energy-saving hallway lighting', 'Intrusion detection panels', 'Occupancy-based HVAC control'],
      commonMistakes: ['Mounting PIR sensors directly facing radiators or sunny windows', 'Expecting PIR to detect a completely stationary person'],
      contentSections: [
        {
          heading: 'Passive Infrared Detection Physics',
          body: 'Unlike ultrasonic or active IR sensors, a PIR sensor emits nothing. It compares infrared radiation across two differential slots behind a Fresnel lens; only a moving warm body crossing between segments produces a voltage swing.',
        },
      ],
      componentReferences: ['pir_sensor', 'led_red', 'buzzer', 'arduino_uno'],
      interactiveDemoType: 'gpio_toggle',
      knowledgeChecks: [],
      completionCriteria: 'Complete the 3D PIR motion lab.',
      xpReward: 65,
    },
    {
      lessonId: 'm3-l5',
      moduleId: 'module-03',
      number: '05',
      title: 'Light & Proximity Sensing',
      duration: '30 min',
      summary:
        'Build a photoresistor (LDR) voltage divider, model lux-to-resistance changes, compute 10-bit and 12-bit ADC counts, and trigger shadow alerts.',
      learningObjectives: [
        'Predict how increasing light lowers LDR resistance and shifts divider output voltage.',
        'Convert analog divider voltage into 10-bit (UNO) and 12-bit (ESP32) ADC values.',
        'Apply shadow blocking to build reliable threshold-based proximity alerts.',
      ],
      learningMission: 'Sweep the overhead lamp and slide the shadow blocker across the 3D LDR, then launch Practical Lab 03.',
      realWorldApplications: ['Automatic streetlights and dusk lamps', 'Display auto-brightness controls', 'Optical shadow break-beam counters'],
      commonMistakes: ['Wiring an LDR directly without a fixed pull-down or pull-up resistor', 'Hardcoding a 10-bit threshold on a 12-bit ESP32 ADC'],
      contentSections: [
        {
          heading: 'The LDR Voltage Divider',
          body: 'Microcontrollers measure voltage, not resistance directly. Pairing the LDR with a fixed 10 kΩ reference resistor creates a voltage divider whose midpoint smoothly tracks ambient illuminance.',
          formula: {
            label: 'Divider Output',
            expression: 'V_out = V_in × R_fixed / (R_ldr + R_fixed)',
            note: 'Brighter light reduces R_ldr, raising V_out toward V_in.',
          },
        },
      ],
      componentReferences: ['analog_sensor', 'resistor_10k', 'arduino_uno', 'led_red'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      associatedPracticalId: 'm3-lab-03',
      completionCriteria: 'Complete the 3D Light & Proximity lab.',
      xpReward: 70,
    },
    {
      lessonId: 'm3-l6',
      moduleId: 'module-03',
      number: '06',
      title: 'Sensor Calibration',
      duration: '35 min',
      summary:
        'Eliminate sensor bias and scaling drift by capturing noisy samples, fitting linear offset and gain terms, and minimizing Root Mean Square Error (RMSE).',
      learningObjectives: [
        'Diagnose zero-offset bias versus multiplicative gain drift from raw telemetry.',
        'Apply linear calibration y_cal = gain × raw + offset to reduce RMSE.',
        'Verify residual error across the full operating measurement range.',
      ],
      learningMission: 'Capture noisy points, manually dial offset and gain to shrink RMSE, and compare your curve to the least-squares Auto-Fit.',
      realWorldApplications: ['Precision weighing load cells', 'Industrial thermocouple conditioning', 'Autonomous drone IMU bias removal'],
      commonMistakes: ['Calibrating at only a single point when gain error is present', 'Overfitting noisy single-shot readings without averaging'],
      contentSections: [
        {
          heading: 'Two-Parameter Linear Calibration',
          body: 'Real sensors deviate from ideal curves due to manufacturing tolerances, supply drift, and aging. Fitting y_cal = gain · raw + offset against known reference points removes both constant bias and slope error simultaneously.',
        },
      ],
      componentReferences: ['dht22_sensor', 'analog_sensor', 'multimeter', 'arduino_uno'],
      interactiveDemoType: 'pwm_adc',
      knowledgeChecks: [],
      completionCriteria: 'Complete the calibration workshop.',
      xpReward: 75,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm3-lab-01',
      moduleId: 'module-03',
      lessonId: 'm3-l1',
      number: 'Lab 01',
      title: 'Measure Obstacle Distance',
      objective: 'Wire an HC-SR04 ultrasonic rangefinder to an Arduino UNO, run the Time-of-Flight sketch, and verify live distance telemetry on the Serial Monitor.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 01 — HC-SR04 Obstacle Distance
const int TRIG_PIN = 9;
const int ECHO_PIN = 8;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  Serial.println("HC-SR04 ready.");
}

void loop() {
  digitalWrite(TRIG_PIN, HIGH);
  delay(10);
  digitalWrite(TRIG_PIN, LOW);
  int rawEcho = analogRead(A0);
  float distCm = map(rawEcho, 0, 1023, 5, 200);
  Serial.print("Distance cm = ");
  Serial.println(distCm);
  delay(600);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.2, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'us-1', typeId: 'hc_sr04', label: 'HC-SR04', position: [1.8, 0, -0.4], rotationY: 0, sensorValue: 0.4 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'hc_sr04', 'tof_vl53l0x', 'ir_obstacle_module', 'breadboard', 'led_red', 'resistor_220', 'buzzer', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm3l1-s1',
          title: 'Power HC-SR04 VCC',
          instruction: 'Wire Arduino 5V to HC-SR04 VCC.',
          nexoLine: 'First let us power the ultrasonic module! Connect Arduino 5V to HC-SR04 VCC.',
          targetInstanceId: 'us-1',
          cameraPreset: 'closeup',
          checkType: 'wire_between_types',
          checkArg: 'arduino_uno:hc_sr04',
          successLine: 'Power rail connected to HC-SR04.',
          mistakeHint: 'Run a wire from Arduino 5V pin to the VCC pin on HC-SR04.',
        },
        {
          id: 'm3l1-s2',
          title: 'Complete Ground & Signal Wires',
          instruction: 'Connect HC-SR04 GND to Arduino GND, TRIG to D9, and ECHO to D8.',
          nexoLine: 'Now connect GND, TRIG (D9), and ECHO (D8) so our microcontroller can pulse and listen.',
          targetInstanceId: 'us-1',
          cameraPreset: 'overview',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'All ultrasonic signal wires verified.',
          mistakeHint: 'Add at least 3 wires linking Arduino UNO and HC-SR04 (5V, GND, TRIG/ECHO).',
        },
        {
          id: 'm3l1-s3',
          title: 'Run Distance Sketch',
          instruction: 'Click Run Code to execute the ultrasonic distance loop.',
          nexoLine: 'Open the Code tab and hit Run Code to trigger 40 kHz distance telemetry.',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Ultrasonic telemetry is streaming cleanly!',
          mistakeHint: 'Switch to the Code panel and press Run Code.',
        },
      ],
      freeBuildNotes: ['Try adding a warning LED on D7 with a 220 Ω resistor for obstacles closer than 25 cm.'],
      simulationRules: ['HC-SR04 requires 5V VCC and common GND with Arduino UNO.', 'Keep TRIG/ECHO wired to valid digital pins.'],
      validationCriteria: [
        { id: 'v-m3l1-comp', label: 'HC-SR04 and Arduino UNO present', checkKey: 'has_uno_hcsr04' },
        { id: 'v-m3l1-wires', label: 'Power, ground & signal wired (≥3 wires)', checkKey: 'wire_count_3' },
        { id: 'v-m3l1-sim', label: 'Simulation running cleanly', checkKey: 'sim_running' },
      ],
      skills: ['Ultrasonic TOF', 'Digital Triggering', 'Serial Telemetry'],
      xpReward: 120,
    },
    {
      practicalId: 'm3-lab-02',
      moduleId: 'module-03',
      lessonId: 'm3-l3',
      number: 'Lab 02',
      title: 'Calibrate Environment Sensors',
      objective: 'Build a dual climate monitoring circuit with DHT11 and DHT22 sensors, run the calibration offset sketch, and verify live sensor readings.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 02 — Environment Sensor Calibration
float offsetC = -0.8;
float gain = 1.02;

void setup() {
  Serial.begin(9600);
  Serial.println("Climate Calibration Ready.");
}

void loop() {
  int raw = analogRead(A0);
  float rawTempC = map(raw, 0, 1023, 15, 45);
  float calTempC = rawTempC * gain + offsetC;
  Serial.print("Raw C=");
  Serial.print(rawTempC);
  Serial.print(" Cal C=");
  Serial.println(calTempC);
  delay(800);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.2, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'dht-1', typeId: 'dht22_sensor', label: 'DHT22', position: [1.6, 0, -0.7], rotationY: 0, sensorValue: 0.48 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'dht11_sensor', 'dht22_sensor', 'bme280_sensor', 'breadboard', 'resistor_10k', 'led_green', 'resistor_220', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm3l2-s1',
          title: 'Wire DHT22 to Arduino',
          instruction: 'Connect DHT22 VCC to 5V, GND to GND, and SIG to D2.',
          nexoLine: 'Wire the DHT22 power, ground, and data line (D2) so we can log precision climate samples.',
          targetInstanceId: 'dht-1',
          cameraPreset: 'closeup',
          checkType: 'wire_count',
          checkArg: 3,
          successLine: 'DHT22 bus wired cleanly.',
          mistakeHint: 'Connect 5V → VCC, GND → GND, and D2 → SIG.',
        },
        {
          id: 'm3l2-s2',
          title: 'Execute Calibration Sketch',
          instruction: 'Run the embedded C++ sketch to print raw vs calibrated readings.',
          nexoLine: 'Hit Run Code to apply your linear gain and offset correction!',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Calibration output streaming on Serial Monitor.',
          mistakeHint: 'Open Code tab and press Run Code.',
        },
      ],
      freeBuildNotes: ['Place a DHT11 alongside the DHT22 to compare readings on the same bench.'],
      simulationRules: ['Always tie DHT GND to Arduino GND.', 'Apply offset/gain after sampling raw data.'],
      validationCriteria: [
        { id: 'v-m3l2-comp', label: 'Environment sensor (DHT11/DHT22) placed', checkKey: 'has_env_sensor' },
        { id: 'v-m3l2-wires', label: 'Sensor wired (≥3 connections)', checkKey: 'wire_count_3' },
        { id: 'v-m3l2-sim', label: 'Simulation running with code', checkKey: 'sim_running' },
      ],
      skills: ['Climate Sensing', 'Linear Calibration', 'Serial Logging'],
      xpReward: 120,
    },
    {
      practicalId: 'm3-lab-03',
      moduleId: 'module-03',
      lessonId: 'm3-l5',
      number: 'Lab 03',
      title: 'Trigger Motion or Light Alerts',
      objective: 'Combine a PIR motion sensor or LDR light sensor with a warning LED and buzzer on Arduino UNO to trigger automated safety alerts.',
      duration: '25 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 03 — Motion & Light Alert System
const int PIR_PIN = 2;
const int LED_PIN = 9;
const int BUZZ_PIN = 7;

void setup() {
  Serial.begin(9600);
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZ_PIN, OUTPUT);
}

void loop() {
  int motion = digitalRead(PIR_PIN);
  int light = analogRead(A0);
  if (motion == 1 || light < 350) {
    digitalWrite(LED_PIN, HIGH);
    digitalWrite(BUZZ_PIN, HIGH);
    Serial.println("ALERT: Motion or low light detected!");
  } else {
    digitalWrite(LED_PIN, LOW);
    digitalWrite(BUZZ_PIN, LOW);
    Serial.println("Zone clear.");
  }
  delay(600);
}`,
      initialScene: {
        mcuType: 'arduino_uno',
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.4, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'pir-1', typeId: 'pir_sensor', label: 'PIR HC-SR501', position: [1.5, 0, -0.9], rotationY: 0, digitalSensorHigh: true },
          { instanceId: 'led-1', typeId: 'led_red', label: 'Alert LED', position: [1.5, 0, 0.8], rotationY: 0 },
          { instanceId: 'res-1', typeId: 'resistor_220', label: '220 Ω', position: [0.3, 0, 0.8], rotationY: 0, resistanceOhms: 220 },
        ],
        wires: [],
      },
      availableInventory: ['arduino_uno', 'pir_sensor', 'ldr_module', 'photodiode_module', 'ir_obstacle_module', 'analog_sensor', 'led_red', 'resistor_220', 'buzzer', 'breadboard', 'wire_mm', 'wire_mf'],
      guidedSteps: [
        {
          id: 'm3l3-s1',
          title: 'Wire Alert Sensor & LED',
          instruction: 'Wire PIR (VCC/GND/SIG→D2) and the Alert LED through the 220 Ω resistor to D9 and GND.',
          nexoLine: 'Connect the PIR sensor to D2 and protect your Alert LED with the 220 Ω series resistor on D9.',
          targetInstanceId: 'pir-1',
          cameraPreset: 'overview',
          checkType: 'wire_count',
          checkArg: 4,
          successLine: 'Alert sensor and output indicator wired.',
          mistakeHint: 'Ensure at least 4 wires connect the sensor, resistor, LED, and Arduino UNO.',
        },
        {
          id: 'm3l3-s2',
          title: 'Start Alert Simulation',
          instruction: 'Run the alert sketch and toggle the PIR sensor state to confirm alarm output.',
          nexoLine: 'Hit Run Code now to arm the motion/light alert loop!',
          cameraPreset: 'mcu',
          checkType: 'code_ran',
          successLine: 'Automated alert logic is live!',
          mistakeHint: 'Click Run Code in the Code tab.',
        },
      ],
      freeBuildNotes: ['Add a piezo buzzer on D7 for audible intrusion warnings.'],
      simulationRules: ['Always place a current-limiting resistor in series with LEDs.'],
      validationCriteria: [
        { id: 'v-m3l3-sensor', label: 'Motion or Light sensor present', checkKey: 'has_alert_sensor' },
        { id: 'v-m3l3-alert', label: 'Alert LED or Buzzer placed', checkKey: 'has_alert_output' },
        { id: 'v-m3l3-wires', label: 'Circuit wired (≥4 wires)', checkKey: 'wire_count_4' },
        { id: 'v-m3l3-sim', label: 'Simulation active', checkKey: 'sim_running' },
      ],
      skills: ['PIR Triggering', 'Threshold Logic', 'Alert Indicators'],
      xpReward: 120,
    },
  ],
  assessment: {
    assessmentId: 'm3-assessment',
    moduleId: 'module-03',
    title: 'Module 03 Assessment — Sensors & Smart Detection',
    description:
      'Complete 5 engineering assessment items covering ultrasonic Time-of-Flight, IR reflectivity, DHT climate limits, PIR motion physics, and linear sensor calibration.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 200,
    questions: [
      { id: 'm3-q1', number: 'Q1', title: 'Ultrasonic Time-of-Flight Calculation', kind: 'calculate_verify', prompt: 'An HC-SR04 receives an echo pulse lasting 2,915 µs at 20 °C (speed of sound ≈ 0.0343 cm/µs). What is the one-way distance to the obstacle in centimeters?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.0, 0, 0], rotationY: 0, locked: true }, { instanceId: 'us-1', typeId: 'hc_sr04', label: 'HC-SR04', position: [1.6, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'One-way distance', expected: 50, tolerance: 2, unit: 'cm' }, maxPoints: 20, hints: [{ level: 1, title: 'Wave travels twice', clue: 'The pulse goes out to the obstacle AND reflects back.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }, { level: 2, title: 'Formula reminder', clue: 'Use d = (t_us × 0.0343) / 2.', diagnosticAction: 'show_reading', penaltyPoints: 4 }], explanation: '(2915 × 0.0343) / 2 = 99.98 / 2 ≈ 50 cm.', recommendation: 'Review Lesson 01 — Ultrasonic Sensors TOF formula.' },
      { id: 'm3-q2', number: 'Q2', title: 'IR Surface Reflectivity Debugging', kind: 'select_component', prompt: 'An IR obstacle robot reliably detects white boxes and cardboard, but drives straight into a matte black obstacle. Which root cause explains this behavior?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'ir-1', typeId: 'digital_sensor', label: 'IR Module', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'absorb', label: 'Matte black absorbs 940 nm IR energy', detail: 'Reflected signal stays below comparator threshold.' }, { id: 'speed', label: 'IR light travels slower off black surfaces', detail: 'Causes timer overflow.' }, { id: 'pin', label: 'Analog pin loses power near dark objects', detail: 'Brownout fault.' }, { id: 'echo', label: '40 kHz echo angle deflects upward', detail: 'Ultrasonic reflection issue.' }], correctOptionId: 'absorb', maxPoints: 20, hints: [{ level: 1, title: 'Material optics', clue: 'Dark matte surfaces absorb electromagnetic radiation instead of reflecting it.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'Active IR sensors rely on reflected infrared light. Matte black absorbs most 940 nm IR, dropping the photodiode signal below the LM393 threshold.', recommendation: 'Review Lesson 02 — Infrared Sensors reflectivity tests.' },
      { id: 'm3-q3', number: 'Q3', title: 'Climate Sensor Range Selection', kind: 'select_component', prompt: 'You must monitor a cold-chain freezer operating at −18 °C and 90 %RH. Which sensor should you select and why?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'd11', typeId: 'dht11_sensor', label: 'DHT11', position: [-1.2, 0, 0], rotationY: 0 }, { instanceId: 'd22', typeId: 'dht22_sensor', label: 'DHT22', position: [1.2, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'dht11', label: 'DHT11 (0–50 °C, 20–80 %RH)', detail: 'Lower cost blue housing.' }, { id: 'dht22', label: 'DHT22 (−40 to +80 °C, 0–100 %RH)', detail: 'Higher accuracy white housing.' }, { id: 'pir', label: 'PIR HC-SR501', detail: 'Detects infrared motion.' }, { id: 'ldr', label: 'LDR Photoresistor', detail: 'Measures visible light.' }], correctOptionId: 'dht22', maxPoints: 20, hints: [{ level: 1, title: 'Check lower temperature limit', clue: 'DHT11 clamps at 0 °C and cannot read sub-zero temperatures.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'Only DHT22 covers −40 °C to +80 °C and 0–100 %RH with 0.1 °C resolution.', recommendation: 'Review Lesson 03 — DHT11 vs DHT22 specifications.' },
      { id: 'm3-q4', number: 'Q4', title: 'PIR False Trigger Mitigation', kind: 'select_component', prompt: 'A hallway PIR motion light repeatedly turns ON every 15 minutes even when the hallway is empty. Which condition most likely causes these false positives?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'pir-1', typeId: 'pir_sensor', label: 'PIR HC-SR501', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], selectableOptions: [{ id: 'heater', label: 'Warm HVAC / heater airflow crossing the cone', detail: 'Moving thermal gradient triggers pyroelectric sensor.' }, { id: 'noise', label: 'Echo bounce from a glass wall', detail: 'Acoustic reflection.' }, { id: 'dark', label: 'Ambient light dropping below 100 lux', detail: 'LDR darkening.' }, { id: 'adc', label: '10-bit ADC overflow on GND pin', detail: 'Software scaling bug.' }], correctOptionId: 'heater', maxPoints: 20, hints: [{ level: 1, title: 'What does PIR sense?', clue: 'Passive Infrared sensors react to shifting heat patterns.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'A cycling heater or warm HVAC draft changes the infrared radiation across the Fresnel segments, triggering the PIR sensor.', recommendation: 'Review Lesson 04 — PIR Motion Detection false-trigger causes.' },
      { id: 'm3-q5', number: 'Q5', title: 'Linear Sensor Calibration Offset', kind: 'calculate_verify', prompt: 'A temperature sensor consistently reads 2.5 °C too high across the entire range (gain = 1.00). What offset value should be added inside y_cal = 1.00 × raw + offset?', scenario: { mcuType: 'arduino_uno', components: [{ instanceId: 'd22', typeId: 'dht22_sensor', label: 'DHT22', position: [0, 0, 0], rotationY: 0 }], wires: [] }, availableInventory: [], numericTarget: { label: 'Calibration offset', expected: -2.5, tolerance: 0.2, unit: '°C' }, maxPoints: 20, hints: [{ level: 1, title: 'Sign of correction', clue: 'To pull a reading that is 2.5 °C too high back down, subtract 2.5.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 }], explanation: 'Adding an offset of −2.5 °C cancels a constant +2.5 °C bias across all readings.', recommendation: 'Review Lesson 06 — Sensor Calibration offset & gain.' },
    ],
  },
  miniProject: {
    projectId: 'm3-project',
    moduleId: 'module-03',
    title: 'Smart Environmental Monitoring System',
    subtitle: 'Multi-sensor telemetry node combining DHT22 climate, HC-SR04 proximity, PIR motion, LDR light, and alert indicators.',
    projectBrief:
      'Design and validate a complete multi-sensor environmental monitoring bench using Arduino UNO, DHT22 climate sensor, HC-SR04 ultrasonic sensor, PIR motion sensor, and warning LED/buzzer outputs. Ensure reliable wiring, linear calibration in embedded C++, and live Serial telemetry.',
    availableInventory: [
      'arduino_uno',
      'esp32_devkit',
      'breadboard',
      'dht22_sensor',
      'dht11_sensor',
      'bme280_sensor',
      'hc_sr04',
      'tof_vl53l0x',
      'pir_sensor',
      'ir_obstacle_module',
      'ldr_module',
      'photodiode_module',
      'analog_sensor',
      'digital_sensor',
      'led_red',
      'led_green',
      'resistor_220',
      'resistor_10k',
      'buzzer',
      'wire_mm',
      'wire_mf',
    ],
    initialScene: {
      mcuType: 'arduino_uno',
      components: [
        { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO', position: [-2.6, 0, 0], rotationY: 0, locked: true },
        { instanceId: 'bb-1', typeId: 'breadboard', label: 'Breadboard', position: [1.5, 0, 0.2], rotationY: 0 },
      ],
      wires: [],
    },
    defaultCode: `// Mini Project 03 — Smart Environmental Monitoring System
float tempOffset = -0.5;
const int PIR_PIN = 2;
const int ALERT_LED = 9;
const int BUZZ_PIN = 7;

void setup() {
  Serial.begin(9600);
  pinMode(PIR_PIN, INPUT);
  pinMode(ALERT_LED, OUTPUT);
  pinMode(BUZZ_PIN, OUTPUT);
  Serial.println("Smart Env Monitor Booted");
}

void loop() {
  int rawLight = analogRead(A0);
  int motion = digitalRead(PIR_PIN);
  float tempC = map(rawLight, 0, 1023, 18, 40) + tempOffset;

  Serial.print("T=");
  Serial.print(tempC);
  Serial.print("C Light=");
  Serial.print(rawLight);
  Serial.print(" Motion=");
  Serial.println(motion);

  if (motion == 1 || tempC > 34.0) {
    digitalWrite(ALERT_LED, HIGH);
    digitalWrite(BUZZ_PIN, HIGH);
  } else {
    digitalWrite(ALERT_LED, LOW);
    digitalWrite(BUZZ_PIN, LOW);
  }
  delay(800);
}`,
    technicalRequirements: [
      'Include an Arduino UNO or ESP32 controller.',
      'Integrate at least one climate sensor (DHT22 or DHT11).',
      'Integrate an occupancy or proximity sensor (PIR or HC-SR04).',
      'Include an alert output (LED with 220 Ω resistor or buzzer).',
      'Complete at least 5 valid terminal-to-terminal wires.',
    ],
    codingRequirements: [
      'Initialize Serial telemetry at 9600 baud.',
      'Apply a calibration offset variable to raw sensor readings.',
      'Trigger the alert output conditionally using if/else logic.',
    ],
    optionalHints: [
      { title: 'Common ground rail', detail: 'Route Arduino GND to the breadboard − rail so every sensor shares a clean 0V reference.' },
      { title: 'LED protection', detail: 'Place a 220 Ω resistor in series with the warning LED anode.' },
    ],
    validationRuleKeys: [
      { id: 'm3p-mcu', label: 'Controller board present', description: 'Arduino UNO or ESP32 placed on workbench.' },
      { id: 'm3p-climate', label: 'Climate sensor integrated', description: 'DHT22 or DHT11 added to the station.' },
      { id: 'm3p-detect', label: 'Proximity/motion sensor integrated', description: 'PIR HC-SR501 or HC-SR04 added.' },
      { id: 'm3p-alert', label: 'Alert indicator present', description: 'LED or buzzer connected for alarm feedback.' },
      { id: 'm3p-wires', label: 'Wiring complete (≥5 wires)', description: 'Multi-sensor harness wired cleanly.' },
      { id: 'm3p-sim', label: 'Firmware simulation verified', description: 'Code running without compile or short-circuit errors.' },
    ],
    guidedSteps: [
      {
        id: 'm3p-s1',
        title: 'Place DHT22 Climate Sensor',
        instruction: 'Add a DHT22 sensor from the Sensors inventory.',
        nexoLine: 'Welcome to the Smart Environmental Monitoring System! Place a DHT22 climate sensor on the bench.',
        highlightInventoryId: 'dht22_sensor',
        targetTypeId: 'dht22_sensor',
        checkType: 'component_placed',
        checkArg: 'dht22_sensor',
        successLine: 'DHT22 mounted on the bench.',
        mistakeHint: 'Select DHT22 in the inventory and place it near the breadboard.',
      },
      {
        id: 'm3p-s2',
        title: 'Place PIR Motion Sensor',
        instruction: 'Add a PIR HC-SR501 sensor for occupancy detection.',
        nexoLine: 'Next, add a PIR motion sensor so our monitor can detect movement in the room.',
        highlightInventoryId: 'pir_sensor',
        targetTypeId: 'pir_sensor',
        checkType: 'component_placed',
        checkArg: 'pir_sensor',
        successLine: 'PIR sensor placed.',
        mistakeHint: 'Select PIR Motion Sensor from the Sensors category.',
      },
      {
        id: 'm3p-s3',
        title: 'Add Warning Output',
        instruction: 'Place a Red LED or Buzzer for threshold alerts.',
        nexoLine: 'Now place a Red LED or Buzzer so the system visibly signals environmental alerts.',
        highlightInventoryId: 'led_red',
        targetTypeId: 'led_red',
        checkType: 'component_placed',
        checkArg: 'led_red',
        successLine: 'Alert LED ready on the bench.',
        mistakeHint: 'Pick Red LED from Outputs.',
      },
      {
        id: 'm3p-s4',
        title: 'Wire Sensor Harness',
        instruction: 'Connect power, ground, and signal lines across at least 5 wires.',
        nexoLine: 'Connect 5V, GND, and signal pins for your DHT22, PIR, and LED (at least 5 wires total).',
        cameraPreset: 'overview',
        checkType: 'wire_count',
        checkArg: 5,
        successLine: 'Multi-sensor harness wired!',
        mistakeHint: 'Click terminal pins to wire 5V, GND, D2, and D9 across the components.',
      },
      {
        id: 'm3p-s5',
        title: 'Verify Live Firmware',
        instruction: 'Run your embedded C++ telemetry & alert sketch.',
        nexoLine: 'Open the Code tab and click Run Code to verify your Smart Environmental Monitoring System.',
        cameraPreset: 'mcu',
        checkType: 'code_ran',
        successLine: 'System live and streaming calibrated telemetry!',
        mistakeHint: 'Press Run Code to execute your sketch.',
      },
    ],
    skills: ['Multi-Sensor Integration', 'Calibration', 'Embedded Alert Logic', 'System Architecture'],
    milestones: ['Climate Sensor', 'Motion Detection', 'Alert Circuit', 'Telemetry Firmware'],
    xpReward: 0,
  },
};
