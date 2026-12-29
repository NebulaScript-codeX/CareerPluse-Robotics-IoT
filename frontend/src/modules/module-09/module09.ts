import { ASSESSMENT_M09 } from '../../platform/data/assessmentsM9to13';
import type { CourseModule } from '../../platform/types/platform';

export const MODULE_09: CourseModule = {
  moduleId: 'module-09',
  number: '09',
  title: 'Cloud IoT & Live Monitoring',
  shortTitle: 'Cloud IoT',
  description:
    'Connect field sensors to cloud ingestion pipelines using REST APIs, real-time telemetry streaming, time-series databases, live operator dashboards, and threshold alert rules.',
  duration: '6 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm9-l1',
      moduleId: 'module-09',
      number: '01',
      title: 'Device Connectivity',
      duration: '40 min',
      summary:
        'Connect sensors and gateways through an IoT data concentrator to a cloud server, inspecting heartbeat status, offline buffering, reconnect behavior, and uplink latency.',
      learningObjectives: [
        'Trace the end-to-end uplink path: Sensor -> Data Concentrator -> IoT Gateway -> Cloud Server.',
        'Explain heartbeat intervals, offline drop detection, and automatic reconnect backoff.',
        'Diagnose how disconnecting an intermediate gateway interrupts downstream telemetry.',
      ],
      learningMission: 'Link all three field sensors to the gateway, simulate a temporary link drop, and verify automatic reconnect recovery.',
      realWorldApplications: ['Remote weather telemetry stations', 'Cold-chain refrigerated fleets', 'Distributed campus energy sub-meters'],
      commonMistakes: ['Omitting exponential backoff during broker outages', 'Polling without a clear device heartbeat timeout'],
      contentSections: [
        {
          heading: 'Reliable Edge-to-Cloud Architecture',
          body: 'IoT gateways aggregate heterogeneous sensor feeds, validate & encrypt payloads, buffer frames during WAN drops, and expose device health diagnostics to the cloud.',
        },
      ],
      componentReferences: ['telemetry_streamer', 'iot_gateway', 'wifi_router', 'cloud_server', 'dht22_sensor'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Connect field nodes through the gateway and test disconnect/reconnect recovery.',
      xpReward: 0,
    },
    {
      lessonId: 'm9-l2',
      moduleId: 'module-09',
      number: '02',
      title: 'REST API Integration',
      duration: '40 min',
      summary:
        'Design and execute HTTP GET, POST, PUT, and DELETE calls against a simulated cloud ingestion API with JSON schema validation, API key headers, and realistic status codes.',
      learningObjectives: [
        'Map CRUD telemetry operations to HTTP verbs (POST ingest, GET query, PUT update, DELETE purge).',
        'Validate JSON payloads and diagnose 400 Bad Request, 401 Unauthorized, and 404 Not Found.',
        'Structure device payloads with deviceId, sensorType, value, unit, and ISO timestamp.',
      ],
      learningMission: 'Send a valid POST telemetry payload returning 201 Created, test an invalid header returning 401, and read back records with GET.',
      realWorldApplications: ['Cloud webhook data sinks', 'Fleet device provisioning APIs', 'Third-party SaaS telemetry bridges'],
      commonMistakes: ['Putting secrets inside URL query strings', 'Ignoring HTTP 4xx/5xx errors in firmware retry loops'],
      contentSections: [
        {
          heading: 'Stateless Ingestion Contracts',
          body: 'REST APIs enforce strict request headers, typed JSON schemas, and explicit HTTP status codes so cloud backends can reject malformed or unauthenticated data early.',
        },
      ],
      componentReferences: ['rest_api_server', 'esp32_devkit', 'cloud_server'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm9-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Execute POST ingestion, trigger error handling, and verify GET readback.',
      xpReward: 0,
    },
    {
      lessonId: 'm9-l3',
      moduleId: 'module-09',
      number: '03',
      title: 'Real-Time Telemetry',
      duration: '45 min',
      summary:
        'Stream live temperature, humidity, and ambient light samples at configurable sampling intervals, monitor ingestion throughput, pause/resume streams, and inject spike faults.',
      learningObjectives: [
        'Balance sampling interval against bandwidth, storage cost, and responsiveness.',
        'Differentiate live streaming telemetry from periodic batch uploads.',
        'Monitor packet drop counts when the uplink drops offline.',
      ],
      learningMission: 'Start the live telemetry stream, switch sampling rate from 2s to 0.5s, pause to simulate an outage, and resume ingestion.',
      realWorldApplications: ['Live patient vitals dashboards', 'Smart greenhouse climate control', 'Solar inverter performance tracking'],
      commonMistakes: ['Streaming high-frequency raw data when aggregated averages suffice', 'Dropping timestamps when buffering offline'],
      contentSections: [
        {
          heading: 'Continuous Time-Stamped Event Flows',
          body: 'Every telemetry frame pairs a device identity with a precise measurement and timestamp so dashboards and alert evaluators stay synchronized across time zones.',
        },
      ],
      componentReferences: ['telemetry_streamer', 'dht22_sensor', 'bh1750_light_sensor', 'esp32_devkit'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Stream telemetry across multiple sampling intervals and observe ingestion counts.',
      xpReward: 0,
    },
    {
      lessonId: 'm9-l4',
      moduleId: 'module-09',
      number: '04',
      title: 'Cloud Databases',
      duration: '40 min',
      summary:
        'Store incoming telemetry inside a simulated time-series database, filter by device ID, sensor type, and min/max value bounds, sort chronologically, and inspect retention policies.',
      learningObjectives: [
        'Explain why time-series indexing optimizes range queries and downsampling.',
        'Filter historical telemetry by device, metric, and threshold bounds.',
        'Compute min, max, and average aggregations over a query window.',
      ],
      learningMission: 'Ingest multiple sensor streams, filter the time-series store for high temperature readings, and compare ascending vs descending order.',
      realWorldApplications: ['InfluxDB & TimescaleDB telemetry lakes', 'Utility smart-meter billing archives', 'Audit compliance event retention'],
      commonMistakes: ['Storing numeric measurements as unindexed strings', 'Forgetting TTL retention limits on high-rate sensor tables'],
      contentSections: [
        {
          heading: 'Time-Series Indexing & Retention',
          body: 'Time-series engines partition rows by timestamp and device tags, enabling rapid range scans, rollups, and automated archival policies.',
        },
      ],
      componentReferences: ['timeseries_db_node', 'cloud_server', 'rest_api_server'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm9-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Query, filter, and sort stored time-series records in the simulated DB.',
      xpReward: 0,
    },
    {
      lessonId: 'm9-l5',
      moduleId: 'module-09',
      number: '05',
      title: 'Live Dashboards',
      duration: '40 min',
      summary:
        'Assemble an operator monitoring dashboard by toggling live KPI tiles, sparkline trend charts, light gauges, and device health tables fed directly from the active telemetry stream.',
      learningObjectives: [
        'Select clear visual encodings (KPI card, gauge, line chart, status table) per metric.',
        'Design scannable operator screens that highlight anomalies without visual clutter.',
        'Bind dashboard widgets to real streaming data rather than static values.',
      ],
      learningMission: 'Configure the dashboard layout with at least three active widgets and verify each updates dynamically with incoming telemetry.',
      realWorldApplications: ['Data-center thermal control rooms', 'Smart agriculture command portals', 'Fleet uptime monitoring walls'],
      commonMistakes: ['Overcrowding dashboards with redundant pie charts', 'Using raw decimals without engineering units'],
      contentSections: [
        {
          heading: 'Human-Centered Engineering Dashboards',
          body: 'Effective monitoring screens prioritize key states first—normal vs warning vs critical—before offering deep historical drill-downs.',
        },
      ],
      componentReferences: ['dashboard_display', 'timeseries_db_node', 'bh1750_light_sensor'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Assemble and verify live-updating dashboard widgets.',
      xpReward: 0,
    },
    {
      lessonId: 'm9-l6',
      moduleId: 'module-09',
      number: '06',
      title: 'Automated Notifications',
      duration: '40 min',
      summary:
        'Author deterministic threshold alert rules (operator, metric, threshold, severity, channel), inject a sensor spike to trigger alarms, and manage operator acknowledgments.',
      learningObjectives: [
        'Specify clean alert rules with metric, comparator, threshold, severity, and routing channel.',
        'Distinguish INFO, WARNING, and CRITICAL alert escalation tiers.',
        'Prevent alarm fatigue through clear acknowledgment and hysteresis discipline.',
      ],
      learningMission: 'Create a CRITICAL temperature rule above 32°C, inject a 35°C spike, observe the live alert fire, and acknowledge it.',
      realWorldApplications: ['Server-room overheat paging', 'Vaccine freezer excursion alerts', 'Flood sump high-water alarms'],
      commonMistakes: ['Setting thresholds without deadband/hysteresis causing flapping alerts', 'Routing every warning as a critical page'],
      contentSections: [
        {
          heading: 'Actionable Threshold Alerting',
          body: 'Alerts exist to trigger timely human or automated response. Pairing severity levels with clear acknowledgments prevents missed incidents.',
        },
      ],
      componentReferences: ['alert_notifier', 'dashboard_display', 'telemetry_streamer', 'buzzer'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm9-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Create, trigger, and acknowledge automated threshold notifications.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm9-lab-01',
      moduleId: 'module-09',
      lessonId: 'm9-l2',
      number: 'Lab 01',
      title: 'Stream Sensor Telemetry',
      duration: '25 min',
      objective: 'Build an ESP32 telemetry node connected to a REST API Server and Telemetry Streamer, then stream live temperature, humidity, and light samples.',
      availableInventory: ['esp32_devkit', 'telemetry_streamer', 'rest_api_server', 'dht22_sensor', 'bh1750_light_sensor', 'wifi_router', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'esp-m9l1', typeId: 'esp32_devkit', label: 'Sensor Node', position: [-2.6, 0, 0.2], rotationY: 0 },
          { instanceId: 'api-m9l1', typeId: 'rest_api_server', label: 'REST API Server', position: [1.6, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 09.1 — Stream Sensor Telemetry via REST API
const char* API_URL = "https://cloud.local/api/v1/telemetry";

void setup() {
  Serial.begin(115200);
  Serial.println("WIFI CONNECTED -> IP 192.168.10.14");
  Serial.println("API READY -> POST /api/v1/telemetry");
}

void loop() {
  Serial.println("POST /api/v1/telemetry {\\"deviceId\\":\\"node-01\\",\\"tempC\\":26.4,\\"lux\\":410}");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm9l1-s1',
          title: 'Place Telemetry Streamer or Light Sensor',
          instruction: 'Add a Telemetry Streamer or BH1750 Light Sensor to feed the REST ingestion endpoint.',
          nexoLine: 'Reliable cloud pipelines pair a calibrated sensor node with an edge streamer before posting JSON payloads.',
          highlightInventoryId: 'telemetry_streamer',
          targetTypeId: 'telemetry_streamer',
          checkArg: 'telemetry_streamer',
          acceptTypes: ['telemetry_streamer', 'bh1750_light_sensor'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Telemetry streamer ready! Connect at least 2 links next.',
          mistakeHint: 'Add a Telemetry Streamer from Cloud Monitoring inventory.',
        },
        {
          id: 'm9l1-s2',
          title: 'Wire Telemetry Links (≥2)',
          instruction: 'Connect at least two links between your sensor node, streamer, and REST API server.',
          nexoLine: 'Keep data paths cleanly wired with zero short circuits.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Telemetry path wired cleanly.',
          mistakeHint: 'Use the Wire tool to add at least 2 connections.',
        },
        {
          id: 'm9l1-s3',
          title: 'Run Streaming Firmware',
          instruction: 'Compile & Run the sketch and verify live ingestion in the Cloud Monitoring Console.',
          nexoLine: 'Check Serial Monitor for POST payloads and inspect live samples inside the Cloud Console.',
          checkType: 'code_ran',
          successLine: 'Telemetry streaming confirmed!',
          mistakeHint: 'Open Code and click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Try switching sensor payloads to humidity or lux readings and observing the Cloud Console chart.'],
      simulationRules: ['Requires REST API Server, telemetry streamer/sensor, ≥2 clean links, and active firmware execution.'],
      validationCriteria: [{ id: 'v-m9l1', label: 'Telemetry stream verified', checkKey: 'm9-lab-01' }],
      skills: ['REST Telemetry', 'JSON Ingestion', 'Edge Streaming'],
      xpReward: 0,
    },
    {
      practicalId: 'm9-lab-02',
      moduleId: 'module-09',
      lessonId: 'm9-l4',
      number: 'Lab 02',
      title: 'Build a Live Sensor Chart',
      duration: '25 min',
      objective: 'Wire a Time-Series DB Node and Dashboard Display alongside your REST endpoint to persist and chart live sensor history.',
      availableInventory: ['esp32_devkit', 'rest_api_server', 'timeseries_db_node', 'dashboard_display', 'dht22_sensor', 'bh1750_light_sensor', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'db-m9l2', typeId: 'timeseries_db_node', label: 'Time-Series DB', position: [-1.8, 0, 0], rotationY: 0 },
          { instanceId: 'dash-m9l2', typeId: 'dashboard_display', label: 'Live Dashboard', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 09.2 — Time-Series DB & Live Sensor Chart
void setup() {
  Serial.begin(115200);
  Serial.println("TSDB READY -> retention=30d index=deviceId+ts");
}

void loop() {
  Serial.println("INSERT sensor_metrics {\\"metric\\":\\"temperature\\",\\"value\\":27.2,\\"unit\\":\\"C\\"}");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm9l2-s1',
          title: 'Confirm Time-Series DB & Dashboard Display',
          instruction: 'Place a REST API Server or Sensor alongside the Time-Series DB Node and Dashboard Display.',
          nexoLine: 'Historical charts query indexed time-series slices before rendering sparklines and KPIs.',
          highlightInventoryId: 'rest_api_server',
          targetTypeId: 'rest_api_server',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Ingestion + storage + dashboard stack ready!',
          mistakeHint: 'Add a REST API Server from Inventory.',
        },
        {
          id: 'm9l2-s2',
          title: 'Connect Storage & Chart Links (≥2)',
          instruction: 'Add at least two clean wires connecting the DB node and live dashboard display.',
          nexoLine: 'Wire the query pipeline cleanly between nodes.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Chart data path wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm9l2-s3',
          title: 'Run Chart Feed & Query DB',
          instruction: 'Run your firmware and use the Cloud Monitoring Console to filter time-series records.',
          nexoLine: 'Filter by sensor type or minimum threshold to see live query results update.',
          checkType: 'code_ran',
          successLine: 'Live sensor charting verified!',
          mistakeHint: 'Click Compile & Run in the Code editor.',
        },
      ],
      freeBuildNotes: ['Experiment with min/max filtering and sorting order inside the Cloud Console DB tab.'],
      simulationRules: ['Requires Time-Series DB Node, Dashboard Display, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m9l2', label: 'Live sensor chart verified', checkKey: 'm9-lab-02' }],
      skills: ['Time-Series DB', 'Data Visualization', 'Query Filtering'],
      xpReward: 0,
    },
    {
      practicalId: 'm9-lab-03',
      moduleId: 'module-09',
      lessonId: 'm9-l6',
      number: 'Lab 03',
      title: 'Trigger Threshold Notifications',
      duration: '25 min',
      objective: 'Wire an Alert Notifier and Dashboard Display to detect temperature or light excursions, emit CRITICAL alerts, and practice operator acknowledgment.',
      availableInventory: ['esp32_devkit', 'telemetry_streamer', 'timeseries_db_node', 'dashboard_display', 'alert_notifier', 'buzzer', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'strm-m9l3', typeId: 'telemetry_streamer', label: 'Telemetry Node', position: [-2.4, 0, 0], rotationY: 0 },
          { instanceId: 'alrt-m9l3', typeId: 'alert_notifier', label: 'Alert Notifier', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 09.3 — Threshold Alert Evaluator
const float TEMP_LIMIT = 31.0;

void setup() {
  Serial.begin(115200);
  Serial.println("ALERT ENGINE ARMED -> temp > 31.0C [CRITICAL]");
}

void loop() {
  float sampleC = 33.4;
  if (sampleC > TEMP_LIMIT) {
    Serial.println("ALERT CRITICAL: tempC=33.4 exceeds 31.0 -> channel=Dashboard");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm9l3-s1',
          title: 'Add Dashboard Display for Alerting',
          instruction: 'Place a Dashboard Display alongside the Telemetry Node and Alert Notifier.',
          nexoLine: 'Operators need alerts surfaced visually right beside the metric trend line.',
          highlightInventoryId: 'dashboard_display',
          targetTypeId: 'dashboard_display',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Alert visualization hardware ready!',
          mistakeHint: 'Place a Dashboard Display from Inventory.',
        },
        {
          id: 'm9l3-s2',
          title: 'Connect Alert Pipeline Links (≥2)',
          instruction: 'Wire at least two connections between the streamer, notifier, and display.',
          nexoLine: 'Complete the notification bus cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Alert pipeline wired.',
          mistakeHint: 'Connect at least 2 jumper wires.',
        },
        {
          id: 'm9l3-s3',
          title: 'Run & Trigger Threshold Spike',
          instruction: 'Run your alert sketch and inject a spike in the Cloud Monitoring Console Alerts tab.',
          nexoLine: 'Confirm the rule triggers, displays severity, and clears on acknowledgment.',
          checkType: 'code_ran',
          successLine: 'Threshold notification pipeline verified!',
          mistakeHint: 'Click Compile & Run in the Code editor.',
        },
      ],
      freeBuildNotes: ['Try tuning rule thresholds and adding a secondary WARNING level before CRITICAL.'],
      simulationRules: ['Requires Alert Notifier, Dashboard Display, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m9l3', label: 'Alert threshold verified', checkKey: 'm9-lab-03' }],
      skills: ['Alert Rules', 'Escalation Tiers', 'Incident Acknowledgment'],
      xpReward: 0,
    },
  ],
  assessment: ASSESSMENT_M09,
  miniProject: {
    projectId: 'm9-project',
    moduleId: 'module-09',
    title: 'Real-Time IoT Monitoring Dashboard',
    subtitle: 'Design an end-to-end cloud monitoring pipeline streaming sensor data through a REST API into a time-series store, live dashboard, and threshold alert engine.',
    projectBrief:
      'Construct a virtual monitoring deployment featuring multi-sensor telemetry ingestion, historical time-series queries, live KPI/sparkline widgets, and automated CRITICAL threshold notifications with operator acknowledgment.',
    problemStatement:
      'An agricultural research facility needs continuous environmental visibility across temperature, humidity, and light zones without relying on manual clipboards. Build a real-time cloud monitoring dashboard that ingests live readings, logs history, visualizes trends, and alerts staff immediately during excursions.',
    realWorldApplication:
      'Directly mirrors production ThingsBoard, Grafana, AWS IoT SiteWise, and Adafruit IO monitoring stacks used in smart farming, cold-chain logistics, and server facilities.',
    suggestedArchitecture: [
      'Edge Layer: ESP32 DevKit + DHT22 + BH1750 Light Sensor + Telemetry Streamer',
      'Ingestion Layer: REST API Server validating JSON schema and device tokens',
      'Storage Layer: Time-Series DB Node indexed by deviceId, sensorType, and timestamp',
      'Presentation & Alert Layer: Dashboard Display + Alert Notifier with acknowledgment tracking',
    ],
    availableInventory: [
      'esp32_devkit',
      'telemetry_streamer',
      'rest_api_server',
      'timeseries_db_node',
      'dashboard_display',
      'alert_notifier',
      'bh1750_light_sensor',
      'dht22_sensor',
      'wifi_router',
      'iot_gateway',
      'cloud_server',
      'mqtt_broker_node',
      'buzzer',
      'led_green',
      'led_red',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: { mcuType: 'esp32_devkit', components: [], wires: [] },
    defaultCode: `// Mini Project 09 — Real-Time IoT Monitoring Dashboard
const char* ENDPOINT = "https://cloud.local/api/v1/telemetry";

void setup() {
  Serial.begin(115200);
  Serial.println("CLOUD DASHBOARD ONLINE -> /api/v1/telemetry");
}

void loop() {
  Serial.println("POST /api/v1/telemetry {\\"deviceId\\":\\"greenhouse-01\\",\\"tempC\\":27.8,\\"humidity\\":58,\\"lux\\":540}");
  delay(1000);
}`,
    technicalRequirements: [
      'Place an ESP32 DevKit and a sensor/streamer node',
      'Place a REST API Server and Time-Series DB Node',
      'Place a Dashboard Display and Alert Notifier',
      'Wire at least 3 clean pipeline links and run streaming firmware',
    ],
    codingRequirements: [
      'Emit formatted JSON telemetry payloads cleanly',
      'Verify live records and alert thresholds in the Cloud Monitoring Console',
    ],
    optionalHints: [
      { title: 'Cloud Components', detail: 'Open Cloud Monitoring in Inventory to find REST API Server, Time-Series DB Node, Dashboard Display, and Alert Notifier.' },
      { title: 'Test Alerts', detail: 'Use the Cloud Monitoring Console to inject a spike > 31°C and verify the alert rule fires.' },
    ],
    validationRuleKeys: [{ id: 'm9p-cloud', label: 'Cloud monitoring pipeline verified', description: 'Place ESP32, REST API Server, Time-Series DB, Dashboard Display, Alert Notifier, and wire ≥3 links.' }],
    guidedSteps: [
      {
        id: 'm9p-s1',
        title: 'Place Telemetry Edge Node',
        instruction: 'Add an ESP32 DevKit to collect and transmit sensor telemetry.',
        nexoLine: 'Your edge controller samples environmental sensors and formats outbound JSON payloads.',
        highlightInventoryId: 'esp32_devkit',
        targetTypeId: 'esp32_devkit',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Edge controller placed! Add the REST API Server next.',
        mistakeHint: 'Select ESP32 DevKit from Inventory.',
      },
      {
        id: 'm9p-s2',
        title: 'Add REST API Server',
        instruction: 'Place a REST API Server to ingest incoming telemetry POST requests.',
        nexoLine: 'The API server enforces schema validation and auth before handing data to storage.',
        highlightInventoryId: 'rest_api_server',
        targetTypeId: 'rest_api_server',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Ingestion endpoint ready! Add Time-Series DB Node.',
        mistakeHint: 'Open Cloud Monitoring and add REST API Server.',
      },
      {
        id: 'm9p-s3',
        title: 'Add Time-Series DB Node',
        instruction: 'Place a Time-Series DB Node to persist timestamped measurements.',
        nexoLine: 'Indexed time-series storage powers historical filters, min/max rollups, and trend charts.',
        highlightInventoryId: 'timeseries_db_node',
        targetTypeId: 'timeseries_db_node',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Database node placed! Now add the Dashboard Display.',
        mistakeHint: 'Add Time-Series DB Node from Cloud Monitoring.',
      },
      {
        id: 'm9p-s4',
        title: 'Add Dashboard Display & Alert Notifier',
        instruction: 'Place a Dashboard Display to visualize live metrics and alerts.',
        nexoLine: 'Pair KPI tiles with live sparklines and an Alert Notifier so operators never miss excursions.',
        highlightInventoryId: 'dashboard_display',
        targetTypeId: 'dashboard_display',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Dashboard ready! Wire at least 3 links next.',
        mistakeHint: 'Add Dashboard Display from Inventory.',
      },
      {
        id: 'm9p-s5',
        title: 'Wire Pipeline Connections (≥3)',
        instruction: 'Connect at least 3 clean wires spanning edge node, API, database, and dashboard.',
        nexoLine: 'Check for clean topology with zero short circuits.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Cloud pipeline wired! Run your firmware next.',
        mistakeHint: 'Use the Wire tool to add at least 3 connections.',
      },
      {
        id: 'm9p-s6',
        title: 'Stream Telemetry & Test Alerts',
        instruction: 'Compile & Run your sketch, then explore live charts and threshold alerts in the Cloud Console.',
        nexoLine: 'Inject a temperature spike inside the Cloud Console to verify your alert workflow end to end.',
        checkType: 'code_ran',
        successLine: 'Real-Time IoT Monitoring Dashboard verified!',
        mistakeHint: 'Click Compile & Run in the Code tab.',
      },
    ],
    milestones: [
      'Provision edge node & light/climate sensors',
      'Connect REST API Server & Time-Series DB',
      'Configure live dashboard KPI & trend widgets',
      'Create and trigger threshold alert notifications',
      'Export architecture report & project ZIP',
    ],
    skills: ['Cloud Ingestion', 'Time-Series DB', 'Live Dashboards', 'Threshold Alerting'],
    xpReward: 0,
  },
};
