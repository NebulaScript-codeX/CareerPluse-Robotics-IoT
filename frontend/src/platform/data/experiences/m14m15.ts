import type { LessonExperience } from '../../types/lessonActivities';

export const EXPERIENCES_M14_M15: Record<string, LessonExperience> = {
  // ═══ MODULE 14: ROS 2 & Robotics Simulation ═══
  'm14-l1': {
    lessonId: 'm14-l1',
    tagline: 'Peer-to-peer DDS discovery without a single-point master bottleneck.',
    activities: [
      {
        id: 'm14-l1-intro', type: 'intro', title: 'ROS 2 Architecture Overview',
        subtitle: 'Decoupled middleware built for real-time multi-robot engineering.',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'ROS 2 runs independent nodes communicating over DDS topics, services, and actions with configurable QoS.',
        keyMetrics: [{ label: 'Discovery', value: 'DDS Multicast', note: 'No roscore required' }, { label: 'Domains', value: '0–101', note: 'Team isolation' }, { label: 'Languages', value: 'C++ / Python', note: 'rclcpp & rclpy' }],
        bullets: ['Nodes stay isolated so a camera crash never halts safety braking.', 'DDS discovery automatically connects publishers and subscribers on the same Domain ID.', 'Quality of Service lets sensors drop stale packets while commands guarantee delivery.'],
      },
      {
        id: 'm14-l1-3d', type: 'explore_3d_studio', title: 'Explore the ROS 2 Robot Hardware Stack',
        prompt: 'Orbit, explode, and inspect each physical layer from chassis drive motors up to the 3D LiDAR turret.',
        modelId: 'ros2_robot_stack', modelTitle: 'ROS 2 Nav2 Robot Stack', focusPartId: 'dds_compute',
        missionHint: 'Separate the layers to see where the DDS compute box sits relative to perception and mobility.',
      },
      {
        id: 'm14-l1-lab', type: 'interactive_lab', title: 'Live ROS 2 Graph & Domain Explorer',
        prompt: 'Inspect active ROS 2 nodes, switch Domain IDs, and verify QoS policies across the navigation pipeline.',
        labKind: 'm14_ros2_arch',
      },
      {
        id: 'm14-l1-dd', type: 'studio_drag_drop', title: 'Assign ROS 2 Middleware Layers',
        prompt: 'Drop each subsystem into its exact architectural layer inside the ROS 2 software stack.',
        layout: 'zones',
        items: [
          { id: 'r_dds', label: 'CycloneDDS / FastDDS', sublabel: 'RTPS discovery & QoS', badge: 'MW' },
          { id: 'r_rcl', label: 'rclcpp / rclpy', sublabel: 'Node & timer APIs', badge: 'API' },
          { id: 'r_rmw', label: 'rmw Adapter', sublabel: 'Vendor-neutral bridge', badge: 'RMW' },
          { id: 'r_nav', label: 'Nav2 / MoveIt 2', sublabel: 'Robot application nodes', badge: 'APP' },
        ],
        zones: [
          { id: 'z_app', label: 'Application Layer', hint: 'Planning & perception', acceptedItemIds: ['r_nav'], correctNote: 'Nav2 and MoveIt sit at the top application tier.', wrongNote: 'High-level planners belong in the Application Layer.' },
          { id: 'z_api', label: 'Client Library Layer', hint: 'C++ & Python nodes', acceptedItemIds: ['r_rcl'], correctNote: 'rclcpp/rclpy expose clean node primitives.', wrongNote: 'Language wrappers live in the Client Library Layer.' },
          { id: 'z_rmw', label: 'Middleware Interface', hint: 'Swappable abstraction', acceptedItemIds: ['r_rmw'], correctNote: 'rmw lets teams swap DDS vendors without rewriting code.', wrongNote: 'rmw abstracts the transport beneath client libraries.' },
          { id: 'z_dds', label: 'Transport / DDS Layer', hint: 'UDP multicast packets', acceptedItemIds: ['r_dds'], correctNote: 'DDS handles wire serialization and peer discovery.', wrongNote: 'DDS is the lowest network discovery transport.' },
        ],
        successSummary: 'Complete 4-layer ROS 2 middleware stack verified.',
      },
      {
        id: 'm14-l1-apps', type: 'applications', title: 'Industrial Deployments & Common Traps',
        prompt: 'How modern robotics teams architect production ROS 2 fleets.',
        applications: [{ title: 'Autonomous Warehouse AMRs', detail: 'Separate perception, planning, and safety nodes communicate cleanly over DDS.' }, { title: 'Research Humanoids', detail: 'High-rate C++ control loops run alongside Python AI inference nodes.' }],
        mistakes: [{ title: 'Mixing Domain IDs on a shared lab Wi-Fi', fix: 'Assign each team its own ROS_DOMAIN_ID environment variable.' }],
      },
    ],
  },
  'm14-l2': {
    lessonId: 'm14-l2',
    tagline: 'Typed asynchronous data streams governed by explicit QoS contracts.',
    activities: [
      {
        id: 'm14-l2-lab', type: 'interactive_lab', title: 'Publisher / Subscriber QoS Sandbox',
        prompt: 'Inject simulated UDP packet loss and compare RELIABLE vs BEST_EFFORT delivery across topics.',
        labKind: 'm14_pub_sub',
      },
      {
        id: 'm14-l2-flip', type: 'studio_flip_cards', title: 'Core ROS 2 Topic Concepts',
        prompt: 'Flip each engineering card to compare message contracts, serialization, and QoS tuning.',
        cards: [
          { id: 'c1', tag: 'STREAM', title: 'Publisher / Subscriber', frontSummary: 'Many-to-many asynchronous messaging.', principle: 'Publishers emit typed messages without knowing who listens.', specs: '10–200 Hz typical', realWorld: 'LiDAR /scan broadcast to SLAM and safety monitor.', prosCons: 'Decoupled scaling; not ideal for blocking replies.', glyph: 'mqtt' },
          { id: 'c2', tag: 'QOS', title: 'Best-Effort vs Reliable', frontSummary: 'Freshness vs guaranteed arrival.', principle: 'Best-Effort drops lost frames; Reliable retransmits via heartbeats.', specs: 'DDS RTPS policy', realWorld: 'Sensor streams use Best-Effort; /cmd_vel or map latches use Reliable.', prosCons: 'Prevents head-of-line blocking on noisy Wi-Fi.', glyph: 'wifi' },
          { id: 'c3', tag: 'LATCH', title: 'Transient Local Durability', frontSummary: 'Delivers last message to late joiners.', principle: 'Publishers cache history depth so new subscribers receive static maps immediately.', specs: 'KeepLast(1) common', realWorld: 'AMCL fetches /map once even if launched after map_server.', prosCons: 'Zero wasted bandwidth re-broadcasting static maps.', glyph: 'timeseries' },
        ],
      },
      {
        id: 'm14-l2-ba', type: 'studio_before_after', title: 'Mismatched vs Matched QoS',
        prompt: 'Toggle between a silent dropped connection and a matched QoS profile.',
        beforeLabel: 'Mismatched QoS', afterLabel: 'Matched QoS', toggleNote: 'Check compatibility matrix before blaming Wi-Fi.',
        beforeTitle: 'Reliable Sub ↔ Best-Effort Pub', afterTitle: 'Best-Effort Sub ↔ SensorData Pub',
        beforeSummary: 'Zero messages delivered despite both nodes appearing active in `ros2 node list`.',
        afterSummary: 'Consistent 10 Hz scan delivery with zero buffering stalls.',
        metrics: [{ label: 'Delivered Scans', before: '0 Hz', after: '10 Hz', deltaNote: 'Recovered immediately', better: 'after' }, { label: 'Tail Latency', before: 'Timeout', after: '4.2 ms', deltaNote: 'Fresh frames only', better: 'after' }],
        visualKind: 'buffer_vs_drop',
      },
      {
        id: 'm14-l2-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: DDS RTPS Packet Envelope',
        prompt: 'Expose the fields wrapped around every ROS 2 topic frame on the wire.',
        schematic: 'packet_tls_layers', coverLabel: 'Scratch to inspect DDS serialization layers',
        revealTitle: 'CDR Serialization & Submessage Headers',
        revealSummary: 'Every topic frame carries Domain ID, Topic GUID, Sequence Number, QoS flags, and compact CDR-encoded binary fields.',
        revealSpecs: [{ label: 'Encoding', value: 'XCDR1 / XCDR2', note: 'Zero-copy capable' }, { label: 'Header', value: '20 bytes RTPS', note: 'Sequence & GUID' }, { label: 'Discovery', value: 'SPDP / SEDP', note: 'Auto peer matching' }],
      },
      {
        id: 'm14-l2-apps', type: 'applications', title: 'Topic Naming Hygiene',
        prompt: 'Practical patterns for maintainable multi-robot graphs.',
        applications: [{ title: 'Namespaced Fleets', detail: 'Prefix topics with /robot_01/scan so multiple robots share one network safely.' }],
        mistakes: [{ title: 'Hardcoding global /cmd_vel', fix: 'Use relative names and remap inside launch files.' }],
      },
    ],
  },
  'm14-l3': {
    lessonId: 'm14-l3',
    tagline: 'Pick Topics, Services, or Actions deliberately for every robot task.',
    activities: [
      {
        id: 'm14-l3-connect', type: 'studio_connect', title: 'Wire the ROS 2 Control Stack',
        prompt: 'Connect sensors, navigation nodes, and motor drivers along exact ROS 2 message routes.',
        nodes: [
          { id: 'n_scan', label: '/lidar_node', role: 'Sensor Publisher', column: 0, row: 0 },
          { id: 'n_goal', label: 'Operator UI', role: 'Action Client', column: 0, row: 1 },
          { id: 'n_nav', label: '/nav2_server', role: 'Planner & Ctrl', column: 1, row: 0 },
          { id: 'n_base', label: '/diff_base', role: 'Motor Driver', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'n_scan', to: 'n_nav', label: '/scan' },
          { from: 'n_goal', to: 'n_nav', label: 'NavigateToPose' },
          { from: 'n_nav', to: 'n_base', label: '/cmd_vel' },
        ],
        packetLabel: 'DDS', successSummary: 'Complete perception → planning → actuation ROS 2 loop verified.',
      },
      {
        id: 'm14-l3-lab', type: 'interactive_lab', title: 'Topic vs Service vs Action Bench',
        prompt: 'Compare latency, cancellation, and streaming progress across all three ROS 2 patterns.',
        labKind: 'm14_robot_comm',
      },
      {
        id: 'm14-l3-dd', type: 'studio_drag_drop', title: 'Match Tasks to Communication Patterns',
        prompt: 'Assign each robotics operation to the right ROS 2 primitive.',
        layout: 'zones',
        items: [
          { id: 'i_imu', label: '100 Hz IMU Stream', sublabel: 'Continuous telemetry' },
          { id: 'i_map', label: 'Toggle Gripper Relay', sublabel: 'Instant on/off ACK' },
          { id: 'i_nav', label: 'Drive to Dock B', sublabel: 'Cancelable 12s mission' },
        ],
        zones: [
          { id: 'z_topic', label: 'Topic (Pub/Sub)', hint: 'High-rate stream', acceptedItemIds: ['i_imu'], correctNote: 'Continuous streams belong on Topics.', wrongNote: 'Use Topics for streaming sensor data.' },
          { id: 'z_srv', label: 'Service (RPC)', hint: 'Short request/reply', acceptedItemIds: ['i_map'], correctNote: 'Fast discrete state switches use Services.', wrongNote: 'Services fit quick atomic commands.' },
          { id: 'z_act', label: 'Action (Goal+FB)', hint: 'Long cancelable task', acceptedItemIds: ['i_nav'], correctNote: 'Multi-second motions need cancelable Action feedback.', wrongNote: 'Use Actions when progress & cancel matter.' },
        ],
        successSummary: 'All three ROS 2 communication primitives matched accurately.',
      },
      {
        id: 'm14-l3-tl', type: 'studio_timeline', title: 'ROS 2 Action Execution Lifecycle',
        prompt: 'Trace how Nav2 handles a multi-second goal including live feedback and safe preemption.',
        steps: [
          { id: 's1', title: 'Send Goal Request', phase: 'Goal', summary: 'Client transmits target pose `(x, y, yaw)` and waits for server acceptance.', technicalDetail: 'Uses hidden `send_goal` service.', metricLabel: 'State', metricValue: 'ACCEPTED', stateTag: 'info' },
          { id: 's2', title: 'Stream Feedback', phase: 'Active', summary: 'Server publishes remaining distance and elapsed duration at 5 Hz.', technicalDetail: 'Uses `/feedback` topic under the hood.', metricLabel: 'Progress', metricValue: '62%', stateTag: 'info' },
          { id: 's3', title: 'Cancel or Succeed', phase: 'Result', summary: 'Client may preempt anytime; otherwise server delivers final status code.', technicalDetail: 'Returns SUCCEEDED / CANCELED / ABORTED.', metricLabel: 'Result', metricValue: 'SUCCEEDED', stateTag: 'ok' },
        ],
      },
      {
        id: 'm14-l3-apps', type: 'applications', title: 'Real-World Interface Design',
        prompt: 'How senior robotics engineers prevent deadlocks.',
        applications: [{ title: 'Autonomous Docking', detail: 'Nav2 Action monitors docking alignment and cancels gracefully if a forklift blocks the bay.' }],
        mistakes: [{ title: 'Using Services for 30-second moves', fix: 'Use Actions so clients receive progress and can preempt safely.' }],
      },
    ],
  },
  'm14-l4': {
    lessonId: 'm14-l4',
    tagline: 'Model rigid bodies, joints, inertia, and collision hulls cleanly in URDF.',
    activities: [
      {
        id: 'm14-l4-3d', type: 'explore_3d_studio', title: 'Inspect a 6-DOF URDF Arm Assembly',
        prompt: 'Explode the URDF model to separate base_link, shoulder_link, and wrist tool0 frames.',
        modelId: 'urdf_arm_6dof', modelTitle: 'URDF 6-DOF Articulated Arm', focusPartId: 'shoulder_link',
        missionHint: 'Click shoulder_link to review its revolute joint limits and reducer mounting.',
      },
      {
        id: 'm14-l4-lab', type: 'interactive_lab', title: 'Interactive URDF Forward Kinematics',
        prompt: 'Drag shoulder and elbow joint angles and watch the tool0 coordinate and URDF snippet update live.',
        labKind: 'm14_urdf_builder',
      },
      {
        id: 'm14-l4-flip', type: 'studio_flip_cards', title: 'URDF XML Building Blocks',
        prompt: 'Review the core geometry, mass, and constraint tags every valid robot description requires.',
        cards: [
          { id: 'c1', tag: 'LINK', title: 'Visual vs Collision Mesh', frontSummary: 'Separate pretty CAD from fast physics.', principle: 'High-poly STL renders smoothly while boxes/cylinders accelerate contact solvers 20×.', specs: 'Zero duplicate mesh inertia', realWorld: 'MoveIt collision checks run under 2 ms.', prosCons: 'Slightly conservative safety margin.', glyph: 'plc' },
          { id: 'c2', tag: 'INERTIA', title: 'Mass & Inertia Tensor', frontSummary: 'Defines resistance to spin.', principle: 'Gazebo computes angular acceleration directly from `ixx, iyy, izz` tensors.', specs: 'Positive definite matrix', realWorld: 'Prevents wild link jitter during simulation startup.', prosCons: 'Compute from CAD material density.', glyph: 'encoder' },
        ],
      },
      {
        id: 'm14-l4-tl', type: 'studio_timeline', title: 'URDF-to-Simulation Workflow',
        prompt: 'Step through how an XML robot description becomes a physics-simulated digital robot.',
        steps: [
          { id: 's1', title: 'Define Links', phase: 'Step 1', summary: 'Declare rigid bodies with visual, collision, and inertial tags.', technicalDetail: 'Simplified collision cylinders speed up physics checks.', metricLabel: 'Tags', metricValue: 'visual/collision', stateTag: 'info' },
          { id: 's2', title: 'Connect Joints', phase: 'Step 2', summary: 'Attach parent→child links via revolute, prismatic, or fixed axes.', technicalDetail: 'Set safe lower/upper radians and max effort limits.', metricLabel: 'DOF', metricValue: '6 axes', stateTag: 'info' },
          { id: 's3', title: 'Broadcast TF2', phase: 'Step 3', summary: 'robot_state_publisher computes live 3D poses from /joint_states.', technicalDetail: 'Feeds both RViz visualization and MoveIt planners.', metricLabel: 'Rate', metricValue: '50 Hz', stateTag: 'ok' },
        ],
      },
      {
        id: 'm14-l4-apps', type: 'applications', title: 'URDF / Xacro Best Practices',
        prompt: 'Keep robot descriptions modular and physics-stable.',
        applications: [{ title: 'Parameterized Xacro Macros', detail: 'Reuse one wheel macro across all four corners of a mobile platform.' }],
        mistakes: [{ title: 'Zero or negative inertia tensor', fix: 'Compute realistic mass & inertia matrices so Gazebo does not explode.' }],
      },
    ],
  },
  'm14-l5': {
    lessonId: 'm14-l5',
    tagline: 'Validate navigation and control physics safely before deploying to hardware.',
    activities: [
      {
        id: 'm14-l5-lab', type: 'interactive_lab', title: 'Gazebo Physics Engine Lab',
        prompt: 'Adjust gravity, tire friction μ, and Real-Time Factor to measure stopping distance and /clock rate.',
        labKind: 'm14_gazebo_sim',
      },
      {
        id: 'm14-l5-scratch', type: 'studio_scratch', title: 'Reveal Sim-to-Real Sensor Noise Layers',
        prompt: 'Scratch the inspection panel to expose why simulated sensors must include Gaussian noise.',
        schematic: 'lidar_optics', coverLabel: 'Scratch to reveal Gazebo sensor noise',
        revealTitle: 'Realistic Simulation Needs Imperfection',
        revealSummary: 'Ideal noise-free simulations hide control instability until the robot hits real carpet or sunlight.',
        revealSpecs: [{ label: 'LiDAR Noise', value: '±15 mm σ', note: 'Mimics multipath scatter' }, { label: 'IMU Drift', value: '0.02°/s bias', note: 'Validates EKF fusion' }, { label: 'Sim Clock', value: 'use_sim_time=true', note: 'Locks all nodes' }],
      },
      {
        id: 'm14-l5-ba', type: 'studio_before_after', title: 'Wall-Clock vs /clock Synchronization',
        prompt: 'Compare asynchronous timers against Gazebo deterministic simulation time.',
        beforeLabel: 'Wall Clock', afterLabel: 'use_sim_time', toggleNote: 'Always enable sim time inside replay & Gazebo.',
        beforeTitle: 'Drifting Control Loops', afterTitle: 'Deterministic Replay',
        beforeSummary: 'When CPU drops to 0.5× RTF, PID timers fire twice as fast relative to robot physics.',
        afterSummary: 'Every node advances strictly on /clock ticks, giving identical results on any machine.',
        metrics: [{ label: 'Loop Stability', before: 'Jittery', after: 'Exact 20 Hz', deltaNote: 'CPU-independent', better: 'after' }],
        visualKind: 'openloop_vs_pid',
      },
      {
        id: 'm14-l5-connect', type: 'studio_connect', title: 'Wire the Gazebo–ROS 2 Bridge',
        prompt: 'Connect physics sensors and simulation clock cleanly into your Nav2 stack.',
        nodes: [
          { id: 'gz_phys', label: 'Gazebo Physics', role: 'Rigid Body Step', column: 0, row: 0 },
          { id: 'gz_clk', label: '/clock Publisher', role: 'Sim Time Master', column: 1, row: 0 },
          { id: 'gz_br', label: 'ros_gz_bridge', role: 'Topic Adapter', column: 1, row: 1 },
          { id: 'gz_nav', label: 'Nav2 Stack', role: 'use_sim_time:=true', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'gz_phys', to: 'gz_clk', label: 'Step dt' },
          { from: 'gz_phys', to: 'gz_br', label: 'LiDAR + Odom' },
          { from: 'gz_clk', to: 'gz_nav', label: '/clock' },
          { from: 'gz_br', to: 'gz_nav', label: '/scan' },
        ],
        packetLabel: 'SIM', successSummary: 'Deterministic Gazebo-to-ROS 2 simulation loop linked.',
      },
      {
        id: 'm14-l5-apps', type: 'applications', title: 'Headless CI Simulation',
        prompt: 'Test every firmware pull request automatically.',
        applications: [{ title: 'Nightly Navigation Regressions', detail: 'Gazebo replays 50 warehouse obstacle scenarios without risking physical robots.' }],
        mistakes: [{ title: 'Forgetting use_sim_time:=true', fix: 'Pass sim time explicitly in your ROS 2 launch file.' }],
      },
    ],
  },
  'm14-l6': {
    lessonId: 'm14-l6',
    tagline: 'Trace and repair broken TF2 coordinate frames across your entire robot.',
    activities: [
      {
        id: 'm14-l6-lab', type: 'interactive_lab', title: 'TF2 Transform Tree Debugger',
        prompt: 'Break odom or lidar_link transforms, inspect the exact lookup error, and restore the full tree.',
        labKind: 'm14_tf_debug',
      },
      {
        id: 'm14-l6-dd', type: 'studio_drag_drop', title: 'Order the Standard REP-105 Frame Chain',
        prompt: 'Arrange frames from global fixed coordinates down to the mounted laser scanner.',
        layout: 'sequence',
        items: [
          { id: 'f_lidar', label: 'lidar_link', sublabel: 'Sensor optical origin' },
          { id: 'f_map', label: 'map', sublabel: 'Global drift-free frame' },
          { id: 'f_base', label: 'base_link', sublabel: 'Robot chassis center' },
          { id: 'f_odom', label: 'odom', sublabel: 'Continuous smooth frame' },
        ],
        zones: [
          { id: 'z1', label: 'Root Frame', hint: 'World anchor', acceptedItemIds: ['f_map'], correctNote: 'map anchors global SLAM.', wrongNote: 'Start with map.' },
          { id: 'z2', label: 'Odometry Frame', hint: 'Smooth local pose', acceptedItemIds: ['f_odom'], correctNote: 'odom bridges drift smoothly.', wrongNote: 'odom follows map.' },
          { id: 'z3', label: 'Chassis Frame', hint: 'Robot center', acceptedItemIds: ['f_base'], correctNote: 'base_link moves with the robot.', wrongNote: 'base_link follows odom.' },
          { id: 'z4', label: 'Sensor Frame', hint: 'Static mounting offset', acceptedItemIds: ['f_lidar'], correctNote: 'lidar_link attaches rigidly to base_link.', wrongNote: 'Sensors are child leaves.' },
        ],
        successSummary: 'REP-105 frame hierarchy verified end to end.',
      },
      {
        id: 'm14-l6-3d', type: 'explore_3d_studio', title: 'Locate Sensor Mount Origins on Hardware',
        prompt: 'Inspect where imu_unit and lidar_turret sit relative to the base chassis origin.',
        modelId: 'ros2_robot_stack', modelTitle: 'ROS 2 TF2 Reference Rig', focusPartId: 'imu_unit',
        missionHint: 'Measure mental offsets from center before typing static_transform_publisher args.',
      },
      {
        id: 'm14-l6-flip', type: 'studio_flip_cards', title: 'Common TF2 Error Signatures',
        prompt: 'Memorize the three most frequent TF2 lookup errors you will encounter in real labs.',
        cards: [
          { id: 'tf1', tag: 'EXTRAP', title: 'Extrapolation Into Future', frontSummary: 'Requested timestamp newer than buffer.', principle: 'Clock skew or overloaded CPU causes sensor stamps to outrun TF2 broadcasts.', specs: '10 s default cache', realWorld: 'Common on Raspberry Pi + external LiDAR.', prosCons: 'Fix with `use_sim_time` or NTP sync.', glyph: 'gateway' },
          { id: 'tf2', tag: 'TREE', title: 'Two Unconnected Trees', frontSummary: 'Missing link between frames.', principle: 'One missing broadcaster splits `map` and `base_link` into separate islands.', specs: 'Run `view_frames`', realWorld: 'Happens if wheel odometry node crashes.', prosCons: 'Verify exactly one parent per child.', glyph: 'lidar' },
        ],
      },
      {
        id: 'm14-l6-apps', type: 'applications', title: 'Field Debugging Checklist',
        prompt: 'Fix TF errors fast during live robot runs.',
        applications: [{ title: 'view_frames Diagnostics', detail: 'Generate a frame graph PDF to spot disconnected parents or stale rates instantly.' }],
        mistakes: [{ title: 'Two nodes publishing the same child frame', fix: 'Every TF2 child frame must have exactly one authoritative broadcaster.' }],
      },
    ],
  },

  // ═══ MODULE 15: AI-Powered Robotics ═══
  'm15-l1': {
    lessonId: 'm15-l1',
    tagline: 'Capture high-contrast frames tuned for reliable machine perception.',
    activities: [
      {
        id: 'm15-l1-3d', type: 'explore_3d_studio', title: 'Explore the Stereo Depth Camera Assembly',
        prompt: 'Explode the overhead camera gantry and inspect the ring light, stereo optics, and edge NPU.',
        modelId: 'edge_ai_camera', modelTitle: 'Edge AI Machine Vision Gantry', focusPartId: 'vision_gantry',
        missionHint: 'Notice how uniform ring lighting eliminates harsh workpiece shadows.',
      },
      {
        id: 'm15-l1-lab', type: 'interactive_lab', title: 'Exposure & Resolution Tradeoff Lab',
        prompt: 'Adjust exposure gain and camera resolution to balance contrast clarity against FPS throughput.',
        labKind: 'm15_computer_vision',
      },
      {
        id: 'm15-l1-flip', type: 'studio_flip_cards', title: 'Optical Engineering Essentials',
        prompt: 'Flip each card to see how lens physics drives AI accuracy.',
        cards: [
          { id: 'c1', tag: 'LIGHTING', title: 'Diffuse Ring Illumination', frontSummary: 'Kills glare on anodized metal.', principle: 'Even coaxial lighting keeps HSV color peaks stable across parts.', specs: '5600K daylight LED', realWorld: 'Inspection lines use shrouded hoods to block changing windows.', prosCons: 'Cheap hardware fix that beats complex software patches.', glyph: 'bulb' },
          { id: 'c2', tag: 'DEPTH', title: 'Stereo Disparity', frontSummary: 'Estimates metric Z distance.', principle: 'Shift in pixels between left/right lenses shrinks inversely with distance.', specs: '0.3–6.0 m range', realWorld: 'Robotic arms pick stacked parts of varying heights.', prosCons: 'Needs surface texture or IR pattern dot projection.', glyph: 'lidar' },
        ],
      },
      {
        id: 'm15-l1-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: Active IR Pattern Projector',
        prompt: 'Expose how structured infrared dots unlock depth estimation on blank white boxes.',
        schematic: 'lidar_optics', coverLabel: 'Scratch to reveal IR stereo pattern optics',
        revealTitle: 'Solving Textureless Surfaces With Active IR',
        revealSummary: 'Passive stereo cameras fail on plain white cartons; an 850 nm dot projector creates crisp artificial features invisible to humans.',
        revealSpecs: [{ label: 'Wavelength', value: '850 nm IR', note: 'Eye-safe Class 1' }, { label: 'Baseline', value: '50–95 mm', note: 'Sets depth precision' }, { label: 'Shutter', value: 'Global', note: 'Zero motion skew' }],
      },
      {
        id: 'm15-l1-apps', type: 'applications', title: 'Why Hardware Beats More Training Data',
        prompt: 'First fix optics before retraining neural nets.',
        applications: [{ title: 'PCB Solder Inspection', detail: 'Controlled angled LED rings expose cracked joints cleanly at 30 FPS.' }],
        mistakes: [{ title: 'Leaving auto-exposure enabled', fix: 'Lock manual exposure & white balance under controlled lab lighting.' }],
      },
    ],
  },
  'm15-l2': {
    lessonId: 'm15-l2',
    tagline: 'Tune bounding-box confidence thresholds to eliminate false triggers.',
    activities: [
      {
        id: 'm15-l2-lab', type: 'interactive_lab', title: 'Confidence Threshold Tuner',
        prompt: 'Slide the detector confidence limit and watch glare noise disappear without losing real parts.',
        labKind: 'm15_object_detect',
      },
      {
        id: 'm15-l2-ba', type: 'studio_before_after', title: 'Precision vs Recall Balance',
        prompt: 'Compare aggressive low thresholds against calibrated production settings.',
        beforeLabel: 'Threshold 25%', afterLabel: 'Threshold 60%', toggleNote: 'Choose operating points using F1 or cost of mistakes.',
        beforeTitle: 'Flooded With False Positives', afterTitle: 'Clean Production Detections',
        beforeSummary: 'Shadows and glare trigger wasted sorting cycles every few seconds.',
        afterSummary: 'Both Class-A and Class-B workpieces track cleanly with zero phantom picks.',
        metrics: [{ label: 'False Alarms', before: '18 / min', after: '0.4 / min', deltaNote: '98% noise cut', better: 'after' }],
        visualKind: 'no_hysteresis_vs_hysteresis',
      },
      {
        id: 'm15-l2-tl', type: 'studio_timeline', title: 'Single-Shot Detection Pipeline',
        prompt: 'Follow one camera frame through feature extraction to robot pickup coordinates.',
        steps: [
          { id: 's1', title: 'Resize & Normalize', phase: 'Preprocess', summary: 'Scale frame to model input tensor (e.g., 640×640).', technicalDetail: 'Convert uint8 [0..255] to float/INT8 range.', metricLabel: 'Time', metricValue: '1.8 ms', stateTag: 'info' },
          { id: 's2', title: 'NPU Inference', phase: 'Backbone', summary: 'Predict raw bounding boxes and class probabilities.', technicalDetail: 'Quantized INT8 kernels run in parallel.', metricLabel: 'Time', metricValue: '9.4 ms', stateTag: 'info' },
          { id: 's3', title: 'NMS Filtering', phase: 'Postprocess', summary: 'Suppress overlapping boxes so each part yields one target.', technicalDetail: 'Non-Max Suppression keeps highest IoU box.', metricLabel: 'Time', metricValue: '1.2 ms', stateTag: 'ok' },
        ],
      },
      {
        id: 'm15-l2-dd', type: 'studio_drag_drop', title: 'Classify Detection Outcomes',
        prompt: 'Sort each real factory detection case into TP, FP, or FN.',
        layout: 'zones',
        items: [
          { id: 'd_tp', label: 'Class-A boxed at 92%', sublabel: 'Real red part found' },
          { id: 'd_fp', label: 'Metal glare boxed at 44%', sublabel: 'No part present' },
          { id: 'd_fn', label: 'Dim blue part missed', sublabel: 'Real part skipped' },
        ],
        zones: [
          { id: 'z_tp', label: 'True Positive (TP)', hint: 'Correct detection', acceptedItemIds: ['d_tp'], correctNote: 'Matches ground truth accurately.', wrongNote: 'Real object + detection = TP.' },
          { id: 'z_fp', label: 'False Positive (FP)', hint: 'Phantom box', acceptedItemIds: ['d_fp'], correctNote: 'Raise confidence threshold or improve lighting.', wrongNote: 'Glare triggering a box = FP.' },
          { id: 'z_fn', label: 'False Negative (FN)', hint: 'Missed part', acceptedItemIds: ['d_fn'], correctNote: 'Add low-light training samples or lower threshold slightly.', wrongNote: 'Skipped real object = FN.' },
        ],
        successSummary: 'Detection precision/recall diagnostics mastered.',
      },
      {
        id: 'm15-l2-apps', type: 'applications', title: 'Vision Detection in Robotics',
        prompt: 'Where real-time bounding boxes drive physical actuators.',
        applications: [{ title: 'Recycling Diverters', detail: 'Classify bottles/cans moving at 1.2 m/s and actuate pneumatic jets in <80 ms.' }],
        mistakes: [{ title: 'Evaluating accuracy only on training photos', fix: 'Hold out a separate validation set captured under shifted lighting.' }],
      },
    ],
  },
  'm15-l3': {
    lessonId: 'm15-l3',
    tagline: 'Transform raw pixels into clean edges, masks, and pickup centroids.',
    activities: [
      {
        id: 'm15-l3-lab', type: 'interactive_lab', title: 'OpenCV Image Processing Pipeline',
        prompt: 'Step through RGB → Grayscale → Gaussian Blur → Canny Edges → Contour Centroids.',
        labKind: 'm15_opencv_proc',
      },
      {
        id: 'm15-l3-dd', type: 'studio_drag_drop', title: 'Sequence the Classical Vision Pipeline',
        prompt: 'Arrange OpenCV stages from raw camera frame to extracted object centroid.',
        layout: 'sequence',
        items: [
          { id: 'o_cont', label: 'Find Contours', sublabel: 'Compute (cx, cy) & area' },
          { id: 'o_blur', label: 'Gaussian Blur', sublabel: 'Suppress pixel noise' },
          { id: 'o_edge', label: 'Canny Edges', sublabel: 'Highlight boundaries' },
          { id: 'o_gray', label: 'Grayscale', sublabel: '3 ch → 1 luminance ch' },
        ],
        zones: [
          { id: 'z1', label: 'Stage 1', hint: 'Reduce channels', acceptedItemIds: ['o_gray'], correctNote: 'Luminance simplifies thresholding.', wrongNote: 'Convert to grayscale first.' },
          { id: 'z2', label: 'Stage 2', hint: 'Smooth sensor grain', acceptedItemIds: ['o_blur'], correctNote: 'Blur prevents noisy false edges.', wrongNote: 'Denoise before edge detection.' },
          { id: 'z3', label: 'Stage 3', hint: 'Gradient lines', acceptedItemIds: ['o_edge'], correctNote: 'Canny isolates clean borders.', wrongNote: 'Extract edges after smoothing.' },
          { id: 'z4', label: 'Stage 4', hint: 'Geometry output', acceptedItemIds: ['o_cont'], correctNote: 'Contours output area & center coordinates.', wrongNote: 'Contours come last.' },
        ],
        successSummary: 'Classical OpenCV preprocessing chain ordered correctly.',
      },
      {
        id: 'm15-l3-ba', type: 'studio_before_after', title: 'RGB vs HSV Color Segmentation',
        prompt: 'Compare brittle RGB thresholds against illumination-tolerant HSV masks.',
        beforeLabel: 'Raw RGB Filter', afterLabel: 'HSV Hue Mask', toggleNote: 'Shadows drop RGB channels simultaneously.',
        beforeTitle: 'Breaks Under Overhead Shadows', afterTitle: 'Stable Across Brightness Shifts',
        beforeSummary: 'Passing hand shadows push Red values outside fixed RGB bounds and split objects apart.',
        afterSummary: 'Hue stays nearly constant while Value absorbs shadows cleanly.',
        metrics: [{ label: 'Mask Stability', before: '61%', after: '96%', deltaNote: '+35% under shadow', better: 'after' }],
        visualKind: 'buffer_vs_drop',
      },
      {
        id: 'm15-l3-flip', type: 'studio_flip_cards', title: 'Essential OpenCV Operators',
        prompt: 'Flip each card to review fast geometric filters used alongside deep learning.',
        cards: [
          { id: 'cv1', tag: 'MORPH', title: 'Open & Close Filtering', frontSummary: 'Cleans pinhole specks in masks.', principle: 'Erosion removes isolated noise pixels; dilation restores true object silhouette.', specs: '3×3 or 5×5 kernel', realWorld: 'Stabilizes bounding-area checks on shiny plastics.', prosCons: 'Runs under 0.4 ms on CPU.', glyph: 'encoder' },
          { id: 'cv2', tag: 'CAL', title: 'Homography Calibration', frontSummary: 'Maps pixels → millimeter coordinates.', principle: '4-point checkerboard perspective transform converts `(u, v)` directly to table `(x, y)` mm.', specs: '±0.5 mm accuracy', realWorld: 'Guides Cartesian pick-and-place robots accurately.', prosCons: 'Must recalibrate if camera mount shifts.', glyph: 'lidar' },
        ],
      },
      {
        id: 'm15-l3-apps', type: 'applications', title: 'Hybrid Classical + AI Pipelines',
        prompt: 'Fast geometric checks complement neural networks.',
        applications: [{ title: 'Battery Tab Inspection', detail: 'Use OpenCV edge width measurement alongside AI surface-scratch classification.' }],
        mistakes: [{ title: 'Skipping blur before Canny', fix: 'Sensor grain creates hundreds of micro-contours without smoothing.' }],
      },
    ],
  },
  'm15-l4': {
    lessonId: 'm15-l4',
    tagline: 'Quantize models to INT8 for fast, private, offline edge robotics.',
    activities: [
      {
        id: 'm15-l4-lab', type: 'interactive_lab', title: 'Edge AI Quantization Benchmark',
        prompt: 'Switch between FP32, FP16, and INT8 precision to observe memory, latency, mAP, and FPS.',
        labKind: 'm15_edge_ai',
      },
      {
        id: 'm15-l4-scratch', type: 'studio_scratch', title: 'Edge vs Cloud Inference Budget',
        prompt: 'Scratch to reveal the real-world latency breakdown for local NPU inference.',
        schematic: 'iot_layers', coverLabel: 'Scratch to reveal Edge NPU latency budget',
        revealTitle: 'Sub-20 ms Closed-Loop Perception',
        revealSummary: 'Moving inference from cloud GPUs to an onboard NPU eliminates unpredictable WAN spikes.',
        revealSpecs: [{ label: 'Edge Latency', value: '13 ms', note: 'Deterministic INT8' }, { label: 'Cloud RTT', value: '180–650 ms', note: 'Too slow for fast arms' }, { label: 'Privacy', value: 'On-device', note: 'No video uploaded' }],
      },
      {
        id: 'm15-l4-3d', type: 'explore_3d_studio', title: 'Inspect the Onboard Edge AI NPU',
        prompt: 'Examine how thermal heatsinks cool sustained 40 TOPS INT8 inference.',
        modelId: 'edge_ai_camera', modelTitle: 'Edge AI Compute Optics', focusPartId: 'edge_npu',
        missionHint: 'Click edge_npu to see thermal envelope & TOPS throughput specs.',
      },
      {
        id: 'm15-l4-tl', type: 'studio_timeline', title: 'Model Deployment Pipeline (PyTorch → TensorRT)',
        prompt: 'Follow how trained floating-point weights become an embedded real-time engine.',
        steps: [
          { id: 'q1', title: 'Export ONNX', phase: 'Step 1', summary: 'Freeze network graph into portable operator format.', technicalDetail: 'Verify dynamic batch/shape flags.', metricLabel: 'Format', metricValue: 'ONNX FP32', stateTag: 'info' },
          { id: 'q2', title: 'INT8 Calibration', phase: 'Step 2', summary: 'Pass 200 representative frames to compute layer scaling factors.', technicalDetail: 'Prevents activation clipping.', metricLabel: 'Drop', metricValue: '< 1% mAP', stateTag: 'info' },
          { id: 'q3', title: 'Compile Engine', phase: 'Step 3', summary: 'Fuse Conv+BN+ReLU kernels targeting onboard NPU SRAM.', technicalDetail: '4× smaller RAM & 4.7× faster FPS.', metricLabel: 'Speed', metricValue: '76 FPS', stateTag: 'ok' },
        ],
      },
      {
        id: 'm15-l4-apps', type: 'applications', title: 'Where Edge AI Wins',
        prompt: 'Deploy intelligence right beside the sensor.',
        applications: [{ title: 'Drone Obstacle Avoidance', detail: 'Zero internet required while flying beneath forest canopies or bridges.' }],
        mistakes: [{ title: 'Blind INT8 quantization without calibration images', fix: 'Feed 100–300 representative images during calibration to preserve accuracy.' }],
      },
    ],
  },
  'm15-l5': {
    lessonId: 'm15-l5',
    tagline: 'Bridge probabilistic AI scores with safe, deterministic robot rules.',
    activities: [
      {
        id: 'm15-l5-lab', type: 'interactive_lab', title: 'AI Decision Policy Sandbox',
        prompt: 'Test detected class labels and confidence levels to verify safe manual-review fallbacks.',
        labKind: 'm15_ai_decision',
      },
      {
        id: 'm15-l5-connect', type: 'studio_connect', title: 'Link Perception to Safe Actuation',
        prompt: 'Wire the AI camera output through the confidence safety gate into bin diverters.',
        nodes: [
          { id: 'c_cam', label: 'Depth Camera', role: 'RGB-D Input', column: 0, row: 0 },
          { id: 'c_npu', label: 'Edge AI NPU', role: 'Class + Score', column: 1, row: 0 },
          { id: 'c_gate', label: 'Policy Gate', role: 'Conf >= 60%?', column: 2, row: 0 },
          { id: 'c_arm', label: 'Diverter / Bin', role: 'Physical Action', column: 3, row: 0 },
        ],
        requiredLinks: [
          { from: 'c_cam', to: 'c_npu', label: 'MIPI CSI' },
          { from: 'c_npu', to: 'c_gate', label: 'Detection JSON' },
          { from: 'c_gate', to: 'c_arm', label: 'Verified Cmd' },
        ],
        packetLabel: 'AI', successSummary: 'Every AI prediction now passes deterministic safety gating before moving hardware.',
      },
      {
        id: 'm15-l5-ba', type: 'studio_before_after', title: 'Raw Argmax vs Safety-Gated Actuation',
        prompt: 'Toggle to see how temporal smoothing and confidence floors eliminate erratic sorting.',
        beforeLabel: 'Raw Single Frame', afterLabel: 'Gated + Voting (3/5)', toggleNote: 'Never move heavy hardware on one uncertain frame.',
        beforeTitle: 'Chattering Diverter Paddles', afterTitle: 'Calm, Auditable Sorting',
        beforeSummary: 'Transient flicker flips diverter commands back and forth mid-belt.',
        afterSummary: 'Requires ≥60% confidence across 3 of 5 consecutive frames before committing.',
        metrics: [{ label: 'Mis-Sorts', before: '4.8%', after: '0.2%', deltaNote: '24× safer', better: 'after' }],
        visualKind: 'unsigned_vs_signed',
      },
      {
        id: 'm15-l5-flip', type: 'studio_flip_cards', title: 'Production AI Safety Patterns',
        prompt: 'How safety-critical robotics engineers bound neural network behavior.',
        cards: [
          { id: 's1', tag: 'VOTE', title: 'Temporal Smoothing', frontSummary: 'Debounce detections over frames.', principle: 'Confirm class identity over N consecutive frames before triggering actuators.', specs: '3-of-5 majority', realWorld: 'Eliminates phantom emergency brakes.', prosCons: 'Adds ~30–60 ms small delay.', glyph: 'plc' },
          { id: 's2', tag: 'FALLBACK', title: 'Human-in-the-Loop Lane', frontSummary: 'Route uncertainty safely.', principle: 'Unknown or low-score items go cleanly to manual QA instead of guessing.', specs: 'Conf < 0.60 gate', realWorld: 'Pharma & aerospace component inspection.', prosCons: 'Keeps line moving safely.', glyph: 'scada' },
        ],
      },
      {
        id: 'm15-l5-apps', type: 'applications', title: 'Human-in-the-Loop Escalation',
        prompt: 'Safe engineering never trusts low-confidence guesses.',
        applications: [{ title: 'Pharma Packaging QA', detail: 'Ambiguous tablet prints automatically divert to human inspection trays.' }],
        mistakes: [{ title: 'Letting raw argmax trigger heavy actuators', fix: 'Always gate decisions with minimum confidence and temporal smoothing.' }],
      },
    ],
  },
  'm15-l6': {
    lessonId: 'm15-l6',
    tagline: 'Combine vision, policy gating, and sorting actuation in one closed loop.',
    activities: [
      {
        id: 'm15-l6-3d', type: 'explore_3d_studio', title: 'Inspect the AI Sorting Workcell',
        prompt: 'Examine how conveyor spacing, overhead camera FOV, and edge NPU work together.',
        modelId: 'ai_sorting_cell', modelTitle: 'AI Vision Sorting Workcell', focusPartId: 'edge_npu',
        missionHint: 'Click each layer to confirm working distance and target separation.',
      },
      {
        id: 'm15-l6-lab', type: 'interactive_lab', title: 'Live Closed-Loop Vision Sorting Cell',
        prompt: 'Feed Class-A, Class-B, and low-confidence parts to track live bin routing statistics.',
        labKind: 'm15_intelligent_ctrl',
      },
      {
        id: 'm15-l6-dd', type: 'studio_drag_drop', title: 'Order the Closed-Loop Sorting Cycle',
        prompt: 'Arrange hardware and software steps from trigger photo-eye to logged bin count.',
        layout: 'sequence',
        items: [
          { id: 'sc_log', label: 'Increment Bin KPI', sublabel: 'Telemetry audit' },
          { id: 'sc_trig', label: 'Photo-Eye Capture', sublabel: 'Timestamp frame' },
          { id: 'sc_inf', label: 'INT8 Inference', sublabel: 'Class + score' },
          { id: 'sc_act', label: 'Diverter Actuate', sublabel: 'Sync belt delay' },
        ],
        zones: [
          { id: 'z1', label: '1. Capture', hint: 'Part under lens', acceptedItemIds: ['sc_trig'], correctNote: 'Triggering aligns capture with part center.', wrongNote: 'Start at Photo-Eye capture.' },
          { id: 'z2', label: '2. Classify', hint: 'NPU inference', acceptedItemIds: ['sc_inf'], correctNote: 'Runs quantized detector locally.', wrongNote: 'Inference runs after capture.' },
          { id: 'z3', label: '3. Route', hint: 'Encoder-timed push', acceptedItemIds: ['sc_act'], correctNote: 'Actuate when encoder count matches diverter offset.', wrongNote: 'Actuate before logging final tally.' },
          { id: 'z4', label: '4. Verify', hint: 'KPI dashboard', acceptedItemIds: ['sc_log'], correctNote: 'Log throughput, defects, and review rates.', wrongNote: 'Log counts after routing completes.' },
        ],
        successSummary: 'Closed-loop sorting cycle sequence verified.',
      },
      {
        id: 'm15-l6-tl', type: 'studio_timeline', title: 'Production KPI Monitoring Plan',
        prompt: 'Keep deployed AI vision accurate over months of real-world lighting and SKU drift.',
        steps: [
          { id: 'k1', title: 'Log Drift Samples', phase: 'Daily', summary: 'Save low-confidence crops automatically to an audit folder.', technicalDetail: 'Never overwrites live inference memory.', metricLabel: 'Queue', metricValue: '0.5% frames', stateTag: 'info' },
          { id: 'k2', title: 'Retrain & Quantize', phase: 'Monthly', summary: 'Label edge cases and regenerate INT8 engine offline.', technicalDetail: 'Regression test on golden dataset.', metricLabel: 'Target', metricValue: '>96% F1', stateTag: 'info' },
          { id: 'k3', title: 'Canary Rollout', phase: 'Release', summary: 'Deploy signed model to 1 station first before fleet rollout.', technicalDetail: 'Auto-rollback if reject rate spikes.', metricLabel: 'Downtime', metricValue: '0 min', stateTag: 'ok' },
        ],
      },
      {
        id: 'm15-l6-apps', type: 'applications', title: 'Full Perception-to-Action Integration',
        prompt: 'Ready for Module 15 Lab 03 and Mini Project.',
        applications: [{ title: 'E-Commerce Fulfillment', detail: 'Vision-guided arms sort thousands of varied SKUs per shift with continuous telemetry.' }],
        mistakes: [{ title: 'Ignoring conveyor encoder delay', fix: 'Timestamp detections so diverters fire when the part actually arrives downstream.' }],
      },
    ],
  },
};
