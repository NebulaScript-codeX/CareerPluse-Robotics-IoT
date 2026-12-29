import Course from '../models/Course.js';
import Module from '../models/Module.js';
import Lesson from '../models/Lesson.js';
import Lab from '../models/Lab.js';
import MiniProject from '../models/MiniProject.js';
import Capstone from '../models/Capstone.js';

const PHASES = [
  {
    id: 1,
    code: 'PHASE 01',
    title: 'Robotics & Electronics Foundation',
    shortTitle: 'Foundation',
    subtitle: 'Days 1–30 · Electronics, embedded systems, sensors, actuators, mechanical design & robot programming',
    moduleRange: 'Modules 01–06',
    accentHex: '#0284c7',
    icon: 'arm',
  },
  {
    id: 2,
    code: 'PHASE 02',
    title: 'Internet of Things Engineering',
    shortTitle: 'Connected Systems',
    subtitle: 'Days 31–60 · IoT networks, protocols, telemetry, smart home, industrial IoT & security',
    moduleRange: 'Modules 07–12',
    accentHex: '#0d9488',
    icon: 'signal',
  },
  {
    id: 3,
    code: 'PHASE 03',
    title: 'Advanced Robotics & Future Technologies',
    shortTitle: 'Advanced Robotics',
    subtitle: 'Days 61–90 · Autonomous navigation, ROS 2, vision AI, industrial robots, digital twins & smart systems',
    moduleRange: 'Modules 13–18',
    accentHex: '#7c3aed',
    icon: 'chip',
  },
];

const MODULES_DATA = [
  {
    moduleId: 1,
    code: '01',
    phaseId: 1,
    title: 'Electronics Engineering',
    summary: 'Master voltage, current, resistance, breadboard prototyping, series/parallel circuits, and circuit troubleshooting.',
    estimatedHours: 5,
    isCapstone: false,
    lessons: [
      'Voltage, current and resistance',
      'Electronic components',
      'Breadboard connections',
      'Series and parallel circuits',
      'Digital and analog signals',
      'Troubleshooting circuits',
    ],
    labs: [
      'Build an LED circuit',
      'Measure series/parallel circuits',
      'Diagnose an open connection',
    ],
    miniProject: 'Smart LED Control System',
    environment: 'Virtual Electronics Lab',
  },
  {
    moduleId: 2,
    code: '02',
    phaseId: 1,
    title: 'Microcontrollers & Embedded Systems',
    summary: 'Program Arduino and ESP32 microcontrollers using GPIO, PWM, ADC, and embedded C++.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Arduino architecture',
      'ESP32 microcontroller',
      'GPIO programming',
      'Digital input and output',
      'PWM and ADC',
      'Embedded C++ programming',
    ],
    labs: [
      'Map virtual GPIO pins',
      'Control PWM brightness',
      'Read an analog sensor',
    ],
    miniProject: 'Programmable Virtual Microcontroller',
    environment: 'Microcontroller Programming Lab',
  },
  {
    moduleId: 3,
    code: '03',
    phaseId: 1,
    title: 'Sensors & Smart Detection',
    summary: 'Interface ultrasonic, infrared, temperature, humidity, motion, and light sensors with calibration.',
    estimatedHours: 5,
    isCapstone: false,
    lessons: [
      'Ultrasonic sensors',
      'Infrared sensors',
      'Temperature and humidity sensors',
      'Motion detection',
      'Light and proximity sensing',
      'Sensor calibration',
    ],
    labs: [
      'Measure obstacle distance',
      'Calibrate environment sensors',
      'Trigger motion or light alerts',
    ],
    miniProject: 'Smart Environmental Monitoring System',
    environment: 'Virtual Electronics Lab',
  },
  {
    moduleId: 4,
    code: '04',
    phaseId: 1,
    title: 'Motors & Actuators',
    summary: 'Drive DC, servo, and stepper motors using H-bridge motor drivers and closed-loop feedback.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'DC motors',
      'Servo motors',
      'Stepper motors',
      'Motor drivers',
      'Speed and direction control',
      'Feedback control systems',
    ],
    labs: [
      'Set DC motor speed and direction',
      'Set servo angle',
      'Drive a stepper sequence',
    ],
    miniProject: 'Automatic Robotics Motor Controller',
    environment: '3D Robot Builder Lab',
  },
  {
    moduleId: 5,
    code: '05',
    phaseId: 1,
    title: 'Robotics Mechanical Systems',
    summary: 'Design robot chassis, locomotion, gear ratios, degrees of freedom, and forward/inverse kinematics.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Robot chassis',
      'Robot locomotion',
      'Gears and torque',
      'Degrees of freedom',
      'Forward and inverse kinematics',
      'Robot assembly',
    ],
    labs: [
      'Assemble a mobile chassis',
      'Compare gear ratios',
      'Control joint movement',
    ],
    miniProject: 'Build Your Own Virtual Robot',
    environment: '3D Robot Builder Lab',
  },
  {
    moduleId: 6,
    code: '06',
    phaseId: 1,
    title: 'Robotics Programming',
    summary: 'Write Python, Embedded C++, and MicroPython control loops with sensor fusion and debugging.',
    estimatedHours: 6,
    isCapstone: true,
    capstoneLabel: 'Phase 1 Capstone',
    lessons: [
      'Python for robotics',
      'Embedded C++',
      'MicroPython',
      'Sensor programming',
      'Robot control algorithms',
      'Programming and debugging',
    ],
    labs: [
      'Read simulated sensor data',
      'Program robot movement',
      'Debug a control loop',
    ],
    miniProject: 'Programmable Virtual Mobile Robot',
    environment: 'Microcontroller Programming Lab',
  },
  {
    moduleId: 7,
    code: '07',
    phaseId: 2,
    title: 'IoT Architecture',
    summary: 'Design end-to-end IoT ecosystems, device gateways, edge/cloud pipelines, and device registration.',
    estimatedHours: 5,
    isCapstone: false,
    lessons: [
      'IoT ecosystem',
      'Device-to-device communication',
      'Edge and cloud architecture',
      'Device gateways',
      'IoT data lifecycle',
      'Device registration',
    ],
    labs: [
      'Register a virtual device',
      'Route telemetry through a gateway',
      'Simulate offline device recovery',
    ],
    miniProject: 'Design Your Own IoT Network',
    environment: 'IoT Connectivity Lab',
  },
  {
    moduleId: 8,
    code: '08',
    phaseId: 2,
    title: 'IoT Communication Protocols',
    summary: 'Implement Wi-Fi, BLE, MQTT, HTTP/WebSockets, Zigbee, and LoRaWAN messaging.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Wi-Fi',
      'Bluetooth Low Energy',
      'MQTT',
      'HTTP and WebSockets',
      'Zigbee',
      'LoRaWAN fundamentals',
    ],
    labs: [
      'Publish and subscribe to MQTT topics',
      'Send HTTP telemetry',
      'Compare simulated network reach and latency',
    ],
    miniProject: 'Live IoT Messaging System',
    environment: 'IoT Connectivity Lab',
  },
  {
    moduleId: 9,
    code: '09',
    phaseId: 2,
    title: 'Cloud IoT & Live Monitoring',
    summary: 'Build REST APIs, real-time telemetry streams, cloud databases, live dashboards, and alerts.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Device connectivity',
      'REST API integration',
      'Real-time telemetry',
      'Cloud databases',
      'Live dashboards',
      'Automated notifications',
    ],
    labs: [
      'Stream sensor telemetry',
      'Build a live sensor chart',
      'Trigger threshold notifications',
    ],
    miniProject: 'Real-Time IoT Monitoring Dashboard',
    environment: 'IoT Connectivity Lab',
  },
  {
    moduleId: 10,
    code: '10',
    phaseId: 2,
    title: 'Smart Home Automation',
    summary: 'Automate smart lighting, appliances, motion rules, access control, and energy monitoring.',
    estimatedHours: 5,
    isCapstone: false,
    lessons: [
      'Smart lighting',
      'Virtual appliance control',
      'Motion-based automation',
      'Access control',
      'Energy monitoring',
      'Automation rules',
    ],
    labs: [
      'Configure occupancy lighting',
      'Create appliance automation rules',
      'Track virtual power consumption',
    ],
    miniProject: 'Interactive 3D Smart Home',
    environment: 'Smart Home Lab',
  },
  {
    moduleId: 11,
    code: '11',
    phaseId: 2,
    title: 'Industrial IoT (IIoT)',
    summary: 'Monitor industrial machines with PLC logic, SCADA simulation, and predictive maintenance.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Industrial sensor networks',
      'Machine monitoring',
      'PLC fundamentals',
      'SCADA simulation',
      'Predictive maintenance',
      'Industrial automation',
    ],
    labs: [
      'Monitor virtual machine telemetry',
      'Simulate PLC logic',
      'Detect a maintenance threshold',
    ],
    miniProject: 'Virtual Smart Manufacturing Plant',
    environment: 'Industrial Digital Twin Lab',
  },
  {
    moduleId: 12,
    code: '12',
    phaseId: 2,
    title: 'IoT Cybersecurity',
    summary: 'Secure IoT devices with authentication, encrypted transport, firmware integrity, and OTA updates.',
    estimatedHours: 6,
    isCapstone: true,
    capstoneLabel: 'Phase 2 Capstone',
    lessons: [
      'Device authentication',
      'Secure communication',
      'Firmware security',
      'Access control',
      'Secure OTA update simulation',
      'IoT threat detection and defense',
    ],
    labs: [
      'Reject an unauthorized virtual device',
      'Validate simulated update integrity',
      'Respond to synthetic security alerts',
    ],
    miniProject: 'Secure a Virtual IoT Network',
    environment: 'IoT Connectivity Lab',
  },
  {
    moduleId: 13,
    code: '13',
    phaseId: 3,
    title: 'Autonomous Robotics',
    summary: 'Implement line-following, obstacle avoidance, path planning, and PID control for autonomous navigation.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Line-following robots',
      'Obstacle avoidance',
      'Path planning',
      'Robot navigation',
      'PID control',
      'Autonomous movement',
    ],
    labs: [
      'Tune a line-following controller',
      'Stop for an obstacle',
      'Navigate to a target',
    ],
    miniProject: 'Autonomous Warehouse Delivery Robot',
    environment: 'Autonomous Navigation Lab',
  },
  {
    moduleId: 14,
    code: '14',
    phaseId: 3,
    title: 'ROS 2 & Robotics Simulation',
    summary: 'Work with ROS 2 nodes, topics, services, URDF robot models, and Gazebo simulation.',
    estimatedHours: 7,
    isCapstone: false,
    lessons: [
      'ROS 2 architecture',
      'Nodes, topics and services',
      'Robot communication',
      'URDF robot modelling',
      'Gazebo simulation',
      'Robot visualization and debugging',
    ],
    labs: [
      'Connect ROS 2 nodes in a sandbox',
      'Load a robot model',
      'Inspect simulated motion and sensor topics',
    ],
    miniProject: 'ROS 2 Virtual Robot',
    environment: 'Autonomous Navigation Lab',
  },
  {
    moduleId: 15,
    code: '15',
    phaseId: 3,
    title: 'AI-Powered Robotics',
    summary: 'Apply computer vision, object detection, OpenCV, and Edge AI / TinyML to intelligent robots.',
    estimatedHours: 7,
    isCapstone: false,
    lessons: [
      'Computer vision',
      'Object detection',
      'Image processing with OpenCV',
      'Edge AI and TinyML',
      'AI-based decision-making',
      'Intelligent robotic controls',
    ],
    labs: [
      'Classify synthetic images',
      'Detect a target object',
      'Trigger a sorting action',
    ],
    miniProject: 'AI Object-Sorting Robot',
    environment: 'Autonomous Navigation Lab',
  },
  {
    moduleId: 16,
    code: '16',
    phaseId: 3,
    title: 'Industrial Robotics',
    summary: 'Program robotic arms for pick-and-place, conveyor automation, workspace validation, and collision safety.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Robotic arm programming',
      'Joint and motion control',
      'Pick-and-place operations',
      'Conveyor automation',
      'Robot workspaces',
      'Collision detection and safety',
    ],
    labs: [
      'Move a robotic arm to targets',
      'Complete pick-and-place',
      'Validate safe simulated workspace',
    ],
    miniProject: 'Automated Robotic Assembly Line',
    environment: 'Robotic Arm Control Lab',
  },
  {
    moduleId: 17,
    code: '17',
    phaseId: 3,
    title: 'Digital Twin Engineering',
    summary: 'Bind live telemetry to 3D virtual assets, simulate machine faults, and optimize factory operations.',
    estimatedHours: 6,
    isCapstone: false,
    lessons: [
      'Digital twin architecture',
      '3D virtual assets',
      'Telemetry synchronization',
      'Machine condition monitoring',
      'Fault simulation',
      'Virtual system optimization',
    ],
    labs: [
      'Bind telemetry to a 3D asset',
      'Simulate a machine fault',
      'Compare system operating states',
    ],
    miniProject: 'Interactive Digital Twin Factory',
    environment: 'Industrial Digital Twin Lab',
  },
  {
    moduleId: 18,
    code: '18',
    phaseId: 3,
    title: 'Advanced Autonomous Systems',
    summary: 'Coordinate multi-robot swarms, smart city automation, precision agriculture, and autonomous drones.',
    estimatedHours: 7,
    isCapstone: true,
    capstoneLabel: 'Final Capstone',
    lessons: [
      'Multi-robot coordination',
      'Swarm robotics fundamentals',
      'Smart city automation',
      'Precision agriculture',
      'Drone simulation',
      'Integrated autonomous systems',
    ],
    labs: [
      'Coordinate two simulated robots',
      'Automate agricultural sensing',
      'Route a virtual drone safely',
    ],
    miniProject: 'Autonomous Smart City',
    environment: 'Autonomous Navigation Lab',
  },
];

const CAPSTONES_DATA = [
  {
    capstoneNumber: 1,
    phaseId: 1,
    title: 'Autonomous Warehouse Robot',
    objective: 'Design a virtual robot, configure its sensors and program navigation for delivery between warehouse locations.',
    deliverables: [
      'Robot model',
      'Sensor and motor configuration',
      'Path-planning logic',
      'Mission telemetry and GitHub repository',
    ],
    passCondition: 'Reach the assigned target, avoid collisions and complete the delivery mission in tested scenarios.',
  },
  {
    capstoneNumber: 2,
    phaseId: 2,
    title: 'Intelligent IoT Agriculture System',
    objective: 'Create a connected virtual agricultural environment with soil moisture, temperature and humidity monitoring, irrigation and alerts.',
    deliverables: [
      'Virtual sensor network',
      'Rule-based irrigation',
      'Live dashboard',
      'Telemetry and notification test evidence',
    ],
    passCondition: 'Respond correctly to simulated dry/wet conditions and show traceable sensor-to-actuator behavior.',
  },
  {
    capstoneNumber: 3,
    phaseId: 3,
    title: 'Autonomous Smart Factory',
    objective: 'Integrate robotic automation, IoT, AI-assisted inspection, cloud monitoring and a digital twin in a virtual production line.',
    deliverables: [
      'Robotic assembly workflow',
      'Telemetry and dashboard',
      'Automated quality or fault scenario',
      'System diagram and report',
    ],
    passCondition: 'Run a repeatable production scenario, detect a simulated fault and demonstrate validated corrective actions.',
  },
];

export async function seedCurriculum() {
  await Course.updateOne(
    { code: 'ROBOTICS_IOT_90D' },
    {
      $set: {
        code: 'ROBOTICS_IOT_90D',
        title: 'Robotics & IoT Master Engineering Program',
        subtitle: '90-Day Gamified Virtual Engineering Track — Sense · Process · Actuate · Connect',
        totalDays: 90,
        totalModules: 18,
        totalLessons: 108,
        totalLabs: 54,
        totalMiniProjects: 18,
        totalCapstones: 3,
        phases: PHASES,
      },
    },
    { upsert: true }
  );

  for (const mod of MODULES_DATA) {
    await Module.updateOne(
      { moduleId: mod.moduleId },
      {
        $set: {
          moduleId: mod.moduleId,
          code: mod.code,
          phaseId: mod.phaseId,
          title: mod.title,
          summary: mod.summary,
          estimatedHours: mod.estimatedHours,
          lessonsTotal: 6,
          labsTotal: 3,
          miniProjectTitle: mod.miniProject,
          isCapstone: mod.isCapstone,
          capstoneLabel: mod.capstoneLabel || '',
          topics: mod.lessons.slice(0, 3),
        },
      },
      { upsert: true }
    );

    for (let i = 0; i < mod.lessons.length; i += 1) {
      const lessonNumber = i + 1;
      const lessonTitle = mod.lessons[i];
      await Lesson.updateOne(
        { moduleId: mod.moduleId, lessonNumber },
        {
          $set: {
            moduleId: mod.moduleId,
            lessonNumber,
            title: lessonTitle,
            objective: `Understand and apply ${lessonTitle.toLowerCase()} within ${mod.title}.`,
            content: `In this interactive lesson on ${lessonTitle}, you explore how ${lessonTitle.toLowerCase()} operates in real-world ${mod.title.toLowerCase()} systems. Follow the Sense → Process → Actuate → Connect workflow to configure parameters, observe live state changes, and validate system behavior.`,
            interactionPrompt: `Configure the ${lessonTitle.toLowerCase()} parameters in the ${mod.environment} and verify the expected output state.`,
            keyTakeaways: [
              `Core principles of ${lessonTitle}`,
              `Practical integration in ${mod.title}`,
              `Validation & debugging in ${mod.environment}`,
            ],
          },
        },
        { upsert: true }
      );
    }

    for (let i = 0; i < mod.labs.length; i += 1) {
      const labNumber = i + 1;
      const labTitle = mod.labs[i];
      await Lab.updateOne(
        { moduleId: mod.moduleId, labNumber },
        {
          $set: {
            moduleId: mod.moduleId,
            labNumber,
            title: labTitle,
            environment: mod.environment,
            objective: `Complete the practical lab: ${labTitle} using ${mod.environment}.`,
            validationRules: [
              'Configure valid input parameters',
              'Run simulation and verify output',
              'Pass boundary and safety checks',
            ],
          },
        },
        { upsert: true }
      );
    }

    await MiniProject.updateOne(
      { moduleId: mod.moduleId },
      {
        $set: {
          moduleId: mod.moduleId,
          title: mod.miniProject,
          objective: `Build and validate the ${mod.miniProject} applying all concepts from ${mod.title}.`,
          deliverables: [
            'Working virtual configuration / code',
            'Validated simulation run',
            'Brief engineering summary',
          ],
          passCondition: `Demonstrate working ${mod.miniProject} behavior with zero configuration errors.`,
        },
      },
      { upsert: true }
    );
  }

  for (const cap of CAPSTONES_DATA) {
    await Capstone.updateOne(
      { capstoneNumber: cap.capstoneNumber },
      { $set: cap },
      { upsert: true }
    );
  }

  console.log('Curriculum seeded idempotently: 18 modules, 108 lessons, 54 labs, 18 mini projects, 3 capstones.');
}
