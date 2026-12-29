import type { CourseModule } from '../../platform/types/platform';

export const MODULE_07: CourseModule = {
  moduleId: 'module-07',
  number: '07',
  title: 'IoT Architecture',
  shortTitle: 'IoT Architecture',
  description:
    'Design complete Internet of Things systems from physical sensors and edge gateways to cloud ingest, telemetry lifecycles, offline buffering recovery, and virtual device registration.',
  duration: '6 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm7-l1',
      moduleId: 'module-07',
      number: '01',
      title: 'IoT Ecosystem',
      duration: '40 min',
      summary:
        'Explore the four layers of a modern IoT stack — Perception, Network, Processing, and Application — using an interactive 3D ecosystem with live animated telemetry flow.',
      learningObjectives: [
        'Identify the roles of sensors, actuators, microcontrollers, gateways, routers, and cloud servers.',
        'Map physical devices onto the Perception, Network, Processing, and Application layers.',
        'Predict how disabling a device affects end-to-end telemetry delivery.',
      ],
      learningMission: 'Select all four architecture layers inside the 3D IoT Ecosystem, toggle at least one device offline, and observe the live packet flow.',
      realWorldApplications: ['Smart agriculture irrigation', 'Smart city air quality & lighting', 'Industrial predictive maintenance', 'Smart home automation'],
      commonMistakes: ['Treating cloud platforms as mandatory for simple local actuator loops', 'Skipping device identity planning at prototype stage'],
      contentSections: [
        {
          heading: 'Four-Layer IoT Reference Stack',
          body: 'An IoT system separates physical sensing (Perception), connectivity and transport (Network), edge or cloud computation (Processing), and human-facing dashboards or rules (Application).',
        },
      ],
      componentReferences: ['esp32_devkit', 'arduino_uno', 'dht22_sensor', 'pir_sensor', 'smart_relay_module', 'iot_gateway', 'wifi_router', 'cloud_server'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Inspect all four IoT layers and toggle devices inside the 3D Ecosystem.',
      xpReward: 0,
    },
    {
      lessonId: 'm7-l2',
      moduleId: 'module-07',
      number: '02',
      title: 'Device-to-Device Communication',
      duration: '35 min',
      summary:
        'Simulate peer-to-peer direct messaging vs gateway-mediated communication, inspect sender/receiver addressing, and test communication failures when nodes disconnect.',
      learningObjectives: [
        'Contrast direct peer-to-peer links with gateway-routed communication.',
        'Configure sender IDs, receiver IDs, payloads, and simulated link range.',
        'Verify that disconnected receivers never falsely report packet delivery.',
      ],
      learningMission: 'Send a direct test message, disconnect the receiver to trigger a real delivery failure, then switch to Gateway mode and compare.',
      realWorldApplications: ['Smart switch directly toggling a relay lamp', 'Local robot swarm coordination', 'Industrial machine interlocks'],
      commonMistakes: ['Assuming broadcast packets always arrive without acknowledgements', 'Hardcoding peer IP addresses instead of using discovery'],
      contentSections: [
        {
          heading: 'Addressing & Reliability',
          body: 'Direct device-to-device links achieve ultra-low latency without cloud dependency, but require explicit addressing, discovery, and failure handling when a peer drops offline.',
        },
      ],
      componentReferences: ['esp32_devkit', 'nodemcu_esp8266', 'smart_relay_module', 'iot_gateway'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm7-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Transmit messages in both Direct and Gateway modes and test disconnection.',
      xpReward: 0,
    },
    {
      lessonId: 'm7-l3',
      moduleId: 'module-07',
      number: '03',
      title: 'Edge and Cloud Architecture',
      duration: '40 min',
      summary:
        'Compare local Edge Processing against centralized Cloud Processing by varying sampling intervals, payload size, latency, filtering ratios, and WAN connectivity.',
      learningObjectives: [
        'Quantify bandwidth, latency, and daily storage trade-offs between Edge and Cloud processing.',
        'Demonstrate how local edge filtering cuts cloud egress volume.',
        'Explain why safety-critical control loops remain local when WAN connectivity fails.',
      ],
      learningMission: 'Switch between Edge and Cloud modes, take the WAN offline, and observe which architecture keeps responding.',
      realWorldApplications: ['Factory vibration anomaly filtering', 'Autonomous greenhouse ventilation', 'Fleet analytics in cloud data lakes'],
      commonMistakes: ['Streaming raw high-frequency telemetry to the cloud when only threshold alerts matter', 'Leaving emergency shutoffs dependent on cloud round-trips'],
      contentSections: [
        {
          heading: 'Hybrid Edge–Cloud Split',
          body: 'Production IoT pairs fast local edge decisions (~12 ms) with cloud-scale historical analytics and fleet management.',
        },
      ],
      componentReferences: ['edge_computer', 'iot_gateway', 'cloud_server', 'esp32_devkit'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Compare Edge and Cloud metrics with transparent simulation assumptions.',
      xpReward: 0,
    },
    {
      lessonId: 'm7-l4',
      moduleId: 'module-07',
      number: '04',
      title: 'Device Gateways',
      duration: '40 min',
      summary:
        'Connect multiple field sensors through an IoT Gateway, inspect incoming and outgoing telemetry, disconnect the uplink to observe FIFO buffering, and flush queued packets upon recovery.',
      learningObjectives: [
        'Explain gateway roles: aggregation, protocol translation, buffering, and routing.',
        'Observe store-and-forward queuing when a gateway loses its cloud uplink.',
        'Verify deterministic recovery and dropped-packet behavior when buffer limits fill.',
      ],
      learningMission: 'Send telemetry while the gateway is online, disconnect the uplink to queue packets, then reconnect and watch the recovery flush.',
      realWorldApplications: ['Multi-sensor farm gateways', 'Industrial DIN-rail aggregators', 'Smart building BMS hubs'],
      commonMistakes: ['Ignoring finite gateway memory during prolonged outages', 'Forgetting sequence numbers for out-of-order recovery'],
      contentSections: [
        {
          heading: 'Store-and-Forward Resilience',
          body: 'Gateways decouple unreliable WAN uplinks from continuous field sensing by buffering validated packets locally and flushing them in order upon reconnection.',
        },
      ],
      componentReferences: ['iot_gateway', 'edge_computer', 'wifi_router', 'dht22_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm7-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Queue offline telemetry inside the gateway and recover it upon reconnection.',
      xpReward: 0,
    },
    {
      lessonId: 'm7-l5',
      moduleId: 'module-07',
      number: '05',
      title: 'IoT Data Lifecycle',
      duration: '40 min',
      summary:
        'Trace telemetry from Sensor to Gateway, Broker, Processing, Database, and Dashboard — injecting valid readings, malformed JSON, out-of-range spikes, and duplicate message IDs.',
      learningObjectives: [
        'Distinguish each stage of the IoT data pipeline from acquisition to archival.',
        'Detect invalid payloads, missing fields, and duplicate msgIds during ingestion.',
        'Compare raw sensor readings against verified, unit-enriched records.',
      ],
      learningMission: 'Generate valid readings, inject both an invalid payload and a duplicate msgId, and inspect the live telemetry table and chart.',
      realWorldApplications: ['Time-series industrial historians', 'Regulatory air-quality logging', 'Automated anomaly alerting'],
      commonMistakes: ['Persisting unvalidated sensor spikes directly into analytics tables', 'Omitting UTC timestamps and unique message IDs'],
      contentSections: [
        {
          heading: 'Ingestion Quality Gates',
          body: 'Every IoT pipeline enforces schema validation, range bounds, and idempotent deduplication before storing records for visualization.',
        },
      ],
      componentReferences: ['dht22_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'mqtt_broker_node', 'cloud_server'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Inspect raw vs processed telemetry and catch invalid/duplicate packets.',
      xpReward: 0,
    },
    {
      lessonId: 'm7-l6',
      moduleId: 'module-07',
      number: '06',
      title: 'Device Registration',
      duration: '35 min',
      summary:
        'Work with a local simulated Device Registry to assign unique identities, attach metadata, register new virtual devices, update configurations, deactivate, reactivate, and decommission nodes.',
      learningObjectives: [
        'Enforce unique device IDs and structured hardware metadata during onboarding.',
        'Track lifecycle states: registered, active, deactivated, and offline.',
        'Explain the difference between a local educational registry simulator and live cloud provisioning.',
      ],
      learningMission: 'Register a new virtual IoT device with a unique ID, toggle its status to Deactivated, reactivate it, and inspect its generated local IP.',
      realWorldApplications: ['Zero-touch fleet provisioning', 'Asset inventory & firmware tracking', 'Security revocation on stolen devices'],
      commonMistakes: ['Reusing duplicate IDs across multiple field nodes', 'Leaving decommissioned devices authorized on the broker'],
      contentSections: [
        {
          heading: 'Identity Before Telemetry',
          body: 'Trustworthy IoT systems assign every node a unique identity and lifecycle state before accepting its first telemetry packet.',
        },
      ],
      componentReferences: ['esp32_devkit', 'smart_home_hub', 'iot_gateway', 'cloud_server'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm7-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Register and manage virtual device lifecycle states inside the simulator.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm7-lab-01',
      moduleId: 'module-07',
      lessonId: 'm7-l2',
      number: 'Lab 01',
      title: 'Register a Virtual Device',
      duration: '20 min',
      objective: 'Wire an IoT microcontroller node to a gateway/hub endpoint and execute identity registration firmware emitting a unique device ID and metadata frame.',
      availableInventory: ['esp32_devkit', 'nodemcu_esp8266', 'arduino_uno', 'rpi_pico', 'iot_gateway', 'smart_home_hub', 'cloud_server', 'smart_relay_module', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'esp-1', typeId: 'esp32_devkit', label: 'ESP32 Node', position: [-2.4, 0, 0.2], rotationY: 0 },
          { instanceId: 'gw-1', typeId: 'iot_gateway', label: 'IoT Gateway', position: [1.6, 0, 0.0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 01 — Virtual Device Registration Firmware
const char* DEVICE_ID = "cp-esp32-lab01";
const char* MODEL = "ESP32-DevKit-V1";

void setup() {
  Serial.begin(115200);
  Serial.println("REGISTER -> id=cp-esp32-lab01 model=ESP32-DevKit-V1");
}

void loop() {
  Serial.println("HEARTBEAT: status=ACTIVE fw=1.0.0");
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm7l1-s1',
          title: 'Inspect IoT Device & Gateway',
          instruction: 'Confirm the ESP32 node and IoT Gateway are placed on the bench and register a unique device ID in the IoT Console.',
          nexoLine: 'Every IoT device needs a unique identity before sending telemetry so brokers and registries can track, authenticate, and revoke it cleanly.',
          highlightInventoryId: 'iot_gateway',
          targetTypeId: 'iot_gateway',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Gateway and IoT device verified on the workbench. Now wire the link and register your node in the IoT Console.',
          mistakeHint: 'Add an IoT Gateway from the Inventory drawer if missing.',
        },
        {
          id: 'm7l1-s2',
          title: 'Wire Registration Link',
          instruction: 'Connect a link between the ESP32 node and the IoT Gateway.',
          nexoLine: 'Wire a serial or power reference link from the device to the gateway.',
          checkType: 'wire_count',
          checkArg: 1,
          successLine: 'Device-to-gateway link established.',
          mistakeHint: 'Select the Wire tool and connect a pin on the ESP32 to the IoT Gateway.',
        },
        {
          id: 'm7l1-s3',
          title: 'Run Registration Firmware',
          instruction: 'Open the Code tab and click Run Code + Run Simulation to emit registration frames.',
          nexoLine: 'Execute your registration sketch to confirm identity frames in the Serial Monitor.',
          checkType: 'code_ran',
          successLine: 'Registration heartbeat frames streaming cleanly!',
          mistakeHint: 'Click Run Code in the Code tab to start emitting Serial registration logs.',
        },
      ],
      freeBuildNotes: ['Try registering additional nodes (NodeMCU, UNO, or Pico) alongside the gateway.'],
      simulationRules: ['Requires an MCU/device node, a gateway, at least 1 clean link, and active code execution.'],
      validationCriteria: [
        { id: 'v-m7l1-dev', label: 'IoT device node placed', checkKey: 'm7-lab-01' },
      ],
      skills: ['Device Identity', 'Virtual Provisioning', 'IoT Onboarding'],
      xpReward: 0,
    },
    {
      practicalId: 'm7-lab-02',
      moduleId: 'module-07',
      lessonId: 'm7-l4',
      number: 'Lab 02',
      title: 'Route Telemetry Through a Gateway',
      duration: '25 min',
      objective: 'Connect a field sensor through an IoT Gateway to a Cloud Server or MQTT Broker and verify active multi-hop telemetry routing.',
      availableInventory: ['esp32_devkit', 'dht22_sensor', 'soil_moisture_sensor', 'gas_mq2_sensor', 'iot_gateway', 'edge_computer', 'wifi_router', 'mqtt_broker_node', 'cloud_server', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'sen-1', typeId: 'dht22_sensor', label: 'DHT22 Sensor', position: [-3.4, 0, 0.2], rotationY: 0 },
          { instanceId: 'gw-1', typeId: 'iot_gateway', label: 'IoT Gateway', position: [-0.2, 0, 0.0], rotationY: 0 },
          { instanceId: 'srv-1', typeId: 'cloud_server', label: 'Cloud Server', position: [3.2, 0, -0.1], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 02 — Gateway Telemetry Router
void setup() {
  Serial.begin(115200);
  Serial.println("GW_ROUTE: sensor -> gw-edge-01 -> cloud-broker");
}

void loop() {
  Serial.println("TX {\\"deviceId\\":\\"dht22-01\\",\\"tempC\\":24.6,\\"hum\\":58}");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm7l2-s1',
          title: 'Verify Sensor, Gateway & Cloud Stack',
          instruction: 'Confirm a sensor, an IoT Gateway, and a Cloud Server are all present on the bench.',
          nexoLine: 'Gateways aggregate heterogeneous field sensors, validate payloads locally, and forward clean packets to the cloud endpoint.',
          highlightInventoryId: 'cloud_server',
          targetTypeId: 'cloud_server',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Three-tier hardware stack confirmed. Connect sensor → gateway → cloud links next.',
          mistakeHint: 'Place DHT22, IoT Gateway, and Cloud Server from the Inventory.',
        },
        {
          id: 'm7l2-s2',
          title: 'Connect Multi-Hop Links (≥2)',
          instruction: 'Wire from the sensor to the gateway and from the gateway to the cloud server.',
          nexoLine: 'Create at least two clean links to complete the telemetry pipeline.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Multi-hop telemetry links wired.',
          mistakeHint: 'Add at least two jumper wires connecting sensor → gateway → cloud.',
        },
        {
          id: 'm7l2-s3',
          title: 'Run Routing Simulation',
          instruction: 'Run the routing firmware and verify Serial Monitor output.',
          nexoLine: 'Start the code and simulation to inspect telemetry forwarding.',
          checkType: 'code_ran',
          successLine: 'Telemetry routing confirmed active!',
          mistakeHint: 'Open the Code tab and click Run Code to emit routed telemetry frames.',
        },
      ],
      freeBuildNotes: ['Swap the DHT22 for a Soil Moisture or MQ-2 Gas sensor to test other payloads.'],
      simulationRules: ['Requires sensor, gateway, cloud endpoint, ≥2 links, and running firmware.'],
      validationCriteria: [
        { id: 'v-m7l2-s', label: 'Telemetry routed via gateway', checkKey: 'm7-lab-02' },
      ],
      skills: ['Gateway Routing', 'Telemetry Aggregation', 'Cloud Ingest'],
      xpReward: 0,
    },
    {
      practicalId: 'm7-lab-03',
      moduleId: 'module-07',
      lessonId: 'm7-l6',
      number: 'Lab 03',
      title: 'Simulate Offline Device Recovery',
      duration: '25 min',
      objective: 'Wire an edge node to an IoT Gateway and execute a deterministic offline-buffering and FIFO queue-recovery routine.',
      availableInventory: ['esp32_devkit', 'nodemcu_esp8266', 'gas_mq2_sensor', 'dht22_sensor', 'iot_gateway', 'mqtt_broker_node', 'cloud_server', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'esp-1', typeId: 'esp32_devkit', label: 'Edge ESP32', position: [-2.6, 0, 0.2], rotationY: 0 },
          { instanceId: 'gw-1', typeId: 'iot_gateway', label: 'IoT Gateway', position: [1.2, 0, 0.0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 03 — Offline Buffering & Queue Recovery
int queued = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("MODE: ONLINE -> SIMULATING OUTAGE");
}

void loop() {
  queued = queued + 1;
  Serial.println("BUFFER_PUSH -> pending packet");
  if (queued >= 3) {
    Serial.println("LINK_RESTORED -> FLUSH FIFO QUEUE OK");
    queued = 0;
  }
  delay(900);
}`,
      guidedSteps: [
        {
          id: 'm7l3-s1',
          title: 'Confirm Edge Node & Gateway',
          instruction: 'Make sure an ESP32/MCU and IoT Gateway are placed on the bench, then test outage buffering in the IoT Console.',
          nexoLine: 'Buffering at the gateway prevents silent telemetry loss whenever an upstream WAN link drops temporarily.',
          highlightInventoryId: 'iot_gateway',
          targetTypeId: 'iot_gateway',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Edge node and gateway ready. Wire ≥2 links, then simulate an outage and FIFO recovery flush.',
          mistakeHint: 'Place an IoT Gateway beside the ESP32 DevKit.',
        },
        {
          id: 'm7l3-s2',
          title: 'Wire Node to Gateway (≥2)',
          instruction: 'Add at least two signal/power connections between the node and gateway.',
          nexoLine: 'Keep wiring clean with zero short circuits before testing recovery.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Edge-to-gateway harness complete.',
          mistakeHint: 'Connect at least two wires between the ESP32 and IoT Gateway.',
        },
        {
          id: 'm7l3-s3',
          title: 'Execute Recovery Firmware',
          instruction: 'Run the code and simulation to verify offline buffering and recovery flush logs.',
          nexoLine: 'Watch Serial Monitor as buffered packets flush cleanly when the link restores.',
          checkType: 'code_ran',
          successLine: 'Offline buffer & FIFO flush routine verified!',
          mistakeHint: 'Run the firmware in the Code tab to test outage recovery.',
        },
      ],
      freeBuildNotes: ['Experiment with queue flush thresholds in loop() to simulate longer outages.'],
      simulationRules: ['Requires MCU, gateway, ≥2 clean links, and active simulation execution.'],
      validationCriteria: [
        { id: 'v-m7l3-c', label: 'Offline recovery loop verified', checkKey: 'm7-lab-03' },
      ],
      skills: ['Offline Buffering', 'Fault Tolerance', 'Queue Recovery'],
      xpReward: 0,
    },
  ],
  assessment: {
    assessmentId: 'm7-assessment',
    moduleId: 'module-07',
    title: 'Module 07 Assessment — IoT Systems & Architecture',
    description: 'Evaluate end-to-end IoT topology, gateway hardware identification, store-and-forward tuning, and edge firmware.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 0,
    questions: [
      {
        id: 'm7-q1', number: 'Q1', title: 'Order the Four-Layer IoT Architecture', kind: 'drag_architecture',
        prompt: 'Arrange the IoT stack from physical edge sensing up to operator applications.',
        scenario: { components: [], wires: [] }, availableInventory: [], orderingDirection: 'horizontal',
        orderingItems: [
          { id: 'app', label: 'Cloud App / UI', subtitle: 'Dashboards & alerts', badge: 'APP' },
          { id: 'gw', label: 'Edge Gateway', subtitle: 'Aggregation & buffer', badge: 'EDGE' },
          { id: 'sens', label: 'Field Sensor Node', subtitle: 'ESP32 + DHT22', badge: 'NODE' },
          { id: 'cloud', label: 'Ingest & Storage', subtitle: 'API + time-series DB', badge: 'CLOUD' },
        ],
        correctOrder: ['sens', 'gw', 'cloud', 'app'], maxPoints: 20,
        hints: [{ level: 1, title: 'Follow Telemetry Upward', clue: 'Sensor Node → Edge Gateway → Cloud Ingest → Operator Application.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'Layered IoT stacks isolate flaky field links at the gateway so cloud databases receive normalized, buffered telemetry.',
        recommendation: 'Review Lesson 01 — IoT Architecture.', skillsTested: ['IoT Topology'],
      },
      {
        id: 'm7-q2', number: 'Q2', title: 'Locate the Isolated Ethernet Port on the Gateway', kind: 'identify_3d',
        prompt: 'Rotate the secure IoT gateway assembly and click directly on the left-edge isolated RJ45 Ethernet port.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        identify3D: {
          modelId: 'secure_gateway', modelTitle: 'Industrial IoT Edge Gateway',
          targetPartId: 'eth_jack', targetPartLabel: 'Isolated RJ45 Ethernet Port',
          availableParts: [
            { id: 'eth_jack', label: 'Isolated RJ45 Ethernet', region: 'Left front edge' },
            { id: 'arm_soc', label: 'ARM Application SoC', region: 'Center-left heatsink' },
            { id: 'rf_antennas', label: 'Dual Wi-Fi/LTE Antennas', region: 'Rear vertical stalks' },
            { id: 'secure_element', label: 'ATECC608 Secure Element', region: 'Right gold IC' },
            { id: 'sd_slot', label: 'microSD Buffer Slot', region: 'Front edge' },
          ],
        },
        maxPoints: 20,
        hints: [{ level: 1, title: 'Check the Left Front Edge', clue: 'Look for the silver metallic RJ45 uplink jack on the left side of the board.', diagnosticAction: 'pulse_region', penaltyPoints: 3 }],
        explanation: 'Isolated Ethernet ports protect edge gateways from ground loops and surges on industrial uplink cables.',
        recommendation: 'Review Lesson 03 — IoT Gateways.', skillsTested: ['3D Hardware ID', 'Gateway Hardware'],
      },
      {
        id: 'm7-q3', number: 'Q3', title: 'Match IoT Nodes to Their Pipeline Role', kind: 'match_components',
        prompt: 'Pair each IoT building block with its responsibility in a connected deployment.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        matchConfig: {
          items: [
            { id: 'esp', label: 'ESP32 Node', typeId: 'esp32_devkit', detail: 'Field MCU' },
            { id: 'gw', label: 'IoT Gateway', typeId: 'iot_gateway', detail: 'Edge hub' },
            { id: 'cld', label: 'Cloud Server', typeId: 'cloud_server', detail: 'Ingest API' },
            { id: 'hub', label: 'Smart Hub', typeId: 'smart_home_hub', detail: 'Local rules' },
          ],
          functions: [
            { id: 'f_esp', label: 'Reads sensors and sends telemetry payloads wirelessly' },
            { id: 'f_gw', label: 'Bridges field protocols and buffers offline packets' },
            { id: 'f_cld', label: 'Stores fleet data and serves dashboards remotely' },
            { id: 'f_hub', label: 'Executes low-latency local room automations' },
          ],
          correctMap: { esp: 'f_esp', gw: 'f_gw', cld: 'f_cld', hub: 'f_hub' },
        },
        maxPoints: 20,
        hints: [{ level: 1, title: 'Field vs Edge vs Cloud', clue: 'Gateway buffers field data; Cloud stores fleet-wide telemetry.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'Splitting edge aggregation, local rules, and cloud analytics keeps systems resilient even when internet links drop.',
        recommendation: 'Review Lessons 02–04.', skillsTested: ['IoT Systems'],
      },
      {
        id: 'm7-q4', number: 'Q4', title: 'Configure Offline Recovery & Heartbeat Policy', kind: 'param_config',
        prompt: 'Tune telemetry interval, reconnect backoff, and local buffer size for reliable offline recovery.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        paramControls: [
          { id: 'interval', label: 'Publish Interval', kind: 'slider', unit: 's', min: 1, max: 60, step: 1, defaultValue: 1, targetMin: 10, targetMax: 30, requirementLabel: '10–30 s battery-safe rate' },
          { id: 'backoff', label: 'Reconnect Backoff', kind: 'slider', unit: 's', min: 1, max: 30, step: 1, defaultValue: 1, targetMin: 5, targetMax: 15, requirementLabel: '5–15 s anti-storm delay' },
          { id: 'buffer', label: 'Offline Ring Buffer', kind: 'slider', unit: 'msgs', min: 10, max: 500, step: 10, defaultValue: 20, targetMin: 100, targetMax: 300, requirementLabel: '100–300 queued frames' },
        ],
        maxPoints: 20,
        hints: [{ level: 1, title: 'Avoid Flooding on Reconnect', clue: 'Use 10–30s intervals, 5–15s retry backoff, and ≥100 buffered messages.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'Store-and-forward ring buffers with exponential backoff prevent data loss and broker storms after network outages.',
        recommendation: 'Review Practical Lab 03 — Offline Device Recovery.', skillsTested: ['Resilience', 'Edge Buffering'],
      },
      {
        id: 'm7-q5', number: 'Q5', title: 'Fix Device Registration Heartbeat Payload', kind: 'code_debug',
        prompt: 'Update the ESP32 sketch so it prints a JSON registration message containing `device_id` over Serial.',
        scenario: { mcuType: 'esp32_devkit', components: [{ instanceId: 'esp-q5', typeId: 'esp32_devkit', label: 'ESP32 Node', position: [0, 0, 0], rotationY: 0, locked: true }], wires: [] },
        availableInventory: [], requiresCode: true, codeLanguage: 'esp32_cpp',
        defaultCode: `// Module 07 — IoT Device Registration\nvoid setup() {\n  Serial.begin(115200);\n  Serial.println("BOOTING IOT NODE");\n}\nvoid loop() {\n  // TODO: Print JSON payload including device_id\n  delay(1000);\n}`,
        codeEvalRules: { requireCompiled: true, requiredSerialSubstrings: ['device_id'], description: 'Compile and emit a payload containing device_id.' },
        maxPoints: 20,
        hints: [{ level: 1, title: 'Emit Structured JSON', clue: 'Add `Serial.println("{\\"device_id\\":\\"node-01\\",\\"status\\":\\"online\\"}");` in loop().', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'Unique device identifiers let gateways authenticate, throttle, and track every fleet node cleanly.',
        recommendation: 'Review Practical Lab 01 — Register a Virtual Device.', skillsTested: ['IoT Firmware'],
      },
    ],
  },
  miniProject: {
    projectId: 'm7-project',
    moduleId: 'module-07',
    title: 'Design Your Own IoT Network',
    subtitle: 'Independently architect, wire, program, and document a multi-layer IoT network with devices, sensors, actuators, gateways, and cloud endpoints.',
    projectBrief:
      'Design a complete IoT network from scratch using your chosen controller, sensors, actuators, gateway/edge router, and cloud endpoint. Assign unique identities, configure telemetry generation, handle offline buffering, and verify end-to-end delivery.',
    problemStatement:
      'A multi-zone smart greenhouse suffers telemetry loss during intermittent internet outages and lacks unified device identity tracking. Architect a resilient edge-to-cloud IoT network that registers field devices, validates readings locally, buffers packets offline, and forwards clean telemetry to the cloud.',
    realWorldApplication:
      'Applies directly to smart agriculture stations, industrial machine-health gateways, warehouse cold-chain monitoring, and building energy management systems.',
    suggestedArchitecture: [
      'Perception Layer: ESP32 DevKit + DHT22 / Soil Moisture Sensor + Smart Relay Module',
      'Network & Edge Layer: IoT Gateway (local validation + FIFO store-and-forward buffer)',
      'Processing & Cloud Layer: Cloud Server or MQTT Broker Node',
      'Identity & Firmware: Structured JSON telemetry with unique deviceId and msgId',
    ],
    availableInventory: [
      'esp32_devkit',
      'arduino_uno',
      'arduino_nano',
      'nodemcu_esp8266',
      'rpi_pico',
      'dht22_sensor',
      'dht11_sensor',
      'bme280_sensor',
      'hc_sr04',
      'pir_sensor',
      'ldr_module',
      'soil_moisture_sensor',
      'gas_mq2_sensor',
      'led_green',
      'led_red',
      'led_yellow',
      'smart_relay_module',
      'buzzer',
      'dc_motor',
      'servo_sg90',
      'wifi_router',
      'wifi_access_point',
      'iot_gateway',
      'edge_computer',
      'smart_home_hub',
      'mqtt_broker_node',
      'cloud_server',
      'dc_bench_psu',
      'supply_5v',
      'supply_3v3',
      'breadboard',
      'resistor_220',
      'resistor_1k',
      'resistor_10k',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: {
      mcuType: 'esp32_devkit',
      components: [],
      wires: [],
    },
    defaultCode: `// Mini Project 07 — Design Your Own IoT Network
const char* DEVICE_ID = "cp-node-01";
int msgSeq = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("REGISTER id=cp-node-01 layer=PERCEPTION status=ONLINE");
}

void loop() {
  msgSeq = msgSeq + 1;
  Serial.println("{\\"deviceId\\":\\"cp-node-01\\",\\"msgId\\":\\"m-01\\",\\"tempC\\":25.2,\\"status\\":\\"ONLINE\\"}");
  delay(1000);
}`,
    technicalRequirements: [
      'Place an IoT controller (ESP32, NodeMCU, UNO, Nano, or Pico)',
      'Add at least one telemetry sensor and one actuator/indicator',
      'Include gateway, router, broker, or cloud infrastructure',
      'Connect at least 3 clean links with zero short circuits',
    ],
    codingRequirements: [
      'Emit structured telemetry frames including a unique deviceId',
      'Run the simulation cleanly without compile errors',
    ],
    optionalHints: [
      { title: 'Component Categories', detail: 'Open the Inventory drawer to browse Gateways & Hubs, Wireless & Mesh, Cloud & Brokers, and IoT Sensors.' },
      { title: 'Starter Architecture', detail: 'Combine an ESP32 DevKit, a DHT22 or Soil Moisture sensor, a Smart Relay, an IoT Gateway, and a Cloud Server.' },
    ],
    validationRuleKeys: [
      { id: 'm7p-dev', label: 'IoT controller, sensor, actuator, gateway & ≥3 links', description: 'Place a microcontroller, sensor, actuator, gateway/cloud node, and wire ≥3 clean links.' },
    ],
    guidedSteps: [
      {
        id: 'm7p-s1',
        title: 'Place IoT Controller Node',
        instruction: 'Add an ESP32 DevKit (or NodeMCU/UNO) to serve as your field controller.',
        nexoLine: 'Every IoT node begins with a controller that samples sensors and manages identity.',
        highlightInventoryId: 'esp32_devkit',
        targetTypeId: 'esp32_devkit',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Controller placed! Next, add a telemetry sensor such as DHT22 or Soil Moisture.',
        mistakeHint: 'Open Inventory and click ESP32 DevKit.',
      },
      {
        id: 'm7p-s2',
        title: 'Add Telemetry Sensor',
        instruction: 'Place a DHT22 temperature/humidity sensor (or Soil Moisture / Gas MQ-2).',
        nexoLine: 'Sensors belong to the Perception Layer, converting physical changes into telemetry.',
        highlightInventoryId: 'dht22_sensor',
        targetTypeId: 'dht22_sensor',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Sensor placed! Now add an IoT Gateway to buffer and route packets.',
        mistakeHint: 'Select DHT22 Sensor from Inventory.',
      },
      {
        id: 'm7p-s3',
        title: 'Add IoT Gateway',
        instruction: 'Place an IoT Gateway to handle local validation and offline FIFO buffering.',
        nexoLine: 'Gateways protect telemetry during WAN outages using store-and-forward queues.',
        highlightInventoryId: 'iot_gateway',
        targetTypeId: 'iot_gateway',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Gateway placed! Now add a Cloud Server endpoint.',
        mistakeHint: 'Open Gateways & Hubs and add IoT Gateway.',
      },
      {
        id: 'm7p-s4',
        title: 'Add Cloud Server Endpoint',
        instruction: 'Place a Cloud Server to complete the three-tier IoT architecture.',
        nexoLine: 'The cloud endpoint ingests validated packets for long-term storage and dashboards.',
        highlightInventoryId: 'cloud_server',
        targetTypeId: 'cloud_server',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Three-tier stack complete! Connect at least 3 clean links next.',
        mistakeHint: 'Add Cloud Server from Cloud & Brokers.',
      },
      {
        id: 'm7p-s5',
        title: 'Wire IoT Network Links (≥3)',
        instruction: 'Connect at least 3 clean jumper links across your sensor, controller, gateway, and cloud stack.',
        nexoLine: 'Interconnect every layer cleanly with zero short circuits before running firmware.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Network wiring verified! Run your telemetry firmware next.',
        mistakeHint: 'Use the Wire tool to add at least 3 clean connections.',
      },
      {
        id: 'm7p-s6',
        title: 'Run Telemetry Firmware',
        instruction: 'Open Code and click Run Code to emit structured JSON frames with deviceId.',
        nexoLine: 'Confirm clean registration and telemetry output in Serial Monitor.',
        checkType: 'code_ran',
        successLine: 'Your custom IoT network is live and emitting structured telemetry!',
        mistakeHint: 'Click Run Code inside the Code tab.',
      },
    ],
    milestones: [
      'Select & place IoT device layer hardware',
      'Add sensors and actuators',
      'Build gateway & cloud network path',
      'Write and run telemetry firmware',
      'Document architecture & export ZIP',
    ],
    skills: ['IoT Architecture', 'Gateway Routing', 'Telemetry Pipelines', 'Device Identity'],
    xpReward: 0,
  },
};
