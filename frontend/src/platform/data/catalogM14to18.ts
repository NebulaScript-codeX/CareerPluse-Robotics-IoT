import type { ComponentSpec, ComponentTypeId } from '../types/platform';

function makeSpec(
  id: ComponentTypeId,
  name: string,
  shortName: string,
  category: ComponentSpec['category'],
  summary: string,
  whatIsIt: string,
  workingPrinciple: string,
  characteristics: { label: string; value: string }[],
  applications: string[],
  footprintSize: [number, number],
  terminals: ComponentSpec['terminals'],
  symbolKey = 'sensor',
  defaultQty = 3,
  compatibility = 'ROS 2 Compute Unit, Edge AI Jetson, PLC Controller, ESP32 DevKit'
): ComponentSpec {
  return {
    id,
    name,
    shortName,
    category,
    summary,
    whatIsIt,
    workingPrinciple,
    characteristics,
    applications,
    safetyNotes: ['Simulated educational engineering asset — enforce physical guarding, e-stops, and flight safety checks in real deployments.'],
    compatibility,
    symbolKey,
    defaultQty,
    placeable: true,
    footprintSize,
    terminals,
  };
}

export const CATALOG_M14_TO_M18 = {
  // ═══ MODULE 14: ROS 2 & Robotics Simulation ═══
  ros2_compute_unit: makeSpec(
    'ros2_compute_unit', 'ROS 2 Compute Unit (DDS Host)', 'ROS 2 Host', 'boards',
    'Runs ROS 2 nodes, DDS discovery, TF2 transform trees, and Nav2 control stacks.',
    'An embedded Linux compute box dedicated to real-time robotics middleware and simulation orchestration.',
    'Exchanges typed messages across topics, services, and actions over UDP/DDS without a central master bottleneck.',
    [{ label: 'Middleware', value: 'ROS 2 Humble / DDS' }, { label: 'Compute', value: '8-Core ARM64' }, { label: 'Link', value: 'GbE + USB-C' }],
    ['Autonomous robot stacks', 'Gazebo twin orchestration', 'Multi-sensor fusion'], [1.5, 1.15],
    [
      { id: 'pwr', label: '12V', role: 'power', position: [-0.52, 0.18, 0.52], voltage: 12, description: 'Regulated 12V DC supply input.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.3, 0.18, 0.52], voltage: 0, description: 'System reference ground.' },
      { id: 'dds', label: 'DDS', role: 'signal', position: [0.18, 0.18, 0.52], description: 'DDS topic bus / Ethernet uplink.' },
      { id: 'tf', label: 'TF2', role: 'signal', position: [0.46, 0.18, 0.52], description: 'Transform broadcast interface.' },
    ], 'mcu', 2
  ),
  dds_broker_switch: makeSpec(
    'dds_broker_switch', 'DDS Discovery Ethernet Switch', 'DDS Switch', 'connections',
    'Routes multicast DDS discovery packets and QoS-tagged sensor streams between robot nodes.',
    'A deterministic Layer-2 industrial switch tuned for low-latency robotics publish/subscribe traffic.',
    'Forwards RTPS multicast announcements and prioritizes high-rate control topics via QoS profiles.',
    [{ label: 'Ports', value: '6x GbE RJ45' }, { label: 'Latency', value: '< 12 us' }, { label: 'QoS', value: 'Reliable / Best-Effort' }],
    ['Multi-node ROS 2 rigs', 'Swarm lab testbeds', 'Hardware-in-the-loop cells'], [1.6, 0.85],
    [
      { id: 'p1', label: 'P1', role: 'signal', position: [-0.55, 0.2, 0.36], description: 'DDS port 1.' },
      { id: 'p2', label: 'P2', role: 'signal', position: [-0.18, 0.2, 0.36], description: 'DDS port 2.' },
      { id: 'p3', label: 'P3', role: 'signal', position: [0.18, 0.2, 0.36], description: 'DDS port 3.' },
      { id: 'p4', label: 'P4', role: 'signal', position: [0.55, 0.2, 0.36], description: 'DDS port 4.' },
    ], 'mcu', 2
  ),
  ros2_lidar_3d: makeSpec(
    'ros2_lidar_3d', '3D Multi-Beam Spinning LiDAR', '3D LiDAR', 'sensors',
    'Publishes high-density PointCloud2 frames on `/points` for 3D mapping and obstacle detection.',
    'A 16-channel rotating time-of-flight laser scanner producing volumetric range scans.',
    'Fires pulsed infrared lasers across 16 vertical elevation angles while rotating at 10–20 Hz.',
    [{ label: 'Channels', value: '16 Beams' }, { label: 'Range', value: '0.4–50 m' }, { label: 'Topic', value: '/points (PointCloud2)' }],
    ['3D SLAM & localization', 'Outdoor autonomous vehicles', 'Warehouse safety zoning'], [1.05, 1.05],
    [
      { id: 'vcc', label: '12V', role: 'power', position: [-0.34, 0.14, 0.44], voltage: 12, description: '12V rotor & laser power.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.1, 0.14, 0.44], voltage: 0, description: 'Ground.' },
      { id: 'eth', label: 'SCAN', role: 'signal', position: [0.28, 0.14, 0.44], description: 'PointCloud2 Ethernet stream.' },
    ], 'sensor', 2
  ),
  ros2_urdf_arm: makeSpec(
    'ros2_urdf_arm', 'URDF 6-DOF Articulated Manipulator', 'URDF Arm', 'outputs',
    'Visualizes URDF link/joint hierarchies with real-time `/joint_states` forward kinematics.',
    'A desktop 6-axis articulated arm rigged with named base, shoulder, elbow, and wrist frames.',
    'Applies Denavit-Hartenberg transforms from joint angle topics to position each rigid link and gripper.',
    [{ label: 'DOF', value: '6 Revolute' }, { label: 'Reach', value: '0.62 m' }, { label: 'Topic', value: '/joint_states' }],
    ['MoveIt planning validation', 'URDF/Xacro verification', 'Kinematics debugging'], [1.5, 1.5],
    [
      { id: 'vcc', label: '24V', role: 'power', position: [-0.46, 0.16, 0.56], voltage: 24, description: '24V actuator bus.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.2, 0.16, 0.56], voltage: 0, description: 'Ground.' },
      { id: 'jnt', label: 'JNT', role: 'signal', position: [0.34, 0.16, 0.56], description: 'JointState / trajectory bus.' },
    ], 'servo', 2
  ),
  gazebo_sim_beacon: makeSpec(
    'gazebo_sim_beacon', 'Gazebo /clock & TF2 World Anchor', 'TF Anchor', 'instruments',
    'Defines the fixed `map` / `world` reference frame and synchronizes simulated `/clock` ticks.',
    'A calibrated fiducial pedestal anchoring TF2 coordinate trees inside Gazebo and RViz.',
    'Broadcasts static parent transforms and deterministic simulation time so physics and nodes stay locked.',
    [{ label: 'Frame', value: 'map -> odom' }, { label: 'Clock', value: '1000 Hz sim' }, { label: 'Marker', value: 'AprilTag ID0' }],
    ['TF tree alignment', 'Deterministic replay', 'Sim-to-real calibration'], [1.0, 1.0],
    [
      { id: 'clk', label: 'CLK', role: 'signal', position: [-0.26, 0.14, 0.4], description: 'Simulation /clock reference.' },
      { id: 'tf', label: 'TF', role: 'signal', position: [0.26, 0.14, 0.4], description: 'Static world transform link.' },
    ], 'sensor', 2
  ),
  ros2_mobile_base: makeSpec(
    'ros2_mobile_base', 'ROS 2 Nav2 Differential Mobile Base', 'Nav2 Base', 'outputs',
    'Subscribes to `/cmd_vel`, integrates wheel encoders into `/odom`, and drives twin hub motors.',
    'A modular autonomous mobile robot chassis pre-equipped with ROS 2 bridge ports and sensor deck.',
    'Converts linear/angular velocity Twist commands into differential left/right motor RPM with closed-loop odometry.',
    [{ label: 'Drive', value: '2WD + Caster' }, { label: 'Max Speed', value: '1.2 m/s' }, { label: 'Topics', value: '/cmd_vel, /odom' }],
    ['Nav2 SLAM mapping', 'Campus delivery bots', 'ROS 2 simulation testing'], [1.7, 1.4],
    [
      { id: 'vcc', label: '12V', role: 'power', position: [-0.52, 0.2, 0.56], voltage: 12, description: 'Battery rail input.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.28, 0.2, 0.56], voltage: 0, description: 'Ground.' },
      { id: 'cmd', label: 'CMD', role: 'signal', position: [0.16, 0.2, 0.56], description: 'Incoming /cmd_vel Twist link.' },
      { id: 'odom', label: 'ODOM', role: 'signal', position: [0.46, 0.2, 0.56], description: 'Outgoing /odom telemetry.' },
    ], 'motor', 2
  ),
  imu_9dof_sensor: makeSpec(
    'imu_9dof_sensor', '9-DOF Tactical IMU & Odometry Node', '9-DOF IMU', 'sensors',
    'Measures 3-axis acceleration, angular rate, and magnetic heading for EKF pose fusion.',
    'A precision inertial measurement module mounted near a robot center of rotation.',
    'Publishes `sensor_msgs/Imu` quaternions at 100 Hz to stabilize wheel odometry during slips and turns.',
    [{ label: 'Axes', value: 'Acc/Gyro/Mag' }, { label: 'Rate', value: '100 Hz' }, { label: 'Topic', value: '/imu/data' }],
    ['Robot localization EKF', 'Drone stabilization', 'Heading drift correction'], [0.85, 0.85],
    [
      { id: 'vcc', label: '3V3', role: 'power', position: [-0.26, 0.12, 0.34], voltage: 3.3, description: '3.3V logic power.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0, 0.12, 0.34], voltage: 0, description: 'Ground.' },
      { id: 'bus', label: 'IMU', role: 'signal', position: [0.26, 0.12, 0.34], description: 'I2C / SPI quaternion bus.' },
    ], 'sensor', 3
  ),

  // ═══ MODULE 15: AI-Powered Robotics ═══
  edge_ai_jetson: makeSpec(
    'edge_ai_jetson', 'Edge AI Compute Module (NPU)', 'Edge AI NPU', 'boards',
    'Executes quantized vision inference models locally at low latency without cloud round-trips.',
    'A compact fan-cooled neural processing unit built for embedded object detection and control policies.',
    'Runs INT8/FP16 convolutional networks directly on camera frames and triggers GPIO/robot decisions in milliseconds.',
    [{ label: 'Throughput', value: '40 TOPS (INT8)' }, { label: 'Power', value: '15W envelope' }, { label: 'Inference', value: '8–22 ms' }],
    ['Onboard defect sorting', 'Autonomous perception', 'Privacy-preserving edge AI'], [1.5, 1.15],
    [
      { id: 'pwr', label: '12V', role: 'power', position: [-0.52, 0.18, 0.52], voltage: 12, description: '12V DC barrel input.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.28, 0.18, 0.52], voltage: 0, description: 'Ground.' },
      { id: 'cam', label: 'CSI', role: 'signal', position: [0.14, 0.18, 0.52], description: 'MIPI CSI camera input.' },
      { id: 'out', label: 'ACT', role: 'signal', position: [0.44, 0.18, 0.52], description: 'Decision / actuator command.' },
    ], 'mcu', 2
  ),
  stereo_depth_camera: makeSpec(
    'stereo_depth_camera', 'Stereo Depth AI Camera Bar', 'Depth Cam', 'sensors',
    'Captures synchronized RGB frames plus disparity depth maps for 3D object localization.',
    'A dual-lens baseline optical sensor bar with onboard infrared projector.',
    'Computes pixel disparity between left and right imagers to estimate exact distance to detected objects.',
    [{ label: 'Resolution', value: '1280×720 @ 30fps' }, { label: 'Depth Range', value: '0.3–6.0 m' }, { label: 'FOV', value: '87° × 58°' }],
    ['Bin picking', 'Obstacle classification', 'Gesture robotics'], [1.55, 0.65],
    [
      { id: 'vcc', label: '5V', role: 'power', position: [-0.42, 0.14, 0.28], voltage: 5, description: '5V camera power.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.14, 0.14, 0.28], voltage: 0, description: 'Ground.' },
      { id: 'csi', label: 'USB3', role: 'signal', position: [0.34, 0.14, 0.28], description: 'RGB-D video stream.' },
    ], 'sensor', 2
  ),
  vision_ring_light: makeSpec(
    'vision_ring_light', 'Machine Vision LED Ring Light', 'Ring Light', 'outputs',
    'Provides uniform shadow-free illumination to stabilize threshold and contour detection.',
    'A circular industrial LED illuminator mounted around overhead inspection optics.',
    'Reduces ambient glare and improves contrast so OpenCV binary segmentation stays consistent.',
    [{ label: 'Color Temp', value: '5600K Daylight' }, { label: 'Dimming', value: 'PWM 0–100%' }, { label: 'Beam', value: '60° diffuse' }],
    ['Automated optical inspection', 'Barcode reading', 'Color sorting cells'], [1.0, 1.0],
    [
      { id: 'vcc', label: '12V', role: 'power', position: [-0.26, 0.12, 0.42], voltage: 12, description: '12V LED array supply.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.26, 0.12, 0.42], voltage: 0, description: 'Ground.' },
    ], 'led', 2
  ),
  ai_sorting_bin: makeSpec(
    'ai_sorting_bin', 'Smart Vision Sorting Bin', 'Sort Bin', 'outputs',
    'Receives classified parts routed by the AI detector and tracks per-class item counts.',
    'A ribbed industrial chute container with optical gate indicator and status lamp.',
    'Signals pass/reject acceptance after the sorting arm or diverter drops a detected workpiece.',
    [{ label: 'Capacity', value: '40 parts' }, { label: 'Gate', value: 'IR count sensor' }, { label: 'Status', value: 'PASS / REJECT LED' }],
    ['Quality sorting lines', 'Recycling robots', 'Defect containment'], [1.1, 1.0],
    [
      { id: 'sig', label: 'GATE', role: 'signal', position: [0, 0.16, 0.46], description: 'Drop confirmation sensor.' },
    ], 'sensor', 3
  ),
  smart_camera_sensor: makeSpec(
    'smart_camera_sensor', 'Compact Smart Vision Sensor', 'Smart Cam', 'sensors',
    'All-in-one edge camera running built-in color blob and barcode detection triggers.',
    'A ruggedized IP65 mini vision head outputting classification tags directly to PLCs or MCUs.',
    'Captures triggered snapshots, executes region-of-interest matching, and asserts digital pass outputs.',
    [{ label: 'Lens', value: '8mm Fixed' }, { label: 'Output', value: 'UART / Digital' }, { label: 'Latency', value: '18 ms' }],
    ['Conveyor presence check', 'Label verification', 'Entry-level AI labs'], [0.85, 0.85],
    [
      { id: 'vcc', label: '5V', role: 'power', position: [-0.26, 0.12, 0.34], voltage: 5, description: '5V supply.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0, 0.12, 0.34], voltage: 0, description: 'Ground.' },
      { id: 'res', label: 'DET', role: 'signal', position: [0.26, 0.12, 0.34], description: 'Detection trigger output.' },
    ], 'sensor', 3
  ),
  object_token_red: makeSpec(
    'object_token_red', 'Class-A Target Workpiece (Red)', 'Part Red', 'inputs',
    'Standardized red anodized inspection cube representing Class-A / Reject-test items.',
    'A high-contrast test specimen for color-thresholding, bounding-box, and pick-place validation.',
    'Provides repeatable HSV hue peak near 0° so lighting and threshold tuning are easy to measure.',
    [{ label: 'Class', value: 'CLASS_A (Red)' }, { label: 'Size', value: '50×50×50 mm' }, { label: 'Mass', value: '120 g' }],
    ['Vision sorting tests', 'Gripper training', 'Defect classification'], [0.6, 0.6],
    [{ id: 'tag', label: 'ID', role: 'signal', position: [0, 0.1, 0.28], description: 'Optical fiducial tag.' }], 'sensor', 4
  ),
  object_token_blue: makeSpec(
    'object_token_blue', 'Class-B Target Workpiece (Blue)', 'Part Blue', 'inputs',
    'Standardized blue anodized inspection cube representing Class-B / Pass-test items.',
    'A high-contrast test specimen for multi-class AI sorting and gripper placement.',
    'Provides repeatable HSV hue peak near 215° distinct from Class-A items under ring illumination.',
    [{ label: 'Class', value: 'CLASS_B (Blue)' }, { label: 'Size', value: '50×50×50 mm' }, { label: 'Mass', value: '120 g' }],
    ['Vision sorting tests', 'Automated palletizing', 'Multi-class benchmarks'], [0.6, 0.6],
    [{ id: 'tag', label: 'ID', role: 'signal', position: [0, 0.1, 0.28], description: 'Optical fiducial tag.' }], 'sensor', 4
  ),

  // ═══ MODULE 16: Industrial Robotics ═══
  industrial_arm_6axis: makeSpec(
    'industrial_arm_6axis', '6-Axis Industrial Robotic Arm', '6-Axis Arm', 'outputs',
    'Heavy-duty articulated factory manipulator supporting joint-space, linear, and pick-place cycles.',
    'A cast-aluminum 6-DOF industrial robot with high-torque servo reducers and safety status beacon.',
    'Executes interpolated joint trajectories (PTP/LIN) between taught waypoints inside guarded workcells.',
    [{ label: 'Payload', value: '10 kg' }, { label: 'Reach', value: '1.1 m' }, { label: 'Repeatability', value: '±0.02 mm' }],
    ['Palletizing lines', 'CNC machine tending', 'Spot welding & assembly'], [1.7, 1.7],
    [
      { id: 'pwr', label: '48V', role: 'power', position: [-0.55, 0.16, 0.62], voltage: 24, description: 'High-power servo bus.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.28, 0.16, 0.62], voltage: 0, description: 'Protective ground.' },
      { id: 'ctl', label: 'CTL', role: 'signal', position: [0.16, 0.16, 0.62], description: 'Motion controller link.' },
      { id: 'eoat', label: 'EOAT', role: 'signal', position: [0.48, 0.16, 0.62], description: 'End-of-arm tooling signal.' },
    ], 'servo', 2
  ),
  vacuum_gripper_tool: makeSpec(
    'vacuum_gripper_tool', 'Pneumatic Vacuum Gripper EOAT', 'Vac Gripper', 'outputs',
    'Four-cup suction end-effector for rapid flat-box and sheet-metal pick-and-place cycles.',
    'A machined aluminum wrist manifold fitted with compliant bellows suction cups and pressure switch.',
    'Venturi solenoid valve draws negative pressure when commanded HIGH to lift smooth workpieces securely.',
    [{ label: 'Lift Force', value: '65 N @ -60 kPa' }, { label: 'Cups', value: '4x Bellows' }, { label: 'Confirm', value: 'Vacuum switch' }],
    ['Carton palletizing', 'Glass handling', 'Automated packaging'], [0.95, 0.95],
    [
      { id: 'sol', label: 'SOL', role: 'signal', position: [-0.24, 0.14, 0.36], description: 'Solenoid valve trigger.' },
      { id: 'fb', label: 'VAC', role: 'signal', position: [0.24, 0.14, 0.36], description: 'Vacuum seal feedback.' },
    ], 'servo', 2
  ),
  robot_controller_cab: makeSpec(
    'robot_controller_cab', 'Industrial Robot Controller Cabinet', 'RC Cabinet', 'boards',
    'Houses servo drives, dual-channel safety relays, teach-pendant port, and cycle program storage.',
    'A ventilated steel floor cabinet coordinating 6-axis kinematics, conveyor tracking, and safety stops.',
    'Monitors NC E-stop and light-curtain loops while streaming real-time torque commands to every arm joint.',
    [{ label: 'Axes', value: '6 + 2 External' }, { label: 'Safety', value: 'CAT 3 / PL d' }, { label: 'Fieldbus', value: 'PROFINET / EtherCAT' }],
    ['Automated workcells', 'Safety interlock control', 'Multi-robot synchronization'], [1.3, 1.0],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.46, 0.18, 0.44], voltage: 24, description: 'Control logic supply.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.2, 0.18, 0.44], voltage: 0, description: 'Chassis ground.' },
      { id: 'arm', label: 'ARM', role: 'signal', position: [0.16, 0.18, 0.44], description: 'Robot axis umbilical.' },
      { id: 'saf', label: 'SAFE', role: 'signal', position: [0.44, 0.18, 0.44], description: 'Dual-channel safety loop.' },
    ], 'mcu', 2
  ),
  safety_light_curtain: makeSpec(
    'safety_light_curtain', 'Optical Safety Light Curtain Pair', 'Light Curtain', 'sensors',
    'Projects a grid of safety IR beams; breaking any beam triggers an immediate Category-0/1 stop.',
    'A matched emitter/receiver yellow safety column guarding robot load/unload apertures.',
    'Sends dual OSSD solid-state safety outputs to the controller cabinet; interruption drops both lines LOW.',
    [{ label: 'Resolution', value: '14 mm finger' }, { label: 'Range', value: '0.2–6 m' }, { label: 'Rating', value: 'SIL 3 / PL e' }],
    ['Cell entry protection', 'Press brakes', 'Manual load stations'], [1.2, 0.6],
    [
      { id: 'vcc', label: '24V', role: 'power', position: [-0.36, 0.12, 0.24], voltage: 24, description: '24V safety supply.' },
      { id: 'ossd', label: 'OSSD', role: 'signal', position: [0.36, 0.12, 0.24], description: 'Dual safety stop output.' },
    ], 'sensor', 2
  ),
  estop_pedestal: makeSpec(
    'estop_pedestal', 'Dual-Channel E-Stop Pedestal', 'E-Stop Box', 'inputs',
    'Latching mushroom push-button wired normally closed (NC) for fail-safe immediate cell halting.',
    'An operator safety station mounted outside the guarded perimeter fence.',
    'Because NC contacts break on press OR wire cut, any fault forces the robot controller into safe stop.',
    [{ label: 'Contacts', value: '2× NC Fail-Safe' }, { label: 'Reset', value: 'Twist-to-release' }, { label: 'Color', value: 'Red / Safety Yellow' }],
    ['ISO 13850 compliance', 'Robotic workcells', 'Conveyor lines'], [0.75, 0.75],
    [
      { id: 'nc1', label: 'NC1', role: 'signal', position: [-0.18, 0.14, 0.3], description: 'Safety channel 1.' },
      { id: 'nc2', label: 'NC2', role: 'signal', position: [0.18, 0.14, 0.3], description: 'Safety channel 2.' },
    ], 'button', 2
  ),
  safety_fence_panel: makeSpec(
    'safety_fence_panel', 'Interlocked Safety Guard Fence', 'Safety Fence', 'connections',
    'Welded steel mesh perimeter panel restricting human access to the active robot reach envelope.',
    'Modular factory guarding painted safety yellow and matte charcoal with interlock mounting tabs.',
    'Prevents unintended encroachment while preserving clear operator sightlines into the cell.',
    [{ label: 'Height', value: '2.0 m' }, { label: 'Mesh', value: '40×40 mm steel' }, { label: 'Standard', value: 'ISO 10218-2' }],
    ['Robot reach guarding', 'High-speed pick lines', 'AGV transfer bays'], [1.8, 0.35],
    [{ id: 'int', label: 'INT', role: 'signal', position: [0, 0.14, 0.18], description: 'Door interlock switch line.' }], 'sensor', 4
  ),
  pallet_workcell_table: makeSpec(
    'pallet_workcell_table', 'Palletizing Workcell Fixture Table', 'Pallet Table', 'outputs',
    'Steel slotted indexing fixture positioning incoming trays and finished pallets accurately.',
    'A precision grid table bolted inside the robotic envelope for repeatable waypoint teaching.',
    'Aligns workpiece datum corners so taught TCP offsets remain accurate across long production runs.',
    [{ label: 'Grid', value: '4×3 Pallet Bays' }, { label: 'Load', value: '250 kg' }, { label: 'Finish', value: 'Anodized Steel' }],
    ['End-of-line palletizing', 'Fixture repeatability', 'Dual-zone indexing'], [1.65, 1.2],
    [{ id: 'occ', label: 'PRES', role: 'signal', position: [0.5, 0.14, 0.48], description: 'Pallet presence switch.' }], 'sensor', 2
  ),

  // ═══ MODULE 17: Digital Twin Engineering ═══
  dt_sync_gateway: makeSpec(
    'dt_sync_gateway', 'Digital Twin Telemetry Sync Gateway', 'DT Gateway', 'boards',
    'Maintains bidirectional real-time state mirroring between physical PLC/sensor streams and 3D twins.',
    'An edge synchronization broker normalizing OPC-UA, MQTT, and Modbus tags into timestamped state frames.',
    'Measures round-trip sync latency, flags stale packets, and replays historical streams for fault analysis.',
    [{ label: 'Sync Rate', value: '20–100 Hz' }, { label: 'Protocols', value: 'OPC-UA / MQTT' }, { label: 'Buffer', value: 'Local Ring FIFO' }],
    ['Live factory twins', 'Remote commissioning', 'What-if optimization'], [1.45, 1.05],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.46, 0.16, 0.46], voltage: 24, description: 'Industrial 24V power.' },
      { id: 'phy', label: 'PHY', role: 'signal', position: [-0.08, 0.16, 0.46], description: 'Physical machine telemetry input.' },
      { id: 'twin', label: 'TWIN', role: 'signal', position: [0.38, 0.16, 0.46], description: 'Virtual twin mirror feed.' },
    ], 'mcu', 2
  ),
  dt_turbine_asset: makeSpec(
    'dt_turbine_asset', 'Instrumented Turbine Twin Asset', 'Turbine Asset', 'outputs',
    'Rotating industrial rotor assembly instrumented for RPM, bearing vibration, and thermal mirroring.',
    'A precision skid-mounted centrifugal turbine serving as the core monitored Digital Twin asset.',
    'Exposes live mechanical load, imbalance, and overheating states driven by telemetry or fault injection.',
    [{ label: 'Nominal', value: '1800 RPM' }, { label: 'Sensors', value: 'Vib / Temp / RPM' }, { label: 'Health', value: '0–100% Index' }],
    ['Rotating equipment twins', 'RUL prediction', 'Thermal fault rehearsal'], [1.65, 1.2],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.52, 0.16, 0.5], voltage: 24, description: 'Drive supply.' },
      { id: 'vib', label: 'VIB', role: 'signal', position: [0.1, 0.16, 0.5], description: 'Bearing vibration tap.' },
      { id: 'tmp', label: 'TMP', role: 'signal', position: [0.44, 0.16, 0.5], description: 'Stator temperature tap.' },
    ], 'motor', 2
  ),
  dt_cnc_spindle: makeSpec(
    'dt_cnc_spindle', 'CNC Spindle Diagnostic Head', 'CNC Spindle', 'outputs',
    'High-speed machining spindle exposing tool-wear load, runout vibration, and coolant temperature.',
    'A cartridge spindle mount used to validate Digital Twin anomaly detection and cycle optimization.',
    'Tracks torque ripple and acoustic spikes so maintenance can schedule swaps before surface quality degrades.',
    [{ label: 'Speed', value: '12,000 RPM max' }, { label: 'Coolant', value: '22–55 °C' }, { label: 'Metric', value: 'Spindle Load %' }],
    ['Machining twins', 'Predictive tool life', 'Energy per part tuning'], [1.1, 1.1],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.3, 0.14, 0.44], voltage: 24, description: 'Spindle drive power.' },
      { id: 'tel', label: 'TEL', role: 'signal', position: [0.28, 0.14, 0.44], description: 'Load & wear telemetry.' },
    ], 'motor', 2
  ),
  dt_thermal_camera: makeSpec(
    'dt_thermal_camera', 'Radiometric Thermal IR Camera', 'Thermal Cam', 'sensors',
    'Captures live surface temperature grids to detect hotspots on bearings, motors, and switchgear.',
    'An uncooled microbolometer camera outputting calibrated Celsius arrays for twin heatmaps.',
    'Maps emitted infrared intensity to pixel temperatures and raises alerts above thermal thresholds.',
    [{ label: 'Range', value: '-20 to 300 °C' }, { label: 'Sensitivity', value: '0.05 °C' }, { label: 'Frame Rate', value: '30 Hz' }],
    ['Hotspot mapping', 'Panel inspection', 'Overload prevention'], [0.95, 0.85],
    [
      { id: 'vcc', label: '12V', role: 'power', position: [-0.26, 0.14, 0.34], voltage: 12, description: '12V power.' },
      { id: 'ir', label: 'THERM', role: 'signal', position: [0.26, 0.14, 0.34], description: 'Thermal frame stream.' },
    ], 'sensor', 2
  ),
  dt_telemetry_mirror: makeSpec(
    'dt_telemetry_mirror', 'Live State Mirror Wall Console', 'Twin Console', 'instruments',
    'Displays side-by-side Physical vs Virtual KPIs, drift deltas, and health index trend lines.',
    'A dual-view engineering display comparing measured machine sensors against twin physics predictions.',
    'Flags divergence whenever physical sensors depart from expected baseline envelopes.',
    [{ label: 'Views', value: 'Live / Predicted / Delta' }, { label: 'Alerts', value: 'Drift & Health' }, { label: 'Export', value: 'CSV / JSON' }],
    ['Control room twins', 'Reliability dashboards', 'Operator training'], [1.85, 0.72],
    [{ id: 'in', label: 'SYNC', role: 'signal', position: [0, 0.14, 0.3], description: 'Twin sync feed input.' }], 'oled', 2
  ),
  dt_current_clamp: makeSpec(
    'dt_current_clamp', '3-Phase Current Transformer Clamp', 'CT Clamp', 'sensors',
    'Non-invasively measures motor phase current RMS for power efficiency and overload modeling.',
    'A split-core industrial current transformer clipped around stator feed cables.',
    'Induces secondary current proportional to primary load current for safe isolated sensing.',
    [{ label: 'Range', value: '0–100 A RMS' }, { label: 'Accuracy', value: '±0.5%' }, { label: 'Output', value: '4–20 mA' }],
    ['Energy twins', 'Phase imbalance checks', 'Motor stall detection'], [0.85, 0.85],
    [
      { id: 'sig', label: 'AMP', role: 'signal', position: [0, 0.14, 0.34], description: 'Current RMS output.' },
    ], 'sensor', 3
  ),
  dt_fault_injector: makeSpec(
    'dt_fault_injector', 'Fault Scenario Signal Injector', 'Fault Module', 'inputs',
    'Safely simulates bearing wear, overheating, voltage sag, or sensor dropout inside the twin.',
    'A controlled engineering test module that perturbs live telemetry without risking real hardware.',
    'Superimposes deterministic fault signatures onto baseline sensor streams to validate response rules.',
    [{ label: 'Faults', value: 'Overheat/Vib/Drift/Loss' }, { label: 'Severity', value: '0–100%' }, { label: 'Mode', value: 'Step or Ramp' }],
    ['Operator readiness drills', 'Alarm validation', 'Digital twin stress tests'], [1.2, 0.9],
    [
      { id: 'out', label: 'INJ', role: 'signal', position: [0, 0.16, 0.38], description: 'Perturbed signal output.' },
    ], 'button', 2
  ),

  // ═══ MODULE 18: Advanced Autonomous Systems ═══
  quadcopter_uav: makeSpec(
    'quadcopter_uav', 'Autonomous Quadcopter UAV', 'Quadcopter', 'outputs',
    'X-frame four-rotor drone with optical flow, LiDAR altitude hold, and waypoint autopilot.',
    'A carbon-fiber research UAV equipped with brushless motors, GPS mast, and down-facing camera.',
    'Balances pitch, roll, yaw, and thrust via differential rotor speeds under a cascaded PID flight controller.',
    [{ label: 'Airframe', value: '450 mm Carbon X' }, { label: 'Endurance', value: '24 min (sim)' }, { label: 'Payload', value: '1.2 kg' }],
    ['Aerial inspection', 'Search & rescue', 'Precision crop mapping'], [1.65, 1.65],
    [
      { id: 'pwr', label: 'BAT', role: 'power', position: [-0.46, 0.16, 0.56], voltage: 12, description: '4S LiPo smart bay.' },
      { id: 'mav', label: 'MAV', role: 'signal', position: [0.36, 0.16, 0.56], description: 'MAVLink telemetry link.' },
    ], 'motor', 2
  ),
  swarm_leader_bot: makeSpec(
    'swarm_leader_bot', 'Swarm Coordinator Rover', 'Swarm Lead', 'boards',
    'Coordinates task allocation, collision-free formation spacing, and beacon broadcasts for follower bots.',
    'A yellow-accented autonomous rover housing UWB ranging anchors and mesh radio.',
    'Publishes desired formation offsets and dynamic obstacle updates across the local robot mesh.',
    [{ label: 'Radio', value: 'UWB + Wi-Fi Mesh' }, { label: 'Formation', value: 'Line / Wedge / Ring' }, { label: 'Agents', value: 'Up to 12' }],
    ['Cooperative transport', 'Multi-robot coverage', 'Automated logistics'], [1.3, 1.2],
    [
      { id: 'pwr', label: '12V', role: 'power', position: [-0.4, 0.16, 0.48], voltage: 12, description: 'Battery rail.' },
      { id: 'mesh', label: 'MESH', role: 'signal', position: [0.34, 0.16, 0.48], description: 'Swarm coordination link.' },
    ], 'mcu', 2
  ),
  swarm_follower_bot: makeSpec(
    'swarm_follower_bot', 'Swarm Follower Rover Unit', 'Swarm Agent', 'outputs',
    'Tracks leader beacons while maintaining safe separation via potential-field repulsion.',
    'A compact autonomous mobile agent executing decentralized neighbor avoidance rules.',
    'Combines leader waypoint vectors with inverse-distance neighbor repulsion to prevent collisions.',
    [{ label: 'Range', value: '0.35 m buffer' }, { label: 'Drive', value: 'Differential 2WD' }, { label: 'Sensor', value: 'UWB + ToF Ring' }],
    ['Warehouse fleets', 'Autonomous agriculture', 'Distributed sensing'], [1.05, 1.0],
    [
      { id: 'mesh', label: 'MESH', role: 'signal', position: [0, 0.16, 0.42], description: 'Mesh radio link.' },
    ], 'motor', 4
  ),
  smart_traffic_node: makeSpec(
    'smart_traffic_node', 'Adaptive Smart Traffic Controller', 'Traffic Node', 'outputs',
    'Adjusts Red/Yellow/Green phase timings dynamically based on live lane density counters.',
    'An urban intersection mast with three-aspect LED signal head and V2X edge box.',
    'Balances green-phase allocation proportionally to vehicle queue demand while enforcing safe clearance intervals.',
    [{ label: 'Phases', value: 'R / Y / G Adaptive' }, { label: 'Link', value: 'V2X / MQTT' }, { label: 'Mode', value: 'Fixed or Demand' }],
    ['Smart city corridors', 'Emergency preemption', 'Transit priority'], [0.95, 0.95],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.26, 0.14, 0.36], voltage: 24, description: 'Intersection rail.' },
      { id: 'v2x', label: 'V2X', role: 'signal', position: [0.26, 0.14, 0.36], description: 'Traffic telemetry bus.' },
    ], 'led', 2
  ),
  solar_weather_mast: makeSpec(
    'solar_weather_mast', 'Solar Micro-Weather Telemetry Mast', 'Weather Mast', 'sensors',
    'Powers ambient temperature, humidity, wind, and UV sensors autonomously off-grid.',
    'An anodized pole-mount environmental station with angled photovoltaic panel and anemometer cups.',
    'Reports micro-climate readings over LoRaWAN/MQTT to inform smart city and irrigation schedules.',
    [{ label: 'Power', value: '10W Solar + LiFePO4' }, { label: 'Sensors', value: 'T / RH / Wind / UV' }, { label: 'Range', value: '5 km LoRa' }],
    ['Precision agriculture', 'Smart campus weather', 'Drone wind checks'], [1.15, 1.15],
    [
      { id: 'pwr', label: 'SOL', role: 'power', position: [-0.32, 0.14, 0.44], voltage: 5, description: 'Solar regulated bus.' },
      { id: 'tel', label: 'ENV', role: 'signal', position: [0.32, 0.14, 0.44], description: 'Weather telemetry stream.' },
    ], 'sensor', 2
  ),
  agri_valve_actuator: makeSpec(
    'agri_valve_actuator', 'Precision Irrigation Solenoid Valve', 'Agri Valve', 'outputs',
    'Opens/closes zone irrigation lines automatically from soil moisture thresholds and rain forecast.',
    'A brass-body motorized solenoid valve rated for outdoor agricultural manifolds.',
    'Closes automatically once root-zone moisture crosses target hysteresis to conserve water.',
    [{ label: 'Port', value: '1 in BSP Brass' }, { label: 'Coil', value: '12V Latching' }, { label: 'Flow', value: '0–45 L/min' }],
    ['Drip irrigation zones', 'Greenhouse climate', 'Smart turf water saving'], [1.0, 0.9],
    [
      { id: 'vcc', label: '12V', role: 'power', position: [-0.26, 0.14, 0.36], voltage: 12, description: 'Valve coil supply.' },
      { id: 'cmd', label: 'VALV', role: 'signal', position: [0.26, 0.14, 0.36], description: 'Open/close control signal.' },
    ], 'relay', 3
  ),
  drone_landing_pad: makeSpec(
    'drone_landing_pad', 'RTK Drone Landing & Charge Pad', 'Landing Pad', 'connections',
    'Provides high-contrast visual landing target, RTK base beacon, and wireless charge alignment.',
    'An octagon composite pad featuring stamped H-fiducial markings and perimeter guidance LEDs.',
    'Assists autonomous UAV precision touchdown to within ±5 cm using AprilTag visual servoing.',
    [{ label: 'Size', value: '1.2 m Octagon' }, { label: 'Beacon', value: 'RTK + AprilTag' }, { label: 'Charge', value: '100W Inductive' }],
    ['Automated drone docks', 'Remote solar patrols', 'Return-to-home precision'], [1.75, 1.75],
    [
      { id: 'pwr', label: '24V', role: 'power', position: [-0.46, 0.1, 0.62], voltage: 24, description: 'Pad charging supply.' },
      { id: 'rtk', label: 'RTK', role: 'signal', position: [0.46, 0.1, 0.62], description: 'RTK correction link.' },
    ], 'sensor', 2
  ),
} as const satisfies Partial<Record<ComponentTypeId, ComponentSpec>>;
