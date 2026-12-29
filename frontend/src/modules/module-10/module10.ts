import { ASSESSMENT_M10 } from '../../platform/data/assessmentsM9to13';
import type { CourseModule } from '../../platform/types/platform';

export const MODULE_10: CourseModule = {
  moduleId: 'module-10',
  number: '10',
  title: 'Smart Home Automation',
  shortTitle: 'Smart Home',
  description:
    'Design responsive multi-room home automation systems covering dimmable lighting, virtual appliances, PIR occupancy zones, RFID/PIN access control, energy metering, and conflict-free IF-AND-THEN rules.',
  duration: '6 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm10-l1',
      moduleId: 'module-10',
      number: '01',
      title: 'Smart Lighting',
      duration: '40 min',
      summary:
        'Control room lighting circuits with independent dimmers, color-temperature scenes (Warm, Neutral, Daylight, Away), and live power estimation.',
      learningObjectives: [
        'Calculate power draw changes across PWM dimming levels.',
        'Coordinate lighting scenes across living room, kitchen, bedroom, and entryway.',
        'Apply dusk/occupancy triggers to reduce unnecessary lighting load.',
      ],
      learningMission: 'Adjust brightness across all rooms, switch between Reading and Night scenes, and compare total wattage.',
      realWorldApplications: ['Dimmable LED room controllers', 'Circadian workplace lighting', 'Hospitality welcome scenes'],
      commonMistakes: ['Wiring non-dimmable LED drivers to phase-cut dimmers', 'Leaving hallway lights at 100% overnight'],
      contentSections: [
        {
          heading: 'Scene-Driven Lighting Efficiency',
          body: 'Smart lighting lowers energy demand and improves comfort by pairing PWM dimming with preset multi-room scenes and ambient light sensing.',
        },
      ],
      componentReferences: ['smart_bulb', 'ldr_module', 'smart_home_hub'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Test room dimmers and preset lighting scenes.',
      xpReward: 0,
    },
    {
      lessonId: 'm10-l2',
      moduleId: 'module-10',
      number: '02',
      title: 'Virtual Appliance Control',
      duration: '40 min',
      summary:
        'Operate smart relays, ceiling fans, AC units, smart plugs, and motorized loads from a unified controller deck with live power factor and load totals.',
      learningObjectives: [
        'Distinguish resistive loads from inductive motor loads (fan/AC compressor).',
        'Verify safe relay ratings before switching mains appliances.',
        'Monitor aggregate real-time power draw across active rooms.',
      ],
      learningMission: 'Toggle the Ceiling Fan, AC Unit, and Smart Plug simultaneously, adjust fan speed, and inspect total watts and current.',
      realWorldApplications: ['Smart HVAC thermostats', 'Wi-Fi energy-monitoring plugs', 'Automated window shades'],
      commonMistakes: ['Switching high-current AC loads through undersized hobby relays', 'Ignoring inductive inrush spikes'],
      contentSections: [
        {
          heading: 'Safe Relay & Load Orchestration',
          body: 'Matching relay current ratings and power factor margins to each appliance prevents overheating and extends switching contact life.',
        },
      ],
      componentReferences: ['smart_ceiling_fan', 'smart_ac_unit', 'smart_plug', 'smart_relay_module'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm10-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Operate multiple virtual appliances and verify wattage totals.',
      xpReward: 0,
    },
    {
      lessonId: 'm10-l3',
      moduleId: 'module-10',
      number: '03',
      title: 'Motion-Based Automation',
      duration: '45 min',
      summary:
        'Trigger PIR motion detection inside zoned rooms, tune inactivity timeouts, and gate lights using ambient lux thresholds so daylight suppresses wasted illumination.',
      learningObjectives: [
        'Explain PIR timeout retriggering and hold-off windows.',
        'Combine occupancy and ambient lux with AND logic.',
        'Avoid false triggers caused by HVAC drafts or pets.',
      ],
      learningMission: 'Trigger entry motion with low lux to illuminate the light, then simulate timeout expiration and watch it auto-off.',
      realWorldApplications: ['Hallway occupancy lighting', 'Warehouse aisle energy savers', 'Smart stairwell switches'],
      commonMistakes: ['Aiming PIR lenses directly at sunny windows or heaters', 'Using overly short timeouts that turn lights off while occupied'],
      contentSections: [
        {
          heading: 'Occupancy + Daylight Gating',
          body: 'Combining PIR motion detection with ambient lux prevents lamps from switching on during bright daylight.',
        },
      ],
      componentReferences: ['pir_sensor', 'bh1750_light_sensor', 'smart_bulb'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Configure motion timeout and lux threshold gating.',
      xpReward: 0,
    },
    {
      lessonId: 'm10-l4',
      moduleId: 'module-10',
      number: '04',
      title: 'Access Control',
      duration: '40 min',
      summary:
        'Test smart door locks using authorized and unknown RFID badges plus numeric PIN entry, tracking every ALLOWED and DENIED attempt inside a timestamped audit log.',
      learningObjectives: [
        'Compare RFID credential UID checks against PIN keypad verification.',
        'Verify fail-safe vs fail-secure smart lock behavior.',
        'Inspect audit trails to detect repeated unauthorized entry attempts.',
      ],
      learningMission: 'Unlock the door with an authorized RFID card and valid PIN (2580), then test a denied unknown card and verify the audit log.',
      realWorldApplications: ['Residential smart deadbolts', 'Office badge-access gates', 'Laboratory equipment lockers'],
      commonMistakes: ['Hardcoding default factory PINs (0000 / 1234)', 'Skipping rate limits on failed PIN guesses'],
      contentSections: [
        {
          heading: 'Auditable Entry Management',
          body: 'Modern access control logs credential identity, method, timestamp, and outcome for every entry attempt.',
        },
      ],
      componentReferences: ['smart_door_lock', 'rfid_reader_rc522', 'esp32_devkit'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm10-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Verify both ALLOWED and DENIED RFID/PIN attempts in the access log.',
      xpReward: 0,
    },
    {
      lessonId: 'm10-l5',
      moduleId: 'module-10',
      number: '05',
      title: 'Energy Monitoring',
      duration: '40 min',
      summary:
        'Measure live Voltage (V), Current (A), Active Power (W), Power Factor, cumulative kWh, and projected electricity cost per appliance using a virtual PZEM energy meter.',
      learningObjectives: [
        'Compute apparent vs active power using P = V × I × PF.',
        'Identify high-consumption peak loads (AC, heaters, washers).',
        'Estimate monthly kWh cost savings from automated dimming and schedules.',
      ],
      learningMission: 'Enable the AC Unit and Smart Plug, observe live kW spike and projected daily cost, then switch off standby loads.',
      realWorldApplications: ['Whole-home solar net metering', 'Commercial sub-panel billing', 'Demand-response load shedding'],
      commonMistakes: ['Confusing Watts (power rate) with Watt-hours (energy consumed)', 'Ignoring phantom standby loads'],
      contentSections: [
        {
          heading: 'Power vs Energy Metering',
          body: 'Active power (W) reflects instantaneous demand; integrating power over time yields energy (kWh), which directly determines utility billing.',
        },
      ],
      componentReferences: ['energy_meter_pzem', 'smart_plug', 'smart_ac_unit'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Analyze power factor, wattage, and projected kWh cost.',
      xpReward: 0,
    },
    {
      lessonId: 'm10-l6',
      moduleId: 'module-10',
      number: '06',
      title: 'Automation Rules',
      duration: '40 min',
      summary:
        'Author prioritized IF-AND-THEN automation rules, evaluate live rule firing against simulated room environments, and catch contradictory rule conflicts automatically.',
      learningObjectives: [
        'Construct deterministic IF (trigger) + AND (condition) -> THEN (action) logic.',
        'Resolve competing automations using rule priority ordering.',
        'Detect and fix conflicting rules targeting the same appliance.',
      ],
      learningMission: 'Create a conflicting rule pair on Living Room Light, observe the conflict warning, and resolve it cleanly.',
      realWorldApplications: ['Home Assistant & Node-RED flows', 'Commercial BMS scheduling', 'Demand-aware HVAC setbacks'],
      commonMistakes: ['Writing duplicate conflicting rules with identical triggers', 'Omitting manual override precedence'],
      contentSections: [
        {
          heading: 'Conflict-Free Home Orchestration',
          body: 'Automated conflict detection flags contradictory triggers before deployment, preventing appliances from flickering between ON and OFF.',
        },
      ],
      componentReferences: ['smart_home_hub', 'pir_sensor', 'smart_bulb', 'smart_ac_unit'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm10-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Author rules, detect a rule conflict, and resolve it.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm10-lab-01',
      moduleId: 'module-10',
      lessonId: 'm10-l2',
      number: 'Lab 01',
      title: 'Configure Occupancy Lighting',
      duration: '25 min',
      objective: 'Wire a PIR sensor, BH1750 ambient light sensor, and Smart Bulb to automate low-lux occupancy illumination.',
      availableInventory: ['esp32_devkit', 'pir_sensor', 'bh1750_light_sensor', 'smart_bulb', 'smart_home_hub', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'pir-m10l1', typeId: 'pir_sensor', label: 'Entry PIR', position: [-2.4, 0, 0], rotationY: 0 },
          { instanceId: 'blb-m10l1', typeId: 'smart_bulb', label: 'Living Bulb', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 10.1 — Occupancy + Low-Lux Smart Lighting
const int LUX_THRESHOLD = 150;

void setup() {
  Serial.begin(115200);
  Serial.println("SMART LIGHTING READY -> PIR + LUX gating");
}

void loop() {
  bool motion = true;
  int lux = 85;
  if (motion && lux < LUX_THRESHOLD) {
    Serial.println("LIGHT ON [brightness=80%] (motion + dark)");
  } else {
    Serial.println("LIGHT OFF");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm10l1-s1',
          title: 'Add Ambient Light Sensor or Hub',
          instruction: 'Place a BH1750 Light Sensor or Smart Home Hub alongside the PIR sensor and Smart Bulb.',
          nexoLine: 'Daylight gating prevents lights from turning on during sunny afternoons.',
          highlightInventoryId: 'bh1750_light_sensor',
          targetTypeId: 'bh1750_light_sensor',
          checkArg: 'bh1750_light_sensor',
          acceptTypes: ['bh1750_light_sensor', 'smart_home_hub'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Ambient sensing node ready! Wire ≥2 connections next.',
          mistakeHint: 'Add BH1750 Light Sensor or Smart Home Hub from Inventory.',
        },
        {
          id: 'm10l1-s2',
          title: 'Connect Lighting Control Links (≥2)',
          instruction: 'Wire at least two connections linking sensors, hub, and smart bulb.',
          nexoLine: 'Complete your occupancy lighting circuit cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Occupancy lighting links wired.',
          mistakeHint: 'Use the Wire tool to add at least 2 jumper wires.',
        },
        {
          id: 'm10l1-s3',
          title: 'Run Lighting Automation Firmware',
          instruction: 'Run the code and test motion/lux toggles in the Smart Home Console.',
          nexoLine: 'Toggle room lux above and below 150 lx to confirm automatic gating.',
          checkType: 'code_ran',
          successLine: 'Occupancy lighting verified!',
          mistakeHint: 'Click Compile & Run in Code editor.',
        },
      ],
      freeBuildNotes: ['Experiment with dimming to 50% at night vs 100% in the evening.'],
      simulationRules: ['Requires Smart Bulb, PIR/light sensor, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m10l1', label: 'Occupancy lighting verified', checkKey: 'm10-lab-01' }],
      skills: ['Occupancy Sensing', 'Lux Gating', 'Smart Lighting'],
      xpReward: 0,
    },
    {
      practicalId: 'm10-lab-02',
      moduleId: 'module-10',
      lessonId: 'm10-l4',
      number: 'Lab 02',
      title: 'Create Appliance Automation Rules',
      duration: '25 min',
      objective: 'Wire a Smart AC Unit, Ceiling Fan, and Smart Door Lock with ESP32 rule execution and conflict verification.',
      availableInventory: ['esp32_devkit', 'smart_ac_unit', 'smart_ceiling_fan', 'smart_door_lock', 'rfid_reader_rc522', 'smart_home_hub', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'fan-m10l2', typeId: 'smart_ceiling_fan', label: 'Ceiling Fan', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'ac-m10l2', typeId: 'smart_ac_unit', label: 'Split AC Unit', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 10.2 — IF-AND-THEN Appliance Rule Engine
const float TEMP_SETPOINT = 27.0;

void setup() {
  Serial.begin(115200);
  Serial.println("RULE ENGINE ACTIVE -> temp > 27C => FAN MAX + AC ON");
}

void loop() {
  float roomTemp = 28.6;
  if (roomTemp > TEMP_SETPOINT) {
    Serial.println("RULE FIRED: temp_high -> AC=ON, FAN=100%");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm10l2-s1',
          title: 'Add Smart Door Lock or RFID Reader',
          instruction: 'Place a Smart Door Lock or RFID RC522 Reader to tie entry events to appliance rules.',
          nexoLine: 'Welcome rules trigger lighting and climate automatically when an authorized badge unlocks the entry.',
          highlightInventoryId: 'smart_door_lock',
          targetTypeId: 'smart_door_lock',
          checkArg: 'smart_door_lock',
          acceptTypes: ['smart_door_lock', 'rfid_reader_rc522'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Access + climate appliances ready!',
          mistakeHint: 'Add Smart Door Lock or RFID Reader from Smart Home inventory.',
        },
        {
          id: 'm10l2-s2',
          title: 'Connect Appliance Links (≥2)',
          instruction: 'Add at least two clean wires connecting the controller and smart appliances.',
          nexoLine: 'Wire the smart home bus with zero short circuits.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Appliance links verified.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm10l2-s3',
          title: 'Run Rule Engine & Verify Conflicts',
          instruction: 'Run your code and inspect rule evaluation + conflict checks in the Smart Home Console.',
          nexoLine: 'Test both authorized RFID entry and high-temperature triggers inside the console.',
          checkType: 'code_ran',
          successLine: 'Appliance automation rules verified!',
          mistakeHint: 'Click Compile & Run in Code.',
        },
      ],
      freeBuildNotes: ['Try creating an intentional rule conflict in the Smart Home Console and verifying the warning.'],
      simulationRules: ['Requires Smart AC/Fan, Lock/RFID, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m10l2', label: 'Appliance rules verified', checkKey: 'm10-lab-02' }],
      skills: ['Automation Logic', 'Conflict Detection', 'Access Control'],
      xpReward: 0,
    },
    {
      practicalId: 'm10-lab-03',
      moduleId: 'module-10',
      lessonId: 'm10-l6',
      number: 'Lab 03',
      title: 'Track Virtual Power Consumption',
      duration: '25 min',
      objective: 'Wire a PZEM Energy Meter and Smart Plug to measure real-time voltage, current, power factor, wattage, and projected kWh cost.',
      availableInventory: ['esp32_devkit', 'energy_meter_pzem', 'smart_plug', 'smart_ac_unit', 'smart_bulb', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'pzem-m10l3', typeId: 'energy_meter_pzem', label: 'PZEM Meter', position: [-2.0, 0, 0], rotationY: 0 },
          { instanceId: 'plg-m10l3', typeId: 'smart_plug', label: 'Smart Plug', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 10.3 — Virtual Power & Energy Metering (P = V * I * PF)
const float VOLTAGE = 230.0;
const float PF = 0.92;

void setup() {
  Serial.begin(115200);
  Serial.println("PZEM METER READY -> 230V AC nominal");
}

void loop() {
  float currentA = 5.4;
  float watts = VOLTAGE * currentA * PF;
  Serial.print("LOAD: ");
  Serial.print(watts);
  Serial.println(" W");
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm10l3-s1',
          title: 'Add Monitored Appliance (AC or Bulb)',
          instruction: 'Place a Smart AC Unit or Smart Bulb to observe load variation across the PZEM meter.',
          nexoLine: 'Measuring resistive bulbs (9 W) against inductive AC units (1,200 W) clarifies power factor impact.',
          highlightInventoryId: 'smart_ac_unit',
          targetTypeId: 'smart_ac_unit',
          checkArg: 'smart_ac_unit',
          acceptTypes: ['smart_ac_unit', 'smart_bulb', 'smart_ceiling_fan'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Monitored appliance placed! Now wire Live (Brown) and Neutral (Blue) across the meter.',
          mistakeHint: 'Place a Smart AC Unit, Smart Bulb, or Smart Fan from Smart Home inventory.',
        },
        {
          id: 'm10l3-s2',
          title: 'Wire Metering Links (≥2)',
          instruction: 'Connect at least two wires between the PZEM meter, smart plug, and load.',
          nexoLine: 'Keep current-transformer links cleanly arranged.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Energy meter links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm10l3-s3',
          title: 'Run Metering Sketch',
          instruction: 'Run the sketch and inspect live W, A, kWh, and cost projections in the Smart Home Console.',
          nexoLine: 'Toggle appliances ON/OFF in the console to verify immediate power deltas.',
          checkType: 'code_ran',
          successLine: 'Virtual power metering verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Calculate daily cost savings when dimming lighting by 50%.'],
      simulationRules: ['Requires PZEM Energy Meter, Smart Plug, ≥2 wires, and active code execution.'],
      validationCriteria: [{ id: 'v-m10l3', label: 'Power metering verified', checkKey: 'm10-lab-03' }],
      skills: ['Power Factor', 'Energy Metering', 'Cost Estimation'],
      xpReward: 0,
    },
  ],
  assessment: ASSESSMENT_M10,
  miniProject: {
    projectId: 'm10-project',
    moduleId: 'module-10',
    title: 'Interactive 3D Smart Home',
    subtitle: 'Build a multi-room smart home integrating dimmable lighting, climate appliances, RFID/PIN door security, energy metering, and conflict-free automation rules.',
    projectBrief:
      'Construct a virtual home control platform featuring living, kitchen, bedroom, and entryway zones. Test motion + lux rules, unlock doors via RFID/PIN with full audit logs, monitor aggregate wattage/kWh, and eliminate rule conflicts.',
    problemStatement:
      'Homeowners lose significant electricity to unoccupied lighting, unmonitored cooling loads, and manual appliance switches while wanting auditable entry security. Architect an interactive smart home controller that unifies comfort, safety, and measurable energy savings.',
    realWorldApplication:
      'Mirrors residential Matter/Zigbee/Home Assistant ecosystems, hotel energy management systems, and assisted-living automation deployments.',
    suggestedArchitecture: [
      'Entry & Security: RFID RC522 Reader + Smart Door Lock + Audit Logger',
      'Lighting & Climate: Smart Bulb + Ceiling Fan + Split AC Unit + PIR + BH1750 Lux Sensor',
      'Energy Sub-Meter: Smart Plug + PZEM Energy Meter (V/I/W/PF/kWh)',
      'Rule Coordinator: ESP32 DevKit / Smart Home Hub running conflict-checked IF-AND-THEN logic',
    ],
    availableInventory: [
      'esp32_devkit',
      'smart_home_hub',
      'smart_bulb',
      'smart_ceiling_fan',
      'smart_ac_unit',
      'smart_plug',
      'smart_door_lock',
      'rfid_reader_rc522',
      'energy_meter_pzem',
      'pir_sensor',
      'bh1750_light_sensor',
      'dht22_sensor',
      'smart_relay_module',
      'buzzer',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: { mcuType: 'esp32_devkit', components: [], wires: [] },
    defaultCode: `// Mini Project 10 — Interactive 3D Smart Home Controller
void setup() {
  Serial.begin(115200);
  Serial.println("SMART HOME HUB ONLINE -> 4 zones initialized");
}

void loop() {
  Serial.println("HOME_SYNC {\\"lights\\":\\"AUTO\\",\\"ac\\":\\"ECO\\",\\"door\\":\\"LOCKED\\",\\"loadW\\":340}");
  delay(1200);
}`,
    technicalRequirements: [
      'Place an ESP32 DevKit or Smart Home Hub',
      'Place Smart Bulb, Smart Door Lock (or RFID), and PZEM Energy Meter',
      'Add climate or occupancy device (AC, Fan, or PIR sensor)',
      'Connect at least 3 clean links and verify rules in the Smart Home Console',
    ],
    codingRequirements: [
      'Emit valid home synchronization frames cleanly',
      'Test ALLOWED/DENIED entry and live power deltas inside the Smart Home Console',
    ],
    optionalHints: [
      { title: 'Smart Home Inventory', detail: 'Find bulbs, fans, AC, plugs, RFID readers, door locks, and energy meters under Smart Home IoT.' },
      { title: 'Conflict Check', detail: 'Review the Rules tab in the Smart Home Console to confirm zero active conflicts.' },
    ],
    validationRuleKeys: [{ id: 'm10p-home', label: 'Interactive smart home stack verified', description: 'Place hub/ESP32, smart bulb, lock/RFID, energy meter, and wire ≥3 links.' }],
    guidedSteps: [
      {
        id: 'm10p-s1',
        title: 'Place Smart Home Controller',
        instruction: 'Add an ESP32 DevKit to coordinate room states and automation rules.',
        nexoLine: 'Your controller aggregates sensor inputs and dispatches actuator commands across rooms.',
        highlightInventoryId: 'esp32_devkit',
        targetTypeId: 'esp32_devkit',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Controller ready! Place a Smart Bulb next.',
        mistakeHint: 'Add ESP32 DevKit from Inventory.',
      },
      {
        id: 'm10p-s2',
        title: 'Add Smart Bulb Lighting',
        instruction: 'Place a Smart Bulb representing a dimmable room lighting zone.',
        nexoLine: 'Dimming LEDs dynamically cuts wattage while matching scene ambience.',
        highlightInventoryId: 'smart_bulb',
        targetTypeId: 'smart_bulb',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Smart lighting placed! Add Smart Door Lock next.',
        mistakeHint: 'Add Smart Bulb from Smart Home IoT.',
      },
      {
        id: 'm10p-s3',
        title: 'Add Smart Door Lock',
        instruction: 'Place a Smart Door Lock for auditable RFID/PIN entry control.',
        nexoLine: 'Pair lock state with welcome automation and denied-attempt logging.',
        highlightInventoryId: 'smart_door_lock',
        targetTypeId: 'smart_door_lock',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Access lock placed! Add the PZEM Energy Meter next.',
        mistakeHint: 'Add Smart Door Lock from Inventory.',
      },
      {
        id: 'm10p-s4',
        title: 'Add PZEM Energy Meter',
        instruction: 'Place an Energy Meter PZEM to measure active power and projected kWh cost.',
        nexoLine: 'Energy visibility turns automation into measurable utility savings.',
        highlightInventoryId: 'energy_meter_pzem',
        targetTypeId: 'energy_meter_pzem',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Energy meter ready! Wire ≥3 clean links next.',
        mistakeHint: 'Add Energy Meter PZEM from Inventory.',
      },
      {
        id: 'm10p-s5',
        title: 'Connect Smart Home Links (≥3)',
        instruction: 'Wire at least 3 clean connections between the hub, lighting, lock, and meter.',
        nexoLine: 'Confirm zero short circuits across your smart home layout.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Smart home links complete! Run your firmware next.',
        mistakeHint: 'Use the Wire tool to add at least 3 connections.',
      },
      {
        id: 'm10p-s6',
        title: 'Launch Smart Home Hub',
        instruction: 'Compile & Run your firmware and test rooms, RFID/PIN access, energy, and rules in the Smart Home Console.',
        nexoLine: 'Verify zero rule conflicts and live power calculations before saving your build.',
        checkType: 'code_ran',
        successLine: 'Interactive 3D Smart Home verified!',
        mistakeHint: 'Click Compile & Run in Code.',
      },
    ],
    milestones: [
      'Build multi-room lighting & climate controls',
      'Verify PIR occupancy + ambient lux gating',
      'Test authorized/denied RFID & PIN entry logs',
      'Track aggregate W/A/kWh utility cost',
      'Eliminate rule conflicts & export project',
    ],
    skills: ['Smart Lighting', 'Access Security', 'Energy Metering', 'Rule Automation'],
    xpReward: 0,
  },
};
