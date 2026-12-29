import type { ModuleAssessment } from '../types/platform';

export const ASSESSMENT_M09: ModuleAssessment = {
  assessmentId: 'm9-assessment',
  moduleId: 'module-09',
  title: 'Module 09 Assessment — Cloud IoT & Live Monitoring',
  description:
    'Demonstrate practical mastery of IoT cloud architecture, ESP32 RF hardware identification, telemetry anomaly diagnosis, MQTT firmware debugging, and pipeline construction.',
  passScorePercent: 60,
  maxAttempts: 2,
  xpReward: 0,
  questions: [
    {
      id: 'm9-q1',
      number: 'Q1',
      title: 'Build the Cloud IoT Communication Pipeline',
      kind: 'drag_architecture',
      prompt:
        'Arrange the five stages of a production Cloud IoT telemetry pipeline in exact data-flow order from the physical edge to the operator screen.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      orderingDirection: 'horizontal',
      orderingItems: [
        { id: 'dashboard', label: 'Live Dashboard', subtitle: 'Real-time charts, KPIs & alerts', badge: 'UI' },
        { id: 'gateway', label: 'Edge Gateway', subtitle: 'Buffers & normalizes field data', badge: 'EDGE' },
        { id: 'cloud', label: 'Cloud Ingestion API', subtitle: 'Validates JSON & writes time-series', badge: 'API' },
        { id: 'sensors', label: 'Field Sensors', subtitle: 'Measure temp, humidity & current', badge: 'PHY' },
        { id: 'network', label: 'Encrypted Network', subtitle: 'TLS / MQTT / HTTPS WAN transport', badge: 'NET' },
      ],
      correctOrder: ['sensors', 'gateway', 'network', 'cloud', 'dashboard'],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Start at the Physical Source',
          clue: 'Telemetry originates at physical transducers before any local processing or network transfer.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Bridge Local to Cloud',
          clue: 'Local gateways handle store-and-forward buffering before traffic traverses the encrypted WAN to cloud ingestion.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Production cloud telemetry flows cleanly from Field Sensors → Edge Gateway (local buffering/filtering) → Encrypted Network (TLS/WAN) → Cloud Ingestion API/DB → Live Operator Dashboard.',
      recommendation: 'Review Lesson 01 — Device Connectivity.',
      skillsTested: ['IoT Cloud Architecture', 'Data Pipeline Design'],
    },
    {
      id: 'm9-q2',
      number: 'Q2',
      title: 'Locate the ESP32 2.4 GHz Antenna',
      kind: 'identify_3d',
      prompt:
        'Rotate and zoom the 3D ESP32 DevKit model, then click directly on the physical 2.4 GHz PCB trace antenna responsible for Wi-Fi and Bluetooth cloud connectivity.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      identify3D: {
        modelId: 'esp32_devkit',
        modelTitle: 'ESP32 DevKit V1 (3D Hardware Inspection)',
        targetPartId: 'pcb_antenna',
        targetPartLabel: '2.4 GHz PCB Trace Antenna',
        availableParts: [
          { id: 'pcb_antenna', label: '2.4 GHz PCB Trace Antenna', region: 'Keep-out RF tip' },
          { id: 'rf_shield', label: 'ESP-WROOM-32 RF Shield', region: 'Center-front module' },
          { id: 'usb_uart', label: 'CP2102 USB-UART Bridge', region: 'Near USB port' },
          { id: 'voltage_regulator', label: 'AMS1117-3.3 Regulator', region: 'Power input rail' },
          { id: 'usb_port', label: 'Micro-USB Connector', region: 'Board rear edge' },
          { id: 'pin_headers', label: 'GPIO Pin Headers', region: 'Long PCB edges' },
        ],
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Look Away from Power & USB',
          clue: 'High-frequency RF antennas sit in a copper-free keep-out zone at the opposite end of the board from the USB jack.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Inspect the Meander Pattern',
          clue: 'Zoom right beside the metallic ESP-WROOM-32 shield can and look for zigzag gold copper traces.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'The meandered gold PCB trace antenna in the keep-out zone at the end of the ESP-WROOM-32 module radiates and receives 2.4 GHz Wi-Fi and BLE signals for cloud connectivity.',
      recommendation: 'Review Lesson 01 — Device Connectivity.',
      skillsTested: ['3D Hardware Identification', 'RF Hardware'],
    },
    {
      id: 'm9-q3',
      number: 'Q3',
      title: 'Interpret Cloud Telemetry Anomaly',
      kind: 'data_interpret',
      prompt:
        'Inspect the recorded 20-minute warehouse temperature stream. Between minute 8 and 13 no records arrived, followed by repeated threshold alerts oscillating across 30.0°C. Which diagnosis explains BOTH issues?',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      telemetryChart: {
        chartType: 'line_anomaly',
        title: 'Warehouse Node-03 Temperature Stream (°C)',
        xLabel: 'Time (minutes)',
        yLabel: 'Temperature (°C)',
        threshold: 30,
        thresholdLabel: 'Alert Limit 30.0°C',
        highlightWindow: { xStart: 8, xEnd: 13, label: '5-MIN DATA GAP' },
        series: [
          {
            label: 'node-03 temp',
            color: '#0284C7',
            points: [
              { x: 0, y: 27.4 }, { x: 2, y: 28.0 }, { x: 4, y: 28.6 }, { x: 6, y: 29.5 },
              { x: 8, y: 30.1 }, { x: 13, y: 30.2 }, { x: 14, y: 29.9 }, { x: 15, y: 30.2 },
              { x: 16, y: 29.8 }, { x: 17, y: 30.1 }, { x: 18, y: 29.9 }, { x: 20, y: 30.1 },
            ],
          },
        ],
        annotations: [{ x: 16, y: 30.2, text: 'Alert flapping' }],
      },
      selectableOptions: [
        {
          id: 'a',
          label: 'WAN drop with no local store-and-forward buffer, plus missing alert hysteresis/deadband',
          detail: 'Buffer records with original timestamps locally and add a trip/clear deadband (e.g., 30°C / 28°C).',
        },
        {
          id: 'b',
          label: 'The temperature sensor doubled its physical sampling frequency automatically',
          detail: 'Higher sampling would create denser points, not a 5-minute gap.',
        },
        {
          id: 'c',
          label: 'Time-series database indexes cannot store values above 30°C',
          detail: 'Numeric range does not drop WAN packets.',
        },
        {
          id: 'd',
          label: 'Normal steady-state cooling behavior requiring zero configuration changes',
          detail: 'Both data loss and rapid alert flapping degrade monitoring reliability.',
        },
      ],
      correctOptionId: 'a',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Separate the Two Symptoms',
          clue: 'Ask why 5 minutes of history vanished completely and why small 0.2°C ripples repeatedly crossed the red dashed line.',
          diagnosticAction: 'show_reading',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'A missing 5-minute window shows the edge gateway dropped telemetry during a WAN outage instead of buffering it locally, while oscillation between 29.8°C and 30.2°C causes alert flapping without hysteresis and hold-off timing.',
      recommendation: 'Review Lesson 04 — Cloud Databases & Lesson 06 — Automated Notifications.',
      skillsTested: ['Telemetry Analysis', 'Resilience Engineering'],
    },
    {
      id: 'm9-q4',
      number: 'Q4',
      title: 'Debug Broken ESP32 MQTT Telemetry Firmware',
      kind: 'code_debug',
      prompt:
        'The ESP32 firmware below fails to connect to the Wi-Fi access point or publish telemetry frames to MQTT. Fix the code inside the editor so it connects to Wi-Fi, connects to the MQTT broker, and publishes JSON payloads to `sensors/bay1/temp` — then press Compile & Run.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'esp-m9q4', typeId: 'esp32_devkit', label: 'ESP32 Node', position: [0, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [],
      requiresCode: true,
      codeLanguage: 'esp32_cpp',
      defaultCode: `#include <WiFi.h>
#include <PubSubClient.h>

const char* TOPIC = "sensors/bay1/temp";
WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);
  // BUG 1: Missing WiFi.begin("Lab-IoT", "sim-pass");
  client.setServer("broker.local", 1883);
  // BUG 2: Missing client.connect("esp32-node-01");
}

void loop() {
  // BUG 3: Publish telemetry JSON using client.publish(TOPIC, "...")
  Serial.println("idle - not publishing");
  delay(1000);
}`,
      codeEvalRules: {
        requireCompiled: true,
        requireWifiConnected: true,
        requireMqttEvent: true,
        requiredSerialSubstrings: ['temp'],
        description: 'Connect Wi-Fi, connect MQTT client, and publish a JSON payload referencing temp.',
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Establish Connectivity in setup()',
          clue: 'Uncomment or add WiFi.begin("Lab-IoT", "sim-pass"); and client.connect("esp32-node-01"); inside setup().',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Publish Inside loop()',
          clue: 'Use client.publish(TOPIC, "{\\"temp\\":24.6}"); inside loop() and log the status with Serial.println.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Calling WiFi.begin(...) and client.connect(...) brings up transport and MQTT sessions cleanly, while client.publish(TOPIC, payload) streams live telemetry frames for cloud ingestion.',
      recommendation: 'Review Lesson 02 — REST & MQTT Cloud Integration.',
      skillsTested: ['ESP32 Firmware Debugging', 'MQTT'],
    },
    {
      id: 'm9-q5',
      number: 'Q5',
      title: 'Assemble a Cloud Monitoring Pipeline in 3D',
      kind: 'build_verify',
      prompt:
        'Open the Component Inventory drawer and assemble a complete cloud monitoring stack alongside the locked ESP32 DevKit: place a REST API Server, a Time-Series DB Node, AND a Dashboard Display.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'esp-m9q5', typeId: 'esp32_devkit', label: 'ESP32 Node', position: [-3.2, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [
        'esp32_devkit',
        'rest_api_server',
        'timeseries_db_node',
        'dashboard_display',
        'telemetry_streamer',
        'alert_notifier',
        'iot_gateway',
        'wifi_router',
      ],
      requiredComponents: [
        { id: 'm9-api', label: 'REST API Server placed', acceptedTypes: ['rest_api_server'], minCount: 1 },
        { id: 'm9-db', label: 'Time-Series DB Node placed', acceptedTypes: ['timeseries_db_node'], minCount: 1 },
        { id: 'm9-dash', label: 'Dashboard Display placed', acceptedTypes: ['dashboard_display'], minCount: 1 },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Use the Inventory Drawer',
          clue: 'Click "Component Inventory" in the top-left of the 3D workspace to browse and place cloud nodes.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Three Core Stages',
          clue: 'Verify you have placed one REST API Server, one Time-Series DB Node, and one Dashboard Display.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Edge telemetry enters via the REST API Server, persists in the indexed Time-Series DB Node, and renders live trends inside the Dashboard Display.',
      recommendation: 'Review Module 09 Architecture.',
      skillsTested: ['Cloud System Assembly', 'Component Selection'],
    },
  ],
};

export const ASSESSMENT_M10: ModuleAssessment = {
  assessmentId: 'm10-assessment',
  moduleId: 'module-10',
  title: 'Module 10 Assessment — Smart Home Automation',
  description:
    'Configure daylight-gated automation rules, inspect RFID hardware in 3D, diagnose unresponsive smart lighting, wire 230 V AC energy metering, and match home devices.',
  passScorePercent: 60,
  maxAttempts: 2,
  xpReward: 0,
  questions: [
    {
      id: 'm10-q1',
      number: 'Q1',
      title: 'Configure Motion + Daylight Automation Rules',
      kind: 'param_config',
      prompt:
        'Tune the smart hallway lighting controller so lamps stay OFF during bright noon daylight (420 lux), turn ON reliably at dusk (90 lux), hold ON long enough for someone walking through, and avoid flickering near the cutoff.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      paramPreviewMode: 'lighting_lux',
      paramControls: [
        {
          id: 'lux_threshold',
          label: 'Ambient Daylight Cutoff (lux)',
          kind: 'slider',
          unit: 'lux',
          min: 20,
          max: 500,
          step: 10,
          defaultValue: 460,
          targetMin: 95,
          targetMax: 180,
          requirementLabel: 'Between 95 and 180 lux (ON at dusk, OFF in daylight)',
        },
        {
          id: 'hysteresis_lux',
          label: 'Hysteresis Deadband',
          kind: 'slider',
          unit: 'lux',
          min: 0,
          max: 60,
          step: 5,
          defaultValue: 0,
          targetMin: 15,
          targetMax: 45,
          requirementLabel: 'Between 15 and 45 lux to prevent rapid switching',
        },
        {
          id: 'hold_seconds',
          label: 'PIR Motion Hold-Off Timer',
          kind: 'slider',
          unit: 's',
          min: 5,
          max: 240,
          step: 5,
          defaultValue: 5,
          targetMin: 30,
          targetMax: 180,
          requirementLabel: 'Between 30 and 180 seconds',
        },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Compare Noon vs Dusk',
          clue: 'Your cutoff should sit above dusk (90 lux) and comfortably below bright indoor daylight (~420 lux).',
          diagnosticAction: 'show_reading',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Prevent Relay Chatter',
          clue: 'Add a 15–45 lux deadband and set hold-off to at least 30 seconds so occupants are not left in the dark.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'A 95–180 lux threshold, 15–45 lux hysteresis band, and 30–180 s PIR hold-off timer eliminate daylight energy waste and prevent distracting relay flapping.',
      recommendation: 'Review Lesson 03 — Motion-Based Automation.',
      skillsTested: ['Automation Configuration', 'Hysteresis Design'],
    },
    {
      id: 'm10-q2',
      number: 'Q2',
      title: 'Identify the RFID Reader Antenna Coil',
      kind: 'identify_3d',
      prompt:
        'Rotate and zoom the 3D RC522 RFID reader module, then click directly on the 13.56 MHz inductive PCB antenna coil that couples energy into access keycards.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      identify3D: {
        modelId: 'rfid_reader_rc522',
        modelTitle: 'MFRC522 13.56 MHz RFID Reader',
        targetPartId: 'rfid_antenna',
        targetPartLabel: '13.56 MHz PCB Loop Antenna',
        availableParts: [
          { id: 'rfid_antenna', label: '13.56 MHz PCB Loop Antenna', region: 'Left coil region' },
          { id: 'mfrc522_ic', label: 'MFRC522 Transceiver IC', region: 'Right-center IC' },
          { id: 'crystal_osc', label: '27.12 MHz Crystal Oscillator', region: 'Upper-right metal can' },
          { id: 'spi_header', label: '8-Pin SPI Header', region: 'Right board edge' },
          { id: 'power_led', label: 'Power Indicator LED', region: 'Lower-right edge' },
        ],
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Inductive Coupling Shape',
          clue: 'RFID cards are powered passively via magnetic induction from large concentric copper loops.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'The concentric copper traces on the left half of the RC522 form a tuned 13.56 MHz loop antenna that powers passive MIFARE keycards and reads back modulated UID responses.',
      recommendation: 'Review Lesson 04 — Access Control.',
      skillsTested: ['3D Hardware Identification', 'RFID Hardware'],
    },
    {
      id: 'm10-q3',
      number: 'Q3',
      title: 'Troubleshoot Unresponsive Smart Entry Lighting',
      kind: 'troubleshoot_3d',
      prompt:
        'A smart entryway lamp refuses to turn ON when someone walks past the sensor. Inspect the 3D workbench, click the faulty sensor/component, repair the broken jumper wire, choose the correct root-cause fix, and click Run to verify.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'esp-m10q3', typeId: 'esp32_devkit', label: 'ESP32 Hub', position: [-2.4, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'pir-m10q3', typeId: 'pir_sensor', label: 'Entry PIR Sensor', position: [0.2, 0, -0.6], rotationY: 0, locked: true },
          { instanceId: 'bulb-m10q3', typeId: 'smart_bulb', label: 'Entry Smart Bulb', position: [2.6, 0, 0.2], rotationY: 0, locked: true },
        ],
        wires: [
          {
            id: 'w-m10-broken',
            fromInstanceId: 'pir-m10q3',
            fromTerminalId: 'out',
            toInstanceId: 'esp-m10q3',
            toTerminalId: 'D13',
            color: '#C7A42E',
            wireType: 'wire_mm',
            broken: true,
          },
        ],
      },
      availableInventory: [],
      troubleshootConfig: {
        faultComponentId: 'pir-m10q3',
        requireWireRepair: true,
        faultLabel: 'Entry PIR Sensor signal line',
      },
      selectableOptions: [
        { id: 'a', label: 'Restore the open PIR OUT → Hub signal jumper so motion triggers reach the controller' },
        { id: 'b', label: 'Replace the AC bulb with a 1.5 V coin cell' },
        { id: 'c', label: 'Disable all automation rules permanently' },
      ],
      correctOptionId: 'a',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Trace the Signal First',
          clue: 'Check continuity between the Entry PIR Sensor output pin and the ESP32 Hub input.',
          diagnosticAction: 'scan_nodes',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'An open break on the PIR OUT jumper prevented motion events from reaching the ESP32 Hub. Repairing the conductor restores deterministic lighting triggers.',
      recommendation: 'Review Lesson 03 — Motion-Based Automation.',
      skillsTested: ['Fault Diagnosis', 'Hardware Troubleshooting'],
    },
    {
      id: 'm10-q4',
      number: 'Q4',
      title: 'Wire PZEM Energy Meter → Smart Plug → Bulb',
      kind: 'wire_circuit',
      prompt:
        'Complete the 230 V AC metered lighting path using standard Brown (Live) and Blue (Neutral) wires: connect PZEM L OUT / N OUT to Smart Plug L IN / N IN, then Smart Plug LOAD L / LOAD N to the Smart Bulb. Press Run to confirm ~9 W draw.',
      scenario: {
        components: [
          { instanceId: 'pzem-m10q4', typeId: 'energy_meter_pzem', label: 'PZEM-004T Meter', position: [-2.8, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'plug-m10q4', typeId: 'smart_plug', label: 'Smart Plug', position: [0, 0, 0], rotationY: 0, locked: true },
          { instanceId: 'bulb-m10q4', typeId: 'smart_bulb', label: 'Smart Bulb (9W)', position: [2.8, 0, 0], rotationY: 0, locked: true },
        ],
        wires: [],
      },
      availableInventory: [],
      requiredWireLinks: [
        { id: 'l1', label: 'Live: PZEM L OUT → Plug L IN (Brown)', fromTypeId: 'energy_meter_pzem', fromTerminalId: 'l_out', toTypeId: 'smart_plug', toTerminalId: 'l_in' },
        { id: 'l2', label: 'Neutral: PZEM N OUT → Plug N IN (Blue)', fromTypeId: 'energy_meter_pzem', fromTerminalId: 'n_out', toTypeId: 'smart_plug', toTerminalId: 'n_in' },
        { id: 'l3', label: 'Live: Plug LOAD L → Bulb L (Brown)', fromTypeId: 'smart_plug', fromTerminalId: 'load_l', toTypeId: 'smart_bulb', toTerminalId: 'l_in' },
        { id: 'l4', label: 'Neutral: Plug LOAD N → Bulb N (Blue)', fromTypeId: 'smart_plug', fromTerminalId: 'load_n', toTypeId: 'smart_bulb', toTerminalId: 'gnd' },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Use Meter OUTPUT Side',
          clue: 'Always feed downstream loads from L OUT / N OUT — never from the mains input terminals or across L→N.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Follow Color Standards',
          clue: 'Select Brown for Live links and Blue for Neutral links using the Wire tool toolbar.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Routing AC power sequentially through the PZEM-004T current shunt and inline Smart Plug relay lets the system accurately meter 230 V, ~0.039 A, and 9.0 W for the Smart Bulb.',
      recommendation: 'Review Lesson 05 — Energy Monitoring.',
      skillsTested: ['AC Wiring Safety', 'Energy Metering'],
    },
    {
      id: 'm10-q5',
      number: 'Q5',
      title: 'Match Smart Home Hardware to Its Function',
      kind: 'match_components',
      prompt:
        'Inspect each 3D Smart Home component card and pair it with its correct engineering responsibility inside an automated residence.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      matchConfig: {
        items: [
          { id: 'pzem', label: 'PZEM-004T Energy Meter', typeId: 'energy_meter_pzem', detail: 'DIN-rail AC meter' },
          { id: 'plug', label: 'Smart Relay Plug', typeId: 'smart_plug', detail: 'Inline switched outlet' },
          { id: 'pir', label: 'PIR Motion Sensor', typeId: 'pir_sensor', detail: 'Passive infrared detector' },
          { id: 'lock', label: 'Smart Door Lock', typeId: 'smart_door_lock', detail: 'RFID/PIN deadbolt' },
          { id: 'hub', label: 'Smart Home Hub', typeId: 'smart_home_hub', detail: 'Local coordinator' },
        ],
        functions: [
          { id: 'f_meter', label: 'Measures real-time RMS voltage, current, power (W), and kWh' },
          { id: 'f_relay', label: 'Remotely switches an AC appliance load ON or OFF via internal relay' },
          { id: 'f_pir', label: 'Detects room occupancy via moving infrared heat signatures' },
          { id: 'f_lock', label: 'Enforces authenticated physical entry with PIN/RFID audit logging' },
          { id: 'f_hub', label: 'Executes local IF/THEN automation rules and bridges device protocols' },
        ],
        correctMap: {
          pzem: 'f_meter',
          plug: 'f_relay',
          pir: 'f_pir',
          lock: 'f_lock',
          hub: 'f_hub',
        },
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Separate Sensing, Actuating & Metering',
          clue: 'Match passive sensors to detection, relay/bolt devices to physical action, and the DIN-rail meter to V/I/W telemetry.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'A reliable smart home coordinates sensors (PIR), local rule execution (Hub), actuators (Smart Plug/Door Lock), and electrical instrumentation (PZEM Meter).',
      recommendation: 'Review Module 10 Hardware Overview.',
      skillsTested: ['Smart Home Hardware'],
    },
  ],
};

export const ASSESSMENT_M11: ModuleAssessment = {
  assessmentId: 'm11-assessment',
  moduleId: 'module-11',
  title: 'Module 11 Assessment — Industrial IoT (IIoT)',
  description:
    'Analyze fail-safe PLC ladder schematics, locate industrial I/O hardware in 3D, interpret ISO 10816 vibration trends, order scan cycles, and build a factory cell.',
  passScorePercent: 60,
  maxAttempts: 2,
  xpReward: 0,
  questions: [
    {
      id: 'm11-q1',
      number: 'Q1',
      title: 'Read the Fail-Safe PLC Motor Ladder Schematic',
      kind: 'circuit_reading',
      prompt:
        'Examine the PLC motor control ladder rung. Assume the motor is running latched through `Q0.0 SEAL-IN`. What happens immediately if a forklift severs the wire to `I0.2 E-STOP (NC)`?',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      schematicReading: {
        schematicId: 'plc_seal_in',
        title: 'Fail-Safe Motor Start/Stop Seal-In Rung (24 V DC)',
        caption: 'Series NC safety interlocks (I0.2 E-Stop, I0.1 Stop) upstream of momentary Start (I0.0) and parallel holding contact (Q0.0).',
      },
      selectableOptions: [
        {
          id: 'a',
          label: 'The circuit opens immediately, de-energizing Q0.0 and releasing the seal-in latch safely',
          detail: 'Fail-safe NC wiring drops coil current on either press or conductor break.',
        },
        {
          id: 'b',
          label: 'The motor stays latched ON indefinitely because Q0.0 bypasses the E-Stop',
          detail: 'Q0.0 is downstream of I0.2, not parallel to it.',
        },
        {
          id: 'c',
          label: 'The motor reverses direction at double speed',
        },
        {
          id: 'd',
          label: 'Nothing happens until Start (I0.0) is pressed again',
        },
      ],
      correctOptionId: 'a',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Trace Current Flow Left to Right',
          clue: 'Check whether the parallel Q0.0 seal-in branch sits around I0.0 Start only, or around I0.2 E-Stop as well.',
          diagnosticAction: 'scan_nodes',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Because the Normally Closed E-Stop (`I0.2`) sits in series ahead of both `I0.0` and the `Q0.0` seal-in branch, a broken wire or pressed button drops continuity immediately and stops the motor safely.',
      recommendation: 'Review Lesson 03 — PLC Fundamentals.',
      skillsTested: ['Ladder Logic Reading', 'Safety Interlocks'],
    },
    {
      id: 'm11-q2',
      number: 'Q2',
      title: 'Locate the PLC 24V Digital Input Module',
      kind: 'identify_3d',
      prompt:
        'Rotate and zoom the 3D Industrial PLC enclosure, then click directly on the blue 24 V DC Digital Input Terminal Module (`I0.0–I0.7`) where field sensors and pushbuttons connect.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      identify3D: {
        modelId: 'plc_controller',
        modelTitle: 'DIN-Rail Industrial PLC Rack',
        targetPartId: 'plc_digital_inputs',
        targetPartLabel: '24V Digital Input Module (I0.0–I0.7)',
        availableParts: [
          { id: 'plc_digital_inputs', label: '24V Digital Input Module (I0.0–I0.7)', region: 'Upper-left blue terminal bank' },
          { id: 'plc_relay_outputs', label: 'Relay Output Module (Q0.0–Q0.5)', region: 'Lower green terminal strip' },
          { id: 'plc_analog_io', label: 'Analog Input Strip (AI0–AI1 4–20mA)', region: 'Upper-right amber bank' },
          { id: 'plc_cpu', label: 'PLC CPU Processor & Status Display', region: 'Center front panel' },
          { id: 'ethernet_port', label: 'PROFINET / Modbus TCP RJ45 Port', region: 'Right front face' },
          { id: 'emergency_stop', label: 'NC Emergency Stop Pushbutton', region: 'Top-right yellow collar' },
        ],
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Separate Inputs from Outputs',
          clue: 'Discrete field inputs sit along the upper screw bank; actuator relay outputs sit along the lower strip.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'The upper-left blue screw terminal bank (`I0.0–I0.7`) samples 24 V DC discrete signals from proximity sensors, Start/Stop buttons, and safety interlocks at the start of every PLC scan cycle.',
      recommendation: 'Review Lesson 03 — PLC Fundamentals.',
      skillsTested: ['3D Hardware Identification', 'PLC Wiring'],
    },
    {
      id: 'm11-q3',
      number: 'Q3',
      title: 'Diagnose ISO 10816 Vibration Anomaly',
      kind: 'data_interpret',
      prompt:
        'Inspect the 3-phase induction motor condition chart. RMS vibration climbs sharply past 7.1 mm/s while stator temperature stays moderate near 51°C. What fault and action are indicated?',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      telemetryChart: {
        chartType: 'vibration_rms',
        title: 'Motor-M1 Vibration (mm/s RMS) vs Stator Temp (°C)',
        xLabel: 'Operating Shift (hours)',
        yLabel: 'Vibration (mm/s RMS)',
        threshold: 7.1,
        thresholdLabel: 'ISO 10816 CRITICAL 7.1 mm/s',
        highlightWindow: { xStart: 14, xEnd: 20, label: 'ZONE D CRITICAL' },
        series: [
          {
            label: 'RMS Vibration (mm/s)',
            color: '#B42318',
            points: [
              { x: 0, y: 1.9 }, { x: 4, y: 2.1 }, { x: 8, y: 2.8 }, { x: 10, y: 3.9 },
              { x: 12, y: 5.4 }, { x: 14, y: 7.3 }, { x: 17, y: 8.1 }, { x: 20, y: 8.4 },
            ],
          },
          {
            label: 'Temp (°C ÷ 10)',
            color: '#0284C7',
            points: [
              { x: 0, y: 4.8 }, { x: 4, y: 4.9 }, { x: 8, y: 4.9 }, { x: 10, y: 5.0 },
              { x: 12, y: 5.0 }, { x: 14, y: 5.1 }, { x: 17, y: 5.1 }, { x: 20, y: 5.2 },
            ],
          },
        ],
      },
      selectableOptions: [
        {
          id: 'a',
          label: 'Severe mechanical fault (bearing wear / shaft misalignment) — schedule immediate inspection',
          detail: 'Exceeds ISO 10816 Zone D (>7.1 mm/s) even before thermal runaway begins.',
        },
        {
          id: 'b',
          label: 'Normal healthy operation because temperature is still under 60°C',
        },
        {
          id: 'c',
          label: 'PLC scan timer rollover error',
        },
        {
          id: 'd',
          label: 'Drop in dry-room barometric air pressure',
        },
      ],
      correctOptionId: 'a',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Early Mechanical Signature',
          clue: 'Vibration spikes often appear hours or days before winding temperature climbs dramatically.',
          diagnosticAction: 'show_reading',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'RMS vibration climbing from 1.9 to 8.4 mm/s into ISO 10816 Zone D signals bearing fatigue, rotor imbalance, or shaft misalignment—allowing predictive maintenance before catastrophic failure.',
      recommendation: 'Review Lesson 05 — Predictive Maintenance.',
      skillsTested: ['Vibration Diagnostics', 'Predictive Maintenance'],
    },
    {
      id: 'm11-q4',
      number: 'Q4',
      title: 'Order the Deterministic PLC Scan Cycle',
      kind: 'sequence_build',
      prompt:
        'Arrange the five stages of a deterministic industrial PLC execution & IIoT telemetry cycle in exact order.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      orderingDirection: 'vertical',
      orderingItems: [
        { id: 'scada', label: 'Publish SCADA Telemetry', subtitle: 'Report health, counts & faults over Modbus/OPC UA', badge: 'IIoT' },
        { id: 'outputs', label: 'Update Physical Outputs', subtitle: 'Energize or drop relay/contactor coils (Q0.x)', badge: 'OUT' },
        { id: 'inputs', label: 'Read Physical Inputs', subtitle: 'Snapshot sensors & buttons into input image table', badge: 'IN' },
        { id: 'logic', label: 'Execute Ladder Logic Program', subtitle: 'Evaluate rungs sequentially against input snapshot', badge: 'CPU' },
        { id: 'safety', label: 'Verify NC E-Stop Safety Interlock', subtitle: 'Ensure safety loop integrity before energizing loads', badge: 'SAFE' },
      ],
      correctOrder: ['inputs', 'safety', 'logic', 'outputs', 'scada'],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Snapshot First, Actuate After',
          clue: 'A PLC always samples field inputs first, verifies safety interlocks, runs logic, updates coils, and only then reports telemetry.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Deterministic scan order guarantees predictable real-time safety: Read Inputs → Verify Safety Interlock → Execute Logic → Update Outputs → Publish Telemetry.',
      recommendation: 'Review Lesson 03 — PLC Fundamentals.',
      skillsTested: ['PLC Architecture', 'Determinism'],
    },
    {
      id: 'm11-q5',
      number: 'Q5',
      title: 'Build a Smart Factory Production Cell',
      kind: 'build_verify',
      prompt:
        'Open the Component Inventory drawer and assemble an IIoT manufacturing cell alongside the locked PLC Controller: place a 3-Phase Motor, Conveyor Belt Unit, Vibration Sensor, AND SCADA HMI Panel.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'plc-m11q5', typeId: 'plc_controller', label: 'PLC CPU', position: [-3.2, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [
        'plc_controller',
        'industrial_motor_3ph',
        'conveyor_belt_unit',
        'vibration_sensor',
        'scada_hmi_panel',
        'proximity_inductive',
        'iot_gateway',
      ],
      requiredComponents: [
        { id: 'm11-m', label: '3-Phase Industrial Motor placed', acceptedTypes: ['industrial_motor_3ph'], minCount: 1 },
        { id: 'm11-c', label: 'Conveyor Belt Unit placed', acceptedTypes: ['conveyor_belt_unit'], minCount: 1 },
        { id: 'm11-v', label: 'Vibration Sensor placed', acceptedTypes: ['vibration_sensor'], minCount: 1 },
        { id: 'm11-h', label: 'SCADA HMI Panel placed', acceptedTypes: ['scada_hmi_panel'], minCount: 1 },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Open Inventory Drawer',
          clue: 'Click "Component Inventory" inside the 3D workspace to add all four factory subsystems.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'A complete smart factory cell couples PLC control to driven actuators (3-Phase Motor + Conveyor), condition monitoring (Vibration Sensor), and operator visibility (SCADA HMI).',
      recommendation: 'Review Module 11 Architecture.',
      skillsTested: ['IIoT Cell Integration'],
    },
  ],
};

export const ASSESSMENT_M12: ModuleAssessment = {
  assessmentId: 'm12-assessment',
  moduleId: 'module-12',
  title: 'Module 12 Assessment — IoT Cybersecurity',
  description:
    'Evaluate incident response reasoning, hardware root-of-trust identification, zero-trust policy hardening, secure A/B OTA sequencing, and perimeter assembly.',
  passScorePercent: 60,
  maxAttempts: 2,
  xpReward: 0,
  questions: [
    {
      id: 'm12-q1',
      number: 'Q1',
      title: 'Incident Response: Shared Hardcoded Fleet API Key',
      kind: 'scenario_decision',
      prompt:
        'Field alert: 5,000 deployed industrial sensors share one hardcoded API key compiled into firmware. One sensor unit was just stolen from an outdoor substation. Choose the BEST engineering response AND the correct technical justification.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      selectableOptions: [
        { id: 'a', label: 'Rotate the leaked key immediately and migrate devices to unique per-device X.509 certificates' },
        { id: 'b', label: 'Change only the Wi-Fi LED blink pattern to hide the unit' },
        { id: 'c', label: 'Ignore the theft since 4,999 sensors are still online' },
        { id: 'd', label: 'Switch all MQTT traffic to plaintext port 1883 for faster debugging' },
      ],
      correctOptionId: 'a',
      reasoningPrompt: 'Why is this remediation critical?',
      reasoningOptions: [
        { id: 'r1', label: 'Per-device identity shrinks blast radius and enables surgical revocation without bricking healthy nodes' },
        { id: 'r2', label: 'Unique certificates double the sensor sampling frequency automatically' },
        { id: 'r3', label: 'Shared keys cannot be transmitted over TCP/IP sockets' },
      ],
      correctReasoningId: 'r1',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Blast Radius',
          clue: 'Ask what an attacker can impersonate once they dump a shared secret from a single stolen board.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Hardcoded shared keys create fleet-wide compromise from a single stolen device. Rotating the key and migrating to unique X.509 certificates enables immediate per-device revocation.',
      recommendation: 'Review Lesson 01 — Device Authentication.',
      skillsTested: ['Incident Response', 'Identity Architecture'],
    },
    {
      id: 'm12-q2',
      number: 'Q2',
      title: 'Locate the Hardware Secure Element Chip',
      kind: 'identify_3d',
      prompt:
        'Inspect the cutaway 3D Secure IoT Gateway PCB. Rotate and zoom to click directly on the dedicated cryptographic Secure Element IC (`ATECC608`) that stores private keys inside tamper-resistant hardware.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      identify3D: {
        modelId: 'secure_gateway',
        modelTitle: 'Industrial Secure Edge Gateway PCB',
        targetPartId: 'secure_element',
        targetPartLabel: 'ATECC608 Hardware Secure Element',
        availableParts: [
          { id: 'secure_element', label: 'ATECC608 Hardware Secure Element', region: 'Right gold-trimmed chip' },
          { id: 'arm_soc', label: 'Main ARM Application SoC & Heatsink', region: 'Center-left large IC' },
          { id: 'jtag_header', label: 'JTAG Hardware Debug Header', region: 'Upper-right red header' },
          { id: 'rf_antennas', label: 'Dual Wi-Fi / LTE SMA Antennas', region: 'Rear vertical stalks' },
          { id: 'eth_jack', label: 'Isolated RJ45 Ethernet Port', region: 'Left front edge' },
          { id: 'sd_slot', label: 'microSD Storage Slot', region: 'Front edge' },
        ],
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Not the Main CPU',
          clue: 'The large silver finned heatsink cools the main ARM SoC — look beside it for a dedicated gold-trimmed cryptographic chip.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'The ATECC608 Hardware Secure Element isolates private signing keys outside normal application flash so attackers dumping firmware or sniffing JTAG cannot extract device identities.',
      recommendation: 'Review Lesson 01 — Device Authentication & Lesson 03 — Firmware Security.',
      skillsTested: ['Hardware Security', '3D Object Detection'],
    },
    {
      id: 'm12-q3',
      number: 'Q3',
      title: 'Harden Edge Device Zero-Trust Policy',
      kind: 'param_config',
      prompt:
        'Configure all five defensive security controls below to achieve a 100% hardened Zero-Trust deployment posture before commissioning the edge fleet.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      paramPreviewMode: 'security_posture',
      paramControls: [
        {
          id: 'tls_mode',
          label: 'Transport Encryption Protocol',
          kind: 'select',
          defaultValue: 'plaintext',
          options: [
            { value: 'plaintext', label: 'Plaintext MQTT (1883)' },
            { value: 'tls10', label: 'Legacy TLS 1.0 (deprecated)' },
            { value: 'tls13', label: 'Enforced TLS 1.3 (mTLS)' },
          ],
          expectedValue: 'tls13',
          requirementLabel: 'Require modern TLS 1.3 with mutual authentication',
        },
        {
          id: 'identity_mode',
          label: 'Device Identity Strategy',
          kind: 'select',
          defaultValue: 'shared_key',
          options: [
            { value: 'shared_key', label: 'Shared Hardcoded Fleet Key' },
            { value: 'x509_unique', label: 'Unique Per-Device X.509 Certificates' },
          ],
          expectedValue: 'x509_unique',
          requirementLabel: 'Individual revocable identity per device',
        },
        {
          id: 'rbac_scope',
          label: 'Field Sensor RBAC Permission Scope',
          kind: 'select',
          defaultValue: 'admin',
          options: [
            { value: 'admin', label: 'Full Fleet Admin + OTA Push' },
            { value: 'own_topic', label: 'Publish Own Telemetry Topic Only' },
          ],
          expectedValue: 'own_topic',
          requirementLabel: 'Principle of least privilege',
        },
        {
          id: 'ota_verify',
          label: 'Enforce ECDSA Signature Verification on OTA',
          kind: 'toggle',
          defaultValue: false,
          expectedValue: true,
          requirementLabel: 'Must reject unsigned or tampered images',
        },
        {
          id: 'lockout_tries',
          label: 'Failed Auth Lockout Threshold',
          kind: 'slider',
          unit: 'tries',
          min: 1,
          max: 25,
          step: 1,
          defaultValue: 20,
          targetMin: 3,
          targetMax: 5,
          requirementLabel: 'Lock out between 3 and 5 failed attempts',
        },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Zero-Trust Principles',
          clue: 'Combine encrypted transport (TLS 1.3), unique identities, least-privilege scopes, signed firmware, and tight brute-force limits.',
          diagnosticAction: 'show_reading',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Reaching 100% hardened posture enforces mutual TLS 1.3, unique X.509 certs, least-privilege RBAC, cryptographic OTA verification, and 3–5 attempt lockout throttling.',
      recommendation: 'Review Lesson 02 & Lesson 04 — Cybersecurity Hardening.',
      skillsTested: ['Zero-Trust Configuration', 'RBAC', 'TLS'],
    },
    {
      id: 'm12-q4',
      number: 'Q4',
      title: 'Sequence a Secure Dual-Bank (A/B) OTA Update',
      kind: 'sequence_build',
      prompt:
        'Drag the five OTA stages into exact fail-closed order so tampered or crashing firmware can never brick remote field hardware.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      orderingDirection: 'vertical',
      orderingItems: [
        { id: 'commit', label: 'Commit New Slot or Auto-Rollback to A', subtitle: 'Mark B valid only after watchdog health checks pass', badge: 'COMMIT' },
        { id: 'write', label: 'Flash Verified Image to Inactive Slot B', subtitle: 'Keep active known-good Slot A untouched', badge: 'BANK B' },
        { id: 'download', label: 'Download Firmware Package over TLS 1.3', subtitle: 'Fetch binary + signed manifest from trusted host', badge: 'TLS' },
        { id: 'boot', label: 'Reboot into Slot B & Run Health Check', subtitle: 'Verify Wi-Fi/MQTT/watchdog self-test', badge: 'BOOT' },
        { id: 'verify', label: 'Verify CA Signature & SHA-256 Digest', subtitle: 'Fail closed immediately if hash or signature mismatches', badge: 'CRYPTO' },
      ],
      correctOrder: ['download', 'verify', 'write', 'boot', 'commit'],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Never Write Unverified Code',
          clue: 'Cryptographic signature verification must ALWAYS happen before flashing to inactive partition B.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Secure A/B OTA downloads over TLS, verifies signature and digest before flashing, installs to inactive Slot B, executes health checks on boot, and rolls back automatically if checks fail.',
      recommendation: 'Review Lesson 05 — Secure OTA Update Simulation.',
      skillsTested: ['OTA Security', 'Fail-Closed Boot'],
    },
    {
      id: 'm12-q5',
      number: 'Q5',
      title: 'Build a Defense-in-Depth Security Perimeter',
      kind: 'build_verify',
      prompt:
        'Open the Component Inventory drawer and assemble a hardened IoT perimeter alongside the locked Edge Node: place a TLS Firewall Gateway, a Certificate Authority Node, AND a SIEM Monitor Node.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'esp-m12q5', typeId: 'esp32_devkit', label: 'Edge Node', position: [-3.2, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [
        'esp32_devkit',
        'tls_firewall_gw',
        'cert_authority_node',
        'siem_monitor_node',
        'secure_element_atecc',
        'ota_update_server',
        'hsm_key_vault',
      ],
      requiredComponents: [
        { id: 'm12-fw', label: 'TLS Firewall Gateway placed', acceptedTypes: ['tls_firewall_gw'], minCount: 1 },
        { id: 'm12-ca', label: 'Certificate Authority Node placed', acceptedTypes: ['cert_authority_node'], minCount: 1 },
        { id: 'm12-siem', label: 'SIEM Monitor Node placed', acceptedTypes: ['siem_monitor_node'], minCount: 1 },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Three Defense Layers',
          clue: 'Open "Component Inventory" to place identity issuance (CA), perimeter enforcement (TLS Firewall), and monitoring (SIEM).',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Defense-in-depth pairs cryptographic identity issuance (CA), encrypted perimeter filtering (TLS Firewall), and real-time threat monitoring (SIEM).',
      recommendation: 'Review Module 12 Security Architecture.',
      skillsTested: ['Security Perimeter Architecture'],
    },
  ],
};

export const ASSESSMENT_M13: ModuleAssessment = {
  assessmentId: 'm13-assessment',
  moduleId: 'module-13',
  title: 'Module 13 Assessment — Autonomous Robotics',
  description:
    'Read differential-drive schematics, locate LiDAR hardware in 3D, tune live PID response curves, debug MicroPython obstacle braking firmware, and assemble an AMR cell.',
  passScorePercent: 60,
  maxAttempts: 2,
  xpReward: 0,
  questions: [
    {
      id: 'm13-q1',
      number: 'Q1',
      title: 'Read the Differential-Drive & Sensor Schematic',
      kind: 'circuit_reading',
      prompt:
        'Inspect the AMR schematic showing PWM outputs `PWM_L = 200` and `PWM_R = 90` driving the L298N motor driver with both motors commanded forward. Which direction does the robot pivot?',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      schematicReading: {
        schematicId: 'amr_diff_drive',
        title: 'ESP32 Autonomous Robot Drive & Rangefinder Schematic',
        caption: 'Left wheel commanded at PWM 200 (GPIO25 → ENA) and Right wheel commanded at PWM 90 (GPIO26 → ENB).',
      },
      selectableOptions: [
        {
          id: 'a',
          label: 'Steers RIGHT (clockwise yaw) because the left wheel rotates faster than the right',
        },
        {
          id: 'b',
          label: 'Steers LEFT (counter-clockwise yaw)',
        },
        {
          id: 'c',
          label: 'Drives strictly straight ahead with zero rotation',
        },
        {
          id: 'd',
          label: 'Stops immediately because GND is shared across modules',
        },
      ],
      correctOptionId: 'a',
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Differential Drive Kinematics',
          clue: 'Imagine pushing a grocery cart harder on the left handle than on the right handle.',
          diagnosticAction: 'scan_nodes',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'Driving the left wheel faster (`200`) than the right (`90`) produces clockwise yaw, turning the robot RIGHT onto its target path.',
      recommendation: 'Review Lesson 01 — Line-Following Robots.',
      skillsTested: ['Schematic Reading', 'Differential Kinematics'],
    },
    {
      id: 'm13-q2',
      number: 'Q2',
      title: 'Locate the 2D LiDAR Scanning Unit on the AMR',
      kind: 'identify_3d',
      prompt:
        'Rotate and zoom the 3D Autonomous Mobile Robot model, then click directly on the elevated spinning 360° 2D LiDAR scanning turret used for mapping and obstacle avoidance.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      identify3D: {
        modelId: 'autonomous_robot',
        modelTitle: 'Autonomous Mobile Robot (AMR)',
        targetPartId: 'lidar_scanner',
        targetPartLabel: '2D 360° LiDAR Scanning Unit',
        availableParts: [
          { id: 'lidar_scanner', label: '2D 360° LiDAR Scanning Unit', region: 'Elevated top turret' },
          { id: 'ultrasonic_sensor', label: 'Ultrasonic Distance Sensor (HC-SR04)', region: 'Front bumper' },
          { id: 'wheel_encoder', label: 'Optical Wheel Encoder Disc', region: 'Inner wheel axle' },
          { id: 'drive_wheels', label: 'Differential Drive Wheels', region: 'Left/Right axles' },
          { id: 'battery_pack', label: 'LiFePO4 Traction Battery Pack', region: 'Rear top deck' },
          { id: 'chassis', label: 'AMR Anodized Chassis', region: 'Main robot body' },
        ],
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Clear 360° Field of View',
          clue: 'Unlike the forward-only ultrasonic bumper sensor, the rotating laser rangefinder mounts high above the top deck.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'The rotating 2D LiDAR turret provides an unobstructed 360° distance sweep for SLAM mapping, obstacle-hold safety, and dynamic A* replanning.',
      recommendation: 'Review Lesson 02 — Obstacle Detection & Lesson 03 — Path Planning.',
      skillsTested: ['3D Robotics Inspection', 'Perception Hardware'],
    },
    {
      id: 'm13-q3',
      number: 'Q3',
      title: 'Tune PID Controller to Eliminate Oscillation',
      kind: 'param_config',
      prompt:
        'The robot currently oscillates violently around the line (high `Kp`, zero `Kd`). Adjust the PID sliders while watching the live Step Response simulation until proportional gain, integral drift, and derivative damping all hit optimal ranges.',
      scenario: { components: [], wires: [] },
      availableInventory: [],
      paramPreviewMode: 'pid_step',
      paramControls: [
        {
          id: 'kp',
          label: 'Proportional Gain (Kp)',
          kind: 'slider',
          min: 0.2,
          max: 4.5,
          step: 0.1,
          defaultValue: 3.6,
          targetMin: 1.2,
          targetMax: 2.2,
          requirementLabel: 'Between 1.2 and 2.2 (responsive without overshoot)',
        },
        {
          id: 'ki',
          label: 'Integral Gain (Ki)',
          kind: 'slider',
          min: 0,
          max: 1.5,
          step: 0.05,
          defaultValue: 0.85,
          targetMin: 0,
          targetMax: 0.25,
          requirementLabel: 'Between 0.00 and 0.25 (avoid integral windup)',
        },
        {
          id: 'kd',
          label: 'Derivative Damping (Kd)',
          kind: 'slider',
          min: 0,
          max: 2.5,
          step: 0.1,
          defaultValue: 0,
          targetMin: 0.9,
          targetMax: 1.8,
          requirementLabel: 'Between 0.9 and 1.8 (dampen oscillation)',
        },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Tame Overshoot First',
          clue: 'Lower Kp below 2.2 and reduce Ki to avoid accumulated overshoot, watching the blue curve flatten onto the green setpoint.',
          diagnosticAction: 'show_reading',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Add Derivative Braking',
          clue: 'Increase Kd into the 0.9–1.8 range to resist rapid error velocity.',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Balanced Kp (1.2–2.2), restrained Ki (≤0.25), and active derivative damping Kd (0.9–1.8) settle smoothly onto the target line without ringing or oscillation.',
      recommendation: 'Review Lesson 05 — PID Control.',
      skillsTested: ['PID Tuning', 'Control Systems'],
    },
    {
      id: 'm13-q4',
      number: 'Q4',
      title: 'Debug MicroPython Obstacle Brake Firmware',
      kind: 'code_debug',
      prompt:
        'The MicroPython safety controller below uses an inverted distance check (`distance_cm > 25`) and leaves the brake pin LOW when an obstacle sits 18 cm ahead. Fix the logic so GPIO12 drives HIGH (`brake.value(1)`) and prints `"STOP"` when `distance_cm < 25`, then click Compile & Run.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'esp-m13q4', typeId: 'esp32_devkit', label: 'AMR Controller', position: [0, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [],
      requiresCode: true,
      codeLanguage: 'micropython',
      defaultCode: `from machine import Pin

brake = Pin(12, Pin.OUT)
distance_cm = 18

# BUG: Fix inverted comparison and turn brake ON (value 1) + print STOP
if distance_cm > 25:
    brake.value(0)
    print("CLEAR")
else:
    brake.value(0)
    print("CRUISE")`,
      codeEvalRules: {
        requireCompiled: true,
        requiredPinDigital: [{ pin: 12, value: 1 }],
        requiredSerialSubstrings: ['stop'],
        description: 'Assert brake GPIO12 HIGH (1) and log STOP when obstacle distance < 25 cm.',
      },
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Invert the Safety Condition',
          clue: 'Trigger braking when distance_cm < 25 (an obstacle is closer than the safe stopping margin).',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 3,
        },
        {
          level: 2,
          title: 'Assert Brake Pin & Log Event',
          clue: 'Inside the braking branch call brake.value(1) and print("STOP OBSTACLE_HOLD").',
          diagnosticAction: 'highlight_principle',
          penaltyPoints: 4,
        },
      ],
      explanation:
        'Comparing `distance_cm < 25` immediately engages the hardware brake (GPIO12 HIGH) and transitions the AMR log state to `STOP` before collision.',
      recommendation: 'Review Lesson 06 — Autonomous Movement.',
      skillsTested: ['MicroPython Debugging', 'Obstacle Safety FSM'],
    },
    {
      id: 'm13-q5',
      number: 'Q5',
      title: 'Assemble Autonomous Warehouse Robot Cell',
      kind: 'build_verify',
      prompt:
        'Open the Component Inventory drawer and assemble a complete autonomous delivery environment alongside the locked AMR Robot: place a 2D LiDAR Scanner, Delivery Station, Charging Dock, AND Obstacle Crate.',
      scenario: {
        mcuType: 'esp32_devkit',
        components: [{ instanceId: 'bot-m13q5', typeId: 'differential_robot_bot', label: 'AMR Robot', position: [-3.2, 0, 0], rotationY: 0, locked: true }],
        wires: [],
      },
      availableInventory: [
        'differential_robot_bot',
        'lidar_scanner_2d',
        'delivery_station',
        'charging_dock',
        'obstacle_crate',
        'warehouse_rack',
        'hc_sr04',
      ],
      requiredComponents: [
        { id: 'm13-lidar', label: '2D LiDAR Scanner placed', acceptedTypes: ['lidar_scanner_2d'], minCount: 1 },
        { id: 'm13-del', label: 'Delivery Station placed', acceptedTypes: ['delivery_station'], minCount: 1 },
        { id: 'm13-dock', label: 'Charging Dock placed', acceptedTypes: ['charging_dock'], minCount: 1 },
        { id: 'm13-obs', label: 'Obstacle Crate placed', acceptedTypes: ['obstacle_crate'], minCount: 1 },
      ],
      maxPoints: 20,
      hints: [
        {
          level: 1,
          title: 'Open Inventory Drawer',
          clue: 'Click "Component Inventory" in the top-left of the 3D scene to drag or place all four warehouse elements.',
          diagnosticAction: 'pulse_region',
          penaltyPoints: 3,
        },
      ],
      explanation:
        'An autonomous delivery testbed integrates mobile perception (2D LiDAR), drop-off targets (Delivery Station), power recovery (Charging Dock), and dynamic replanning obstacles (Obstacle Crate).',
      recommendation: 'Review Module 13 Robotics Architecture.',
      skillsTested: ['AMR System Design'],
    },
  ],
};
