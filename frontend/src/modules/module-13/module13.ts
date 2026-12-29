import { ASSESSMENT_M13 } from '../../platform/data/assessmentsM9to13';
import type { CourseModule } from '../../platform/types/platform';

export const MODULE_13: CourseModule = {
  moduleId: 'module-13',
  number: '13',
  title: 'Autonomous Robotics',
  shortTitle: 'Autonomous Robots',
  description:
    'Design intelligent mobile robots mastering 5-IR line following, ultrasonic obstacle avoidance, A* grid path planning, indoor waypoint navigation, live PID step-response tuning, and autonomous warehouse delivery missions.',
  duration: '6 Days',
  level: 'Advanced',
  lessons: [
    {
      lessonId: 'm13-l1',
      moduleId: 'module-13',
      number: '01',
      title: 'Line-Following Robots',
      duration: '40 min',
      summary:
        'Tune proportional-integral-derivative steering on a 5-channel IR sensor array to keep a differential-drive robot centered along curved tracks with live left/right wheel RPM.',
      learningObjectives: [
        'Interpret binary readings from a 5-sensor reflectance array (`S1..S5`).',
        'Translate lateral line error into differential left/right motor speed commands.',
        'Tune Kp and Kd gains to eliminate zigzag oscillation around sharp curves.',
      ],
      learningMission: 'Start the line-follower simulation, increase curve disturbance, and tune Kp/Kd so the robot tracks smoothly without losing the line.',
      realWorldApplications: ['Factory AGV magnetic-tape carriers', 'Hospital medication delivery carts', 'Automated guided floor scrubbers'],
      commonMistakes: ['Mounting IR arrays too high above the floor causing noisy ambient reflections', 'Using excessive Kp without damping Kd'],
      contentSections: [
        {
          heading: 'Closed-Loop Differential Steering',
          body: 'Differential drive robots steer purely by offsetting left and right wheel velocities proportional to measured path error.',
        },
      ],
      componentReferences: ['differential_robot_bot', 'line_sensor_array', 'l298n_driver'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Tune line-following PID gains to keep the 5-IR array centered on curves.',
      xpReward: 0,
    },
    {
      lessonId: 'm13-l2',
      moduleId: 'module-13',
      number: '02',
      title: 'Obstacle Avoidance',
      duration: '40 min',
      summary:
        'Combine front ultrasonic/LiDAR range measurement with dynamic stop/reroute thresholds so an autonomous robot halts safely before crates or walls.',
      learningObjectives: [
        'Convert ultrasonic echo range into SAFE, SLOW, and STOP braking zones.',
        'Choose minimum braking margins factoring robot velocity and deceleration.',
        'Compare reactive stop-and-turn against smooth path replanning.',
      ],
      learningMission: 'Drag the obstacle crate closer across 120 cm down to 15 cm and observe speed throttling and emergency halt response.',
      realWorldApplications: ['AMR pallet safety bumpers', 'Robotic vacuum cliff & wall sensors', 'Autonomous lawn mowers'],
      commonMistakes: ['Relying on one narrow forward beam without side awareness', 'Setting stop thresholds shorter than physical braking distance'],
      contentSections: [
        {
          heading: 'Tiered Braking Safety Zones',
          body: 'Graduated warning, slow-down, and emergency-stop zones keep mobile robots safe around dynamic people and obstacles.',
        },
      ],
      componentReferences: ['lidar_scanner_2d', 'hc_sr04', 'obstacle_crate', 'differential_robot_bot'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm13-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Verify safe braking and reroute transitions across obstacle distances.',
      xpReward: 0,
    },
    {
      lessonId: 'm13-l3',
      moduleId: 'module-13',
      number: '03',
      title: 'Path Planning',
      duration: '45 min',
      summary:
        'Run a live deterministic 4-neighbor A* shortest-path planner over a warehouse grid—click cells to toggle obstacle crates, move start/goal stations, and inspect visited search expansion.',
      learningObjectives: [
        'Explain how A* combines exact travel cost `g(n)` with Manhattan heuristic `h(n)`.',
        'Verify guaranteed optimal shortest paths around dynamically placed obstacles.',
        'Identify unsolvable "blocked corridor" states gracefully.',
      ],
      learningMission: 'Place obstacle crates across the direct corridor, watch A* detour cleanly, then completely wall off the goal to verify no-path detection.',
      realWorldApplications: ['Warehouse fleet routing', 'Autonomous drone waypoint solvers', 'Mars rover terrain planning'],
      commonMistakes: ['Using an inadmissible heuristic that overestimates distance', 'Failing to replan when new dynamic crates block an aisle'],
      contentSections: [
        {
          heading: 'Heuristic Graph Search (A*)',
          body: 'By scoring frontier tiles with f(n) = g(n) + h(n), A* explores far fewer nodes than blind breadth-first search while finding shortest grid routes.',
        },
      ],
      componentReferences: ['warehouse_rack', 'obstacle_crate', 'delivery_station', 'differential_robot_bot'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Place obstacles, trigger A* detour planning, and verify visited node counts.',
      xpReward: 0,
    },
    {
      lessonId: 'm13-l4',
      moduleId: 'module-13',
      number: '04',
      title: 'Robot Navigation',
      duration: '40 min',
      summary:
        'Follow sequential indoor waypoints between the Charging Dock, Storage Racks, and Delivery Stations while tracking heading angle, distance remaining, and battery consumption.',
      learningObjectives: [
        'Translate global grid paths into ordered waypoint sequences.',
        'Track robot pose (`x, y, heading`) and battery state-of-charge during missions.',
        'Trigger automatic return-to-dock behavior when battery runs low.',
      ],
      learningMission: 'Select target Delivery Station B, dispatch the robot along the computed route, and monitor pose & battery return-to-dock.',
      realWorldApplications: ['Fulfillment center pick-to-pack AMRs', 'Airport luggage autonomous tugs', 'Indoor campus courier robots'],
      commonMistakes: ['Assuming wheel odometry never drifts over long runs', 'Dispatching long routes without checking remaining battery margin'],
      contentSections: [
        {
          heading: 'Waypoint Execution & Fleet Safety',
          body: 'Separating global planning from local waypoint tracking keeps navigation modular, testable, and resilient to mid-route interruptions.',
        },
      ],
      componentReferences: ['charging_dock', 'delivery_station', 'warehouse_rack', 'differential_robot_bot'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm13-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Dispatch waypoints and verify battery-aware arrival/docking.',
      xpReward: 0,
    },
    {
      lessonId: 'm13-l5',
      moduleId: 'module-13',
      number: '05',
      title: 'PID Control',
      duration: '40 min',
      summary:
        'Tune `Kp`, `Ki`, and `Kd` gains interactively against a live second-order damped plant, inspecting step-response SVG plots, overshoot %, settling time, and steady-state error.',
      learningObjectives: [
        'Quantify the distinct roles of Proportional, Integral, and Derivative control terms.',
        'Reduce overshoot and settling time simultaneously by pairing Kp with damping Kd.',
        'Eliminate steady-state tracking bias using bounded Integral accumulation.',
      ],
      learningMission: 'Achieve less than 10% overshoot AND settling time under 2.5 seconds on the live step-response curve.',
      realWorldApplications: ['Mobile robot heading stabilization', 'Quadcopter attitude loops', 'Servo arm precision positioning'],
      commonMistakes: ['Allowing integral windup to saturate actuator output', 'Adding excessive Kd on noisy sensor signals'],
      contentSections: [
        {
          heading: 'Closing the Precision Loop',
          body: 'PID balances speed of response (Kp), zero long-term error (Ki), and smooth anticipatory braking (Kd).',
        },
      ],
      componentReferences: ['differential_robot_bot', 'dc_motor', 'esp32_devkit'],
      interactiveDemoType: 'signal_pwm',
      knowledgeChecks: [],
      completionCriteria: 'Tune Kp, Ki, Kd to achieve low overshoot and fast settling.',
      xpReward: 0,
    },
    {
      lessonId: 'm13-l6',
      moduleId: 'module-13',
      number: '06',
      title: 'Autonomous Movement',
      duration: '40 min',
      summary:
        'Operate a full autonomous mission state machine (`IDLE -> PLANNING -> NAVIGATING -> OBSTACLE_HOLD -> DELIVERED -> RETURNING -> DOCKED`) responding to dynamic hazards.',
      learningObjectives: [
        'Model autonomous behavior cleanly as a deterministic finite state machine.',
        'Handle obstacle preemption, replanning, delivery confirmation, and docking transitions.',
        'Trace state transition logs to debug stuck or oscillating missions.',
      ],
      learningMission: 'Launch a full delivery mission, inject an obstacle hold mid-transit, clear it, and complete return-to-dock.',
      realWorldApplications: ['Autonomous warehouse delivery fleets', 'Hotel room-service robots', 'Automated greenhouse sprayers'],
      commonMistakes: ['Using sprawling nested `if/else` flags instead of explicit states', 'Omitting watchdog timeouts in OBSTACLE_HOLD'],
      contentSections: [
        {
          heading: 'Finite State Mission Autonomy',
          body: 'Explicit mission states guarantee predictable transitions, clear operator visibility, and safe recovery from unexpected environmental obstacles.',
        },
      ],
      componentReferences: ['differential_robot_bot', 'lidar_scanner_2d', 'charging_dock', 'delivery_station'],
      interactiveDemoType: 'ohms_law',
      associatedPracticalId: 'm13-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Execute a full autonomous delivery state cycle including obstacle recovery.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm13-lab-01',
      moduleId: 'module-13',
      lessonId: 'm13-l2',
      number: 'Lab 01',
      title: 'Tune a Line-Following Controller',
      duration: '25 min',
      objective: 'Wire a Differential Robot Chassis, IR Sensor, and ESP32 controller to tune PID line-following steering with live wheel speeds.',
      availableInventory: ['esp32_devkit', 'differential_robot_bot', 'line_sensor_array', 'l298n_driver', 'lidar_scanner_2d', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'bot-m13l1', typeId: 'differential_robot_bot', label: 'AMR Robot', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'ir-m13l1', typeId: 'line_sensor_array', label: 'IR Array', position: [1.6, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 13.1 — PID Line-Following Controller
const float KP = 2.4;
const float KI = 0.08;
const float KD = 0.65;

void setup() {
  Serial.begin(115200);
  Serial.println("LINE FOLLOWER READY -> Kp=2.4 Ki=0.08 Kd=0.65");
}

void loop() {
  float err = 0.12;
  float steer = KP * err;
  Serial.print("STEER=");
  Serial.println(steer);
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm13l1-s1',
          title: 'Add Motor Driver or ESP32 Controller',
          instruction: 'Place an L298N Driver or ESP32 DevKit alongside the differential robot and IR sensor.',
          nexoLine: 'Motor drivers amplify low-current PWM steering signals into torque for left and right wheels.',
          highlightInventoryId: 'l298n_driver',
          targetTypeId: 'l298n_driver',
          checkArg: 'l298n_driver',
          acceptTypes: ['l298n_driver', 'esp32_devkit'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Line-following control stack ready!',
          mistakeHint: 'Add L298N Driver from Inventory.',
        },
        {
          id: 'm13l1-s2',
          title: 'Connect Drive & Sensor Links (≥2)',
          instruction: 'Wire at least two links between the robot, IR array, and driver.',
          nexoLine: 'Keep PWM and sensor signal lines clean.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Line-follower wiring verified.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm13l1-s3',
          title: 'Run & Tune PID Gains',
          instruction: 'Run the sketch and tune Kp, Ki, Kd in the Robotics Arena Console.',
          nexoLine: 'Inspect the live step-response curve for overshoot % and settling time.',
          checkType: 'code_ran',
          successLine: 'Line-following PID tuning verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Experiment with high Kp and zero Kd to observe oscillation, then damp it smoothly.'],
      simulationRules: ['Requires Differential Robot, IR Sensor, ≥2 wires, and active firmware run.'],
      validationCriteria: [{ id: 'v-m13l1', label: 'Line follower tuned', checkKey: 'm13-lab-01' }],
      skills: ['PID Tuning', 'Differential Drive', 'IR Array Control'],
      xpReward: 0,
    },
    {
      practicalId: 'm13-lab-02',
      moduleId: 'module-13',
      lessonId: 'm13-l4',
      number: 'Lab 02',
      title: 'Stop for an Obstacle',
      duration: '25 min',
      objective: 'Wire a 2D LiDAR Scanner, HC-SR04 Ultrasonic sensor, and Obstacle Crate scene to verify graduated braking and safe emergency stop distance.',
      availableInventory: ['esp32_devkit', 'differential_robot_bot', 'lidar_scanner_2d', 'hc_sr04', 'obstacle_crate', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'bot-m13l2', typeId: 'differential_robot_bot', label: 'AMR Robot', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'ldr-m13l2', typeId: 'lidar_scanner_2d', label: '2D LiDAR', position: [0.0, 0, 0], rotationY: 0 },
          { instanceId: 'crt-m13l2', typeId: 'obstacle_crate', label: 'Obstacle Crate', position: [2.4, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 13.2 — Obstacle Avoidance & Emergency Stop
const int STOP_CM = 30;
const int SLOW_CM = 70;

void setup() {
  Serial.begin(115200);
  Serial.println("SAFETY LIDAR ACTIVE -> slow<70cm stop<30cm");
}

void loop() {
  int distCm = 24;
  if (distCm < STOP_CM) {
    Serial.println("SAFETY STOP: obstacle at 24 cm -> motors=0");
  } else if (distCm < SLOW_CM) {
    Serial.println("THROTTLE: slow approach");
  }
  delay(1000);
}`,
      guidedSteps: [
        {
          id: 'm13l2-s1',
          title: 'Add Ultrasonic Range Sensor',
          instruction: 'Place an HC-SR04 Ultrasonic sensor for short-range bumper redundancy.',
          nexoLine: 'Combining LiDAR with ultrasonic sonar catches glossy or transparent obstacles.',
          highlightInventoryId: 'hc_sr04',
          targetTypeId: 'hc_sr04',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Dual-sensor obstacle safety ready!',
          mistakeHint: 'Add HC-SR04 Ultrasonic Sensor from Inventory.',
        },
        {
          id: 'm13l2-s2',
          title: 'Connect Safety Sensor Links (≥2)',
          instruction: 'Wire at least two links between the robot, LiDAR, and ultrasonic sensor.',
          nexoLine: 'Keep emergency-stop feedback paths cleanly routed.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Obstacle safety links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm13l2-s3',
          title: 'Run & Verify Emergency Stop',
          instruction: 'Run the code and test obstacle stop ranges inside the Robotics Arena Console.',
          nexoLine: 'Place an obstacle right along the planned corridor to watch instant replanning or braking.',
          checkType: 'code_ran',
          successLine: 'Obstacle stop behavior verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Compare straight stop thresholds vs A* detour replanning.'],
      simulationRules: ['Requires Robot, LiDAR, Obstacle Crate, ≥2 wires, and active run.'],
      validationCriteria: [{ id: 'v-m13l2', label: 'Obstacle stop verified', checkKey: 'm13-lab-02' }],
      skills: ['LiDAR Safety', 'Ultrasonic Braking', 'Sensor Fusion'],
      xpReward: 0,
    },
    {
      practicalId: 'm13-lab-03',
      moduleId: 'module-13',
      lessonId: 'm13-l6',
      number: 'Lab 03',
      title: 'Navigate to a Target',
      duration: '25 min',
      objective: 'Build a warehouse routing arena with Charging Dock, Delivery Station, and Racks to execute A* shortest-path planning and autonomous delivery.',
      availableInventory: ['differential_robot_bot', 'lidar_scanner_2d', 'warehouse_rack', 'delivery_station', 'charging_dock', 'obstacle_crate', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'dck-m13l3', typeId: 'charging_dock', label: 'Charging Dock', position: [-2.6, 0, 0], rotationY: 0 },
          { instanceId: 'dst-m13l3', typeId: 'delivery_station', label: 'Delivery Bay', position: [2.4, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 13.3 — A* Warehouse Target Navigation
void setup() {
  Serial.begin(115200);
  Serial.println("NAV PLANNER READY -> A* 4-neighbor grid");
}

void loop() {
  Serial.println("STATE=NAVIGATING target=DeliveryBay battery=88% path=OK");
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm13l3-s1',
          title: 'Add Autonomous Robot Unit',
          instruction: 'Place the Differential Robot Bot between your Charging Dock and Delivery Bay.',
          nexoLine: 'Global A* routing sends ordered grid waypoints down to your robot chassis.',
          highlightInventoryId: 'differential_robot_bot',
          targetTypeId: 'differential_robot_bot',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Autonomous robot deployed!',
          mistakeHint: 'Add Differential Robot Bot from Autonomous AMR inventory.',
        },
        {
          id: 'm13l3-s2',
          title: 'Wire Telemetry & Nav Links (≥2)',
          instruction: 'Connect at least two reference links across dock, robot, and bay.',
          nexoLine: 'Complete your navigation test harness cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Navigation harness wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm13l3-s3',
          title: 'Run Target Navigation Mission',
          instruction: 'Run your sketch and dispatch an A* delivery mission inside the Robotics Arena Console.',
          nexoLine: 'Click grid obstacles to force live detour recalculation.',
          checkType: 'code_ran',
          successLine: 'Target navigation verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Toggle warehouse rack cells to compare shortest path costs and visited node counts.'],
      simulationRules: ['Requires Robot, Charging Dock, Delivery Station, ≥2 wires, and active run.'],
      validationCriteria: [{ id: 'v-m13l3', label: 'A* navigation verified', checkKey: 'm13-lab-03' }],
      skills: ['A* Path Planning', 'Waypoint Navigation', 'Mission Autonomy'],
      xpReward: 0,
    },
  ],
  assessment: ASSESSMENT_M13,
  miniProject: {
    projectId: 'm13-project',
    moduleId: 'module-13',
    title: 'Autonomous Warehouse Delivery Robot',
    subtitle: 'Build a complete autonomous mobile robot navigating warehouse aisles with A* pathfinding, 2D LiDAR obstacle avoidance, PID control, and automatic docking.',
    projectBrief:
      'Construct a virtual warehouse delivery arena featuring storage racks, dynamic obstacle crates, delivery bays, and a charging dock. Compute optimal A* routes, step through mission states, handle obstacle holds gracefully, and tune PID tracking response.',
    problemStatement:
      'Manual warehouse picking consumes hours of repetitive walking and suffers from aisle bottlenecks. Engineer an autonomous mobile delivery robot (AMR) capable of planning shortest paths around obstacles, executing safe stops, completing bay drops, and returning to its charging dock.',
    realWorldApplication:
      'Directly mirrors production AMRs operating in Amazon, DHL, and hospital logistics environments using ROS2 Nav2, LiDAR SLAM, A*, and PID motor control.',
    suggestedArchitecture: [
      'Perception Layer: 2D LiDAR Scanner + HC-SR04 Ultrasonic Bumper + 5-IR Line Array',
      'Planning Layer: Deterministic 4-neighbor A* Shortest-Path Grid Solver',
      'Control Layer: Differential-Drive PID Loop (Kp/Ki/Kd) with live wheel RPM balancing',
      'Arena Infrastructure: Warehouse Racks + Obstacle Crates + Delivery Station + Charging Dock',
    ],
    availableInventory: [
      'differential_robot_bot',
      'lidar_scanner_2d',
      'warehouse_rack',
      'delivery_station',
      'charging_dock',
      'obstacle_crate',
      'hc_sr04',
      'line_sensor_array',
      'l298n_driver',
      'esp32_devkit',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: { mcuType: 'esp32_devkit', components: [], wires: [] },
    defaultCode: `// Mini Project 13 — Autonomous Warehouse Delivery Robot
const float KP = 2.6;
const float KD = 0.85;

void setup() {
  Serial.begin(115200);
  Serial.println("AMR ONLINE -> A* planner + LiDAR guard + PID drive");
}

void loop() {
  Serial.println("MISSION {\\"state\\":\\"NAVIGATING\\",\\"target\\":\\"Bay_B\\",\\"battery\\":91}");
  delay(1200);
}`,
    technicalRequirements: [
      'Place a Differential Robot Bot and 2D LiDAR Scanner',
      'Place a Delivery Station and Charging Dock',
      'Place at least one Warehouse Rack or Obstacle Crate',
      'Connect at least 3 clean links and execute mission simulation in the Robotics Arena Console',
    ],
    codingRequirements: [
      'Emit valid mission state telemetry cleanly',
      'Demonstrate A* detour replanning and PID tuning inside the Robotics Arena Console',
    ],
    optionalHints: [
      { title: 'Autonomous AMR Inventory', detail: 'Find robot bot, 2D LiDAR, racks, delivery bays, charging dock, and crates under Autonomous AMR.' },
      { title: 'Interactive Detour', detail: 'Click cells in the Robotics Arena Console grid to drop crates across the corridor and watch A* replan instantly.' },
    ],
    validationRuleKeys: [{ id: 'm13p-amr', label: 'Autonomous warehouse robot verified', description: 'Place Robot, LiDAR, Delivery Station, Charging Dock, Rack/Crate, and wire ≥3 links.' }],
    guidedSteps: [
      {
        id: 'm13p-s1',
        title: 'Deploy Differential Robot Bot',
        instruction: 'Add a Differential Robot Bot chassis to serve as your autonomous courier.',
        nexoLine: 'This AMR carries payloads autonomously across mapped warehouse aisles.',
        highlightInventoryId: 'differential_robot_bot',
        targetTypeId: 'differential_robot_bot',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'AMR deployed! Add the 2D LiDAR Scanner next.',
        mistakeHint: 'Add Differential Robot Bot from Inventory.',
      },
      {
        id: 'm13p-s2',
        title: 'Mount 2D LiDAR Scanner',
        instruction: 'Place a 2D LiDAR Scanner to detect crates, racks, and dynamic hazards.',
        nexoLine: '360° range scans enable safe braking and dynamic detour replanning.',
        highlightInventoryId: 'lidar_scanner_2d',
        targetTypeId: 'lidar_scanner_2d',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'LiDAR mounted! Add the Delivery Station next.',
        mistakeHint: 'Add 2D LiDAR Scanner from Inventory.',
      },
      {
        id: 'm13p-s3',
        title: 'Place Delivery Station',
        instruction: 'Add a Delivery Station marking the robot target drop-off bay.',
        nexoLine: 'Target stations serve as goal nodes for your A* route planner.',
        highlightInventoryId: 'delivery_station',
        targetTypeId: 'delivery_station',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Delivery bay placed! Add the Charging Dock next.',
        mistakeHint: 'Add Delivery Station from Inventory.',
      },
      {
        id: 'm13p-s4',
        title: 'Place Charging Dock',
        instruction: 'Add a Charging Dock so the AMR returns automatically after delivery.',
        nexoLine: 'Docking completes the full autonomous mission lifecycle.',
        highlightInventoryId: 'charging_dock',
        targetTypeId: 'charging_dock',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Dock placed! Wire ≥3 clean links next.',
        mistakeHint: 'Add Charging Dock from Inventory.',
      },
      {
        id: 'm13p-s5',
        title: 'Wire Robotics Links (≥3)',
        instruction: 'Connect at least 3 clean wires across robot, LiDAR, dock, and delivery station.',
        nexoLine: 'Verify clean connections before launching the warehouse mission.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Warehouse arena links complete! Run your firmware next.',
        mistakeHint: 'Add at least 3 jumper wires.',
      },
      {
        id: 'm13p-s6',
        title: 'Run Autonomous Delivery Mission',
        instruction: 'Compile & Run your code and execute a full A* delivery + PID check in the Robotics Arena Console.',
        nexoLine: 'Block an aisle mid-route to verify A* replanning and safe OBSTACLE_HOLD braking.',
        checkType: 'code_ran',
        successLine: 'Autonomous Warehouse Delivery Robot verified!',
        mistakeHint: 'Click Compile & Run.',
      },
    ],
    milestones: [
      'Deploy AMR robot, LiDAR, racks & stations',
      'Compute optimal A* routes around obstacles',
      'Verify emergency stop safety thresholds',
      'Tune PID loop (<10% overshoot)',
      'Execute delivery + return-to-dock mission',
    ],
    skills: ['A* Planning', 'LiDAR Safety', 'PID Control', 'Autonomous Delivery'],
    xpReward: 0,
  },
};
