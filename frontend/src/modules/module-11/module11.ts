import { ASSESSMENT_M11 } from '../../platform/data/assessmentsM9to13';
import type { CourseModule } from '../../platform/types/platform';

export const MODULE_11: CourseModule = {
  moduleId: 'module-11',
  number: '11',
  title: 'Industrial IoT (IIoT)',
  shortTitle: 'Industrial IoT',
  description:
    'Engineer smart factory automation pipelines covering industrial sensors, 3-phase machine telemetry, executable PLC ladder logic, SCADA HMI monitoring, ISO vibration predictive maintenance, and automated conveyor lines.',
  duration: '6 Days',
  level: 'Advanced',
  lessons: [
    {
      lessonId: 'm11-l1',
      moduleId: 'module-11',
      number: '01',
      title: 'Industrial Sensor Networks',
      duration: '40 min',
      summary:
        'Explore ruggedized inductive proximity, vibration RMS, pneumatic pressure, and temperature sensors mapped across a virtual manufacturing cell with health & signal diagnostics.',
      learningObjectives: [
        'Differentiate industrial 4–20 mA / 24 V DC sensors from hobby 3.3 V modules.',
        'Map vibration, temperature, pressure, and proximity signals to production assets.',
        'Interpret sensor fault states and wiring diagnostics quickly.',
      ],
      learningMission: 'Inspect every sensor zone across the factory floor map and toggle a simulated sensor fault to check alarm propagation.',
      realWorldApplications: ['Automotive stamping presses', 'Food & beverage bottling lines', 'Refinery pressure headers'],
      commonMistakes: ['Running unshielded sensor cables alongside VFD motor leads', 'Mixing 24 V industrial PNP outputs directly into 3.3 V GPIO'],
      contentSections: [
        {
          heading: 'Rugged Industrial Instrumentation',
          body: 'Factory floors demand noise-immune 24 V DC signaling, IP67 enclosures, and standardized 4–20 mA loops capable of detecting broken wires instantly.',
        },
      ],
      componentReferences: ['vibration_sensor', 'pressure_sensor_ind', 'proximity_inductive', 'plc_controller'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Inspect all industrial sensor nodes and test a simulated fault.',
      xpReward: 0,
    },
    {
      lessonId: 'm11-l2',
      moduleId: 'module-11',
      number: '02',
      title: 'Machine Monitoring',
      duration: '40 min',
      summary:
        'Monitor live 3-phase motor telemetry (RPM, temperature, vibration RMS, pneumatic pressure, and health percentage) under variable load and injected fault modes.',
      learningObjectives: [
        'Correlate motor load percentage with RPM droop, thermal rise, and vibration.',
        'Recognize ISO 10816 severity thresholds (Healthy < 4.5, Warning ≥ 4.5, Critical ≥ 7.1 mm/s).',
        'Identify bearing wear vs overheating vs pressure drop signatures.',
      ],
      learningMission: 'Start the 3-phase motor at 60% load, inject a Bearing Wear fault, and observe health percentage and status transition to CRITICAL.',
      realWorldApplications: ['CNC spindle health tracking', 'HVAC chiller compressor monitoring', 'Mining crusher gearboxes'],
      commonMistakes: ['Evaluating vibration only as instantaneous peak instead of RMS', 'Ignoring ambient baseline temperature'],
      contentSections: [
        {
          heading: 'Condition-Based Machine Visibility',
          body: 'Tracking RPM, temperature, vibration RMS, and pressure together isolates root mechanical faults faster than any single gauge alone.',
        },
      ],
      componentReferences: ['industrial_motor_3ph', 'vibration_sensor', 'pressure_sensor_ind'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm11-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Run the motor monitor and diagnose an injected mechanical fault.',
      xpReward: 0,
    },
    {
      lessonId: 'm11-l3',
      moduleId: 'module-11',
      number: '03',
      title: 'PLC Fundamentals',
      duration: '45 min',
      summary:
        'Operate a real executable PLC ladder logic simulator with NO/NC contacts, seal-in latch branches (`Q0.0`), TON delay timers, and edge-triggered part counters (`C0`).',
      learningObjectives: [
        'Trace continuous left-to-right rung power flow during deterministic PLC scan cycles.',
        'Build a classic Start/Stop seal-in motor latch using an NC Stop and E-Stop contact.',
        'Verify TON timer elapsed accumulation and proximity part counting.',
      ],
      learningMission: 'Press Start (`I0.0`) to latch Motor (`Q0.0`), wait for TON (`T0`) to energize Conveyor (`Q0.1`), trigger Proximity (`I0.2`) to count parts, then test E-Stop.',
      realWorldApplications: ['Assembly line interlocks', 'Automated palletizers', 'Pump alternation cabinets'],
      commonMistakes: ['Wiring physical E-Stop buttons as Normally Open instead of fail-safe Normally Closed', 'Forgetting seal-in latch contacts on momentary Start buttons'],
      contentSections: [
        {
          heading: 'Deterministic Scan Cycles',
          body: 'Every PLC continuously reads inputs, executes ladder rungs top-to-bottom, and updates outputs in milliseconds with predictable timing.',
        },
      ],
      componentReferences: ['plc_controller', 'industrial_motor_3ph', 'conveyor_belt_unit', 'proximity_inductive'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Run ladder logic cycle, latch motor output, and increment part counter.',
      xpReward: 0,
    },
    {
      lessonId: 'm11-l4',
      moduleId: 'module-11',
      number: '04',
      title: 'SCADA Simulation',
      duration: '40 min',
      summary:
        'Command a virtual SCADA HMI mimic display combining motor/conveyor statuses, real-time part throughput, manual/auto modes, and operator alarm acknowledgment.',
      learningObjectives: [
        'Distinguish supervisory SCADA oversight from local real-time PLC control.',
        'Monitor live asset mimics, KPIs, and active alarm banners simultaneously.',
        'Execute safe remote Start, Stop, and E-Stop supervisory commands.',
      ],
      learningMission: 'Switch the plant to RUN inside the SCADA mimic, trigger an alarm condition, and acknowledge it cleanly from the HMI.',
      realWorldApplications: ['Municipal water treatment SCADA', 'Electrical substation dispatch', 'Pharmaceutical batch rooms'],
      commonMistakes: ['Placing safety-critical interlocks solely in HMI screens instead of hardwired/PLC logic', 'Coloring normal machinery bright red'],
      contentSections: [
        {
          heading: 'High-Performance Industrial HMI',
          body: 'Modern SCADA screens keep idle machines neutral grey so abnormal yellow warnings and red critical alarms command immediate operator focus.',
        },
      ],
      componentReferences: ['scada_hmi_panel', 'plc_controller', 'conveyor_belt_unit'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm11-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Operate the SCADA mimic and acknowledge an active alarm.',
      xpReward: 0,
    },
    {
      lessonId: 'm11-l5',
      moduleId: 'module-11',
      number: '05',
      title: 'Predictive Maintenance',
      duration: '40 min',
      summary:
        'Compare healthy vs worn bearing vibration trends, calculate remaining useful life (RUL) estimates, and generate prioritized maintenance recommendations before unplanned downtime.',
      learningObjectives: [
        'Contrast reactive, preventive (calendar), and predictive (condition-based) maintenance.',
        'Estimate Remaining Useful Life (RUL) from vibration RMS and thermal degradation.',
        'Recommend targeted maintenance work orders based on fault signature.',
      ],
      learningMission: 'Compare Healthy, Bearing Wear, Overheat, and Pressure Drop modes and observe how estimated RUL hours collapse during faults.',
      realWorldApplications: ['Wind turbine gearbox monitoring', 'Rail axle bearing diagnostics', 'Semiconductor vacuum pumps'],
      commonMistakes: ['Waiting for catastrophic failure before inspecting elevated RMS vibration', 'Treating simplified RUL estimates as guaranteed failure dates'],
      contentSections: [
        {
          heading: 'Condition-Driven Asset Health',
          body: 'Early detection of rising vibration RMS lets teams schedule bearing swaps during planned downtime rather than halting production.',
        },
      ],
      componentReferences: ['vibration_sensor', 'industrial_motor_3ph', 'scada_hmi_panel'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Compare fault signatures and generate a maintenance recommendation.',
      xpReward: 0,
    },
    {
      lessonId: 'm11-l6',
      moduleId: 'module-11',
      number: '06',
      title: 'Industrial Automation',
      duration: '40 min',
      summary:
        'Coordinate an end-to-end automated conveyor cell: part entry detection, motor ramp, proximity counting, quality/alarm lamp interlock, and emergency halt recovery.',
      learningObjectives: [
        'Sequence multi-stage production automation cleanly.',
        'Enforce safety interlocks between sensors, PLC coils, and conveyor drives.',
        'Track cycle throughput and fault-stop recovery.',
      ],
      learningMission: 'Advance the conveyor cell through feeding, inspection, and counting cycles, then trigger and reset an E-Stop interlock.',
      realWorldApplications: ['E-commerce parcel sortation', 'EV battery pack assembly', 'PCB pick-and-place lines'],
      commonMistakes: ['Omitting safe restart confirmation after clearing an E-Stop', 'Counting bouncing proximity pulses without debouncing'],
      contentSections: [
        {
          heading: 'Integrated Smart Factory Cells',
          body: 'Closed-loop coordination between rugged sensors, deterministic PLCs, and supervisory SCADA maximizes throughput while safeguarding operators.',
        },
      ],
      componentReferences: ['conveyor_belt_unit', 'proximity_inductive', 'plc_controller', 'scada_hmi_panel'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm11-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Run an automated conveyor cycle and recover cleanly from E-Stop.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm11-lab-01',
      moduleId: 'module-11',
      lessonId: 'm11-l2',
      number: 'Lab 01',
      title: 'Monitor Virtual Machine Telemetry',
      duration: '25 min',
      objective: 'Wire a 3-Phase Industrial Motor with Vibration and Pressure sensors to track RPM, temperature, RMS vibration, and ISO health status.',
      availableInventory: ['esp32_devkit', 'industrial_motor_3ph', 'vibration_sensor', 'pressure_sensor_ind', 'scada_hmi_panel', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'mtr-m11l1', typeId: 'industrial_motor_3ph', label: '3-Phase Motor', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'vib-m11l1', typeId: 'vibration_sensor', label: 'Vibration RMS', position: [1.6, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 11.1 — Industrial Machine Telemetry Monitor
void setup() {
  Serial.begin(115200);
  Serial.println("IIOT MONITOR ONLINE -> ISO 10816 vibration thresholds");
}

void loop() {
  Serial.println("MOTOR {\\"rpm\\":1420,\\"tempC\\":52.4,\\"vibRms\\":2.15,\\"bar\\":6.2}");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm11l1-s1',
          title: 'Add Pressure Sensor or SCADA HMI',
          instruction: 'Place an Industrial Pressure Sensor or SCADA HMI Panel to complete your monitoring bay.',
          nexoLine: 'Combining vibration with pressure and thermal readings isolates mechanical vs pneumatic faults.',
          highlightInventoryId: 'pressure_sensor_ind',
          targetTypeId: 'pressure_sensor_ind',
          checkArg: 'pressure_sensor_ind',
          acceptTypes: ['pressure_sensor_ind', 'scada_hmi_panel'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Monitoring sensor set ready! Wire ≥2 connections next.',
          mistakeHint: 'Add Industrial Pressure Sensor from IIoT inventory.',
        },
        {
          id: 'm11l1-s2',
          title: 'Wire Sensor Loop Links (≥2)',
          instruction: 'Connect at least two links between the motor, vibration, and pressure sensors.',
          nexoLine: 'Complete your instrumentation loop cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Instrumentation loop wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm11l1-s3',
          title: 'Run Telemetry & Inject Fault',
          instruction: 'Run the code and test Bearing Wear / Overheat faults inside the Industrial SCADA Console.',
          nexoLine: 'Watch ISO health percentage drop when RMS vibration crosses 4.5 and 7.1 mm/s.',
          checkType: 'code_ran',
          successLine: 'Machine telemetry monitoring verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Compare vibration RMS response at 30% vs 90% motor load.'],
      simulationRules: ['Requires 3-Phase Motor, Vibration Sensor, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m11l1', label: 'Machine telemetry verified', checkKey: 'm11-lab-01' }],
      skills: ['Condition Monitoring', 'ISO 10816', 'Fault Signatures'],
      xpReward: 0,
    },
    {
      practicalId: 'm11-lab-02',
      moduleId: 'module-11',
      lessonId: 'm11-l4',
      number: 'Lab 02',
      title: 'Simulate PLC Logic',
      duration: '25 min',
      objective: 'Assemble a PLC Controller, Conveyor Belt Unit, and Inductive Proximity sensor to execute real ladder logic seal-in, TON timers, and part counting.',
      availableInventory: ['plc_controller', 'conveyor_belt_unit', 'proximity_inductive', 'industrial_motor_3ph', 'scada_hmi_panel', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'plc-m11l2', typeId: 'plc_controller', label: 'PLC CPU', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'cnv-m11l2', typeId: 'conveyor_belt_unit', label: 'Conveyor Belt', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 11.2 — PLC Scan Cycle Simulation
bool motorLatch = false;

void setup() {
  Serial.begin(115200);
  Serial.println("PLC RUN -> Rung1: (I0.0 OR Q0.0) AND I0.1 AND I0.3 => Q0.0");
}

void loop() {
  motorLatch = true;
  Serial.println("SCAN OK -> Q0.0=HIGH Q0.1=HIGH parts=COUNTING");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm11l2-s1',
          title: 'Add Inductive Proximity Sensor',
          instruction: 'Place an Inductive Proximity Sensor to count parts traveling along the conveyor.',
          nexoLine: 'Rising-edge detection prevents double-counting a stationary metal part.',
          highlightInventoryId: 'proximity_inductive',
          targetTypeId: 'proximity_inductive',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Proximity counter sensor ready!',
          mistakeHint: 'Add Inductive Proximity Sensor from Inventory.',
        },
        {
          id: 'm11l2-s2',
          title: 'Wire PLC I/O Links (≥2)',
          instruction: 'Connect at least two wires between PLC CPU, conveyor, and proximity sensor.',
          nexoLine: 'Keep discrete I/O wiring organized and clean.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'PLC I/O wiring verified.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm11l2-s3',
          title: 'Run Ladder Logic Scan',
          instruction: 'Compile & Run and operate Start/Stop/E-Stop/Prox toggles inside the Industrial SCADA Console.',
          nexoLine: 'Test latching Q0.0, waiting for TON T0, and incrementing C0 part counts.',
          checkType: 'code_ran',
          successLine: 'PLC ladder logic simulation verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Test opening E-Stop (I0.3) and confirm all motor and conveyor coils drop immediately.'],
      simulationRules: ['Requires PLC Controller, Conveyor Belt, ≥2 wires, and active scan run.'],
      validationCriteria: [{ id: 'v-m11l2', label: 'PLC ladder logic verified', checkKey: 'm11-lab-02' }],
      skills: ['PLC Ladder Logic', 'TON Timers', 'Safety Interlocks'],
      xpReward: 0,
    },
    {
      practicalId: 'm11-lab-03',
      moduleId: 'module-11',
      lessonId: 'm11-l6',
      number: 'Lab 03',
      title: 'Detect a Maintenance Threshold',
      duration: '25 min',
      objective: 'Integrate a Vibration Sensor, 3-Phase Motor, and SCADA HMI Panel to catch ISO 10816 critical thresholds and schedule predictive maintenance.',
      availableInventory: ['industrial_motor_3ph', 'vibration_sensor', 'scada_hmi_panel', 'plc_controller', 'alert_notifier', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'mtr-m11l3', typeId: 'industrial_motor_3ph', label: 'Drive Motor', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'hmi-m11l3', typeId: 'scada_hmi_panel', label: 'SCADA HMI', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 11.3 — Predictive Maintenance Threshold Detector
const float VIB_CRITICAL = 7.1;

void setup() {
  Serial.begin(115200);
  Serial.println("PREDICTIVE MAINT ARMED -> ISO 10816 Crit=7.1 mm/s");
}

void loop() {
  float vibRms = 8.4;
  if (vibRms >= VIB_CRITICAL) {
    Serial.println("ALARM: BEARING_WEAR detected -> Schedule inspection (RUL low)");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm11l3-s1',
          title: 'Add Vibration Sensor',
          instruction: 'Place a Vibration Sensor on the bench to measure RMS velocity.',
          nexoLine: 'RMS vibration tracks progressive bearing race wear far earlier than heat alone.',
          highlightInventoryId: 'vibration_sensor',
          targetTypeId: 'vibration_sensor',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Vibration sensor ready!',
          mistakeHint: 'Add Vibration Sensor from IIoT inventory.',
        },
        {
          id: 'm11l3-s2',
          title: 'Connect HMI Alarm Links (≥2)',
          instruction: 'Wire at least two connections between motor, sensor, and SCADA HMI.',
          nexoLine: 'Complete your diagnostic telemetry link cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Diagnostic links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm11l3-s3',
          title: 'Run Maintenance Detection',
          instruction: 'Run the sketch and switch Fault Mode inside the Industrial SCADA Console to inspect RUL hours.',
          nexoLine: 'Verify healthy vs warning vs critical health index transitions.',
          checkType: 'code_ran',
          successLine: 'Predictive maintenance threshold verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Compare estimated RUL across Bearing Wear, Overheat, and Pressure Drop faults.'],
      simulationRules: ['Requires Motor, Vibration Sensor, SCADA HMI, ≥2 wires, and active run.'],
      validationCriteria: [{ id: 'v-m11l3', label: 'Maintenance threshold verified', checkKey: 'm11-lab-03' }],
      skills: ['Predictive Maintenance', 'RUL Estimation', 'SCADA Alarms'],
      xpReward: 0,
    },
  ],
  assessment: ASSESSMENT_M11,
  miniProject: {
    projectId: 'm11-project',
    moduleId: 'module-11',
    title: 'Virtual Smart Manufacturing Plant',
    subtitle: 'Integrate a 3-phase motor, automated conveyor, PLC ladder controller, industrial sensors, SCADA HMI, and predictive maintenance alerts.',
    projectBrief:
      'Construct a virtual smart factory cell running deterministic ladder logic (Start/Stop seal-in, TON delay, E-Stop safety, part counter C0), live ISO 10816 vibration/thermal monitoring, SCADA operator mimic, and predictive maintenance RUL recommendations.',
    problemStatement:
      'A mid-sized factory suffers from unexpected conveyor jams and bearing failures due to blind manual operation. Engineer a unified IIoT smart manufacturing cell providing automated PLC interlocks, live SCADA visibility, and predictive fault alerting.',
    realWorldApplication:
      'Mirrors modern Industry 4.0 smart cells using Siemens S7 / Allen-Bradley PLCs, Ignition SCADA, OPC-UA telemetry, and ISO 10816 condition monitoring.',
    suggestedArchitecture: [
      'Field Layer: 3-Phase Motor + Conveyor Belt + Vibration RMS + Pressure + Inductive Proximity',
      'Control Layer: PLC Controller executing seal-in latch, TON delay timer, and fail-safe E-Stop',
      'Supervisory Layer: SCADA HMI Panel showing real-time mimic states, throughput, and alarms',
      'Reliability Layer: Predictive maintenance RUL estimator + Maintenance Work Order trigger',
    ],
    availableInventory: [
      'plc_controller',
      'industrial_motor_3ph',
      'conveyor_belt_unit',
      'scada_hmi_panel',
      'vibration_sensor',
      'pressure_sensor_ind',
      'proximity_inductive',
      'alert_notifier',
      'esp32_devkit',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: { mcuType: 'esp32_devkit', components: [], wires: [] },
    defaultCode: `// Mini Project 11 — Virtual Smart Manufacturing Plant
void setup() {
  Serial.begin(115200);
  Serial.println("SMART PLANT READY -> PLC + SCADA + Predictive Maint");
}

void loop() {
  Serial.println("PLANT_STATE {\\"motor\\":\\"RUN\\",\\"conveyor\\":\\"ON\\",\\"vibRms\\":2.2,\\"parts\\":14}");
  delay(1000);
}`,
    technicalRequirements: [
      'Place a PLC Controller and 3-Phase Industrial Motor',
      'Place a Conveyor Belt Unit and SCADA HMI Panel',
      'Add a Vibration Sensor for ISO 10816 predictive diagnostics',
      'Wire at least 3 clean industrial I/O links and run scan simulation',
    ],
    codingRequirements: [
      'Publish live plant state telemetry frames cleanly',
      'Test Start/Stop/E-Stop, part counting, and injected Bearing Wear in the Industrial SCADA Console',
    ],
    optionalHints: [
      { title: 'Industrial IIoT Inventory', detail: 'Find PLC, 3-Phase Motor, Conveyor, Vibration, Pressure, Proximity, and SCADA HMI under Industrial IIoT.' },
      { title: 'Test Safety', detail: 'Toggle E-Stop in the Industrial SCADA Console and verify immediate coil drop.' },
    ],
    validationRuleKeys: [{ id: 'm11p-iiot', label: 'Smart manufacturing plant verified', description: 'Place PLC, Motor, Conveyor, SCADA HMI, Vibration Sensor, and wire ≥3 links.' }],
    guidedSteps: [
      {
        id: 'm11p-s1',
        title: 'Place PLC Controller',
        instruction: 'Add a PLC Controller CPU to execute deterministic ladder logic scans.',
        nexoLine: 'The PLC coordinates motor latches, timers, counters, and fail-safe interlocks.',
        highlightInventoryId: 'plc_controller',
        targetTypeId: 'plc_controller',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'PLC placed! Add the 3-Phase Motor next.',
        mistakeHint: 'Add PLC Controller from Industrial IIoT.',
      },
      {
        id: 'm11p-s2',
        title: 'Add 3-Phase Industrial Motor',
        instruction: 'Place the main drive motor driving your production line.',
        nexoLine: 'Load, RPM, thermal rise, and RMS vibration all originate from this primary asset.',
        highlightInventoryId: 'industrial_motor_3ph',
        targetTypeId: 'industrial_motor_3ph',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Drive motor placed! Add the Conveyor Belt Unit.',
        mistakeHint: 'Add Industrial Motor 3-Phase from Inventory.',
      },
      {
        id: 'm11p-s3',
        title: 'Add Conveyor Belt & SCADA HMI',
        instruction: 'Place a Conveyor Belt Unit to visualize material transport.',
        nexoLine: 'Parts moving past the inductive proximity sensor increment production counter C0.',
        highlightInventoryId: 'conveyor_belt_unit',
        targetTypeId: 'conveyor_belt_unit',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Conveyor placed! Now add the SCADA HMI Panel.',
        mistakeHint: 'Add Conveyor Belt Unit from Inventory.',
      },
      {
        id: 'm11p-s4',
        title: 'Add SCADA HMI Panel',
        instruction: 'Place the SCADA HMI Panel for supervisory monitoring and alarm acknowledgment.',
        nexoLine: 'Pair SCADA visibility with a Vibration Sensor for proactive maintenance alerts.',
        highlightInventoryId: 'scada_hmi_panel',
        targetTypeId: 'scada_hmi_panel',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'SCADA HMI placed! Wire ≥3 industrial links next.',
        mistakeHint: 'Add SCADA HMI Panel from Inventory.',
      },
      {
        id: 'm11p-s5',
        title: 'Wire Factory Cell Links (≥3)',
        instruction: 'Connect at least 3 clean wires spanning PLC, motor, conveyor, and SCADA HMI.',
        nexoLine: 'Verify clean industrial bus wiring before energizing coils.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Factory cell wired! Run your simulation firmware next.',
        mistakeHint: 'Add at least 3 jumper wires.',
      },
      {
        id: 'm11p-s6',
        title: 'Operate Smart Manufacturing Cell',
        instruction: 'Run the code and test PLC rungs, SCADA controls, and fault injection inside the Industrial SCADA Console.',
        nexoLine: 'Confirm Bearing Wear drops health below CRITICAL and triggers maintenance advice.',
        checkType: 'code_ran',
        successLine: 'Virtual Smart Manufacturing Plant verified!',
        mistakeHint: 'Click Compile & Run.',
      },
    ],
    milestones: [
      'Assemble PLC, drive motor, conveyor & sensors',
      'Verify seal-in Start/Stop/E-Stop ladder logic',
      'Track part throughput via proximity sensor',
      'Inject Bearing Wear & confirm ISO 10816 alarm',
      'Export plant documentation & project ZIP',
    ],
    skills: ['PLC Ladder Logic', 'SCADA HMI', 'ISO 10816 Maintenance', 'Smart Manufacturing'],
    xpReward: 0,
  },
};
