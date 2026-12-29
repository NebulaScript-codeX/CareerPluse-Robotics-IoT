import { CapstoneId, CapstoneProjectState, StudioState } from '../types/studio';

const now = Date.now();

export const CAPSTONE_META: Record<
  CapstoneId,
  {
    code: string;
    title: string;
    shortTitle: string;
    subtitle: string;
    category: string;
    objective: string;
    passCondition: string;
    deliverables: string[];
    environmentLabel: string;
    estimatedHours: string;
  }
> = {
  warehouse: {
    code: 'Capstone 01',
    title: 'Autonomous Warehouse Robot',
    shortTitle: 'Warehouse AMR',
    subtitle: 'Design a virtual robot, configure sensors, and program autonomous navigation for package delivery.',
    category: 'Robotics & Navigation',
    objective:
      'Design a differential-drive autonomous mobile robot (AMR), configure its LiDAR and ultrasonic sensors, tune path-planning parameters, and execute collision-free package deliveries between warehouse bays.',
    passCondition:
      'The robot must reach the assigned delivery bay, avoid obstacles with zero collisions, and complete the delivery mission under tested navigation scenarios.',
    deliverables: [
      'Configured robot chassis model',
      'LiDAR & ultrasonic sensor parameters',
      'Motor & velocity tuning profile',
      'Path-planning logic (C++ / Python)',
      'Live mission telemetry log',
      'Validation test results',
      'GitHub-ready project repository ZIP',
    ],
    environmentLabel: '3D Automated Fulfillment Bay',
    estimatedHours: '14–18 hrs',
  },
  agriculture: {
    code: 'Capstone 02',
    title: 'Intelligent IoT Agriculture System',
    shortTitle: 'IoT Agriculture',
    subtitle: 'Build a connected agricultural field with environmental sensors, smart valves, and rule-based irrigation.',
    category: 'IoT & Smart Sensing',
    objective:
      'Deploy a multi-zone virtual farm network equipped with soil moisture, temperature, and humidity probes connected through an IoT gateway to rule-based pump and solenoid valve control.',
    passCondition:
      'The system must respond accurately to simulated dry and wet soil scenarios and demonstrate traceable sensor-to-actuator irrigation behavior.',
    deliverables: [
      'Virtual multi-zone sensor network',
      'Rule-based irrigation threshold logic',
      'ESP32 & IoT gateway configuration',
      'Live telemetry & alert dashboard',
      'Dry/wet condition response evidence',
      'System architecture documentation',
    ],
    environmentLabel: '3D Multi-Zone Precision Farm',
    estimatedHours: '12–16 hrs',
  },
  factory: {
    code: 'Capstone 03',
    title: 'Autonomous Smart Factory',
    shortTitle: 'Smart Factory',
    subtitle: 'Integrate conveyor automation, 6-axis robotics, deterministic QC inspection, and digital twin sync.',
    category: 'Industrial Automation & Digital Twin',
    objective:
      'Orchestrate an automated production cell featuring a belt conveyor, articulated assembly arm, optical inspection gantry, fault scenarios, and live digital twin state synchronization.',
    passCondition:
      'Execute a repeatable production run, detect a simulated manufacturing fault, and demonstrate validated corrective actions restoring nominal line health.',
    deliverables: [
      'Robotic assembly workflow configuration',
      'Conveyor & inspection gantry tuning',
      'Simulated fault & recovery scenario',
      'Digital twin state comparison telemetry',
      'Inspection logic source code',
      'Technical engineering report',
    ],
    environmentLabel: '3D Automated Assembly Cell',
    estimatedHours: '16–20 hrs',
  },
};

export function createInitialStudioState(): StudioState {
  const warehouse: CapstoneProjectState = {
    id: 'warehouse',
    code: 'Capstone 01',
    title: 'Autonomous Warehouse Robot',
    shortTitle: 'Warehouse AMR',
    subtitle: CAPSTONE_META.warehouse.subtitle,
    category: 'Robotics & Navigation',
    status: 'In Progress',
    lastUpdated: now - 1000 * 60 * 35,
    activeLanguage: 'cpp',
    codeByLanguage: {
      cpp: `// CareerPluse AMR Navigation Controller (Simulation Runtime)
#include <amr_core.h>

// Extracted parameters drive the 3D Warehouse simulation
constexpr float MAX_SPEED = 2.6;          // m/s (0.8 - 4.0)
constexpr float SENSOR_RANGE = 4.5;       // m (2.0 - 7.5)
constexpr bool OBSTACLE_AVOIDANCE = true; // Enable dynamic detour
constexpr char TARGET_BAY[] = "Bay C";    // Bay A | Bay B | Bay C | Bay D
constexpr char PLANNER[] = "astar";       // astar | greedy | direct

void setup() {
  AMR.begin("CP-AMR-01");
  AMR.setMaxSpeed(MAX_SPEED);
  AMR.setLidarRange(SENSOR_RANGE);
  AMR.setObstacleAvoidance(OBSTACLE_AVOIDANCE);
  Serial.println("AMR initialized. Planner: astar");
}

void loop() {
  LidarScan scan = AMR.readLidar360();
  if (OBSTACLE_AVOIDANCE && scan.minFront < 1.35f) {
    AMR.log("Obstacle detected - computing detour trajectory");
    AMR.steerAvoid(scan.leftClearance, scan.rightClearance);
  } else {
    AMR.followPath(TARGET_BAY, PLANNER);
  }
}`,
      arduino: `// Arduino-Compatible AMR Controller (Simulated)
#define MAX_SPEED 2.6
#define SENSOR_RANGE 4.5
#define OBSTACLE_AVOIDANCE true
const char* TARGET_BAY = "Bay C";

void setup() {
  Serial.begin(115200);
  pinMode(12, OUTPUT); // Left Motor PWM
  pinMode(13, OUTPUT); // Right Motor PWM
  Serial.println("Motor driver ready.");
}

void loop() {
  float frontCm = readUltrasonicCM(2, 3);
  if (OBSTACLE_AVOIDANCE && frontCm < SENSOR_RANGE * 28.0) {
    Serial.println("WARN: Braking & rerouting around obstacle");
    applyDiffDrive(-0.4, 0.9);
  } else {
    navigateTo(TARGET_BAY, MAX_SPEED);
  }
}`,
      python: `# Python Autonomous Navigation Script (Simulation Runtime)
MAX_SPEED = 2.6
SENSOR_RANGE = 4.5
OBSTACLE_AVOIDANCE = True
TARGET_BAY = "Bay C"
PLANNER = "astar"

def plan_and_step(robot, lidar):
    if OBSTACLE_AVOIDANCE and lidar.front_distance < 1.4:
        robot.log("Rerouting around pallet obstacle")
        direction = "left" if lidar.left_distance > lidar.right_distance else "right"
        robot.turn_smooth(direction)
    else:
        robot.follow_waypoints(TARGET_BAY, speed=MAX_SPEED, algorithm=PLANNER)

if __name__ == "__main__":
    print(f"Starting mission to {TARGET_BAY} at {MAX_SPEED} m/s")`,
      micropython: `# MicroPython ESP32 Bridge Controller (Simulation Runtime)
MAX_SPEED = 2.6
SENSOR_RANGE = 4.5
OBSTACLE_AVOIDANCE = True
TARGET_BAY = "Bay C"

import machine, time

def run_cycle():
    front = read_tof_distance()
    if OBSTACLE_AVOIDANCE and front < 1.4:
        set_motors(40, -40)
    else:
        set_motors(int(MAX_SPEED * 35), int(MAX_SPEED * 35))
`,
    },
    codeHistory: [
      {
        id: 'wh-v1',
        timestamp: now - 1000 * 60 * 120,
        label: 'Initial A* baseline controller',
        language: 'cpp',
        code: `// Baseline template\nconstexpr float MAX_SPEED = 2.0;\nconstexpr float SENSOR_RANGE = 3.8;\nconstexpr bool OBSTACLE_AVOIDANCE = true;\nconstexpr char TARGET_BAY[] = "Bay B";`,
      },
    ],
    components: [
      {
        id: 'amr-chassis',
        name: 'Differential Drive Chassis',
        category: 'Mechanical',
        partNumber: 'CP-CH-400',
        description: 'Industrial low-profile AMR aluminum chassis with integrated lift deck and bumper ring.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_chassis',
        properties: { payloadKg: 120, wheelbaseMm: 620, chassisMassKg: 48 },
      },
      {
        id: 'amr-motors',
        name: 'Brushless DC Drive Motors (x2)',
        category: 'Actuators',
        partNumber: 'CP-BLDC-24V',
        description: 'High-torque 24V BLDC hub motors with quadrature optical encoders for closed-loop odometry.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_wheels',
        properties: { maxRpm: 380, torqueNm: 18.5, efficiencyPct: 91 },
      },
      {
        id: 'amr-lidar',
        name: '360° Planar LiDAR Scanner',
        category: 'Sensors',
        partNumber: 'CP-LDR-360',
        description: 'Solid-state rotating laser rangefinder providing obstacle mapping and clearance distances.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_lidar',
        properties: { scanRateHz: 15, fovDeg: 360, accuracyMm: 18 },
      },
      {
        id: 'amr-ultra',
        name: 'Ultrasonic Proximity Array',
        category: 'Sensors',
        partNumber: 'CP-ULT-4X',
        description: 'Short-range corner ultrasonic transducers backing up LiDAR for close-range safety braking.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_sensors',
        properties: { minRangeCm: 8, maxRangeCm: 400, angleDeg: 45 },
      },
      {
        id: 'amr-mcu',
        name: 'Navigation Compute Unit',
        category: 'Controllers',
        partNumber: 'CP-MCU-R4',
        description: 'Embedded controller running trajectory tracking, PID velocity loops, and safety watchdog.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_controller',
        properties: { loopRateHz: 50, watchdogMs: 120, batteryBusV: 24.4 },
      },
      {
        id: 'amr-lift',
        name: 'Scissor Lift Package Deck',
        category: 'Attachments',
        partNumber: 'CP-LFT-90',
        description: 'Motorized top tray for picking and depositing standard warehouse fulfillment totes.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_cargo',
        properties: { strokeMm: 180, toteCapacity: 1 },
      },
    ],
    milestones: [
      { id: 'wh-m1', stage: 'DESIGN', title: 'Inspect Warehouse Layout', description: 'Review shelf aisles, delivery bays, and restricted zones in the 3D scene.', completed: true, requirement: 'Verify layout and select initial target bay.' },
      { id: 'wh-m2', stage: 'CONFIGURE', title: 'Configure Sensors & Motors', description: 'Set LiDAR range, drive speed, and obstacle avoidance mode.', completed: true, requirement: 'Ensure LiDAR and motor components are enabled.' },
      { id: 'wh-m3', stage: 'CODE', title: 'Program Navigation Controller', description: 'Edit and apply navigation logic from Code Studio to the simulation.', completed: false, requirement: 'Apply valid navigation code to update robot parameters.' },
      { id: 'wh-m4', stage: 'SIMULATE', title: 'Execute Delivery Mission', description: 'Run the autonomous robot to the target bay in 3D.', completed: false, requirement: 'Complete one full mission run with simulation telemetry.' },
      { id: 'wh-m5', stage: 'DEBUG', title: 'Resolve Dynamic Obstacle', description: 'Test navigation with a dynamic aisle obstacle enabled.', completed: false, requirement: 'Avoid dynamic obstacle with zero collisions.' },
      { id: 'wh-m6', stage: 'TEST', title: 'Pass Validation Suite', description: 'Run all automated warehouse validation scenarios.', completed: false, requirement: 'All 3 validation checks must show PASS.' },
      { id: 'wh-m7', stage: 'DOCUMENT', title: 'Complete Technical Report', description: 'Review generated specifications and add manual design reflections.', completed: false, requirement: 'Save at least one manual documentation note.' },
      { id: 'wh-m8', stage: 'SUBMIT', title: 'Export & Submit Capstone', description: 'Download repository package and submit final validated project.', completed: false, requirement: 'Complete submission after validation passes.' },
    ],
    tests: [
      {
        id: 'wh-t1',
        title: 'Target Bay Arrival',
        description: 'Verify the AMR autonomously navigates and reaches the configured delivery bay.',
        criterion: 'missionState == "Delivered" OR progressPct >= 98%',
        status: 'NOT TESTED',
      },
      {
        id: 'wh-t2',
        title: 'Zero-Collision Obstacle Avoidance',
        description: 'Confirm LiDAR avoidance routes safely around shelves and aisle obstacles without contact.',
        criterion: 'collisions == 0 AND obstacleAvoidance == true',
        status: 'NOT TESTED',
      },
      {
        id: 'wh-t3',
        title: 'Sensor & Controller Integrity',
        description: 'Confirm LiDAR, drive motors, and compute unit are installed and within speed limits.',
        criterion: 'sensorRange >= 3.0m AND maxSpeed <= 4.0 m/s',
        status: 'NOT TESTED',
      },
    ],
    evidence: [],
    docSections: [
      {
        id: 'wh-d1',
        title: 'Project Overview & Problem Statement',
        origin: 'generated',
        content:
          'Modern fulfillment warehouses rely on autonomous mobile robots (AMRs) to transport packages reliably between storage racks and dispatch bays without human-operated forklifts inside narrow aisles. This capstone implements a virtual differential-drive AMR with 360° planar LiDAR simulation, obstacle detour routing, and closed-loop telemetry.',
        updatedAt: now - 1000 * 60 * 40,
      },
      {
        id: 'wh-d2',
        title: 'System Architecture & Working Principle',
        origin: 'generated',
        content:
          'The navigation pipeline reads simulated distance measurements across forward, left, and right LiDAR sectors. Using the selected planner (A*, Greedy, or Direct), the controller computes smooth waypoint vectors while dynamically adjusting speed around restricted zones and aisle obstacles.',
        updatedAt: now - 1000 * 60 * 40,
      },
      {
        id: 'wh-d3',
        title: 'Student Engineering Notes',
        origin: 'manual',
        content:
          'Record your sensor tuning trade-offs, observed cornering stability, and detour clearance rationale here.',
        updatedAt: now - 1000 * 60 * 40,
      },
      {
        id: 'wh-d4',
        title: 'Simulation Limitations & Future Scope',
        origin: 'generated',
        content:
          'This interactive studio uses a kinematic differential-drive simulation with analytical distance sensing in the browser. Wheel slip, battery thermal sag, and ROS2 DDS network latency are not modeled in the prototype runtime.',
        updatedAt: now - 1000 * 60 * 40,
      },
    ],
    telemetryHistory: [],
    warehouseConfig: {
      targetBay: 'Bay C',
      maxSpeed: 2.6,
      sensorRange: 4.5,
      obstacleAvoidance: true,
      showPlannedPath: true,
      showExecutedPath: true,
      showLidarArc: true,
      dynamicObstacleActive: true,
      algorithm: 'astar',
    },
    agricultureConfig: {
      moistureThresholdLow: 38,
      moistureThresholdHigh: 68,
      autoIrrigation: true,
      scenario: 'balanced',
      flowRateLpm: 14,
      valveOverride: { 'zone-a': 'AUTO', 'zone-b': 'AUTO', 'zone-c': 'AUTO', 'zone-d': 'AUTO' },
      soilInputOverride: { 'zone-a': null, 'zone-b': null, 'zone-c': null, 'zone-d': null },
      ambientTempInput: 27,
      ambientHumidityInput: 56,
    },
    factoryConfig: {
      conveyorSpeed: 1.4,
      robotCycleSpeed: 1.0,
      inspectionThreshold: 82,
      showDigitalTwin: true,
      faultScenario: 'none',
      autoCorrectiveAction: false,
      correctiveActionApplied: false,
    },
  };

  const agriculture: CapstoneProjectState = {
    id: 'agriculture',
    code: 'Capstone 02',
    title: 'Intelligent IoT Agriculture System',
    shortTitle: 'IoT Agriculture',
    subtitle: CAPSTONE_META.agriculture.subtitle,
    category: 'IoT & Smart Sensing',
    status: 'Not Started',
    lastUpdated: now - 1000 * 60 * 180,
    activeLanguage: 'micropython',
    codeByLanguage: {
      micropython: `# ESP32 Smart Irrigation Gateway (MicroPython Simulation)
MOISTURE_LOW = 38      # Trigger irrigation below (%)
MOISTURE_HIGH = 68     # Shut off valve above (%)
AUTO_IRRIGATION = True
FLOW_RATE_LPM = 14

def evaluate_zone(zone):
    if not AUTO_IRRIGATION:
        return "HOLD"
    if zone.moisture < MOISTURE_LOW:
        zone.valve.open()
        return "IRRIGATE"
    elif zone.moisture >= MOISTURE_HIGH:
        zone.valve.close()
        return "STOP"
    return "MAINTAIN"

# Loop polls all 4 crop zones every telemetry cycle
`,
      arduino: `// Arduino ESP32 Field Node Firmware (Simulated)
const int MOISTURE_LOW = 38;
const int MOISTURE_HIGH = 68;
const bool AUTO_IRRIGATION = true;
const float FLOW_RATE_LPM = 14.0;

void controlValve(int pin, float moisturePct) {
  if (!AUTO_IRRIGATION) return;
  if (moisturePct < MOISTURE_LOW) {
    digitalWrite(pin, HIGH); // Open solenoid valve
    Serial.println("RULE: Dry soil -> Valve OPEN, Pump ACTIVE");
  } else if (moisturePct >= MOISTURE_HIGH) {
    digitalWrite(pin, LOW);  // Close solenoid valve
    Serial.println("RULE: Target moisture reached -> Valve CLOSED");
  }
}`,
      python: `# Python IoT Rule Engine (Simulation Runtime)
MOISTURE_LOW = 38
MOISTURE_HIGH = 68
AUTO_IRRIGATION = True
FLOW_RATE_LPM = 14

def decide_pump(zones):
    active_valves = []
    for z in zones:
        if AUTO_IRRIGATION and z["moisture"] < MOISTURE_LOW:
            active_valves.append(z["id"])
    return len(active_valves) > 0, active_valves`,
      cpp: `// Embedded C++ Irrigation Hysteresis Controller
constexpr int MOISTURE_LOW = 38;
constexpr int MOISTURE_HIGH = 68;
constexpr bool AUTO_IRRIGATION = true;
constexpr float FLOW_RATE_LPM = 14.0;

bool shouldOpenValve(float moisture, bool currentlyOpen) {
  if (!AUTO_IRRIGATION) return false;
  if (moisture < MOISTURE_LOW) return true;
  if (moisture >= MOISTURE_HIGH) return false;
  return currentlyOpen;
}`,
    },
    codeHistory: [],
    components: [
      {
        id: 'ag-esp32',
        name: 'ESP32 Field Controller',
        category: 'Controllers',
        partNumber: 'CP-ESP32-WROOM',
        description: 'Low-power Wi-Fi/BLE node aggregating analog moisture probes and actuating solenoid relays.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'iot_gateway',
        properties: { txPowerDbm: 19, sampleIntervalMs: 1000, sleepCurrentUa: 150 },
      },
      {
        id: 'ag-moisture',
        name: 'Capacitive Soil Moisture Probes (x4)',
        category: 'Sensors',
        partNumber: 'CP-SM-CAP4',
        description: 'Corrosion-resistant root-zone moisture probes installed across crop beds A–D.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'sensor_probes',
        properties: { depthCm: 18, calibrationMin: 10, calibrationMax: 95 },
      },
      {
        id: 'ag-climate',
        name: 'Ambient Temp & Humidity Station',
        category: 'Sensors',
        partNumber: 'CP-SHT35',
        description: 'Digital canopy microclimate sensor monitoring ambient heat stress and relative humidity.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'weather_mast',
        properties: { tempAccuracyC: 0.2, humidityAccuracyPct: 1.5 },
      },
      {
        id: 'ag-pump',
        name: 'Centrifugal Main Water Pump',
        category: 'Actuators',
        partNumber: 'CP-PMP-24D',
        description: 'Variable-head DC irrigation pump pressurizing distribution manifolds from the supply cistern.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'water_pump',
        properties: { ratedFlowLpm: 24, headPressureBar: 2.8, powerW: 110 },
      },
      {
        id: 'ag-valves',
        name: 'Smart Solenoid Valves (x4)',
        category: 'Actuators',
        partNumber: 'CP-VLV-SOL',
        description: 'Independent latching zone valves routing water selectively to dry crop beds.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'solenoid_valves',
        properties: { orificeMm: 16, responseMs: 180, voltageV: 12 },
      },
      {
        id: 'ag-gateway',
        name: 'Solar LoRa / Cloud Gateway',
        category: 'Networking',
        partNumber: 'CP-GW-SOLAR',
        description: 'Field telemetry bridge relaying sensor payloads and actuator acknowledgements to the dashboard.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'solar_panel',
        properties: { batteryPct: 92, solarOutputW: 45, protocol: 'MQTT (Simulated)' },
      },
    ],
    milestones: [
      { id: 'ag-m1', stage: 'DESIGN', title: 'Review Multi-Zone Farm Layout', description: 'Inspect crop zones, water tank, piping manifold, and sensor probes.', completed: false, requirement: 'Inspect the 3D agricultural environment.' },
      { id: 'ag-m2', stage: 'CONFIGURE', title: 'Set Hysteresis Thresholds', description: 'Configure moisture low/high setpoints to prevent rapid pump cycling.', completed: false, requirement: 'Save valid moisture thresholds (low < high).' },
      { id: 'ag-m3', stage: 'CODE', title: 'Deploy Irrigation Rule Logic', description: 'Apply threshold firmware rules from Code Studio.', completed: false, requirement: 'Apply rules from Code Studio to active simulation.' },
      { id: 'ag-m4', stage: 'SIMULATE', title: 'Test Drought Condition', description: 'Switch to Dry/Drought scenario and confirm pump and valves open.', completed: false, requirement: 'Observe pump activation under dry soil inputs.' },
      { id: 'ag-m5', stage: 'DEBUG', title: 'Test Saturated Cutoff', description: 'Verify valves close automatically when moisture surpasses high threshold.', completed: false, requirement: 'Verify zero over-irrigation alerts.' },
      { id: 'ag-m6', stage: 'TEST', title: 'Run Validation Suite', description: 'Execute automated sensor-to-actuator verification checks.', completed: false, requirement: 'All 3 checks show PASS.' },
      { id: 'ag-m7', stage: 'DOCUMENT', title: 'Document IoT Network', description: 'Add manual observations on water savings and threshold tuning.', completed: false, requirement: 'Save manual documentation note.' },
      { id: 'ag-m8', stage: 'SUBMIT', title: 'Export & Submit Capstone', description: 'Download project repository ZIP and complete submission.', completed: false, requirement: 'Validation passes before submitting.' },
    ],
    tests: [
      {
        id: 'ag-t1',
        title: 'Dry Soil Pump Activation',
        description: 'Verify low moisture triggers solenoid valve open state and main water pump flow.',
        criterion: 'Any zone < low threshold -> valveOpen & pumpActive',
        status: 'NOT TESTED',
      },
      {
        id: 'ag-t2',
        title: 'Hysteresis Shutoff Protection',
        description: 'Confirm valves close cleanly above upper threshold to prevent root waterlogging.',
        criterion: 'moistureThresholdHigh - moistureThresholdLow >= 12%',
        status: 'NOT TESTED',
      },
      {
        id: 'ag-t3',
        title: 'Traceable Sensor-to-Actuator Log',
        description: 'Verify simulation records at least one live irrigation rule event trace.',
        criterion: 'traceableEventCount >= 1',
        status: 'NOT TESTED',
      },
    ],
    evidence: [],
    docSections: [
      {
        id: 'ag-d1',
        title: 'Project Overview & Problem Statement',
        origin: 'generated',
        content:
          'Fixed-schedule farm irrigation wastes substantial freshwater while leaving drought-exposed zones under-watered. This capstone designs an autonomous IoT irrigation system combining multi-zone moisture sensing, solar gateway telemetry, and hysteresis-based solenoid valve control.',
        updatedAt: now - 1000 * 60 * 180,
      },
      {
        id: 'ag-d2',
        title: 'Sensor-to-Actuator Architecture',
        origin: 'generated',
        content:
          'Capacitive root-zone sensors sample volumetric water content across four crop beds. When any bed drops below the configured low threshold, the rule engine opens its zone valve and pressurizes the main DC pump until moisture climbs past the high cutoff.',
        updatedAt: now - 1000 * 60 * 180,
      },
      {
        id: 'ag-d3',
        title: 'Student Field Calibration Notes',
        origin: 'manual',
        content:
          'Document your crop-specific threshold choices, drought recovery time, and water usage observations here.',
        updatedAt: now - 1000 * 60 * 180,
      },
      {
        id: 'ag-d4',
        title: 'Simulation Limitations & Future Scope',
        origin: 'generated',
        content:
          'Evapotranspiration, pipe friction losses, and real MQTT broker packet drops are simplified in this browser simulation. Hardware deployments require waterproof probe sealing and watchdog relays.',
        updatedAt: now - 1000 * 60 * 180,
      },
    ],
    telemetryHistory: [],
    warehouseConfig: warehouse.warehouseConfig,
    agricultureConfig: {
      moistureThresholdLow: 38,
      moistureThresholdHigh: 68,
      autoIrrigation: true,
      scenario: 'drought',
      flowRateLpm: 14,
      valveOverride: { 'zone-a': 'AUTO', 'zone-b': 'AUTO', 'zone-c': 'AUTO', 'zone-d': 'AUTO' },
      soilInputOverride: { 'zone-a': null, 'zone-b': null, 'zone-c': null, 'zone-d': null },
      ambientTempInput: 29,
      ambientHumidityInput: 48,
    },
    factoryConfig: warehouse.factoryConfig,
  };

  const factory: CapstoneProjectState = {
    id: 'factory',
    code: 'Capstone 03',
    title: 'Autonomous Smart Factory',
    shortTitle: 'Smart Factory',
    subtitle: CAPSTONE_META.factory.subtitle,
    category: 'Industrial Automation & Digital Twin',
    status: 'Not Started',
    lastUpdated: now - 1000 * 60 * 240,
    activeLanguage: 'python',
    codeByLanguage: {
      python: `# Smart Factory Cell Orchestrator (Deterministic Inspection Model)
CONVEYOR_SPEED = 1.4          # m/s (0.5 - 3.0)
ROBOT_CYCLE_SPEED = 1.0       # multiplier (0.5 - 2.0)
INSPECTION_THRESHOLD = 82     # Minimum quality score (60 - 98)
AUTO_CORRECTIVE_ACTION = False
FAULT_SCENARIO = "none"       # none | defect_part | conveyor_jam | arm_overload

def inspect_part(score):
    # Note: Deterministic simulated scoring model (no external AI inference)
    if score < INSPECTION_THRESHOLD:
        return "REJECT", "Route to QC reject chute"
    return "PASS", "Advance to robotic palletizer"

def handle_fault(fault_code):
    if AUTO_CORRECTIVE_ACTION:
        return f"AUTO_RECOVER:{fault_code}"
    return "HOLD_FOR_OPERATOR"`,
      cpp: `// Industrial PLC / Cell Logic (Simulated C++)
constexpr float CONVEYOR_SPEED = 1.4;
constexpr float ROBOT_CYCLE_SPEED = 1.0;
constexpr int INSPECTION_THRESHOLD = 82;
constexpr bool AUTO_CORRECTIVE_ACTION = false;

bool evaluateQuality(int opticalScore) {
  return opticalScore >= INSPECTION_THRESHOLD;
}`,
      arduino: `// Cell Actuator & Conveyor Safety Controller (Simulated)
const float CONVEYOR_SPEED = 1.4;
const float ROBOT_CYCLE_SPEED = 1.0;
const int INSPECTION_THRESHOLD = 82;
const bool AUTO_CORRECTIVE_ACTION = false;

void loop() {
  int score = readOpticalGantryScore();
  if (score < INSPECTION_THRESHOLD) {
    triggerRejectDiverter();
  }
}`,
      micropython: `# Edge Sensor Bridge (MicroPython Simulation)
CONVEYOR_SPEED = 1.4
ROBOT_CYCLE_SPEED = 1.0
INSPECTION_THRESHOLD = 82
AUTO_CORRECTIVE_ACTION = False

def check_twin_sync(physical_state, twin_state):
    return 100.0 if physical_state == twin_state else 84.5`,
    },
    codeHistory: [],
    components: [
      {
        id: 'fac-arm',
        name: '6-Axis Robotic Assembly Arm',
        category: 'Robotics',
        partNumber: 'CP-ARM-6X',
        description: 'Articulated yellow industrial manipulator executing pick-and-place assembly cycles.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'robot_arm',
        properties: { reachMm: 1450, payloadKg: 16, repeatabilityMm: 0.04 },
      },
      {
        id: 'fac-conveyor',
        name: 'Motorized Roller Conveyor Line',
        category: 'Material Handling',
        partNumber: 'CP-CNV-8M',
        description: 'Variable-frequency belt and steel roller conveyor transporting assemblies through inspection.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'conveyor_line',
        properties: { lengthM: 8.5, maxLoadKg: 45, beltWidthMm: 520 },
      },
      {
        id: 'fac-gantry',
        name: 'Optical Quality Inspection Gantry',
        category: 'Inspection',
        partNumber: 'CP-OPT-QC',
        description: 'Overhead laser/camera station evaluating dimensional compliance using a deterministic inspection model.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'inspection_gantry',
        properties: { modelType: 'Deterministic Threshold', scanTimeMs: 140 },
      },
      {
        id: 'fac-sensor',
        name: 'Photoelectric Trigger Sensors',
        category: 'Sensors',
        partNumber: 'CP-PE-24',
        description: 'Through-beam industrial sensors triggering inspection capture and robot pick synchronization.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'photo_sensors',
        properties: { responseMs: 2.5, sensingRangeM: 1.2 },
      },
      {
        id: 'fac-twin',
        name: 'Digital Twin Sync Layer',
        category: 'Digital Twin',
        partNumber: 'CP-DT-SYNC',
        description: 'Mirrors physical cell kinematics and inspection state against a cyan wireframe reference model.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'digital_twin',
        properties: { syncIntervalMs: 50, driftTolerancePct: 3 },
      },
      {
        id: 'fac-safety',
        name: 'Perimeter Safety Fencing & E-Stop',
        category: 'Safety',
        partNumber: 'CP-SF-CELL',
        description: 'Interlocked industrial mesh enclosure with emergency stop hold and status stack tower.',
        enabled: true,
        installed: true,
        status: 'nominal',
        sceneObjectName: 'safety_fence',
        properties: { interlockStandard: 'ISO 13849 Sim', towerColor: 'Tri-State' },
      },
    ],
    milestones: [
      { id: 'fac-m1', stage: 'DESIGN', title: 'Inspect Production Cell', description: 'Explore the 3D conveyor, 6-axis robot arm, inspection gantry, and safety fencing.', completed: false, requirement: 'Inspect factory layout and enable digital twin overlay.' },
      { id: 'fac-m2', stage: 'CONFIGURE', title: 'Tune Conveyor & QC Threshold', description: 'Adjust belt speed, cycle multiplier, and deterministic pass threshold.', completed: false, requirement: 'Configure valid production parameters.' },
      { id: 'fac-m3', stage: 'CODE', title: 'Apply Inspection Workflow Code', description: 'Push Python/C++ inspection logic from Code Studio.', completed: false, requirement: 'Apply code rules to active factory simulation.' },
      { id: 'fac-m4', stage: 'SIMULATE', title: 'Run Repeatable Production Cycle', description: 'Run conveyor and robot arm to assemble and inspect at least 3 parts.', completed: false, requirement: 'producedCount >= 3.' },
      { id: 'fac-m5', stage: 'DEBUG', title: 'Inject Fault & Apply Recovery', description: 'Simulate a conveyor jam, defect spike, or overload and restore nominal health.', completed: false, requirement: 'Detect fault and execute corrective action.' },
      { id: 'fac-m6', stage: 'TEST', title: 'Pass Validation Suite', description: 'Validate throughput, fault detection, and corrective action criteria.', completed: false, requirement: 'All 3 checks show PASS.' },
      { id: 'fac-m7', stage: 'DOCUMENT', title: 'Complete Technical Report', description: 'Record root-cause analysis and corrective workflow findings.', completed: false, requirement: 'Save manual documentation section.' },
      { id: 'fac-m8', stage: 'SUBMIT', title: 'Export & Submit Capstone', description: 'Download complete repository ZIP and finalize submission.', completed: false, requirement: 'Validation passes before submitting.' },
    ],
    tests: [
      {
        id: 'fac-t1',
        title: 'Repeatable Production Cycle',
        description: 'Confirm conveyor and 6-axis robotic arm process multiple assemblies cleanly.',
        criterion: 'producedCount >= 3',
        status: 'NOT TESTED',
      },
      {
        id: 'fac-t2',
        title: 'Fault Detection & Alerting',
        description: 'Verify simulated faults drop line health or trigger QC rejection alerts.',
        criterion: 'activeFault detected OR rejectedCount >= 1',
        status: 'NOT TESTED',
      },
      {
        id: 'fac-t3',
        title: 'Validated Corrective Action',
        description: 'Confirm applying corrective action restores digital twin synchronization and line state.',
        criterion: 'correctiveActionApplied == true AND twinSyncPct >= 95%',
        status: 'NOT TESTED',
      },
    ],
    evidence: [],
    docSections: [
      {
        id: 'fac-d1',
        title: 'Project Overview & Problem Statement',
        origin: 'generated',
        content:
          'Automated assembly lines require tightly coordinated conveyors, industrial robots, and quality inspection stations to minimize downtime and defect escapes. This capstone implements a virtual smart factory cell with a synchronized wireframe digital twin overlay and fault-recovery workflows.',
        updatedAt: now - 1000 * 60 * 240,
      },
      {
        id: 'fac-d2',
        title: 'Honest AI-Assisted Inspection Note',
        origin: 'generated',
        content:
          'This prototype uses a clearly identified deterministic threshold inspection model rather than an external deep-learning vision API. Simulated optical quality scores are evaluated against the student-configured tolerance threshold to demonstrate reject routing and fault detection.',
        updatedAt: now - 1000 * 60 * 240,
      },
      {
        id: 'fac-d3',
        title: 'Student Root-Cause & Recovery Analysis',
        origin: 'manual',
        content:
          'Document the simulated fault you injected, how the digital twin flagged the divergence, and the corrective action that stabilized production.',
        updatedAt: now - 1000 * 60 * 240,
      },
      {
        id: 'fac-d4',
        title: 'Simulation Limitations & Future Scope',
        origin: 'generated',
        content:
          'Joint dynamics use procedural kinematics without rigid-body motor torque solvers or PLC fieldbus (OPC-UA / Profinet) packets. Future work may connect real camera inference endpoints.',
        updatedAt: now - 1000 * 60 * 240,
      },
    ],
    telemetryHistory: [],
    warehouseConfig: warehouse.warehouseConfig,
    agricultureConfig: agriculture.agricultureConfig,
    factoryConfig: {
      conveyorSpeed: 1.4,
      robotCycleSpeed: 1.0,
      inspectionThreshold: 82,
      showDigitalTwin: true,
      faultScenario: 'none',
      autoCorrectiveAction: false,
      correctiveActionApplied: false,
    },
  };

  return {
    student: {
      id: 'stu-demo-001',
      name: 'Aarav Kulkarni',
      email: 'aarav.kulkarni@careerpluse.edu',
      program: 'B.Tech Robotics, IoT & Automation Track',
      cohort: '2026–2027 Cohort (Demo Account)',
      institution: 'CareerPluse Engineering Studio',
      initials: 'AK',
      isDemo: true,
    },
    projects: { warehouse, agriculture, factory },
    activities: [
      {
        id: 'act-1',
        capstoneId: 'warehouse',
        action: 'Configured LiDAR Range',
        detail: 'Set planar scanner range to 4.5 m with obstacle avoidance active.',
        timestamp: now - 1000 * 60 * 35,
      },
      {
        id: 'act-2',
        capstoneId: 'warehouse',
        action: 'Saved Controller Snapshot',
        detail: 'Stored baseline A* controller draft in Code Studio.',
        timestamp: now - 1000 * 60 * 120,
      },
      {
        id: 'act-3',
        capstoneId: 'agriculture',
        action: 'Initialized Farm Network',
        detail: 'Loaded 4 crop beds, solenoid valves, and solar LoRa gateway.',
        timestamp: now - 1000 * 60 * 180,
      },
    ],
    simulationRuns: [
      {
        id: 'run-1',
        capstoneId: 'warehouse',
        startedAt: now - 1000 * 60 * 50,
        durationSec: 18,
        outcome: 'Stopped',
        summary: 'Preliminary path check toward Bay C paused for speed tuning.',
      },
    ],
    activeCapstoneId: 'warehouse',
  };
}
