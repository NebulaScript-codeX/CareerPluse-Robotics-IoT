export const CURRICULUM_PHASES = [
  {
    phase: 'PHASE 01',
    title: 'ROBOTICS & ELECTRONICS FOUNDATION',
    description:
      'Master core electronics, embedded microcontrollers, sensor interfacing, motor control, mechanical structures, and robotics programming.',
    dayRange: 'Days 01–30',
    moduleRange: 'Modules 01–06',
    modules: [
      {
        number: '01',
        title: 'Electronics Engineering',
        description:
          'Understand voltage, current, circuit laws, breadboarding, and core electronic components for hardware design.',
        lessons: [
          'Voltage, Current, Resistance & Ohm’s Law',
          'Series & Parallel Circuit Analysis',
          'Resistors, Capacitors & Diodes in Practice',
          'Transistors & Switching Fundamentals',
          'Reading Schematics & Breadboard Prototyping',
          'Power Regulation & Circuit Protection',
        ],
        labs: [
          'DC Circuit Measurement & Multimeter Lab',
          'Transistor-Based Switching Circuit',
          'Regulated 5V Power Supply Simulation',
        ],
        miniProject: 'Smart LED Control System',
      },
      {
        number: '02',
        title: 'Microcontrollers & Embedded Systems',
        description:
          'Program microcontroller architectures, digital/analog I/O, timers, interrupts, and serial communication.',
        lessons: [
          'Microcontroller Architecture & Memory Map',
          'Digital Input/Output & GPIO Configuration',
          'Analog-to-Digital Conversion (ADC)',
          'PWM Signal Generation & Timers',
          'Hardware Interrupts & Event Handling',
          'UART, I2C & SPI Serial Interfaces',
        ],
        labs: [
          'GPIO & Button Debouncing Lab',
          'PWM Dimming & Timer Control Lab',
          'UART Serial Telemetry Lab',
        ],
        miniProject: 'Programmable Virtual Microcontroller',
      },
      {
        number: '03',
        title: 'Sensors & Smart Detection',
        description:
          'Interface ultrasonic, infrared, temperature, humidity, and motion sensors with signal conditioning.',
        lessons: [
          'Transducers & Sensor Signal Conditioning',
          'Ultrasonic & Time-of-Flight Distance Sensing',
          'Infrared, PIR & Optical Detection',
          'Environmental Sensors (Temp, Humidity, Gas)',
          'IMU, Accelerometer & Gyroscope Basics',
          'Sensor Calibration & Noise Filtering',
        ],
        labs: [
          'Ultrasonic Obstacle Rangefinder Lab',
          'DHT Environmental Sensor Interfacing',
          'Moving-Average Sensor Filtering Lab',
        ],
        miniProject: 'Smart Environmental Monitoring System',
      },
      {
        number: '04',
        title: 'Motors & Actuators',
        description:
          'Drive DC, servo, and stepper motors using H-bridge drivers, PWM speed control, and closed-loop feedback.',
        lessons: [
          'DC Motors & Electromagnetic Torque',
          'H-Bridge Motor Drivers (L298N / DRV8833)',
          'Servo Motors & Precision Angle Control',
          'Stepper Motors & Microstepping',
          'Encoders & Closed-Loop Speed Feedback',
          'Power Budgeting for High-Current Actuators',
        ],
        labs: [
          'Bidirectional DC Motor Driver Lab',
          'Multi-Axis Servo Sweep Control',
          'Stepper Precision Positioning Lab',
        ],
        miniProject: 'Automatic Robotics Motor Controller',
      },
      {
        number: '05',
        title: 'Robotics Mechanical Systems',
        description:
          'Design robot chassis geometry, gear trains, linkages, wheel kinematics, and structural assemblies.',
        lessons: [
          'Robot Chassis & Center-of-Gravity Design',
          'Gear Ratios, Torque & Speed Trade-offs',
          'Differential Drive & Omnidirectional Kinematics',
          'Robotic Linkages, Joints & Degrees of Freedom',
          'CAD Modeling & 3D Printing Tolerances',
          'Mechanical Stress & Vibration Mitigation',
        ],
        labs: [
          'Gear Ratio & Torque Calculation Lab',
          'Differential Drive Kinematics Simulation',
          'Virtual Chassis Assembly Lab',
        ],
        miniProject: 'Build Your Own Virtual Robot',
      },
      {
        number: '06',
        title: 'Robotics Programming',
        description:
          'Write structured embedded C/C++ and Python control logic, state machines, and obstacle-avoidance algorithms.',
        lessons: [
          'Embedded C/C++ & Python for Robotics',
          'Finite State Machines (FSM) for Robots',
          'PID Control Loops & Tuning Fundamentals',
          'Obstacle Avoidance & Line-Following Logic',
          'Odometry & Dead-Reckoning Navigation',
          'Debugging & Real-Time Firmware Profiling',
        ],
        labs: [
          'State-Machine Robot Behavior Lab',
          'PID Line-Follower Tuning Lab',
          'Autonomous Obstacle Avoidance Simulation',
        ],
        miniProject: 'Programmable Virtual Mobile Robot',
      },
    ],
  },
  {
    phase: 'PHASE 02',
    title: 'INTERNET OF THINGS ENGINEERING',
    description:
      'Build connected hardware architectures using wireless protocols, cloud telemetry, smart automation, and industrial IoT security.',
    dayRange: 'Days 31–60',
    moduleRange: 'Modules 07–12',
    modules: [
      {
        number: '07',
        title: 'IoT Architecture',
        description:
          'Design end-to-end IoT systems spanning edge nodes, gateways, network topologies, and cloud backends.',
        lessons: [
          'Four-Layer IoT Reference Architecture',
          'Edge Devices, Gateways & Fog Computing',
          'Wi-Fi, BLE, Zigbee & LoRaWAN Comparison',
          'Power Management & Sleep Modes for IoT',
          'Device Provisioning & Fleet Addressing',
          'Scalable IoT Network Topology Design',
        ],
        labs: [
          'ESP32 Edge Node Configuration Lab',
          'Low-Power Deep-Sleep Telemetry Lab',
          'Multi-Node IoT Topology Simulation',
        ],
        miniProject: 'Design Your Own IoT Network',
      },
      {
        number: '08',
        title: 'IoT Communication Protocols',
        description:
          'Implement MQTT publish/subscribe brokers, HTTP/REST, WebSockets, and lightweight CoAP messaging.',
        lessons: [
          'HTTP/REST vs. MQTT for Connected Devices',
          'MQTT Brokers, Topics, QoS & Retained Messages',
          'WebSockets for Bidirectional Live Streams',
          'CoAP & Lightweight UDP Messaging',
          'JSON & Binary Payload Serialization',
          'Handling Packet Loss & Reconnection Logic',
        ],
        labs: [
          'MQTT Publisher/Subscriber Broker Lab',
          'JSON Telemetry Payload Optimization',
          'WebSocket Real-Time Command Lab',
        ],
        miniProject: 'Live IoT Messaging System',
      },
      {
        number: '09',
        title: 'Cloud IoT & Live Monitoring',
        description:
          'Stream sensor telemetry to cloud databases, build real-time dashboards, and configure automated alerts.',
        lessons: [
          'Cloud IoT Platforms & Device Registries',
          'Time-Series Databases for Sensor Streams',
          'Building Live Telemetry Dashboards',
          'Threshold Alerts & Automated Webhooks',
          'Over-the-Air (OTA) Firmware Updates',
          'Data Retention & Edge-to-Cloud Sync',
        ],
        labs: [
          'Cloud Telemetry Ingestion Lab',
          'Live Sensor Charting Dashboard Lab',
          'OTA Firmware Rollout Simulation',
        ],
        miniProject: 'Real-Time IoT Monitoring Dashboard',
      },
      {
        number: '10',
        title: 'Smart Home Automation',
        description:
          'Create voice-ready, rule-driven smart home environments with relays, dimmers, and environmental triggers.',
        lessons: [
          'Smart Home Ecosystems & Matter/Thread',
          'Relay Modules & AC/DC Load Isolation',
          'Automated Lighting & Climate Rules',
          'Presence Detection & Energy Optimization',
          'Mobile & Voice Assistant Integration',
          'Fail-Safe Manual Overrides & Reliability',
        ],
        labs: [
          'Smart Relay & Load Control Lab',
          'Rule-Based Climate Automation Lab',
          '3D Smart Home Scene Triggering Lab',
        ],
        miniProject: 'Interactive 3D Smart Home',
      },
      {
        number: '11',
        title: 'Industrial IoT (IIoT)',
        description:
          'Apply predictive maintenance, PLC/SCADA integration, and industrial telemetry to manufacturing plants.',
        lessons: [
          'IIoT vs. Consumer IoT Requirements',
          'Modbus, OPC-UA & Industrial Fieldbuses',
          'Vibration & Thermal Predictive Maintenance',
          'SCADA & MES Data Integration',
          'Edge Analytics for Anomaly Detection',
          'High-Availability Industrial Networking',
        ],
        labs: [
          'Modbus Sensor Polling Lab',
          'Motor Vibration Anomaly Detection Lab',
          'IIoT Plant Telemetry Pipeline',
        ],
        miniProject: 'Virtual Smart Manufacturing Plant',
      },
      {
        number: '12',
        title: 'IoT Cybersecurity',
        description:
          'Secure connected devices with TLS encryption, mutual authentication, secure boot, and vulnerability auditing.',
        lessons: [
          'IoT Threat Landscape & Attack Surfaces',
          'TLS/SSL & Mutual Certificate Auth (mTLS)',
          'Secure Boot & Encrypted Flash Storage',
          'API Key Rotation & Zero-Trust Gateways',
          'Network Segmentation & Firewall Rules',
          'Penetration Testing Connected Hardware',
        ],
        labs: [
          'TLS-Encrypted MQTT Broker Lab',
          'Device Certificate Provisioning Lab',
          'IoT Vulnerability Scan & Hardening',
        ],
        miniProject: 'Secure a Virtual IoT Network',
      },
    ],
  },
  {
    phase: 'PHASE 03',
    title: 'ADVANCED ROBOTICS & FUTURE TECHNOLOGIES',
    description:
      'Develop autonomous navigation, ROS 2 simulations, AI vision, industrial manipulators, digital twins, and smart-city systems.',
    dayRange: 'Days 61–90',
    moduleRange: 'Modules 13–18',
    modules: [
      {
        number: '13',
        title: 'Autonomous Robotics',
        description:
          'Implement SLAM mapping, LiDAR perception, A* path planning, and dynamic obstacle avoidance.',
        lessons: [
          'Autonomous Navigation Stack Overview',
          'LiDAR & Depth Camera Point-Cloud Basics',
          'SLAM (Simultaneous Localization & Mapping)',
          'Global Path Planning (A* & Dijkstra)',
          'Local Trajectory & Dynamic Avoidance',
          'Autonomous Docking & Fleet Coordination',
        ],
        labs: [
          '2D LiDAR Mapping & Localization Lab',
          'A* Grid Path-Planning Lab',
          'Autonomous Waypoint Navigation Lab',
        ],
        miniProject: 'Autonomous Warehouse Delivery Robot',
      },
      {
        number: '14',
        title: 'ROS 2 & Robotics Simulation',
        description:
          'Build modular robot software using ROS 2 nodes, topics, services, URDF models, and Gazebo simulation.',
        lessons: [
          'ROS 2 Architecture, DDS & Workspaces',
          'Nodes, Topics, Services & Actions',
          'URDF & Xacro Robot Description Models',
          'TF2 Coordinate Transforms & Kinematics',
          'Gazebo Physics Simulation & Sensor Plugins',
          'RViz2 Visualization & Launch Files',
        ],
        labs: [
          'ROS 2 Publisher/Subscriber Node Lab',
          'URDF Mobile Robot Modeling Lab',
          'Gazebo Navigation & RViz2 Lab',
        ],
        miniProject: 'ROS 2 Virtual Robot',
      },
      {
        number: '15',
        title: 'AI-Powered Robotics',
        description:
          'Integrate computer vision, object detection, edge inference, and vision-guided robotic manipulation.',
        lessons: [
          'Computer Vision Foundations (OpenCV)',
          'Real-Time Object Detection (YOLO / Edge)',
          'Depth Estimation & 3D Pose Extraction',
          'Edge AI Inference Optimization (ONNX/TensorRT)',
          'Visual Servoing & Pick-and-Place Logic',
          'Reinforcement Learning Concepts for Control',
        ],
        labs: [
          'OpenCV Color & Contour Tracking Lab',
          'Edge Object Detection Inference Lab',
          'Vision-Guided Sorting Simulation',
        ],
        miniProject: 'AI Object-Sorting Robot',
      },
      {
        number: '16',
        title: 'Industrial Robotics',
        description:
          'Program 6-DOF robotic arms with forward/inverse kinematics, trajectory planning, and workcell safety.',
        lessons: [
          '6-DOF Manipulator Geometry & Workspaces',
          'Forward & Inverse Kinematics (IK)',
          'Joint-Space vs. Cartesian Trajectory Planning',
          'End-Effectors, Grippers & Force Sensing',
          'Robotic Workcell Synchronization & PLCs',
          'Collaborative Robots (Cobots) & ISO Safety',
        ],
        labs: [
          'Inverse Kinematics Solver Lab',
          'Smooth Pick-and-Place Trajectory Lab',
          'Multi-Station Assembly Workcell Lab',
        ],
        miniProject: 'Automated Robotic Assembly Line',
      },
      {
        number: '17',
        title: 'Digital Twin Engineering',
        description:
          'Synchronize physical/simulated assets with real-time 3D digital twins, telemetry streams, and what-if testing.',
        lessons: [
          'Digital Twin Architecture & Standards',
          'Real-Time State Synchronization via MQTT',
          '3D Asset Kinematics & Telemetry Binding',
          'Simulating Faults & Bottleneck Scenarios',
          'Closed-Loop Control from Twin to Hardware',
          'Scaling Digital Twins for Smart Facilities',
        ],
        labs: [
          'Live Telemetry-to-3D Twin Binding Lab',
          'Production Throughput Simulation Lab',
          'Remote Twin Command & Control Lab',
        ],
        miniProject: 'Interactive Digital Twin Factory',
      },
      {
        number: '18',
        title: 'Advanced Autonomous Systems',
        description:
          'Combine multi-agent robotics, V2X IoT telemetry, and intelligent orchestration for large-scale autonomy.',
        lessons: [
          'Multi-Robot Fleet Orchestration',
          'V2X & Smart-Infrastructure IoT',
          'Distributed Task Allocation Algorithms',
          'Edge-Cloud Hybrid AI Decision Making',
          'System Verification, Testing & Reliability',
          'Deploying Production Autonomous Systems',
        ],
        labs: [
          'Multi-Agent Fleet Dispatch Lab',
          'Smart-Traffic IoT Coordination Lab',
          'End-to-End Autonomous System Audit',
        ],
        miniProject: 'Autonomous Smart City',
      },
    ],
  },
];
