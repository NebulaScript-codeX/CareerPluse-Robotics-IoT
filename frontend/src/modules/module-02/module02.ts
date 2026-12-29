import type { CourseModule } from '../../platform/types/platform';

export const MODULE_02: CourseModule = {
  moduleId: 'module-02',
  number: '02',
  title: 'Microcontrollers & Embedded Systems',
  shortTitle: 'Microcontrollers',
  description:
    'Explore Arduino UNO R3 and ESP32 DevKit architecture in 3D, map GPIO pins, program live embedded C++, drive PWM outputs, and sample real-time ADC sensors.',
  duration: '5 Days',
  level: 'Beginner – Intermediate',
  lessons: [
    {
      lessonId: 'm2-l1',
      moduleId: 'module-02',
      number: '01',
      title: 'Arduino Architecture',
      duration: '35 min',
      summary:
        'Inspect the ATmega328P microcontroller, 5V/3.3V power headers, GND buses, digital/PWM pins, analog inputs, and USB bridge on a 3D Arduino UNO R3.',
      learningObjectives: [
        'Locate digital I/O, PWM (~), analog ADC, power, and ground headers on the UNO R3.',
        'Explain the role of the ATmega328P CPU, 16 MHz clock crystal, and USB-to-serial chip.',
        'Respect the 5V logic level and 20 mA per-pin current budget.',
      ],
      learningMission: 'Explore every header group on the 3D Arduino UNO R3 before writing a single line of firmware.',
      realWorldApplications: ['Desktop robotics prototypes', 'Automated test fixtures', 'Classroom actuator control'],
      commonMistakes: ['Wiring a DC motor straight to a digital pin instead of a driver', 'Confusing analog input A0 with PWM outputs'],
      contentSections: [
        {
          heading: 'Inside the Arduino UNO R3',
          body: 'The UNO R3 pairs an 8-bit ATmega328P microcontroller running at 16 MHz with regulated 5V and 3.3V rails, 14 digital I/O pins (6 supporting hardware PWM), and 6 10-bit analog input channels.',
          keyPoints: [
            'PWM pins (~): D3, D5, D6, D9, D10, D11.',
            'Analog inputs: A0–A5 map 0–5V to integer values 0–1023.',
            'D13 ties directly to the onboard L indicator LED.',
          ],
        },
      ],
      componentReferences: ['arduino_uno', 'led_red', 'resistor_220', 'supply_5v'],
      interactiveDemoType: 'arduino_pinout',
      knowledgeChecks: [
        {
          id: 'm2-l1-q1',
          prompt: 'What is the digital logic voltage and ADC resolution of an Arduino UNO R3?',
          options: ['3.3V, 12-bit (0–4095)', '5.0V, 10-bit (0–1023)', '9.0V, 8-bit (0–255)', '5.0V, 16-bit'],
          correctIndex: 1,
          explanation: 'The ATmega328P on Arduino UNO operates at 5V logic and includes a 10-bit successive-approximation ADC.',
        },
      ],
      completionCriteria: 'Inspect Arduino UNO pins in 3D and pass the check.',
      xpReward: 65,
    },
    {
      lessonId: 'm2-l2',
      moduleId: 'module-02',
      number: '02',
      title: 'ESP32 Microcontroller',
      duration: '35 min',
      summary:
        'Compare the dual-core 3.3V ESP32 DevKit architecture, RF antenna, Wi-Fi/BLE capabilities, BOOT/EN buttons, and 12-bit ADC inputs.',
      learningObjectives: [
        'Identify power, GPIO, ADC1, DAC, and onboard LED pins on ESP32 DevKit.',
        'Explain why 3.3V logic demands care when interfacing legacy 5V sensors.',
        'Distinguish input-only ADC pins (GPIO34/35) from general output GPIOs.',
      ],
      learningMission: 'Master the 3.3V ESP32 DevKit architecture and launch Practical Lab 01 to map virtual GPIO pins live.',
      realWorldApplications: ['Wi-Fi & BLE smart home sensors', 'Edge AI telemetry nodes', 'Low-power connected robotics'],
      commonMistakes: ['Connecting 5V sensor signals straight into 3.3V ESP32 pins', 'Attempting digitalWrite() on input-only pins GPIO34/35'],
      contentSections: [
        {
          heading: 'Why Engineers Upgrade to ESP32',
          body: 'Running up to 240 MHz on dual 32-bit Xtensa cores with integrated Wi-Fi and Bluetooth LE, the ESP32 DevKit powers connected IoT systems while remaining compact and affordable.',
          keyPoints: [
            'Logic voltage is strictly 3.3V — never connect raw 5V signals.',
            '12-bit ADC resolves 4,096 steps (0–4095) across 0–3.3V.',
            'GPIO34 and GPIO35 are input-only ADC channels.',
          ],
        },
      ],
      componentReferences: ['esp32_devkit', 'supply_3v3', 'analog_sensor'],
      interactiveDemoType: 'esp32_pinout',
      knowledgeChecks: [
        {
          id: 'm2-l2-q1',
          prompt: 'Which voltage range should ESP32 GPIO pins safely operate at?',
          options: ['0 – 5.0 V', '0 – 3.3 V', '0 – 9.0 V', '−5V to +5V'],
          correctIndex: 1,
          explanation: 'ESP32 silicon is 3.3V tolerant; applying 5V directly can permanently damage the chip.',
        },
      ],
      associatedPracticalId: 'm2-lab-01',
      completionCriteria: 'Inspect ESP32 DevKit pins, pass the knowledge check, and complete Practical Lab 01.',
      xpReward: 65,
    },
    {
      lessonId: 'm2-l3',
      moduleId: 'module-02',
      number: '03',
      title: 'GPIO Programming',
      duration: '40 min',
      summary:
        'Configure General-Purpose Input/Output pins in embedded C++ and drive physical 3D LEDs using pinMode() and digitalWrite().',
      learningObjectives: [
        'Set pin direction inside setup() using pinMode().',
        'Toggle external LEDs between HIGH and LOW with digitalWrite().',
        'Trace code execution directly into nodal circuit simulation state.',
      ],
      learningMission: 'Translate embedded C++ statements directly into physical voltage transitions on microcontroller pins.',
      realWorldApplications: ['Relay & solenoid switching', 'Status beacon sequencing', 'Digital bus chip-select lines'],
      commonMistakes: ['Calling digitalWrite() on a pin still defaulted to INPUT mode', 'Missing semicolons inside setup() or loop()'],
      contentSections: [
        {
          heading: 'Turning Code Into Real Voltage',
          body: 'When you call pinMode(9, OUTPUT) and digitalWrite(9, HIGH), the microcontroller’s internal transistor connects pin D9 to the 5V supply rail. Current flows through your external resistor and LED down to GND.',
          formula: {
            label: 'Core Digital API',
            expression: 'pinMode(9, OUTPUT);   digitalWrite(9, HIGH);',
            note: 'Pin D9 becomes a 5V source driving your wired branch live.',
          },
        },
      ],
      componentReferences: ['arduino_uno', 'esp32_devkit', 'led_green', 'resistor_220'],
      interactiveDemoType: 'gpio_toggle',
      knowledgeChecks: [
        {
          id: 'm2-l3-q1',
          prompt: 'Which function must run before driving an LED pin with digitalWrite()?',
          options: ['analogRead(pin)', 'pinMode(pin, OUTPUT)', 'Serial.begin(9600)', 'delay(100)'],
          correctIndex: 1,
          explanation: 'Pins default to high-impedance INPUT on reset; OUTPUT mode enables the pin driver.',
        },
      ],
      completionCriteria: 'Explore the live GPIO toggle demo and pass the check.',
      xpReward: 75,
    },
    {
      lessonId: 'm2-l4',
      moduleId: 'module-02',
      number: '04',
      title: 'Digital Input and Output',
      duration: '40 min',
      summary:
        'Interface push buttons, switches, and digital sensors reliably using pull-up and pull-down resistors to prevent floating inputs.',
      learningObjectives: [
        'Read switch states reliably using digitalRead() and INPUT_PULLUP.',
        'Explain why an unconnected digital input floats unpredictably.',
        'Trigger LED outputs from conditional button logic.',
      ],
      learningMission: 'Eliminate floating button noise using INPUT_PULLUP and proceed to Lab 02 to modulate LED brightness.',
      realWorldApplications: ['Emergency stop buttons', 'Limit switches on 3D printers', 'Keypad matrix scanning'],
      commonMistakes: ['Leaving an unpressed button pin floating without pull-up or pull-down', 'Forgetting active-LOW inverted logic with INPUT_PULLUP'],
      contentSections: [
        {
          heading: 'Pull-Up vs Pull-Down Resistors',
          body: 'A mechanical button only connects or disconnects—it does not force a voltage when open. A 10kΩ pull-down resistor anchors an open pin at 0V (LOW), or internal INPUT_PULLUP anchors it cleanly at 5V (HIGH) until pressed to GND.',
        },
      ],
      componentReferences: ['push_button', 'toggle_switch', 'resistor_10k', 'digital_sensor', 'arduino_uno'],
      interactiveDemoType: 'button_pullup',
      knowledgeChecks: [
        {
          id: 'm2-l4-q1',
          prompt: 'Why is a pull-up or pull-down resistor essential on a push button input?',
          options: [
            'To make the LED brighter',
            'To prevent the pin from floating between HIGH and LOW when unpressed',
            'To convert AC into DC',
            'To double battery capacity',
          ],
          correctIndex: 1,
          explanation: 'Without a bias resistor, electromagnetic noise causes random HIGH/LOW readings when the button is open.',
        },
      ],
      associatedPracticalId: 'm2-lab-02',
      completionCriteria: 'Test the pull-up/pull-down demo, pass the check, and complete Practical Lab 02.',
      xpReward: 70,
    },
    {
      lessonId: 'm2-l5',
      moduleId: 'module-02',
      number: '05',
      title: 'PWM and ADC',
      duration: '45 min',
      summary:
        'Dim LEDs using 8-bit hardware PWM and convert real-world analog sensor voltages into digital readings with ADC resolution math.',
      learningObjectives: [
        'Control LED luminance smoothly using analogWrite(pin, 0..255).',
        'Convert raw 10-bit or 12-bit ADC readings back into physical volts.',
        'Stream real-time telemetry to the Serial Monitor.',
      ],
      learningMission: 'Convert physical light and rotation into clean digital integers and proportional PWM output.',
      realWorldApplications: ['Smart ambient display dimming', 'Motor servo positioning', 'Battery voltage telemetry'],
      commonMistakes: ['Using 1023 instead of 4095 for ESP32 12-bit ADC math', 'Calling analogWrite on a non-PWM digital pin'],
      contentSections: [
        {
          heading: 'From Real Voltage to Digital Integer',
          body: 'An Analog-to-Digital Converter (ADC) quantizes continuous input voltage into discrete integers. On Arduino UNO (5V, 10-bit), 2.5V produces ≈ 512. On ESP32 (3.3V, 12-bit), 1.65V produces ≈ 2048.',
          formula: {
            label: 'ADC Conversion',
            expression: 'V_in = (raw / maxCount) × V_ref',
            note: 'UNO: maxCount = 1023, V_ref = 5.0V   |   ESP32: maxCount = 4095, V_ref = 3.3V',
          },
        },
      ],
      componentReferences: ['potentiometer', 'analog_sensor', 'oscilloscope', 'led_yellow', 'arduino_uno'],
      interactiveDemoType: 'pwm_adc',
      knowledgeChecks: [
        {
          id: 'm2-l5-q1',
          prompt: 'Calling analogWrite(9, 128) on an Arduino UNO sets roughly what PWM duty cycle?',
          options: ['12.8%', '25%', '50%', '100%'],
          correctIndex: 2,
          explanation: '8-bit PWM spans 0–255, so 128 / 255 ≈ 50.2% duty cycle (~2.5V average).',
        },
      ],
      completionCriteria: 'Explore PWM duty-cycle waveforms and pass the knowledge check.',
      xpReward: 85,
    },
    {
      lessonId: 'm2-l6',
      moduleId: 'module-02',
      number: '06',
      title: 'Embedded C++ Programming',
      duration: '45 min',
      summary:
        'Structure complete Arduino sketches using setup(), loop(), variables, conditionals, loops, functions, and Serial debugging.',
      learningObjectives: [
        'Write clean modular sketches separating initialization from repeated logic.',
        'Use Serial.print() and Serial.println() to diagnose live hardware state.',
        'Combine sensor input reading with conditional PWM/GPIO output.',
      ],
      learningMission: 'Architect a readable firmware loop and validate live analog sensor telemetry in Practical Lab 03.',
      realWorldApplications: ['Closed-loop robotics firmware', 'Industrial PLC & sensor gateways', 'Serial diagnostic tooling'],
      commonMistakes: ['Putting pinMode() inside loop() unnecessarily', 'Using integer division instead of floating-point division (1023.0)'],
      contentSections: [
        {
          heading: 'Anatomy of an Embedded Sketch',
          body: 'Unlike desktop programs that exit, microcontroller firmware runs forever. setup() runs once at power-on to configure pins and Serial. loop() executes continuously to sample inputs, compute logic, and update outputs.',
        },
      ],
      componentReferences: ['arduino_uno', 'esp32_devkit', 'analog_sensor', 'led_rgb'],
      interactiveDemoType: 'cpp_structure',
      knowledgeChecks: [
        {
          id: 'm2-l6-q1',
          prompt: 'How many times does setup() execute after a microcontroller powers on?',
          options: ['Once', 'Ten times', 'Continuously forever', 'Only when a button is pressed'],
          correctIndex: 0,
          explanation: 'setup() runs once at startup; loop() repeats continuously afterward.',
        },
      ],
      associatedPracticalId: 'm2-lab-03',
      completionCriteria: 'Complete Practical Lab 03 (Read an Analog Sensor).',
      xpReward: 85,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm2-lab-01',
      moduleId: 'module-02',
      lessonId: 'm2-l2',
      number: 'Lab 01',
      title: 'Map Virtual GPIO Pins',
      objective:
        'Inspect the Arduino UNO R3 headers, verify the LED wired to pin D9, configure pinMode(9, OUTPUT) in embedded C++, and drive D9 HIGH to illuminate the LED.',
      duration: '15 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 01: Map Virtual GPIO Pins
// Wire LED branch to D9 through 220R resistor, then configure D9 below:

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  Serial.println("Pin D9 ready as OUTPUT");
}

void loop() {
  digitalWrite(9, HIGH);
  delay(1000);
}`,
      initialScene: {
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.2, 0, -0.3], rotationY: 0 },
          { instanceId: 'bb-1', typeId: 'breadboard', label: 'Breadboard', position: [1.8, 0, 0.2], rotationY: 0 },
          { instanceId: 'r-1', typeId: 'resistor_220', label: 'R1 (220Ω)', position: [1.1, 0.22, -0.05], rotationY: 0, resistanceOhms: 220 },
          { instanceId: 'led-1', typeId: 'led_green', label: 'GPIO LED', position: [2.5, 0.22, -0.05], rotationY: 0 },
        ],
        wires: [
          { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: 'D9', toInstanceId: 'r-1', toTerminalId: 'a', color: '#C7A42E', wireType: 'wire_mm' },
          { id: 'w2', fromInstanceId: 'r-1', fromTerminalId: 'b', toInstanceId: 'led-1', toTerminalId: 'anode', color: '#2B6CB0', wireType: 'wire_mm' },
          { id: 'w3', fromInstanceId: 'led-1', fromTerminalId: 'cathode', toInstanceId: 'uno-1', toTerminalId: 'GND', color: '#222222', wireType: 'wire_mm' },
        ],
        mcuType: 'arduino_uno',
      },
      availableInventory: ['arduino_uno', 'esp32_devkit', 'resistor_220', 'led_green', 'led_red', 'wire_mm'],
      guidedSteps: [
        {
          id: 's1',
          title: 'Inspect Pin D9',
          instruction: 'Notice the amber jumper wire connecting Arduino pin D9~ through the 220Ω resistor to the Green LED.',
          nexoLine: 'Look at the Arduino UNO R3 header: pin D9 is routed through a 220Ω resistor into the Green LED and back to GND.',
          targetInstanceId: 'uno-1',
          cameraPreset: 'mcu',
          checkType: 'manual_ack',
          successLine: 'Pin mapping confirmed: D9 → 220Ω → Green LED → GND.',
          mistakeHint: 'Click Continue once you have inspected the D9 wire.',
        },
        {
          id: 's2',
          title: 'Compile & Run C++ Sketch',
          instruction: 'Open the Code tab and click Compile & Run to execute your real sketch against the circuit solver.',
          nexoLine: 'Your C++ code drives the actual voltage on D9 inside the nodal solver. Hit Compile & Run in the Code tab!',
          targetInstanceId: 'led-1',
          cameraPreset: 'overview',
          checkType: 'code_ran',
          successLine: 'Sketch compiled and running—watch the Green LED light up!',
          mistakeHint: 'Switch to the Code panel on the right and click Compile & Run.',
        },
        {
          id: 's3',
          title: 'Verify LED Output',
          instruction: 'Confirm the Green LED is illuminated and Serial Monitor reports readiness.',
          nexoLine: 'Your microcontroller code just turned a physical virtual LED ON! Excellent work.',
          targetInstanceId: 'led-1',
          cameraPreset: 'closeup',
          checkType: 'led_lit',
          successLine: 'Step completed: LED responded to GPIO output. Complete any pending checks and verify.',
          mistakeHint: 'Make sure digitalWrite(9, HIGH) is present and run the simulation.',
        },
      ],
      freeBuildNotes: ['Try switching digitalWrite(9, HIGH) to LOW or blinking with delay(500).'],
      simulationRules: ['D9 must be configured as OUTPUT and connected through a resistor to the LED.'],
      validationCriteria: [
        { id: 'mcu', label: 'Microcontroller board active', checkKey: 'mcu' },
        { id: 'led', label: 'LED + resistor connected', checkKey: 'led' },
        { id: 'code', label: 'pinMode(OUTPUT) compiled & running', checkKey: 'code' },
        { id: 'active', label: 'LED responds to GPIO signal', checkKey: 'active' },
      ],
      xpReward: 120,
    },
    {
      practicalId: 'm2-lab-02',
      moduleId: 'module-02',
      lessonId: 'm2-l4',
      number: 'Lab 02',
      title: 'Control PWM Brightness',
      objective:
        'Use hardware PWM via analogWrite(9, duty) to dim the Yellow LED cleanly between 0 and 255 and inspect the live brightness and average voltage.',
      duration: '15 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 02: Control PWM Brightness
// Try changing duty (0..255): 64 = 25%, 128 = 50%, 255 = 100%

int duty = 128;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  Serial.println("PWM dimmer active on D9~");
}

void loop() {
  analogWrite(9, duty);
  Serial.print("PWM duty: ");
  Serial.println(duty);
  delay(800);
}`,
      initialScene: {
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.2, 0, -0.3], rotationY: 0 },
          { instanceId: 'r-1', typeId: 'resistor_220', label: 'R1 (220Ω)', position: [0.9, 0.1, 0], rotationY: 0, resistanceOhms: 220 },
          { instanceId: 'led-1', typeId: 'led_yellow', label: 'PWM LED', position: [2.4, 0.1, 0], rotationY: 0 },
        ],
        wires: [
          { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: 'D9', toInstanceId: 'r-1', toTerminalId: 'a', color: '#C7A42E', wireType: 'wire_mm' },
          { id: 'w2', fromInstanceId: 'r-1', fromTerminalId: 'b', toInstanceId: 'led-1', toTerminalId: 'anode', color: '#2B6CB0', wireType: 'wire_mm' },
          { id: 'w3', fromInstanceId: 'led-1', fromTerminalId: 'cathode', toInstanceId: 'uno-1', toTerminalId: 'GND', color: '#222222', wireType: 'wire_mm' },
        ],
        mcuType: 'arduino_uno',
      },
      availableInventory: ['arduino_uno', 'led_yellow', 'led_red', 'resistor_220', 'wire_mm'],
      guidedSteps: [
        {
          id: 's1',
          title: 'Run 50% PWM Duty Cycle',
          instruction: 'Open the Code tab and click Compile & Run with duty = 128 (~50%).',
          nexoLine: 'At duty = 128, pin D9 outputs an average of 2.5V. Run the sketch and watch the LED glow softly!',
          targetInstanceId: 'led-1',
          cameraPreset: 'overview',
          checkType: 'pwm_active',
          successLine: 'PWM active! Try lowering duty to 50 or raising it to 240 to compare brightness.',
          mistakeHint: 'Make sure analogWrite(9, duty) runs with a value between 10 and 250.',
        },
        {
          id: 's2',
          title: 'Compare Brightness Levels',
          instruction: 'Open the Oscilloscope drawer at the bottom to see the corresponding PWM waveform.',
          nexoLine: 'Inspect the live square wave duty cycle and compare it against your LED luminance.',
          targetInstanceId: 'uno-1',
          cameraPreset: 'mcu',
          checkType: 'manual_ack',
          successLine: 'Step completed: PWM observation recorded. Run final verification to complete the lab.',
          mistakeHint: 'Click Continue once you compare duty cycles.',
        },
      ],
      freeBuildNotes: ['PWM works on UNO pins 3, 5, 6, 9, 10 (marked with ~).'],
      simulationRules: ['Duty cycle must be tested between 10 and 250.'],
      validationCriteria: [
        { id: 'pwm_code', label: 'analogWrite() PWM active', checkKey: 'pwm_code' },
        { id: 'duty', label: 'Intermediate duty cycle tested', checkKey: 'duty' },
        { id: 'led', label: 'LED illuminated smoothly', checkKey: 'led' },
      ],
      xpReward: 130,
    },
    {
      practicalId: 'm2-lab-03',
      moduleId: 'module-02',
      lessonId: 'm2-l6',
      number: 'Lab 03',
      title: 'Read an Analog Sensor',
      objective:
        'Connect the virtual Analog Light Sensor to pin A0, read real 10-bit ADC integers, convert to voltage, and stream live values to the Serial Monitor as you slide light intensity.',
      duration: '15 min',
      requiresCode: true,
      defaultCode: `// Practical Lab 03: Read an Analog Sensor (A0)
// Adjust the Light Sensor slider in the Inspector to see live ADC updates!

void setup() {
  Serial.begin(9600);
  Serial.println("ADC Light Sensor Monitor Ready");
}

void loop() {
  int raw = analogRead(A0);
  float volts = (raw / 1023.0) * 5.0;
  Serial.print("ADC=");
  Serial.print(raw);
  Serial.print("  V=");
  Serial.println(volts);
  delay(600);
}`,
      initialScene: {
        components: [
          { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.1, 0, -0.2], rotationY: 0 },
          { instanceId: 'ldr-1', typeId: 'analog_sensor', label: 'Light Sensor', position: [1.8, 0, 0.2], rotationY: 0, sensorValue: 0.62 },
        ],
        wires: [
          { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: '5V', toInstanceId: 'ldr-1', toTerminalId: 'vcc', color: '#C0392B', wireType: 'wire_mf' },
          { id: 'w2', fromInstanceId: 'ldr-1', fromTerminalId: 'sig', toInstanceId: 'uno-1', toTerminalId: 'A0', color: '#C7A42E', wireType: 'wire_mf' },
          { id: 'w3', fromInstanceId: 'uno-1', fromTerminalId: 'GND', toInstanceId: 'ldr-1', toTerminalId: 'gnd', color: '#222222', wireType: 'wire_mf' },
        ],
        mcuType: 'arduino_uno',
      },
      availableInventory: ['arduino_uno', 'analog_sensor', 'potentiometer', 'wire_mf'],
      guidedSteps: [
        {
          id: 's1',
          title: 'Run the ADC Reader Sketch',
          instruction: 'Open Code and click Compile & Run to start sampling analog pin A0.',
          nexoLine: 'Your light sensor is wired to 5V, GND, and A0. Hit Compile & Run to stream real ADC values.',
          targetInstanceId: 'ldr-1',
          cameraPreset: 'overview',
          checkType: 'code_ran',
          successLine: 'Check the Serial Monitor in the bottom bar—live ADC readings are arriving!',
          mistakeHint: 'Open the Code tab and click Compile & Run.',
        },
        {
          id: 's2',
          title: 'Vary Sensor Light Level',
          instruction: 'Click the Light Sensor in 3D, drag its Light Level slider, and watch the Serial values respond.',
          nexoLine: 'Select the Light Sensor and adjust its Light Intensity slider. Notice ADC jumping between 0 and 1023!',
          targetInstanceId: 'ldr-1',
          cameraPreset: 'closeup',
          checkType: 'adc_read',
          successLine: 'Step completed: ADC readings captured on Serial Monitor. Check remaining requirements.',
          mistakeHint: 'Verify Serial.println() is outputting numbers.',
        },
      ],
      freeBuildNotes: ['Try mapping ADC to PWM using map(raw, 0, 1023, 0, 255) to auto-dim an LED!'],
      simulationRules: ['Sensor must be connected to an analog pin and printed to Serial Monitor.'],
      validationCriteria: [
        { id: 'sensor', label: 'Analog sensor or potentiometer placed', checkKey: 'sensor' },
        { id: 'wired', label: 'Sensor wired to ADC pin', checkKey: 'wired' },
        { id: 'serial', label: 'Live ADC values in Serial Monitor', checkKey: 'serial' },
      ],
      xpReward: 130,
    },
  ],
  assessment: {
    assessmentId: 'm2-assessment',
    moduleId: 'module-02',
    title: 'Module 02 Practical Assessment',
    description:
      'Five independent microcontroller engineering tasks spanning pin selection, GPIO coding, button input logic, PWM duty calculation, and 10-bit ADC interpretation.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 220,
    questions: [
      {
        id: 'm2-a-q1',
        number: '01',
        title: 'Identify a Hardware PWM Pin (UNO)',
        kind: 'identify_pin',
        prompt: 'Inspect the Arduino UNO R3 header in 3D. Which pin supports hardware PWM for dimming an LED with analogWrite()?',
        scenario: { components: [{ instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [0, 0, 0], rotationY: 0 }], wires: [] },
        availableInventory: [],
        selectableOptions: [
          { id: 'D2', label: 'D2', detail: 'Digital + INT0 only' },
          { id: 'D7', label: 'D7', detail: 'Digital I/O only' },
          { id: 'D9', label: 'D9~', detail: 'Digital + 8-bit hardware PWM' },
          { id: 'A0', label: 'A0', detail: 'Analog input channel' },
        ],
        correctOptionId: 'D9',
        maxPoints: 20,
        hints: [
          { level: 1, title: 'Board Marking', clue: 'Look for the tilde (~) symbol printed beside PWM-capable digital pins.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 },
          { level: 2, title: 'Eliminate Analog', clue: 'A0 is an ADC input, not a hardware PWM timer output.', diagnosticAction: 'scan_nodes', penaltyPoints: 4 },
          { level: 3, title: 'UNO PWM Set', clue: 'On UNO R3, hardware PWM resides on pins 3, 5, 6, 9, 10, and 11.', diagnosticAction: 'pulse_region', penaltyPoints: 6 },
        ],
        explanation: 'D9~ is connected to ATmega328P Timer1 hardware PWM output.',
        recommendation: 'Review Lesson 01 (Arduino UNO R3 pinout).',
      },
      {
        id: 'm2-a-q2',
        number: '02',
        title: 'Configure Pin D9 OUTPUT & Illuminate LED',
        kind: 'code_gpio',
        prompt: 'Write and run embedded C++ code that configures pin 9 as OUTPUT and drives it HIGH so the wired Green LED lights up.',
        scenario: {
          components: [
            { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.0, 0, -0.2], rotationY: 0 },
            { instanceId: 'r-1', typeId: 'resistor_220', label: '220Ω', position: [0.8, 0.1, 0], rotationY: 0, resistanceOhms: 220 },
            { instanceId: 'led-1', typeId: 'led_green', label: 'Green LED', position: [2.2, 0.1, 0], rotationY: 0 },
          ],
          wires: [
            { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: 'D9', toInstanceId: 'r-1', toTerminalId: 'a', color: '#C7A42E', wireType: 'wire_mm' },
            { id: 'w2', fromInstanceId: 'r-1', fromTerminalId: 'b', toInstanceId: 'led-1', toTerminalId: 'anode', color: '#2B6CB0', wireType: 'wire_mm' },
            { id: 'w3', fromInstanceId: 'led-1', fromTerminalId: 'cathode', toInstanceId: 'uno-1', toTerminalId: 'GND', color: '#222222', wireType: 'wire_mm' },
          ],
          mcuType: 'arduino_uno',
        },
        availableInventory: [],
        requiresCode: true,
        defaultCode: `void setup() {\n  // Configure pin 9 as OUTPUT here\n}\n\nvoid loop() {\n  // Turn the LED ON\n}`,
        maxPoints: 20,
        hints: [
          { level: 1, title: 'Direction First', clue: 'Inside setup(), call pinMode() with OUTPUT.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 },
          { level: 2, title: 'Drive Voltage', clue: 'Inside loop(), call digitalWrite(9, HIGH);', diagnosticAction: 'scan_nodes', penaltyPoints: 4 },
          { level: 3, title: 'Execute', clue: 'Click Compile & Run to push voltage onto pin D9 in the live circuit.', diagnosticAction: 'show_reading', penaltyPoints: 6 },
        ],
        explanation: 'pinMode(9, OUTPUT) plus digitalWrite(9, HIGH) energizes D9 to 5V and drives current through the LED.',
        recommendation: 'Review Lesson 03 (GPIO Programming).',
      },
      {
        id: 'm2-a-q3',
        number: '03',
        title: 'Digital Button Bias Concept',
        kind: 'select_component',
        prompt: 'When connecting a momentary push button to digital pin D2 with one side tied to Ground (GND), which pinMode prevents floating noise?',
        scenario: {
          components: [
            { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-1.5, 0, 0], rotationY: 0 },
            { instanceId: 'btn-1', typeId: 'push_button', label: 'Button', position: [1.8, 0, 0], rotationY: 0 },
          ],
          wires: [],
        },
        availableInventory: [],
        selectableOptions: [
          { id: 'OUTPUT', label: 'pinMode(2, OUTPUT)', detail: 'Drives pin voltage' },
          { id: 'INPUT', label: 'pinMode(2, INPUT)', detail: 'Leaves pin floating when open' },
          { id: 'INPUT_PULLUP', label: 'pinMode(2, INPUT_PULLUP)', detail: 'Internal resistor holds HIGH until pressed' },
        ],
        correctOptionId: 'INPUT_PULLUP',
        maxPoints: 20,
        hints: [
          { level: 1, title: 'Open State', clue: 'When unpressed, the button disconnects D2 from GND. Something must define its idle voltage.', diagnosticAction: 'highlight_principle', penaltyPoints: 2 },
          { level: 2, title: 'Internal Resistor', clue: 'ATmega328P provides built-in ~20kΩ resistors connecting pins to VCC.', diagnosticAction: 'scan_nodes', penaltyPoints: 4 },
          { level: 3, title: 'Active-Low Mode', clue: 'INPUT_PULLUP keeps unpressed buttons cleanly at HIGH and pressed buttons at LOW.', diagnosticAction: 'show_reading', penaltyPoints: 6 },
        ],
        explanation: 'INPUT_PULLUP prevents floating inputs cleanly without requiring an external resistor.',
        recommendation: 'Review Lesson 04 (Digital Input and Output).',
      },
      {
        id: 'm2-a-q4',
        number: '04',
        title: 'Configure ~50% PWM Output',
        kind: 'code_pwm',
        prompt: 'Use analogWrite(9, value) to drive the Yellow LED on pin D9 at approximately 50% duty cycle (value between 110 and 145).',
        scenario: {
          components: [
            { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.0, 0, -0.2], rotationY: 0 },
            { instanceId: 'r-1', typeId: 'resistor_220', label: '220Ω', position: [0.8, 0.1, 0], rotationY: 0, resistanceOhms: 220 },
            { instanceId: 'led-1', typeId: 'led_yellow', label: 'Yellow LED', position: [2.2, 0.1, 0], rotationY: 0 },
          ],
          wires: [
            { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: 'D9', toInstanceId: 'r-1', toTerminalId: 'a', color: '#C7A42E', wireType: 'wire_mm' },
            { id: 'w2', fromInstanceId: 'r-1', fromTerminalId: 'b', toInstanceId: 'led-1', toTerminalId: 'anode', color: '#2B6CB0', wireType: 'wire_mm' },
            { id: 'w3', fromInstanceId: 'led-1', fromTerminalId: 'cathode', toInstanceId: 'uno-1', toTerminalId: 'GND', color: '#222222', wireType: 'wire_mm' },
          ],
          mcuType: 'arduino_uno',
        },
        availableInventory: [],
        requiresCode: true,
        defaultCode: `void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  // Call analogWrite(9, value) for ~50% duty cycle\n}`,
        maxPoints: 20,
        hints: [
          { level: 1, title: '8-Bit Scale', clue: 'Arduino analogWrite ranges from 0 (0%) to 255 (100%).', diagnosticAction: 'highlight_principle', penaltyPoints: 2 },
          { level: 2, title: 'Halfway Value', clue: 'Half of 255 is roughly 128.', diagnosticAction: 'show_reading', penaltyPoints: 4 },
          { level: 3, title: 'Verify Output', clue: 'Call analogWrite(9, 128); and press Compile & Run.', diagnosticAction: 'scan_nodes', penaltyPoints: 6 },
        ],
        explanation: 'analogWrite(9, 128) generates a ~50.2% duty cycle, averaging ~2.5V across the LED circuit.',
        recommendation: 'Practice Lab 02 (Control PWM Brightness).',
      },
      {
        id: 'm2-a-q5',
        number: '05',
        title: 'Interpret 10-bit ADC Reading',
        kind: 'read_adc',
        prompt: 'An Arduino UNO (5.0V reference, 10-bit ADC: 0–1023) reads a raw value of 512 from pin A0. What is the approximate sensor voltage in volts?',
        scenario: {
          components: [
            { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-1.8, 0, 0], rotationY: 0 },
            { instanceId: 'pot-1', typeId: 'potentiometer', label: '10kΩ Pot', position: [1.8, 0, 0], rotationY: 0, potPosition: 0.5 },
          ],
          wires: [
            { id: 'w1', fromInstanceId: 'uno-1', fromTerminalId: '5V', toInstanceId: 'pot-1', toTerminalId: 'vcc', color: '#C0392B', wireType: 'wire_mm' },
            { id: 'w2', fromInstanceId: 'pot-1', fromTerminalId: 'wiper', toInstanceId: 'uno-1', toTerminalId: 'A0', color: '#C7A42E', wireType: 'wire_mm' },
            { id: 'w3', fromInstanceId: 'uno-1', fromTerminalId: 'GND', toInstanceId: 'pot-1', toTerminalId: 'gnd', color: '#222222', wireType: 'wire_mm' },
          ],
        },
        availableInventory: [],
        numericTarget: { label: 'Sensor voltage (V)', expected: 2.5, tolerance: 0.2, unit: 'V' },
        maxPoints: 20,
        hints: [
          { level: 1, title: 'Ratio Concept', clue: '512 is half of the full 10-bit range (1023).', diagnosticAction: 'highlight_principle', penaltyPoints: 2 },
          { level: 2, title: 'Formula', clue: 'Calculate (512 / 1023) × 5.0 V.', diagnosticAction: 'show_reading', penaltyPoints: 4 },
          { level: 3, title: 'Midpoint Reference', clue: 'Half of 5.0V is 2.5V.', diagnosticAction: 'scan_nodes', penaltyPoints: 6 },
        ],
        explanation: 'V = (512 / 1023) × 5.0V ≈ 2.50 V.',
        recommendation: 'Review Lesson 05 (PWM and ADC).',
      },
    ],
  },
  miniProject: {
    projectId: 'm2-project',
    moduleId: 'module-02',
    title: 'Programmable Virtual Microcontroller',
    subtitle: 'Module 02 Independent Mini Project',
    projectBrief:
      'Architect a complete programmable microcontroller system that reads a live virtual input (push button, switch, potentiometer, or analog/digital sensor) and controls at least one LED output using your own embedded C++ logic and Serial telemetry.',
    availableInventory: [
      'arduino_uno',
      'esp32_devkit',
      'breadboard',
      'led_red',
      'led_green',
      'led_yellow',
      'led_rgb',
      'buzzer',
      'resistor_100',
      'resistor_220',
      'resistor_330',
      'resistor_1k',
      'resistor_10k',
      'capacitor_100u',
      'push_button',
      'toggle_switch',
      'potentiometer',
      'analog_sensor',
      'digital_sensor',
      'wire_mm',
      'wire_mf',
      'wire_ff',
      'multimeter',
    ],
    initialScene: {
      components: [
        { instanceId: 'uno-1', typeId: 'arduino_uno', label: 'Arduino UNO R3', position: [-2.2, 0, -0.2], rotationY: 0 },
        { instanceId: 'bb-1', typeId: 'breadboard', label: 'Breadboard', position: [1.6, 0, 0.8], rotationY: 0 },
      ],
      wires: [],
      mcuType: 'arduino_uno',
    },
    defaultCode: `// Programmable Virtual Microcontroller
// Wire Light Sensor or Potentiometer -> A0, LED -> 220R -> D9~

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  Serial.println("Adaptive brightness controller online");
}

void loop() {
  int raw = analogRead(A0);
  int pwm = map(raw, 0, 1023, 20, 255);
  analogWrite(9, pwm);
  Serial.print("raw=");
  Serial.print(raw);
  Serial.print(" pwm=");
  Serial.println(pwm);
  delay(400);
}`,
    technicalRequirements: [
      'Include an Arduino UNO R3 or ESP32 DevKit.',
      'Include at least one input device (sensor, potentiometer, button, or switch).',
      'Include at least one protected output LED + current-limiting resistor wired cleanly with no short circuits.',
    ],
    codingRequirements: [
      'Read your input using analogRead() or digitalRead().',
      'Drive an output via digitalWrite() or analogWrite().',
      'Log state changes through Serial.println().',
    ],
    optionalHints: [
      { title: 'Adaptive Dimmer', detail: 'Use map(analogRead(A0), 0, 1023, 20, 255) to translate sensor input into smooth LED brightness.' },
      { title: 'ESP32 Swap', detail: 'If using ESP32 DevKit, read GPIO34 (0..4095) and output PWM on GPIO16 or GPIO2.' },
      { title: 'Serial Check', detail: 'Verify output inside the Serial Monitor tab in the bottom bar.' },
    ],
    validationRuleKeys: [
      { id: 'board', label: 'Microcontroller selected', description: 'UNO R3 or ESP32 DevKit placed.' },
      { id: 'io', label: 'Input + output + resistor placed', description: 'Full sense–compute–actuate hardware path.' },
      { id: 'wiring', label: 'Valid wiring (no shorts)', description: 'At least 4 wires connected safely.' },
      { id: 'code', label: 'Embedded C++ compiled cleanly', description: 'Zero syntax errors.' },
      { id: 'serial', label: 'Active output / telemetry verified', description: 'LED lit or live Serial samples streamed.' },
    ],
    guidedSteps: [
      {
        id: 'm2p-step-2',
        title: 'Add Analog Input Sensor',
        instruction: 'Place a Potentiometer (or Analog Light Sensor) from the Component Inventory.',
        nexoLine: 'Every smart embedded system senses its world. Add a Potentiometer so you can twist the dial and feed a live 0–5V signal into pin A0.',
        highlightInventoryId: 'potentiometer',
        targetTypeId: 'potentiometer',
        cameraPreset: 'breadboard',
        checkType: 'component_placed',
        checkArg: 'potentiometer',
        successLine: 'Great! That gives us an adjustable analog voltage for the 10-bit ADC.',
        mistakeHint: 'Select Potentiometer (or Light Sensor) from the left Component Inventory.',
      },
      {
        id: 'm2p-step-3',
        title: 'Add Output LED & 220Ω Resistor',
        instruction: 'Place a Red LED and a 220Ω current-limiting resistor for your PWM actuator output.',
        nexoLine: 'Now add an output LED so our code can turn sensor readings into visible brightness using PWM on pin D9.',
        highlightInventoryId: 'led_red',
        targetTypeId: 'led_red',
        cameraPreset: 'breadboard',
        checkType: 'component_placed',
        checkArg: 'led_red',
        successLine: 'LED ready! Make sure a 220Ω resistor is also placed to limit current.',
        mistakeHint: 'Add Red LED from Outputs and a 220Ω Resistor from Passive components.',
      },
      {
        id: 'm2p-step-4',
        title: 'Add 220Ω Limiting Resistor',
        instruction: 'Place a 220Ω resistor in series between pin D9 and your LED anode.',
        nexoLine: 'Don’t forget current protection! Place a 220Ω resistor between Arduino pin D9 and your LED anode (+).',
        highlightInventoryId: 'resistor_220',
        targetTypeId: 'resistor_220',
        cameraPreset: 'breadboard',
        checkType: 'component_placed',
        checkArg: 'resistor_220',
        successLine: 'Protected output stage ready to wire!',
        mistakeHint: 'Click 220Ω Resistor in the left inventory.',
      },
      {
        id: 'm2p-step-5',
        title: 'Wire Input & Output Loops',
        instruction: 'Use the Wire tool to connect VCC/Wiper/GND on the input sensor and D9 → Resistor → LED → GND (at least 4 wires total).',
        nexoLine: 'Connect the sensor wiper to A0 (with 5V and GND), and wire D9 through your 220Ω resistor and LED back to GND.',
        targetTypeId: 'arduino_uno',
        cameraPreset: 'overview',
        checkType: 'wire_count',
        checkArg: 4,
        successLine: 'Input and output paths are connected! Now let’s compile your firmware.',
        mistakeHint: 'Switch to Wire mode and connect at least 4 jumper wires without shorting 5V directly to GND.',
      },
      {
        id: 'm2p-step-6',
        title: 'Compile & Run Embedded Firmware',
        instruction: 'Open the Code tab, inspect analogRead(A0) and analogWrite(9, pwm), then click Compile & Run.',
        nexoLine: 'Open the Code tab! Your sketch maps the ADC value (0–1023) to a PWM duty cycle (20–255) and streams telemetry to Serial.',
        cameraPreset: 'overview',
        checkType: 'code_ran',
        successLine: 'Firmware compiled cleanly and is streaming live telemetry!',
        mistakeHint: 'Click the Code tab on the right panel and press Compile & Run.',
      },
      {
        id: 'm2p-step-7',
        title: 'Observe Serial Telemetry & Live Output',
        instruction: 'Open the Serial tab at the bottom or inspect the glowing LED to verify live input-to-output control.',
        nexoLine: 'Check the Serial Monitor tab for live raw/pwm readings, and adjust your potentiometer slider to watch the LED respond!',
        targetTypeId: 'potentiometer',
        cameraPreset: 'closeup',
        checkType: 'adc_read',
        successLine: 'Step completed: Live ADC telemetry detected. Run final project verification when ready.',
        mistakeHint: 'Make sure your sketch calls Serial.println() and is running with no compile errors.',
      },
    ],
    skills: [
      'Analog sensing & 10-bit ADC interpretation',
      'PWM duty-cycle output mapping with map()',
      'Sense–compute–actuate system integration',
      'Serial telemetry debugging & live verification',
      'Embedded C++ firmware architecture',
    ],
    milestones: [
      'Microcontroller Architecture Prepared',
      'Input Sensor & Protected Output Added',
      'Signal & Return Wiring Validated',
      'Embedded C++ Logic Compiled Cleanly',
      'Live Serial Telemetry & Output Verified',
    ],
    xpReward: 300,
  },
};
