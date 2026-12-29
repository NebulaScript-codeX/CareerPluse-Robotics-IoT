import { CapstoneId, WorkspaceTab } from '../types/studio';

export interface HelpTopic {
  category: string;
  summary: string;
  hints: string[];
  exampleSnippet?: string;
  targetTab?: WorkspaceTab;
}

export const HELP_CATEGORIES: string[] = [
  'Project Requirements',
  'Engineering Concepts',
  'Component Guide',
  'System Architecture',
  'Code Assistance',
  'Debugging',
  'Simulation Controls',
  'Testing',
  'Documentation',
  'Submission',
];

export function getDefaultCategoryForTab(tab: WorkspaceTab): string {
  switch (tab) {
    case 'overview':
      return 'Project Requirements';
    case 'design':
    case 'simulation':
      return 'Simulation Controls';
    case 'components':
      return 'Component Guide';
    case 'code':
      return 'Code Assistance';
    case 'telemetry':
    case 'diagnostics':
      return 'Debugging';
    case 'testing':
      return 'Testing';
    case 'documentation':
      return 'Documentation';
    case 'evidence':
    case 'submission':
      return 'Submission';
    default:
      return 'Engineering Concepts';
  }
}

export function getHelpTopic(capstoneId: CapstoneId, category: string): HelpTopic {
  const byCapstone: Record<CapstoneId, Record<string, HelpTopic>> = {
    warehouse: {
      'Project Requirements': {
        category,
        summary: 'Deliver payload packages safely from staging to the assigned bay with zero collisions using differential-drive navigation and LiDAR feedback.',
        hints: [
          'Verify LiDAR sensor range is at least 3.0 m before running avoidance scenarios.',
          'Enable Obstacle Avoidance and test with Dynamic Aisle Obstacle toggled on.',
          'Run until the robot reaches 100% / Delivered before running the Validation Suite.',
        ],
        targetTab: 'overview',
      },
      'Engineering Concepts': {
        category,
        summary: 'Autonomous Mobile Robots fuse wheel odometry with 2D LiDAR range scans to detect obstacles and compute collision-free paths.',
        hints: [
          'A* safe detour evaluates clearance margins around blocked aisle segments.',
          'Higher max speed reduces cycle time but raises stopping distance and BLDC thermal load.',
          'Track Front, Left, and Right LiDAR sectors inside Telemetry while turning.',
        ],
        targetTab: 'simulation',
      },
      'Component Guide': {
        category,
        summary: 'Key AMR modules: dual BLDC traction motors, 360° solid-state LiDAR, ultrasonic bumper array, lift actuator, and 48V LiFePO₄ pack.',
        hints: [
          'Disable/enable modules inside the Components tab to check system integrity checks.',
          'Monitor BLDC current draw and LiDAR turret RPM inside the Diagnostics tab.',
        ],
        targetTab: 'components',
      },
      'System Architecture': {
        category,
        summary: 'Sensors (LiDAR/Encoders) → Path Planner (A* / Greedy) → Motor Controller (BLDC) → Telemetry & Safety Brake Layer.',
        hints: [
          'Keep your sensing range wider than stopping distance at max configured velocity.',
          'Include a block diagram or screenshot from Simulation inside Section 08 of your report.',
        ],
        targetTab: 'design',
      },
      'Code Assistance': {
        category,
        summary: 'Edit navigation constants inside Monaco Code Studio and click Apply to Simulation. Only safe supported constants are parsed into the live runtime.',
        hints: [
          'Hint 1: Check MAX_SPEED (0.8–4.0 m/s) and SENSOR_RANGE (2.0–7.5 m).',
          'Hint 2: Set OBSTACLE_AVOIDANCE = true and PLANNER = "astar" for dynamic detouring.',
          'Note: Suggested reference snippets never overwrite your saved buffer automatically.',
        ],
        exampleSnippet: `// Reference parameter format (student decides final values)\nconstexpr float MAX_SPEED = 2.4;\nconstexpr float SENSOR_RANGE = 4.5;\nconstexpr bool OBSTACLE_AVOIDANCE = true;\nconstexpr char TARGET_BAY[] = "Bay C";`,
        targetTab: 'code',
      },
      Debugging: {
        category,
        summary: 'If collisions occur or navigation stalls, inspect the Console logs, Front LiDAR clearance, and Actuator thermal/current telemetry.',
        hints: [
          'Direct Line planner intentionally disables safe aisle detouring — use it to reproduce collision tests.',
          'Check Diagnostics → Wireless RTT if simulated DDS latency spikes under RF congestion.',
          'Save a Console Log snapshot to Evidence whenever you isolate and fix a fault.',
        ],
        targetTab: 'diagnostics',
      },
      'Simulation Controls': {
        category,
        summary: 'Use Space to Run/Pause and R to Reset. Orbit with left-drag, pan with right-drag, and use camera presets in the bottom viewport dock.',
        hints: [
          'Toggle Wireframe, Grid, or Axes overlays to inspect geometry and alignment.',
          'Use Capture to save crisp 3D PNG screenshots directly into Evidence & PDF exports.',
        ],
        targetTab: 'simulation',
      },
      Testing: {
        category,
        summary: 'Validation checks read live runtime snapshots—never hardcoded pass flags.',
        hints: [
          'Complete a full collision-free delivery run before clicking Run Validation Suite.',
          'Confirm LiDAR range >= 3.0 m and at least 4 modules remain enabled.',
        ],
        targetTab: 'testing',
      },
      Documentation: {
        category,
        summary: 'Use the 22-section engineering report template to document objectives, specs, simulation methodology, test results, and limitations.',
        hints: [
          'Expand to the full 22-section format inside Documentation.',
          'Attach captured screenshots and click Sync Data before exporting PDF.',
        ],
        targetTab: 'documentation',
      },
      Submission: {
        category,
        summary: 'Submitting freezes an immutable revision snapshot for the Reviewer Workspace. Reviewers evaluate all 8 rubric criteria before approval.',
        hints: [
          'Pass all validation checks before submitting a revision.',
          'If a reviewer requests changes, update your code/docs and resubmit a new revision.',
        ],
        targetTab: 'submission',
      },
    },
    agriculture: {
      'Project Requirements': {
        category,
        summary: 'Build a multi-zone precision irrigation network that reacts accurately to dry/wet conditions with traceable sensor-to-actuator events.',
        hints: [
          'Maintain a hysteresis band of at least 12% between low trigger and high cutoff.',
          'Run the Drought scenario long enough for at least one valve transition event.',
        ],
        targetTab: 'overview',
      },
      'Engineering Concepts': {
        category,
        summary: 'Hysteresis prevents pump chatter: irrigation engages below Low Threshold and stays active until soil moisture reaches High Threshold.',
        hints: [
          'Evaporation rate increases sharply during Heatwave scenario.',
          'Overwatered scenario verifies automatic cutoff safety logic.',
        ],
        targetTab: 'simulation',
      },
      'Component Guide': {
        category,
        summary: 'Includes capacitive soil moisture probes, solar LoRaWAN gateway (ESP32), booster pump, and 4 zone solenoid valves.',
        hints: [
          'Inspect individual zone valve states in the right inspector panel.',
          'Use Diagnostics to monitor solar battery bank SoC and LoRaWAN 868 MHz RTT.',
        ],
        targetTab: 'components',
      },
      'System Architecture': {
        category,
        summary: 'Field Sensors → LoRaWAN Node / ESP32 Controller → Threshold Rule Engine → Booster Pump & Solenoid Manifold.',
        hints: [
          'Document sensor placement and irrigation zone IDs (A–D) in your report.',
        ],
        targetTab: 'design',
      },
      'Code Assistance': {
        category,
        summary: 'Modify moisture thresholds and pump flow constants inside Code Studio and apply to the live field simulation.',
        hints: [
          'Hint 1: Ensure MOISTURE_HIGH - MOISTURE_LOW >= 12 to satisfy hysteresis validation.',
          'Hint 2: Keep AUTO_IRRIGATION = true for closed-loop threshold control.',
        ],
        exampleSnippet: `// Reference irrigation constants\nconst MOISTURE_LOW = 34;   // % trigger\nconst MOISTURE_HIGH = 62;  // % cutoff\nconst FLOW_RATE_LPM = 14;\nconst AUTO_IRRIGATION = true;`,
        targetTab: 'code',
      },
      Debugging: {
        category,
        summary: 'Check Traceable Event Count, Pump state, and Zone Valve Overrides if crops dry out or saturate.',
        hints: [
          'Switch Valve Override back to AUTO after testing manual overrides.',
          'Watch Diagnostics → Packet Loss under congested LoRaWAN RF conditions.',
        ],
        targetTab: 'diagnostics',
      },
      'Simulation Controls': {
        category,
        summary: 'Select Drought, Balanced, Overwatered, or Heatwave in the right Inspector to test response curves dynamically.',
        hints: [
          'Observe soil beds darkening in real time as moisture rises during watering.',
        ],
        targetTab: 'simulation',
      },
      Testing: {
        category,
        summary: 'Verify pump activation on dry soil, hysteresis stability (>=12% gap), and captured sensor-to-actuator events.',
        hints: [
          'Run Drought scenario first, then run Validation Suite.',
        ],
        targetTab: 'testing',
      },
      Documentation: {
        category,
        summary: 'Explain sensor calibration assumptions, evaporation dynamics, and alert escalation clearly inside your technical report.',
        hints: [
          'Include exported CSV diagnostics data or screenshots inside your Appendix.',
        ],
        targetTab: 'documentation',
      },
      Submission: {
        category,
        summary: 'Submit your validated revision to enter the Demo Review Queue where evaluators score all 8 criteria.',
        hints: [
          'Include a concise summary noting which environmental scenarios were tested.',
        ],
        targetTab: 'submission',
      },
    },
    factory: {
      'Project Requirements': {
        category,
        summary: 'Coordinate conveyor flow, 6-axis robotic arm assembly, deterministic QC inspection, fault detection, and validated recovery.',
        hints: [
          'Run until at least 3 units pass through the optical inspection gantry.',
          'Inject a fault scenario (e.g., Conveyor Jam or Defect Spike), then apply corrective action.',
        ],
        targetTab: 'overview',
      },
      'Engineering Concepts': {
        category,
        summary: 'A Digital Twin mirrors live PLC/cell state so operators can detect drift, jams, and servo overloads before cascading failure.',
        hints: [
          'Note: QC inspection in this prototype uses a deterministic score model — never claim live camera AI inference.',
          'Toggle the cyan Digital Twin wireframe overlay in the 3D scene to compare envelopes.',
        ],
        targetTab: 'simulation',
      },
      'Component Guide': {
        category,
        summary: '6-axis articulated arm (J1–J3 servos + parallel-jaw gripper), cleated conveyor drive, optical QC gantry, and PLC safety cell.',
        hints: [
          'Inspect servo torque load and thermal margins in Hardware Diagnostics.',
        ],
        targetTab: 'components',
      },
      'System Architecture': {
        category,
        summary: 'Conveyor Feed → Optical QC Gantry → 6-Axis Assembly Arm → Digital Twin Telemetry Bus → Fault Recovery Interlock.',
        hints: [
          'Map each fault scenario (jam, overload, defect spike, drift) to its corrective action.',
        ],
        targetTab: 'design',
      },
      'Code Assistance': {
        category,
        summary: 'Tune conveyor velocity, robot cycle multiplier, and QC acceptance threshold inside Code Studio.',
        hints: [
          'Hint 1: Higher inspectionThreshold increases defect rejection sensitivity.',
          'Hint 2: Keep conveyorSpeed synchronized with robotCycleSpeed to reduce bottlenecks.',
        ],
        exampleSnippet: `# Reference cell automation parameters\nCONVEYOR_SPEED = 1.6\nROBOT_CYCLE_SPEED = 1.1\nINSPECTION_THRESHOLD = 82\nSHOW_DIGITAL_TWIN = True`,
        targetTab: 'code',
      },
      Debugging: {
        category,
        summary: 'When a jam or arm overload triggers, inspect actuator current draw in Diagnostics and apply corrective recovery.',
        hints: [
          'After clicking Apply Corrective Action, verify Twin Sync returns above 95%.',
        ],
        targetTab: 'diagnostics',
      },
      'Simulation Controls': {
        category,
        summary: 'Use Isometric, Top, Side, and 2x Inspect camera tools to monitor gripper clearance and conveyor alignment.',
        hints: [
          'Toggle Wireframe or Axes in the 3D viewport dock for cell inspection.',
        ],
        targetTab: 'simulation',
      },
      Testing: {
        category,
        summary: 'All three factory checks evaluate real cycle count, fault detection evidence, and verified recovery synchronization.',
        hints: [
          'Remember to document your corrective action inside Documentation before submission.',
        ],
        targetTab: 'testing',
      },
      Documentation: {
        category,
        summary: 'Clearly document that QC inspection uses a deterministic score model and record all injected fault recovery tests.',
        hints: [
          'Export the formatted PDF report after capturing cell screenshots.',
        ],
        targetTab: 'documentation',
      },
      Submission: {
        category,
        summary: 'Submit a frozen revision for reviewer evaluation. Certificates remain marked DEMO until approved in the prototype workflow.',
        hints: [
          'Download the ZIP archive for an offline backup of your source and evidence.',
        ],
        targetTab: 'submission',
      },
    },
  };

  return (
    byCapstone[capstoneId][category] ??
    byCapstone[capstoneId]['Project Requirements']
  );
}
