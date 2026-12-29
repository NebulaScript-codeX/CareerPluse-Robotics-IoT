import type { CourseModule } from '../../platform/types/platform';

export const MODULE_08: CourseModule = {
  moduleId: 'module-08',
  number: '08',
  title: 'IoT Communication Protocols',
  shortTitle: 'IoT Protocols',
  description:
    'Master Wi-Fi, Bluetooth Low Energy (GATT), MQTT Pub/Sub, HTTP REST & WebSockets, Zigbee self-healing meshes, and LoRaWAN through live deterministic protocol simulators.',
  duration: '6 Days',
  level: 'Intermediate',
  lessons: [
    {
      lessonId: 'm8-l1',
      moduleId: 'module-08',
      number: '01',
      title: 'Wi-Fi',
      duration: '40 min',
      summary:
        'Configure a simulated IEEE 802.11 access point (SSID, auth, band, DHCP leases), adjust RSSI signal strength and interference, and observe packet loss and latency shifts live.',
      learningObjectives: [
        'Explain SSID association, WPA2/WPA3 authentication, DHCP IP leases, and frequency bands.',
        'Quantify how RSSI attenuation and interference degrade throughput and latency.',
        'Verify device disconnect and reconnect recovery on a simulated WLAN.',
      ],
      learningMission: 'Connect an IoT node to the AP, drag RSSI down toward -88 dBm, observe packet loss rise, then reconnect at stronger signal.',
      realWorldApplications: ['Smart home Wi-Fi plugs', 'High-throughput camera nodes', 'Factory floor LAN sensors'],
      commonMistakes: ['Choosing Wi-Fi for multi-year coin-cell sensors', 'Placing metal enclosures around PCB antennas'],
      contentSections: [
        {
          heading: 'Bandwidth vs Power Trade-Off',
          body: 'Wi-Fi delivers high throughput and direct IP networking over existing routers, at the cost of much higher power draw than BLE, Zigbee, or LoRaWAN.',
        },
      ],
      componentReferences: ['wifi_router', 'wifi_access_point', 'esp32_devkit', 'nodemcu_esp8266'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Configure the Wi-Fi AP and test signal attenuation effects.',
      xpReward: 0,
    },
    {
      lessonId: 'm8-l2',
      moduleId: 'module-08',
      number: '02',
      title: 'Bluetooth Low Energy',
      duration: '40 min',
      summary:
        'Scan for advertising BLE peripherals, establish a central-to-peripheral connection, browse GATT Services and UUID Characteristics, read/write values, and subscribe to notifications.',
      learningObjectives: [
        'Distinguish BLE advertising broadcasts from an active GATT connection.',
        'Navigate Services, Characteristics, and UUIDs inside a live BLE inspector.',
        'Compare polling Reads against event-driven Notifications for battery life.',
      ],
      learningMission: 'Enable advertising, scan and connect to the Wearable BLE Sensor, read Battery Level, and subscribe to live Heart Rate notifications.',
      realWorldApplications: ['Health & fitness wearables', 'Proximity asset beacons', 'Phone-based Wi-Fi provisioning'],
      commonMistakes: ['Leaving high-frequency notifications active when devices only need periodic reads', 'Confusing Bluetooth Classic audio with BLE GATT'],
      contentSections: [
        {
          heading: 'Advertising vs GATT Sessions',
          body: 'Peripherals broadcast lightweight advertising packets until a Central connects and discovers structured GATT Services and Characteristics.',
        },
      ],
      componentReferences: ['ble_beacon', 'wearable_sensor', 'esp32_devkit'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm8-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Scan, connect, inspect GATT services, and receive BLE notifications.',
      xpReward: 0,
    },
    {
      lessonId: 'm8-l3',
      moduleId: 'module-08',
      number: '03',
      title: 'MQTT',
      duration: '45 min',
      summary:
        'Operate a deterministic local MQTT Broker console inspired by EMQX & HiveMQ — publish JSON payloads with QoS 0/1/2 and Retained flags, manage wildcard (`+`/`#`) subscribers, and trigger LWT.',
      learningObjectives: [
        'Design hierarchical MQTT topic trees and wildcard subscriptions (`+`, `#`).',
        'Differentiate QoS 0, QoS 1, and QoS 2 handshake flows.',
        'Demonstrate retained messages and Last Will & Testament (LWT) on unexpected disconnects.',
      ],
      learningMission: 'Subscribe with a wildcard filter (`sensors/#`), publish a retained QoS 1 payload, then disconnect a publisher to trigger its LWT alert.',
      realWorldApplications: ['Fleet telemetry fan-out', 'Smart building BMS event buses', 'AWS/Azure/EMQX cloud brokers'],
      commonMistakes: ['Leading slashes in topic names (`/` creates an empty root level)', 'Using QoS 2 blindly when QoS 0/1 suffices'],
      contentSections: [
        {
          heading: 'Decoupled Publish / Subscribe',
          body: 'Publishers never know who receives their messages. The MQTT broker routes frames strictly by topic filter matching, enabling scalable one-to-many IoT architectures.',
        },
      ],
      componentReferences: ['mqtt_broker_node', 'iot_gateway', 'esp32_devkit', 'smart_relay_module'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Publish and route messages through the local MQTT broker simulator.',
      xpReward: 0,
    },
    {
      lessonId: 'm8-l4',
      moduleId: 'module-08',
      number: '04',
      title: 'HTTP and WebSockets',
      duration: '40 min',
      summary:
        'Switch between a full HTTP REST Client (GET/POST/PUT/PATCH/DELETE, headers, JSON validation, status codes) and a persistent bidirectional WebSocket channel to compare both paradigms directly.',
      learningObjectives: [
        'Construct valid REST requests with JSON payloads and interpret HTTP status codes.',
        'Demonstrate full-duplex bidirectional messaging over a persistent WebSocket.',
        'Choose between stateless HTTP polling and stateful WebSockets per use case.',
      ],
      learningMission: 'Send an HTTP POST telemetry payload, test a 400 Bad Request with malformed JSON, then connect the WebSocket tab and exchange live messages.',
      realWorldApplications: ['Cloud webhook integrations', 'REST configuration APIs', 'Real-time robotics teleoperation dashboards'],
      commonMistakes: ['Polling HTTP every 100 ms instead of opening a WebSocket stream', 'Skipping Content-Type and JSON schema checks'],
      contentSections: [
        {
          heading: 'Request-Response vs Persistent Duplex',
          body: 'HTTP opens discrete request/response transactions ideal for APIs and uploads; WebSockets hold one open TCP pipe for low-latency bidirectional streaming.',
        },
      ],
      componentReferences: ['cloud_server', 'wifi_router', 'esp32_devkit'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm8-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Execute HTTP REST requests and bidirectional WebSocket messages.',
      xpReward: 0,
    },
    {
      lessonId: 'm8-l5',
      moduleId: 'module-08',
      number: '05',
      title: 'Zigbee',
      duration: '40 min',
      summary:
        'Explore an interactive IEEE 802.15.4 Zigbee mesh topology with a Coordinator, Router nodes, and End Devices — disconnect a router to trigger real BFS self-healing re-routing.',
      learningObjectives: [
        'Distinguish Coordinator, Router, and End Device roles in a Zigbee PAN.',
        'Trace multi-hop packet paths through a self-healing mesh.',
        'Observe node isolation when no alternate router path exists.',
      ],
      learningMission: 'Send a packet from an End Device to the Coordinator, click Router R1 offline to force self-healing via Router R2, then restore R1.',
      realWorldApplications: ['Smart home lighting bulbs & switches', 'Commercial building automation', 'Low-power industrial sensor meshes'],
      commonMistakes: ['Unplugging mains-powered Zigbee routers expecting battery end devices to forward packets', 'Running two coordinators on one PAN ID'],
      contentSections: [
        {
          heading: 'Self-Healing Multi-Hop Mesh',
          body: 'Mains-powered routers maintain neighbor tables and automatically re-route traffic around failed hops — while battery end devices sleep and never forward packets.',
        },
      ],
      componentReferences: ['zigbee_coordinator', 'zigbee_router', 'smart_home_hub', 'pir_sensor'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Trigger self-healing mesh routing by disconnecting a router node.',
      xpReward: 0,
    },
    {
      lessonId: 'm8-l6',
      moduleId: 'module-08',
      number: '06',
      title: 'LoRaWAN Fundamentals',
      duration: '40 min',
      summary:
        'Tune Spreading Factor (SF7–SF12), Bandwidth (125/250/500 kHz), and payload size to inspect simplified Semtech-style airtime, data rate, 1% duty-cycle limits, and star-of-stars range estimates.',
      learningObjectives: [
        'Explain the LoRaWAN chain: End Device -> Gateway -> Network Server -> Application Server.',
        'Analyze trade-offs between Spreading Factor, airtime, battery life, and approximate range.',
        'Respect regional duty-cycle constraints when scheduling uplinks.',
      ],
      learningMission: 'Compare SF7 vs SF12 airtime and minimum 1% duty-cycle interval, then transmit a simulated uplink frame.',
      realWorldApplications: ['Smart agriculture soil stations', 'City-wide water/gas metering', 'Remote wildlife telemetry'],
      commonMistakes: ['Sending large JSON strings over LoRa instead of compact binary payloads', 'Treating visual simulations as real RF coverage predictions'],
      contentSections: [
        {
          heading: 'Star-of-Stars Long-Range Efficiency',
          body: 'Increasing Spreading Factor trades data rate and airtime for link margin, letting tiny battery sensors reach kilometers to an 8-channel gateway.',
        },
      ],
      componentReferences: ['lora_node', 'lorawan_gateway', 'soil_moisture_sensor', 'cloud_server'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm8-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Analyze SF/BW airtime trade-offs and transmit a simulated LoRaWAN uplink.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm8-lab-01',
      moduleId: 'module-08',
      lessonId: 'm8-l2',
      number: 'Lab 01',
      title: 'Publish and Subscribe to MQTT Topics',
      duration: '25 min',
      objective: 'Wire an ESP32 publisher to an MQTT Broker appliance, configure topics and QoS levels, and verify live topic publishing logs.',
      availableInventory: ['esp32_devkit', 'nodemcu_esp8266', 'mqtt_broker_node', 'iot_gateway', 'dht22_sensor', 'smart_relay_module', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'pub-1', typeId: 'esp32_devkit', label: 'MQTT Publisher', position: [-2.6, 0, 0.2], rotationY: 0 },
          { instanceId: 'brk-1', typeId: 'mqtt_broker_node', label: 'MQTT Broker', position: [1.4, 0, 0.0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 01 — MQTT Publisher Firmware
const char* TOPIC = "sensors/lab01/temp";

void setup() {
  Serial.begin(115200);
  Serial.println("MQTT CONNECT broker=local:1883 client=esp32-pub1");
}

void loop() {
  Serial.println("PUB sensors/lab01/temp [QoS1] {\\"tempC\\":24.8}");
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm8l1-s1',
          title: 'Confirm Publisher & Broker Nodes',
          instruction: 'Ensure an ESP32/MCU publisher and MQTT Broker Node are on the bench, then test QoS/wildcard fan-out in the IoT Console.',
          nexoLine: 'MQTT decouples publishers and subscribers through a central broker so new dashboards can subscribe without re-flashing sensors.',
          highlightInventoryId: 'mqtt_broker_node',
          targetTypeId: 'mqtt_broker_node',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Publisher and MQTT Broker confirmed. Wire ≥2 links and publish via the IoT Console.',
          mistakeHint: 'Add an MQTT Broker Node from the Inventory drawer.',
        },
        {
          id: 'm8l1-s2',
          title: 'Connect Pub/Sub Links (≥2)',
          instruction: 'Wire at least two connections between the publisher and broker node.',
          nexoLine: 'Connect clean data/power links with zero short circuits.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Pub/Sub wiring verified.',
          mistakeHint: 'Connect at least two wires between the ESP32 and MQTT Broker.',
        },
        {
          id: 'm8l1-s3',
          title: 'Run MQTT Publish Loop',
          instruction: 'Execute the sketch to verify topic publishing frames in Serial Monitor.',
          nexoLine: 'Watch your QoS 1 publish statements stream through Serial Monitor.',
          checkType: 'code_ran',
          successLine: 'MQTT publish frames confirmed in Serial Monitor!',
          mistakeHint: 'Open the Code tab and click Run Code.',
        },
      ],
      freeBuildNotes: ['Try switching topic hierarchies (factory/bay-1/temp) or adding a DHT22 sensor.'],
      simulationRules: ['Requires MCU publisher, MQTT Broker node, ≥2 clean links, and active code run.'],
      validationCriteria: [{ id: 'v-m8l1-b', label: 'MQTT pub/sub verified', checkKey: 'm8-lab-01' }],
      skills: ['MQTT Topics', 'QoS Routing', 'Pub/Sub Architecture'],
      xpReward: 0,
    },
    {
      practicalId: 'm8-lab-02',
      moduleId: 'module-08',
      lessonId: 'm8-l4',
      number: 'Lab 02',
      title: 'Send HTTP Telemetry',
      duration: '25 min',
      objective: 'Wire a Wi-Fi Router/AP and Cloud Server endpoint, generate a JSON telemetry payload, and run simulated HTTP POST telemetry requests.',
      availableInventory: ['esp32_devkit', 'wifi_router', 'wifi_access_point', 'cloud_server', 'dht22_sensor', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'ap-1', typeId: 'wifi_router', label: 'Wi-Fi Router', position: [-2.2, 0, 0.0], rotationY: 0 },
          { instanceId: 'cl-1', typeId: 'cloud_server', label: 'HTTP Cloud', position: [2.2, 0, 0.0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 02 — HTTP REST Telemetry POST
const char* ENDPOINT = "/api/v1/telemetry";

void setup() {
  Serial.begin(115200);
  Serial.println("WIFI CONNECTED -> IP 192.168.1.42");
}

void loop() {
  Serial.println("POST /api/v1/telemetry {\\"tempC\\":25.1,\\"hum\\":55} -> 201 Created");
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm8l2-s1',
          title: 'Confirm Wi-Fi Router & Cloud Server',
          instruction: 'Make sure both a Wi-Fi Router/AP and Cloud Server are on the bench, then test POST payloads in the IoT Console.',
          nexoLine: 'HTTP telemetry traverses your wireless LAN toward the REST API server with explicit status codes (200/201/400/404).',
          highlightInventoryId: 'cloud_server',
          targetTypeId: 'cloud_server',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Router and Cloud Server endpoint ready. Wire ≥2 links and run the POST request.',
          mistakeHint: 'Add a Wi-Fi Router and Cloud Server from Inventory.',
        },
        {
          id: 'm8l2-s2',
          title: 'Wire Network Links (≥2)',
          instruction: 'Add at least two connections establishing the uplink path.',
          nexoLine: 'Wire the router to your upstream cloud server node.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'HTTP uplink wiring complete.',
          mistakeHint: 'Add at least two jumper wires linking router and cloud endpoint.',
        },
        {
          id: 'm8l2-s3',
          title: 'Execute HTTP POST Sketch',
          instruction: 'Run the code and confirm 201 Created responses in Serial Monitor.',
          nexoLine: 'Verify your JSON payload posts cleanly without syntax errors.',
          checkType: 'code_ran',
          successLine: 'HTTP telemetry POST verified!',
          mistakeHint: 'Click Run Code in the Code tab to test POST responses.',
        },
      ],
      freeBuildNotes: ['Experiment with PATCH updates or add a DHT22 sensor module to the bench.'],
      simulationRules: ['Requires Wi-Fi Router/AP, Cloud Server, ≥2 links, and active firmware run.'],
      validationCriteria: [{ id: 'v-m8l2-r', label: 'HTTP telemetry verified', checkKey: 'm8-lab-02' }],
      skills: ['HTTP REST', 'JSON Serialization', 'Telemetry APIs'],
      xpReward: 0,
    },
    {
      practicalId: 'm8-lab-03',
      moduleId: 'module-08',
      lessonId: 'm8-l6',
      number: 'Lab 03',
      title: 'Compare Simulated Network Reach and Latency',
      duration: '25 min',
      objective: 'Place at least two wireless technologies (Wi-Fi, BLE, Zigbee, or LoRaWAN) and run a benchmark script comparing reach, latency, and power assumptions.',
      availableInventory: ['wifi_router', 'ble_beacon', 'wearable_sensor', 'zigbee_coordinator', 'zigbee_router', 'lora_node', 'lorawan_gateway', 'esp32_devkit', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'lr-1', typeId: 'lora_node', label: 'LoRa Node', position: [-2.4, 0, 0.2], rotationY: 0 },
          { instanceId: 'zb-1', typeId: 'zigbee_coordinator', label: 'Zigbee Coord', position: [1.8, 0, 0.2], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 03 — Simulated Protocol Reach & Latency Benchmark
void setup() {
  Serial.begin(115200);
  Serial.println("BENCHMARK: WiFi(18ms,80m) BLE(15ms,30m) Zigbee(32ms,mesh) LoRa(650ms,8km)");
}

void loop() {
  Serial.println("EVAL: Long-range battery sensor -> Select LoRaWAN");
  delay(1500);
}`,
      guidedSteps: [
        {
          id: 'm8l3-s1',
          title: 'Place 2+ Wireless Protocol Nodes',
          instruction: 'Keep at least two wireless radio nodes (Wi-Fi, BLE, Zigbee, or LoRa) on the bench and inspect the Reach/Latency charts in the IoT Console.',
          nexoLine: 'Comparing radios side by side exposes real engineering trade-offs between range, latency, bandwidth, and battery life.',
          highlightInventoryId: 'lora_node',
          targetTypeId: 'lora_node',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Wireless protocol comparison pair placed. Wire links and run your benchmark.',
          mistakeHint: 'Place at least two radio modules from Inventory.',
        },
        {
          id: 'm8l3-s2',
          title: 'Wire Benchmark Links (≥2)',
          instruction: 'Connect at least two reference links cleanly.',
          nexoLine: 'Connect the nodes so your simulation harness validates cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Benchmark harness links connected.',
          mistakeHint: 'Add at least two wires to complete the test bench.',
        },
        {
          id: 'm8l3-s3',
          title: 'Run Benchmark Simulation',
          instruction: 'Run the benchmark firmware and review simulated trade-offs.',
          nexoLine: 'Check Serial Monitor for the simulated latency & reach comparison.',
          checkType: 'code_ran',
          successLine: 'Protocol benchmark run verified!',
          mistakeHint: 'Click Run Code to print the benchmark evaluation.',
        },
      ],
      freeBuildNotes: ['Add a BLE Beacon or Wi-Fi Router to expand your hardware comparison.'],
      simulationRules: ['Requires ≥2 wireless nodes, ≥2 clean links, and running benchmark code.'],
      validationCriteria: [{ id: 'v-m8l3-r', label: 'Protocol benchmark verified', checkKey: 'm8-lab-03' }],
      skills: ['Protocol Selection', 'RF Trade-Offs', 'Latency Analysis'],
      xpReward: 0,
    },
  ],
  assessment: {
    assessmentId: 'm8-assessment',
    moduleId: 'module-08',
    title: 'Module 08 Assessment — IoT Protocols & Networking',
    description: 'Evaluate MQTT pub/sub routing, HTTP REST, LoRa/Zigbee trade-offs, RF hardware ID, and live broker wiring.',
    passScorePercent: 60,
    maxAttempts: 2,
    xpReward: 0,
    questions: [
      {
        id: 'm8-q1', number: 'Q1', title: 'Locate the 13.56 MHz Loop Antenna on RC522', kind: 'identify_3d',
        prompt: 'Inspect the 3D RC522 RF transceiver PCB and click directly on the concentric copper PCB loop antenna.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        identify3D: {
          modelId: 'rfid_reader_rc522', modelTitle: 'MFRC522 RF Module',
          targetPartId: 'rfid_antenna', targetPartLabel: '13.56 MHz PCB Loop Antenna',
          availableParts: [
            { id: 'rfid_antenna', label: '13.56 MHz PCB Loop Antenna', region: 'Left concentric copper coil' },
            { id: 'mfrc522_ic', label: 'MFRC522 Transceiver IC', region: 'Right-center IC' },
            { id: 'crystal_osc', label: '27.12 MHz Crystal', region: 'Upper-right silver can' },
            { id: 'spi_header', label: '8-Pin SPI Header', region: 'Right board edge' },
            { id: 'power_led', label: 'Power LED', region: 'Lower-right edge' },
          ],
        },
        maxPoints: 20,
        hints: [{ level: 1, title: 'Look for the Concentric Rings', clue: 'The copper coil loops covering the left half of the blue PCB couple inductively to passive tags.', diagnosticAction: 'pulse_region', penaltyPoints: 3 }],
        explanation: 'Concentric PCB coil antennas radiate near-field 13.56 MHz energy for short-range, low-power RF communication.',
        recommendation: 'Review Lesson 04 — Wireless Protocols.', skillsTested: ['3D Hardware ID', 'RF Coupling'],
      },
      {
        id: 'm8-q2', number: 'Q2', title: 'Order the MQTT Publish–Subscribe Flow', kind: 'drag_architecture',
        prompt: 'Arrange the MQTT message delivery sequence from sensor reading to dashboard update.',
        scenario: { components: [], wires: [] }, availableInventory: [], orderingDirection: 'horizontal',
        orderingItems: [
          { id: 'sub', label: 'Subscriber Receives', subtitle: 'Matches topic filter', badge: 'SUB' },
          { id: 'pub', label: 'ESP32 Publishes', subtitle: 'Sends topic + payload', badge: 'PUB' },
          { id: 'broker', label: 'MQTT Broker Routes', subtitle: 'Decouples clients', badge: 'BROKER' },
          { id: 'ack', label: 'QoS ACK', subtitle: 'Confirms delivery', badge: 'ACK' },
        ],
        correctOrder: ['pub', 'broker', 'sub', 'ack'], maxPoints: 20,
        hints: [{ level: 1, title: 'Clients Never Talk Peer-to-Peer', clue: 'Publisher sends to Broker, Broker fans out to matching Subscribers, and QoS confirms delivery.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'MQTT brokers decouple producers and consumers so new subscribers can join without modifying field firmware.',
        recommendation: 'Review Lesson 02 — MQTT Pub/Sub.', skillsTested: ['MQTT'],
      },
      {
        id: 'm8-q3', number: 'Q3', title: 'Match Wireless & App Protocols to Best Fit', kind: 'match_components',
        prompt: 'Pair each IoT protocol/node with the scenario it suits best.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        matchConfig: {
          items: [
            { id: 'mqtt', label: 'MQTT Broker', typeId: 'mqtt_broker_node', detail: 'Pub/Sub TCP' },
            { id: 'lora', label: 'LoRa Node', typeId: 'lora_node', detail: 'Sub-GHz LPWAN' },
            { id: 'zig', label: 'Zigbee Hub', typeId: 'zigbee_coordinator', detail: '2.4 GHz mesh' },
            { id: 'wifi', label: 'Wi-Fi Router', typeId: 'wifi_router', detail: 'High bandwidth' },
          ],
          functions: [
            { id: 'f_mqtt', label: 'Lightweight topic fan-out with tiny headers & QoS levels' },
            { id: 'f_lora', label: 'Multi-kilometer low-power agricultural/utility telemetry' },
            { id: 'f_zig', label: 'Self-healing low-power indoor smart-home relay mesh' },
            { id: 'f_wifi', label: 'High-throughput video, OTA updates, and local HTTP REST' },
          ],
          correctMap: { mqtt: 'f_mqtt', lora: 'f_lora', zig: 'f_zig', wifi: 'f_wifi' },
        },
        maxPoints: 20,
        hints: [{ level: 1, title: 'Trade Off Range, Power & Bandwidth', clue: 'LoRa goes furthest on tiny batteries; Wi-Fi carries the highest data rate.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'Protocol choice balances link range, battery budget, topology self-healing, and payload throughput.',
        recommendation: 'Review Lessons 01–05.', skillsTested: ['Protocol Selection'],
      },
      {
        id: 'm8-q4', number: 'Q4', title: 'Tune LoRa & MQTT Link Parameters', kind: 'param_config',
        prompt: 'Configure MQTT QoS, keep-alive heartbeat, and LoRa spreading factor for reliable field telemetry.',
        scenario: { components: [], wires: [] }, availableInventory: [],
        paramControls: [
          { id: 'qos', label: 'MQTT QoS Level', kind: 'slider', unit: '', min: 0, max: 2, step: 1, defaultValue: 0, targetMin: 1, targetMax: 1, requirementLabel: 'QoS 1 (at-least-once)' },
          { id: 'keepalive', label: 'Keep-Alive Timer', kind: 'slider', unit: 's', min: 10, max: 180, step: 10, defaultValue: 170, targetMin: 30, targetMax: 60, requirementLabel: '30–60 s stale detect' },
          { id: 'sf', label: 'LoRa Spreading Factor', kind: 'slider', unit: 'SF', min: 7, max: 12, step: 1, defaultValue: 7, targetMin: 9, targetMax: 11, requirementLabel: 'SF9–11 extended range' },
        ],
        maxPoints: 20,
        hints: [{ level: 1, title: 'Reliable Without Huge Overhead', clue: 'Set QoS to 1, Keep-Alive to 30–60s, and LoRa SF9–11 for rural range.', diagnosticAction: 'highlight_principle', penaltyPoints: 3 }],
        explanation: 'QoS 1 guarantees delivery with low overhead while higher LoRa spreading factors trade airtime for link margin.',
        recommendation: 'Review Practical Lab 03 — Network Reach & Latency.', skillsTested: ['LPWAN Tuning', 'MQTT QoS'],
      },
      {
        id: 'm8-q5', number: 'Q5', title: 'Wire ESP32 to the MQTT Broker Node', kind: 'wire_circuit',
        prompt: 'Connect ESP32 TX (G17) → MQTT PUB and MQTT SUB → ESP32 RX (G16) to complete bidirectional pub/sub.',
        scenario: {
          components: [
            { instanceId: 'esp-q5', typeId: 'esp32_devkit', label: 'ESP32 Node', position: [-2.0, 0, 0], rotationY: 0, locked: true },
            { instanceId: 'mq-q5', typeId: 'mqtt_broker_node', label: 'MQTT Broker', position: [1.8, 0, 0], rotationY: 0, locked: true },
          ],
          wires: [],
        },
        availableInventory: [],
        requiredWireLinks: [
          { id: 'm8q5-w1', fromTypeId: 'esp32_devkit', fromTerminalId: 'GPIO17', toTypeId: 'mqtt_broker_node', toTerminalId: 'pub', label: 'G17 → PUB' },
          { id: 'm8q5-w2', fromTypeId: 'mqtt_broker_node', fromTerminalId: 'sub', toTypeId: 'esp32_devkit', toTerminalId: 'GPIO16', label: 'SUB → G16' },
        ],
        maxPoints: 20,
        hints: [{ level: 1, title: 'TX Publishes, RX Subscribes', clue: 'Wire G17 on ESP32 to PUB on Broker, and SUB on Broker to G16 on ESP32.', diagnosticAction: 'pulse_region', penaltyPoints: 3 }],
        explanation: 'Bidirectional telemetry allows sensors to publish upstream readings while subscribing to remote control commands.',
        recommendation: 'Review Practical Lab 01 — MQTT Pub/Sub.', skillsTested: ['MQTT Wiring'],
      },
    ],
  },
  miniProject: {
    projectId: 'm8-project',
    moduleId: 'module-08',
    title: 'Live IoT Messaging System',
    subtitle: 'Build an end-to-end messaging architecture combining wireless hardware, an MQTT broker or cloud endpoint, live telemetry generation, and disconnect recovery.',
    projectBrief:
      'Choose a communication protocol (Wi-Fi, BLE, MQTT, HTTP/WebSocket, Zigbee, or LoRaWAN), wire your devices and broker/gateway infrastructure, generate live sensor payloads, and validate delivery logs & reconnection behavior.',
    problemStatement:
      'A smart building requires real-time environmental monitoring and instant alert delivery across multiple rooms without tightly coupling publishers to dashboards. Engineer a live IoT messaging system with structured topics or REST endpoints, QoS/delivery verification, and graceful disconnect recovery.',
    realWorldApplication:
      'Directly mirrors production EMQX/HiveMQ telemetry pipelines, smart campus HVAC automation, remote asset tracking, and live robotics fleet dashboards.',
    suggestedArchitecture: [
      'Publisher Node: ESP32 DevKit + DHT22 / Gas MQ-2 Sensor',
      'Transport Radio: Wi-Fi Router, BLE Beacon, Zigbee Mesh, or LoRaWAN Gateway',
      'Messaging Hub: MQTT Broker Node (Pub/Sub + QoS + LWT) or Cloud REST/WebSocket Server',
      'Payload Format: Valid JSON with deviceId, metric value, unit, and timestamp',
    ],
    availableInventory: [
      'esp32_devkit',
      'arduino_uno',
      'nodemcu_esp8266',
      'rpi_pico',
      'wifi_router',
      'wifi_access_point',
      'ble_beacon',
      'wearable_sensor',
      'zigbee_coordinator',
      'zigbee_router',
      'lora_node',
      'lorawan_gateway',
      'mqtt_broker_node',
      'iot_gateway',
      'cloud_server',
      'dht22_sensor',
      'soil_moisture_sensor',
      'gas_mq2_sensor',
      'hc_sr04',
      'pir_sensor',
      'ldr_module',
      'bme280_sensor',
      'smart_relay_module',
      'led_green',
      'led_yellow',
      'buzzer',
      'dc_motor',
      'servo_sg90',
      'dc_bench_psu',
      'breadboard',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: {
      mcuType: 'esp32_devkit',
      components: [],
      wires: [],
    },
    defaultCode: `// Mini Project 08 — Live IoT Messaging System
const char* TOPIC = "cp/project08/telemetry";

void setup() {
  Serial.begin(115200);
  Serial.println("MQTT_CONNECT client=esp32-proj08 broker=local:1883");
}

void loop() {
  Serial.println("PUB cp/project08/telemetry [QoS1] {\\"tempC\\":24.9,\\"rssi\\":-58}");
  delay(1000);
}`,
    technicalRequirements: [
      'Place an IoT controller (ESP32, NodeMCU, UNO, or Pico)',
      'Select and place wireless/protocol hardware (Wi-Fi, BLE, Zigbee, or LoRa)',
      'Add an MQTT Broker, IoT Gateway, or Cloud Server endpoint',
      'Add a sensor source and connect at least 3 clean links',
    ],
    codingRequirements: [
      'Publish or post formatted telemetry payloads cleanly',
      'Verify messaging logs with zero compile errors',
    ],
    optionalHints: [
      { title: 'Protocol Hardware', detail: 'Open the Inventory drawer to pick Wireless & Mesh, Gateways & Hubs, and Cloud & Brokers equipment.' },
      { title: 'Suggested Stack', detail: 'Combine ESP32 + DHT22 + MQTT Broker + Wi-Fi Router for a classic smart-building telemetry stack.' },
    ],
    validationRuleKeys: [{ id: 'm8p-comms', label: 'Live messaging stack verified', description: 'Place controller, wireless module, broker/cloud endpoint, sensor, and wire ≥3 clean links.' }],
    guidedSteps: [
      {
        id: 'm8p-s1',
        title: 'Place IoT Publisher Controller',
        instruction: 'Add an ESP32 DevKit to publish live telemetry packets.',
        nexoLine: 'Your publisher formats sensor readings and drives the selected communication stack.',
        highlightInventoryId: 'esp32_devkit',
        targetTypeId: 'esp32_devkit',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Publisher node ready! Add a wireless radio node next.',
        mistakeHint: 'Select ESP32 DevKit from Inventory.',
      },
      {
        id: 'm8p-s2',
        title: 'Add Wireless Radio Hardware',
        instruction: 'Place a Wi-Fi Router (or BLE Beacon, Zigbee Router, or LoRa Node).',
        nexoLine: 'Pick the radio that matches your range, latency, and battery-life requirements.',
        highlightInventoryId: 'wifi_router',
        targetTypeId: 'wifi_router',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Wireless hardware placed! Now add the MQTT Broker Node.',
        mistakeHint: 'Open Wireless & Mesh and add Wi-Fi Router.',
      },
      {
        id: 'm8p-s3',
        title: 'Add MQTT Broker Node',
        instruction: 'Place an MQTT Broker Node to route topic subscriptions and handle LWT.',
        nexoLine: 'The broker decouples publishers from subscribers with topic filters and QoS handshakes.',
        highlightInventoryId: 'mqtt_broker_node',
        targetTypeId: 'mqtt_broker_node',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Broker ready! Add a DHT22 sensor to generate realistic telemetry.',
        mistakeHint: 'Open Cloud & Brokers and select MQTT Broker Node.',
      },
      {
        id: 'm8p-s4',
        title: 'Add Environmental Sensor',
        instruction: 'Place a DHT22 sensor to supply temperature and humidity values.',
        nexoLine: 'Real telemetry pipelines always originate from validated physical measurements.',
        highlightInventoryId: 'dht22_sensor',
        targetTypeId: 'dht22_sensor',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Sensor added! Wire at least 3 clean connections next.',
        mistakeHint: 'Select DHT22 Sensor from Inventory.',
      },
      {
        id: 'm8p-s5',
        title: 'Connect Messaging Links (≥3)',
        instruction: 'Add at least 3 clean connections linking publisher, sensor, radio, and broker.',
        nexoLine: 'Verify zero short circuits before testing live message publishing.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Hardware topology wired! Run your messaging firmware next.',
        mistakeHint: 'Use the Wire tool to add at least 3 clean links.',
      },
      {
        id: 'm8p-s6',
        title: 'Run Messaging Firmware',
        instruction: 'Run the code in the Code tab and test live pub/sub in the IoT Console.',
        nexoLine: 'Confirm QoS 1 messages publish cleanly in Serial Monitor and the IoT Console.',
        checkType: 'code_ran',
        successLine: 'Live IoT Messaging System verified and streaming!',
        mistakeHint: 'Click Run Code in the Code tab.',
      },
    ],
    milestones: [
      'Choose target communication protocol',
      'Place nodes, sensors, and broker/gateway',
      'Wire network and signal links',
      'Implement messaging firmware & test delivery',
      'Document endpoints & export repository ZIP',
    ],
    skills: ['MQTT', 'HTTP/WebSockets', 'Wi-Fi / BLE / Zigbee / LoRaWAN', 'Messaging Reliability'],
    xpReward: 0,
  },
};
