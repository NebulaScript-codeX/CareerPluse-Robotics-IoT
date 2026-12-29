export type ModuleId =
  | 'module-01'
  | 'module-02'
  | 'module-03'
  | 'module-04'
  | 'module-05'
  | 'module-06'
  | 'module-07'
  | 'module-08'
  | 'module-09'
  | 'module-10'
  | 'module-11'
  | 'module-12'
  | 'module-13'
  | 'module-14'
  | 'module-15'
  | 'module-16'
  | 'module-17'
  | 'module-18';

export type ComponentCategory =
  | 'power'
  | 'passive'
  | 'outputs'
  | 'inputs'
  | 'connections'
  | 'boards'
  | 'instruments'
  | 'sensors';

export type ComponentTypeId =
  | 'supply_5v'
  | 'supply_3v3'
  | 'battery_9v'
  | 'battery_4aa'
  | 'dc_bench_psu'
  | 'ground_node'
  | 'resistor_100'
  | 'resistor_220'
  | 'resistor_330'
  | 'resistor_1k'
  | 'resistor_10k'
  | 'capacitor_100u'
  | 'diode_1n4007'
  | 'led_red'
  | 'led_green'
  | 'led_yellow'
  | 'led_rgb'
  | 'buzzer'
  | 'oled_display'
  | 'lcd_16x2'
  | 'dc_motor'
  | 'servo_sg90'
  | 'push_button'
  | 'toggle_switch'
  | 'potentiometer'
  | 'wire_mm'
  | 'wire_mf'
  | 'wire_ff'
  | 'pin_header'
  | 'jst_connector'
  | 'breadboard'
  | 'arduino_uno'
  | 'arduino_nano'
  | 'arduino_mega'
  | 'esp32_devkit'
  | 'nodemcu_esp8266'
  | 'rpi_pico'
  | 'stm32_bluepill'
  | 'rpi_4'
  | 'multimeter'
  | 'oscilloscope'
  | 'logic_analyzer'
  | 'analog_sensor'
  | 'digital_sensor'
  | 'dht11_sensor'
  | 'dht22_sensor'
  | 'bme280_sensor'
  | 'pir_sensor'
  | 'hc_sr04'
  | 'tof_vl53l0x'
  | 'ir_obstacle_module'
  | 'ldr_module'
  | 'photodiode_module'
  | 'tt_gear_motor'
  | 'servo_mg996r'
  | 'stepper_28byj'
  | 'stepper_nema17'
  | 'l298n_driver'
  | 'l293d_ic'
  | 'a4988_driver'
  | 'drv8825_driver'
  | 'rotary_encoder'
  | 'robot_wheel'
  | 'motor_mount'
  | 'chassis_aluminum'
  | 'chassis_acrylic'
  | 'caster_wheel'
  | 'spur_gear_small'
  | 'spur_gear_large'
  | 'compound_gearbox'
  | 'bearing_608'
  | 'shaft_coupler'
  | 'revolute_joint'
  | 'prismatic_joint'
  | 'end_effector_gripper'
  | 'fastener_kit'
  | 'servo_bracket'
  | 'standoff_spacer'
  | 'robot_arm_6dof'
  | 'line_sensor_array'
  | 'mobile_robot_base'
  | 'voltage_regulator_5v'
  | 'terminal_block'
  | 'bracket_l'
  | 'bracket_u'
  | 'omni_wheel'
  | 'mecanum_wheel'
  | 'ball_caster'
  | 'wheel_hub_hex'
  | 'worm_gear'
  | 'bevel_gear_pair'
  | 'planetary_gearbox'
  | 'linear_actuator'
  | 'arm_link_aluminum'
  | 'digital_caliper'
  | 'threaded_rod_kit'
  | 'continuous_servo'
  | 'tb6612fng_driver'
  | 'pca9685_servo_driver'
  | 'mpu6050_imu'
  | 'relay_module_5v'
  | 'boost_converter'
  | 'keypad_4x4'
  | 'iot_gateway'
  | 'wifi_router'
  | 'wifi_access_point'
  | 'edge_computer'
  | 'cloud_server'
  | 'mqtt_broker_node'
  | 'smart_relay_module'
  | 'smart_home_hub'
  | 'ble_beacon'
  | 'wearable_sensor'
  | 'zigbee_coordinator'
  | 'zigbee_router'
  | 'lora_node'
  | 'lorawan_gateway'
  | 'soil_moisture_sensor'
  | 'gas_mq2_sensor'
  // Module 09: Cloud IoT & Live Monitoring
  | 'telemetry_streamer'
  | 'rest_api_server'
  | 'timeseries_db_node'
  | 'dashboard_display'
  | 'alert_notifier'
  | 'bh1750_light_sensor'
  // Module 10: Smart Home Automation
  | 'smart_bulb'
  | 'smart_ceiling_fan'
  | 'smart_ac_unit'
  | 'smart_plug'
  | 'smart_door_lock'
  | 'rfid_reader_rc522'
  | 'energy_meter_pzem'
  // Module 11: Industrial IoT (IIoT)
  | 'industrial_motor_3ph'
  | 'conveyor_belt_unit'
  | 'plc_controller'
  | 'vibration_sensor'
  | 'pressure_sensor_ind'
  | 'proximity_inductive'
  | 'scada_hmi_panel'
  // Module 12: IoT Cybersecurity
  | 'secure_element_atecc'
  | 'tls_firewall_gw'
  | 'cert_authority_node'
  | 'ota_update_server'
  | 'siem_monitor_node'
  | 'hsm_key_vault'
  // Module 13: Autonomous Robotics
  | 'lidar_scanner_2d'
  | 'differential_robot_bot'
  | 'warehouse_rack'
  | 'delivery_station'
  | 'charging_dock'
  | 'obstacle_crate'
  // Module 14: ROS 2 & Robotics Simulation
  | 'ros2_compute_unit'
  | 'dds_broker_switch'
  | 'ros2_lidar_3d'
  | 'ros2_urdf_arm'
  | 'gazebo_sim_beacon'
  | 'ros2_mobile_base'
  | 'imu_9dof_sensor'
  // Module 15: AI-Powered Robotics
  | 'edge_ai_jetson'
  | 'stereo_depth_camera'
  | 'vision_ring_light'
  | 'ai_sorting_bin'
  | 'smart_camera_sensor'
  | 'object_token_red'
  | 'object_token_blue'
  // Module 16: Industrial Robotics
  | 'industrial_arm_6axis'
  | 'vacuum_gripper_tool'
  | 'robot_controller_cab'
  | 'safety_light_curtain'
  | 'estop_pedestal'
  | 'safety_fence_panel'
  | 'pallet_workcell_table'
  // Module 17: Digital Twin Engineering
  | 'dt_sync_gateway'
  | 'dt_turbine_asset'
  | 'dt_cnc_spindle'
  | 'dt_thermal_camera'
  | 'dt_telemetry_mirror'
  | 'dt_current_clamp'
  | 'dt_fault_injector'
  // Module 18: Advanced Autonomous Systems
  | 'quadcopter_uav'
  | 'swarm_leader_bot'
  | 'swarm_follower_bot'
  | 'smart_traffic_node'
  | 'solar_weather_mast'
  | 'agri_valve_actuator'
  | 'drone_landing_pad';

export interface TerminalDef {
  id: string;
  label: string;
  role: 'power' | 'ground' | 'anode' | 'cathode' | 'passive' | 'gpio' | 'pwm' | 'adc' | 'signal' | 'probe_pos' | 'probe_neg';
  /** Local offset relative to component root pivot (bottom-center) */
  position: [number, number, number];
  voltage?: number;
  description: string;
  pinNumber?: number; // e.g., Arduino D9 = 9, A0 = 100
  capabilities?: string[];
}

export interface ComponentSpec {
  id: ComponentTypeId;
  name: string;
  shortName: string;
  category: ComponentCategory;
  summary: string;
  whatIsIt: string;
  workingPrinciple: string;
  characteristics: { label: string; value: string }[];
  applications: string[];
  safetyNotes: string[];
  commonMistakes?: string[];
  compatibility?: string;
  symbolKey: string;
  colorBands?: string[]; // Hex or band name for resistors
  defaultResistance?: number;
  forwardVoltage?: number;
  maxCurrentMa?: number;
  voltageOutput?: number;
  defaultQty: number;
  placeable: boolean;
  terminals: TerminalDef[];
  footprintSize: [number, number]; // [x, z] spacing on bench
}

export interface PlacedComponent {
  instanceId: string;
  typeId: ComponentTypeId;
  label: string;
  position: [number, number, number];
  rotationY: number;
  /** Dynamic properties */
  resistanceOhms?: number;
  switchClosed?: boolean;
  buttonPressed?: boolean;
  potPosition?: number; // 0..1
  sensorValue?: number; // 0..1 (e.g., light / temp ratio)
  digitalSensorHigh?: boolean;
  voltageSource?: number;
  faulty?: boolean; // Used for open-circuit troubleshooting labs
  locked?: boolean;
  /** Simulated runtime telemetry populated by solver */
  simState?: {
    currentMa: number;
    voltageDrop: number;
    powerMw: number;
    litIntensity: number; // 0..1
    reverseBiased: boolean;
    overCurrent: boolean;
    shorted: boolean;
    active: boolean;
  };
}

export interface WireConnection {
  id: string;
  fromInstanceId: string;
  fromTerminalId: string;
  toInstanceId: string;
  toTerminalId: string;
  color: string;
  wireType: 'wire_mm' | 'wire_mf' | 'wire_ff';
  /** If true, wire looks present visually or has broken continuity for Lab 03 troubleshooting */
  broken?: boolean;
  currentMa?: number;
}

export interface MultimeterProbeState {
  mode: 'V_DC' | 'I_MA' | 'R_OHM' | 'CONT';
  redTarget?: { instanceId: string; terminalId: string };
  blackTarget?: { instanceId: string; terminalId: string };
  reading: number | null;
  unit: string;
  displayText: string;
  note: string;
}

export interface CircuitSimulationResult {
  valid: boolean;
  running: boolean;
  nodeVoltages: Record<string, number>; // terminalKey -> voltage
  netByTerminal: Record<string, string>; // terminalKey -> canonical net ID
  branchCurrentsMa: Record<string, number>; // instanceId -> mA
  componentStates: Record<string, NonNullable<PlacedComponent['simState']>>;
  totalCurrentMa: number;
  totalPowerMw: number;
  sourceVoltage: number;
  equivalentResistanceOhms: number | null;
  errors: string[];
  warnings: string[];
  shortCircuitDetected: boolean;
  openCircuitDetected: boolean;
  mcuPinVoltages: Record<number, number>;
  assumptions: string[];
}

export interface CircuitScenePreset {
  components: PlacedComponent[];
  wires: WireConnection[];
  defaultCode?: string;
  mcuType?: 'arduino_uno' | 'esp32_devkit';
}

export interface GuidedStep {
  id: string;
  title: string;
  instruction: string;
  nexoLine: string;
  /** Component type to highlight in inventory */
  highlightInventoryId?: ComponentTypeId;
  /** Component instance ID or type to point NEXO arm toward in 3D */
  targetInstanceId?: string;
  targetTypeId?: ComponentTypeId;
  /** Camera focus hint [pos, target] */
  cameraPreset?: 'overview' | 'breadboard' | 'mcu' | 'closeup' | 'multimeter';
  /** Step validation predicate key */
  checkType:
    | 'inventory_selected'
    | 'component_placed'
    | 'component_clicked'
    | 'wire_count'
    | 'wire_between_types'
    | 'simulation_running'
    | 'led_lit'
    | 'multimeter_used'
    | 'fault_repaired'
    | 'code_ran'
    | 'pwm_active'
    | 'adc_read'
    | 'manual_ack';
  checkArg?: string | number;
  /** Optional steps do not affect mandatory lab completion percentage or eligibility */
  optional?: boolean;
  /** Minimum count for component_placed checks when multiple identical parts are required */
  minCount?: number;
  /** Compatible component type IDs that satisfy this step (single source of truth shared with validationEngine) */
  acceptTypes?: ComponentTypeId[];
  successLine: string;
  mistakeHint: string;
}

export interface ValidationRuleResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PracticalActivity {
  practicalId: string;
  moduleId: ModuleId;
  lessonId: string;
  number: string;
  title: string;
  objective: string;
  duration: string;
  requiresCode: boolean;
  defaultCode?: string;
  initialScene: CircuitScenePreset;
  availableInventory: ComponentTypeId[];
  guidedSteps: GuidedStep[];
  freeBuildNotes: string[];
  simulationRules: string[];
  validationCriteria: {
    id: string;
    label: string;
    checkKey: string;
  }[];
  skills?: string[];
  xpReward: number;
}

export interface KnowledgeCheck {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonContentSection {
  heading: string;
  body: string;
  keyPoints?: string[];
  formula?: { label: string; expression: string; note: string };
}

export interface CourseLesson {
  lessonId: string;
  moduleId: ModuleId;
  number: string;
  title: string;
  duration: string;
  summary: string;
  learningObjectives: string[];
  learningMission?: string;
  realWorldApplications?: string[];
  commonMistakes?: string[];
  contentSections: LessonContentSection[];
  componentReferences: ComponentTypeId[];
  interactiveDemoType:
    | 'ohms_law'
    | 'component_gallery'
    | 'breadboard_map'
    | 'series_parallel'
    | 'signal_pwm'
    | 'troubleshoot_preview'
    | 'arduino_pinout'
    | 'esp32_pinout'
    | 'gpio_toggle'
    | 'button_pullup'
    | 'pwm_adc'
    | 'cpp_structure';
  knowledgeChecks: KnowledgeCheck[];
  associatedPracticalId?: string;
  completionCriteria: string;
  xpReward: number;
}

export interface AssessmentHintTier {
  level: 1 | 2 | 3;
  title: string;
  clue: string;
  diagnosticAction: 'scan_nodes' | 'highlight_principle' | 'show_reading' | 'pulse_region';
  penaltyPoints: number;
}

export type AssessmentQuestionKind =
  | 'select_component'
  | 'build_circuit'
  | 'build_verify'
  | 'wire_circuit'
  | 'measure_voltage'
  | 'repair_fault'
  | 'troubleshoot_3d'
  | 'calculate_verify'
  | 'identify_pin'
  | 'identify_3d'
  | 'drag_architecture'
  | 'sequence_build'
  | 'match_components'
  | 'param_config'
  | 'data_interpret'
  | 'circuit_reading'
  | 'code_gpio'
  | 'code_pwm'
  | 'code_debug'
  | 'read_adc'
  | 'scenario_decision';

export type Inspect3DModelId =
  | 'esp32_devkit'
  | 'arduino_uno'
  | 'rfid_reader_rc522'
  | 'plc_controller'
  | 'secure_gateway'
  | 'autonomous_robot'
  | 'ros2_compute_rig'
  | 'edge_ai_camera_unit'
  | 'industrial_arm_cell'
  | 'digital_twin_turbine'
  | 'quadcopter_uav_rig';

export interface Identify3DConfig {
  modelId: Inspect3DModelId;
  modelTitle: string;
  targetPartId: string;
  targetPartLabel: string;
  availableParts: { id: string; label: string; region: string }[];
  cameraHint?: { pos: [number, number, number]; target?: [number, number, number] };
}

export interface OrderingItem {
  id: string;
  label: string;
  subtitle?: string;
  badge?: string;
}

export interface MatchPairConfig {
  items: { id: string; label: string; typeId?: ComponentTypeId; detail?: string }[];
  functions: { id: string; label: string }[];
  correctMap: Record<string, string>; // itemId -> functionId
}

export interface ParamControlSpec {
  id: string;
  label: string;
  kind: 'slider' | 'select' | 'toggle';
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue: number | string | boolean;
  options?: { value: string; label: string }[];
  targetMin?: number;
  targetMax?: number;
  expectedValue?: string | boolean;
  requirementLabel: string;
}

export interface TelemetryChartConfig {
  chartType: 'line_anomaly' | 'vibration_rms' | 'pid_response';
  title: string;
  xLabel: string;
  yLabel: string;
  threshold?: number;
  thresholdLabel?: string;
  series: { label: string; color: string; points: { x: number; y: number }[] }[];
  highlightWindow?: { xStart: number; xEnd: number; label: string };
  annotations?: { x: number; y: number; text: string }[];
}

export interface SchematicReadingConfig {
  schematicId: 'plc_seal_in' | 'amr_diff_drive';
  title: string;
  caption: string;
}

export interface AssessmentCheckResult {
  id: string;
  label: string;
  status: 'ok' | 'pending' | 'error';
  detail?: string;
}

export interface AssessmentQuestion {
  id: string;
  number: string;
  title: string;
  kind: AssessmentQuestionKind;
  prompt: string;
  scenario: CircuitScenePreset;
  availableInventory: ComponentTypeId[];
  requiresCode?: boolean;
  codeLanguage?: FirmwareLanguage;
  defaultCode?: string;
  codeEvalRules?: {
    requireCompiled?: boolean;
    requiredSerialSubstrings?: string[];
    requiredPinDigital?: { pin: number; value: 0 | 1 }[];
    requiredPinMode?: { pin: number; mode: 'INPUT' | 'OUTPUT' | 'INPUT_PULLUP' }[];
    requireMqttEvent?: boolean;
    requireWifiConnected?: boolean;
    description: string;
  };
  /** Answer options for component selection / pin identification / calculation / scenario / troubleshoot */
  selectableOptions?: { id: string; label: string; detail?: string }[];
  correctOptionId?: string;
  reasoningPrompt?: string;
  reasoningOptions?: { id: string; label: string }[];
  correctReasoningId?: string;
  numericTarget?: { label: string; expected: number; tolerance: number; unit: string };
  validationRules?: { id: string; label: string; checkKey: string }[];
  /** Interactive 3D object picking config */
  identify3D?: Identify3DConfig;
  /** Drag-and-drop architecture or process sequence config */
  orderingItems?: OrderingItem[];
  correctOrder?: string[];
  orderingDirection?: 'horizontal' | 'vertical';
  /** Match the component to function config */
  matchConfig?: MatchPairConfig;
  /** Interactive parameter configuration sliders/toggles/selects */
  paramControls?: ParamControlSpec[];
  paramPreviewMode?: 'lighting_lux' | 'security_posture' | 'pid_step';
  /** Telemetry chart for data interpretation questions */
  telemetryChart?: TelemetryChartConfig;
  /** Crisp SVG schematic diagram for circuit reading questions */
  schematicReading?: SchematicReadingConfig;
  /** Wiring check links for wire_circuit questions */
  requiredWireLinks?: {
    id: string;
    label: string;
    fromTypeId: ComponentTypeId;
    fromTerminalId: string;
    toTypeId: ComponentTypeId;
    toTerminalId: string;
  }[];
  /** Fault diagnosis target for troubleshoot_3d */
  troubleshootConfig?: {
    faultComponentId?: string;
    requireWireRepair?: boolean;
    faultLabel: string;
  };
  /** Required exact component counts for enhanced build_verify questions */
  requiredComponents?: {
    id: string;
    label: string;
    acceptedTypes: ComponentTypeId[];
    minCount?: number;
  }[];
  maxPoints: number;
  hints: AssessmentHintTier[];
  explanation: string;
  recommendation?: string;
  skillsTested?: string[];
}

export interface ModuleAssessment {
  assessmentId: string;
  moduleId: ModuleId;
  title: string;
  description: string;
  passScorePercent: number;
  maxAttempts: number;
  questions: AssessmentQuestion[];
  xpReward: number;
}

export interface MiniProject {
  projectId: string;
  moduleId: ModuleId;
  title: string;
  subtitle: string;
  projectBrief: string;
  problemStatement?: string;
  realWorldApplication?: string;
  suggestedArchitecture?: string[];
  availableInventory: ComponentTypeId[];
  initialScene: CircuitScenePreset;
  defaultCode: string;
  technicalRequirements: string[];
  codingRequirements: string[];
  optionalHints: { title: string; detail: string }[];
  validationRuleKeys: { id: string; label: string; description: string }[];
  guidedSteps?: GuidedStep[];
  skills?: string[];
  milestones?: string[];
  xpReward: number;
}

export interface CourseModule {
  moduleId: ModuleId;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  duration: string;
  level: string;
  lessons: CourseLesson[];
  practicalActivities: PracticalActivity[];
  assessment: ModuleAssessment;
  miniProject: MiniProject;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
}

export interface AssessmentAttemptRecord {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  hintsUsed: number;
  incorrectAttempts: number;
  questionResults: {
    questionId: string;
    passed: boolean;
    earnedPoints: number;
    hintsUsed: number;
    attempts: number;
  }[];
  completedAt: string;
}

export interface SavedWorkbenchState {
  components: PlacedComponent[];
  wires: WireConnection[];
  code: string;
  savedAt: string;
}

export type LabCompletionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'VALIDATING'
  | 'READY_TO_COMPLETE'
  | 'COMPLETED';

export interface LabProgressRecord {
  labId: string;
  kind: 'practical' | 'project' | 'environment';
  moduleId: ModuleId;
  lessonId?: string;
  status: LabCompletionStatus;
  completedSteps: string[];
  pendingSteps: string[];
  failedValidations?: { id: string; label: string; detail: string }[];
  validationSummary: { id: string; label: string; passed: boolean; detail?: string }[];
  percent: number;
  buildMode?: 'guided' | 'free';
  xpAwarded?: boolean;
  xpAwardedAt?: string;
  nexoState?: {
    stepId: string;
    stepIdx: number;
    phase: string;
    paused: boolean;
    completedStepIds: string[];
    hintsUsed: number;
    updatedAt: string;
  };
  labState?: Record<string, unknown>;
  updatedAt: string;
  completedAt?: string;
}

export interface StudentProgress {
  xp: number;
  level: number;
  completedLessons: string[];
  readLessons: string[];
  completedActivities?: Record<string, string[]>;
  passedKnowledgeChecks: Record<string, boolean>;
  completedPracticals: string[];
  labProgress?: Record<string, LabProgressRecord>;
  assessments: Record<string, AssessmentAttemptRecord>;
  assessmentAttemptHistory: Record<string, AssessmentAttemptRecord[]>;
  completedProjects: string[];
  unlockedAchievements: string[];
  inspectedComponents: ComponentTypeId[];
  savedWorkbenches: Record<string, SavedWorkbenchState>;
  lastRoute?: {
    view: 'dashboard' | 'course-map' | 'lesson' | 'practical' | 'assessment' | 'projects' | 'capstones' | 'project' | 'studio';
    moduleId: ModuleId;
    itemId?: string;
  };
}

export type FirmwareLanguage =
  | 'arduino_cpp'
  | 'embedded_cpp'
  | 'esp32_cpp'
  | 'micropython'
  | 'javascript';

export interface SimulatedMqttEvent {
  id: string;
  time: string;
  kind: 'connect' | 'publish' | 'subscribe' | 'disconnect';
  topic?: string;
  payload?: string;
  qos?: 0 | 1 | 2;
  broker?: string;
  clientId?: string;
}

export interface McuRuntimeState {
  running: boolean;
  compiled: boolean;
  compileError: string | null;
  compileErrorLine: number | null;
  warnings?: { line: number; message: string }[];
  pinModes: Record<number, 'INPUT' | 'INPUT_PULLUP' | 'OUTPUT'>;
  pinDigital: Record<number, 0 | 1>;
  pinPwm: Record<number, number>; // 0..255
  pinVoltage: Record<number, number>;
  servoAngles?: Record<number, number>;
  serialLines: string[];
  millisElapsed: number;
  loopIterations: number;
  boardType: 'arduino_uno' | 'esp32_devkit';
  logicVoltage: number;
  language?: FirmwareLanguage;
  runtimeLabel?: string;
  wifiStatus?: { connected: boolean; ssid?: string; ip?: string; rssi?: number };
  mqttEvents?: SimulatedMqttEvent[];
}
