import type { AssetRegistryEntry, InventoryCategoryDef } from './assetRegistry';
import type { ComponentTypeId } from '../types/platform';

export const EXTRA_INVENTORY_CATEGORIES_M14_TO_M18: InventoryCategoryDef[] = [
  { id: 'ros2_simulation', label: 'ROS 2 & Sim', modules: ['module-14'] },
  { id: 'ai_robotics', label: 'AI & Vision', modules: ['module-15'] },
  { id: 'industrial_robotics', label: 'Industrial Arms', modules: ['module-16'] },
  { id: 'digital_twin', label: 'Digital Twin', modules: ['module-17'] },
  { id: 'advanced_autonomy', label: 'Swarm, UAV & City', modules: ['module-18'] },
];

const STD_BOARDS: ComponentTypeId[] = ['ros2_compute_unit', 'edge_ai_jetson', 'esp32_devkit', 'plc_controller'];

function entry(
  id: ComponentTypeId,
  subCategory: AssetRegistryEntry['subCategory'],
  modules: AssetRegistryEntry['modules'],
  lessons: string[],
  labs: string[],
  projects: string[],
  datasheetRef: string,
  highlights: string[],
  tags: string[],
  stockQty = 3,
  recommendedV = 12
): AssetRegistryEntry {
  return {
    id,
    subCategory,
    modules,
    lessons,
    labs,
    projects,
    operatingVoltage: { min: 3.3, max: Math.max(12, recommendedV), recommended: recommendedV },
    compatibleBoards: STD_BOARDS,
    hasExplodedView: false,
    assetRef: `cad://m14_18/${id}`,
    datasheetRef,
    datasheetHighlights: highlights,
    stockQty,
    tags,
  };
}

export const REGISTRY_M14_TO_M18: Partial<Record<ComponentTypeId, AssetRegistryEntry>> = {
  // Module 14: ROS 2 & Robotics Simulation
  ros2_compute_unit: entry('ros2_compute_unit', 'ros2_simulation', ['module-14', 'module-15', 'module-18'], ['m14-l1', 'm14-l2', 'm14-l3'], ['m14-lab-01', 'm14-lab-02', 'm14-lab-03'], ['m14-project', 'm18-project'], 'ROS 2 Humble Compute Node', ['DDS discovery', 'TF2 & Nav2 host'], ['ros2', 'dds', 'compute'], 2, 12),
  dds_broker_switch: entry('dds_broker_switch', 'ros2_simulation', ['module-14'], ['m14-l2', 'm14-l3'], ['m14-lab-01'], ['m14-project'], 'DDS Discovery GbE Switch', ['QoS routing', 'Multicast RTPS'], ['dds', 'switch', 'qos'], 2, 12),
  ros2_lidar_3d: entry('ros2_lidar_3d', 'ros2_simulation', ['module-14', 'module-18'], ['m14-l3', 'm14-l5'], ['m14-lab-01', 'm14-lab-03'], ['m14-project', 'm18-project'], '16-Beam 3D Spinning LiDAR', ['PointCloud2 stream', '50m range'], ['lidar', '3d', 'ros2'], 2, 12),
  ros2_urdf_arm: entry('ros2_urdf_arm', 'ros2_simulation', ['module-14'], ['m14-l4', 'm14-l6'], ['m14-lab-02'], ['m14-project'], 'URDF 6-DOF Articulated Arm', ['Link/joint frames', '/joint_states'], ['urdf', 'arm', 'tf2'], 2, 24),
  gazebo_sim_beacon: entry('gazebo_sim_beacon', 'ros2_simulation', ['module-14'], ['m14-l5', 'm14-l6'], ['m14-lab-02', 'm14-lab-03'], ['m14-project'], 'Gazebo /clock & TF2 Anchor', ['map->odom anchor', 'AprilTag ID0'], ['gazebo', 'tf2', 'clock'], 3, 5),
  ros2_mobile_base: entry('ros2_mobile_base', 'ros2_simulation', ['module-14'], ['m14-l1', 'm14-l5', 'm14-l6'], ['m14-lab-01', 'm14-lab-03'], ['m14-project'], 'Nav2 Differential Mobile Base', ['/cmd_vel & /odom', '1.2 m/s max'], ['nav2', 'mobile', 'ros2'], 2, 12),
  imu_9dof_sensor: entry('imu_9dof_sensor', 'ros2_simulation', ['module-14', 'module-18'], ['m14-l6'], ['m14-lab-03'], ['m14-project', 'm18-project'], '9-DOF Tactical IMU Module', ['100 Hz quaternion', 'EKF fusion'], ['imu', 'odometry', 'ekf'], 3, 3.3),

  // Module 15: AI-Powered Robotics
  edge_ai_jetson: entry('edge_ai_jetson', 'ai_robotics', ['module-15'], ['m15-l4', 'm15-l5', 'm15-l6'], ['m15-lab-01', 'm15-lab-02', 'm15-lab-03'], ['m15-project'], 'Edge AI NPU Compute (40 TOPS)', ['INT8 local inference', '8-22 ms'], ['ai', 'edge', 'npu'], 2, 12),
  stereo_depth_camera: entry('stereo_depth_camera', 'ai_robotics', ['module-15'], ['m15-l1', 'm15-l2'], ['m15-lab-01', 'm15-lab-03'], ['m15-project'], 'Stereo Depth AI Camera Bar', ['RGB-D disparity', '0.3-6m depth'], ['vision', 'depth', 'camera'], 2, 5),
  vision_ring_light: entry('vision_ring_light', 'ai_robotics', ['module-15'], ['m15-l1', 'm15-l3'], ['m15-lab-01'], ['m15-project'], 'Machine Vision LED Ring Light', ['5600K diffuse', 'PWM dimming'], ['light', 'vision', 'opencv'], 2, 12),
  ai_sorting_bin: entry('ai_sorting_bin', 'ai_robotics', ['module-15'], ['m15-l5', 'm15-l6'], ['m15-lab-02', 'm15-lab-03'], ['m15-project'], 'Smart Vision Sorting Bin', ['IR drop count', 'PASS/REJECT lamp'], ['sorting', 'bin', 'ai'], 3, 5),
  smart_camera_sensor: entry('smart_camera_sensor', 'ai_robotics', ['module-15'], ['m15-l2', 'm15-l3', 'm15-l4'], ['m15-lab-01', 'm15-lab-02'], ['m15-project'], 'Compact Smart Vision Sensor', ['Blob & barcode', '18 ms trigger'], ['camera', 'sensor', 'ai'], 3, 5),
  object_token_red: entry('object_token_red', 'ai_robotics', ['module-15', 'module-16'], ['m15-l2', 'm15-l3'], ['m15-lab-01', 'm15-lab-02'], ['m15-project', 'm16-project'], 'Class-A Red Target Cube', ['HSV peak ~0 deg', '50mm anodized'], ['token', 'red', 'target'], 4, 5),
  object_token_blue: entry('object_token_blue', 'ai_robotics', ['module-15', 'module-16'], ['m15-l2', 'm15-l3'], ['m15-lab-02', 'm15-lab-03'], ['m15-project', 'm16-project'], 'Class-B Blue Target Cube', ['HSV peak ~215 deg', '50mm anodized'], ['token', 'blue', 'target'], 4, 5),

  // Module 16: Industrial Robotics
  industrial_arm_6axis: entry('industrial_arm_6axis', 'industrial_robotics', ['module-16'], ['m16-l1', 'm16-l2', 'm16-l3', 'm16-l5'], ['m16-lab-01', 'm16-lab-02', 'm16-lab-03'], ['m16-project'], '6-Axis Industrial Robot Arm', ['10kg payload', '±0.02mm repeat'], ['industrial', 'arm', '6axis'], 2, 24),
  vacuum_gripper_tool: entry('vacuum_gripper_tool', 'industrial_robotics', ['module-16'], ['m16-l3'], ['m16-lab-01', 'm16-lab-02'], ['m16-project'], 'Pneumatic Vacuum Gripper EOAT', ['4x bellows cups', '65 N lift'], ['gripper', 'vacuum', 'eoat'], 2, 24),
  robot_controller_cab: entry('robot_controller_cab', 'industrial_robotics', ['module-16'], ['m16-l1', 'm16-l4', 'm16-l6'], ['m16-lab-01', 'm16-lab-02', 'm16-lab-03'], ['m16-project'], 'Industrial Robot Controller', ['CAT3/PLd safety', 'PROFINET/EtherCAT'], ['controller', 'cabinet', 'safety'], 2, 24),
  safety_light_curtain: entry('safety_light_curtain', 'industrial_robotics', ['module-16'], ['m16-l6'], ['m16-lab-03'], ['m16-project'], 'Optical Safety Light Curtain', ['SIL3 / PL e', 'Dual OSSD'], ['safety', 'curtain', 'optical'], 2, 24),
  estop_pedestal: entry('estop_pedestal', 'industrial_robotics', ['module-16'], ['m16-l6'], ['m16-lab-03'], ['m16-project'], 'Dual-Channel E-Stop Pedestal', ['2x NC contacts', 'Twist reset'], ['estop', 'safety', 'nc'], 2, 24),
  safety_fence_panel: entry('safety_fence_panel', 'industrial_robotics', ['module-16'], ['m16-l5', 'm16-l6'], ['m16-lab-03'], ['m16-project'], 'Interlocked Guard Fence Panel', ['ISO 10218-2', '2.0m steel mesh'], ['fence', 'guard', 'safety'], 4, 24),
  pallet_workcell_table: entry('pallet_workcell_table', 'industrial_robotics', ['module-16'], ['m16-l3', 'm16-l4', 'm16-l5'], ['m16-lab-02', 'm16-lab-03'], ['m16-project'], 'Palletizing Workcell Fixture', ['4x3 tray grid', '250 kg load'], ['pallet', 'fixture', 'cell'], 2, 24),

  // Module 17: Digital Twin Engineering
  dt_sync_gateway: entry('dt_sync_gateway', 'digital_twin', ['module-17'], ['m17-l1', 'm17-l3'], ['m17-lab-01', 'm17-lab-02', 'm17-lab-03'], ['m17-project'], 'Digital Twin Sync Gateway', ['OPC-UA / MQTT', '20-100 Hz sync'], ['twin', 'gateway', 'sync'], 2, 24),
  dt_turbine_asset: entry('dt_turbine_asset', 'digital_twin', ['module-17'], ['m17-l2', 'm17-l4', 'm17-l5'], ['m17-lab-01', 'm17-lab-02', 'm17-lab-03'], ['m17-project'], 'Instrumented Turbine Asset', ['1800 RPM', 'Vib/Temp/RPM'], ['turbine', 'asset', 'twin'], 2, 24),
  dt_cnc_spindle: entry('dt_cnc_spindle', 'digital_twin', ['module-17'], ['m17-l2', 'm17-l6'], ['m17-lab-01', 'm17-lab-03'], ['m17-project'], 'CNC Spindle Diagnostic Head', ['12k RPM max', 'Tool-wear load'], ['cnc', 'spindle', 'twin'], 2, 24),
  dt_thermal_camera: entry('dt_thermal_camera', 'digital_twin', ['module-17'], ['m17-l4', 'm17-l5'], ['m17-lab-02'], ['m17-project'], 'Radiometric Thermal IR Camera', ['-20 to 300 C', '0.05 C NETD'], ['thermal', 'ir', 'monitor'], 2, 12),
  dt_telemetry_mirror: entry('dt_telemetry_mirror', 'digital_twin', ['module-17'], ['m17-l1', 'm17-l3', 'm17-l6'], ['m17-lab-01', 'm17-lab-02', 'm17-lab-03'], ['m17-project'], 'Live State Mirror Console', ['Live vs Predicted', 'Drift alarms'], ['console', 'mirror', 'kpi'], 2, 24),
  dt_current_clamp: entry('dt_current_clamp', 'digital_twin', ['module-17'], ['m17-l4', 'm17-l6'], ['m17-lab-02', 'm17-lab-03'], ['m17-project'], '3-Phase CT Current Clamp', ['0-100 A RMS', '4-20 mA out'], ['current', 'energy', 'clamp'], 3, 24),
  dt_fault_injector: entry('dt_fault_injector', 'digital_twin', ['module-17'], ['m17-l5'], ['m17-lab-02', 'm17-lab-03'], ['m17-project'], 'Fault Scenario Injector', ['Overheat/Vib/Drift', 'Step or Ramp'], ['fault', 'inject', 'test'], 2, 24),

  // Module 18: Advanced Autonomous Systems
  quadcopter_uav: entry('quadcopter_uav', 'advanced_autonomy', ['module-18'], ['m18-l5', 'm18-l6'], ['m18-lab-02', 'm18-lab-03'], ['m18-project'], 'Autonomous Quadcopter UAV', ['450mm carbon X', 'MAVLink autopilot'], ['drone', 'uav', 'quadcopter'], 2, 12),
  swarm_leader_bot: entry('swarm_leader_bot', 'advanced_autonomy', ['module-18'], ['m18-l1', 'm18-l2'], ['m18-lab-01', 'm18-lab-03'], ['m18-project'], 'Swarm Coordinator Rover', ['UWB + Mesh', 'Formation offsets'], ['swarm', 'leader', 'multi'], 2, 12),
  swarm_follower_bot: entry('swarm_follower_bot', 'advanced_autonomy', ['module-18'], ['m18-l1', 'm18-l2'], ['m18-lab-01'], ['m18-project'], 'Swarm Follower Rover Unit', ['Neighbor repulsion', 'ToF ring'], ['swarm', 'follower', 'agent'], 4, 12),
  smart_traffic_node: entry('smart_traffic_node', 'advanced_autonomy', ['module-18'], ['m18-l3', 'm18-l6'], ['m18-lab-02', 'm18-lab-03'], ['m18-project'], 'Adaptive Smart Traffic Node', ['Dynamic R/Y/G', 'V2X telemetry'], ['traffic', 'city', 'v2x'], 2, 24),
  solar_weather_mast: entry('solar_weather_mast', 'advanced_autonomy', ['module-18'], ['m18-l3', 'm18-l4'], ['m18-lab-02', 'm18-lab-03'], ['m18-project'], 'Solar Micro-Weather Mast', ['10W Solar + LoRa', 'T/RH/Wind/UV'], ['weather', 'solar', 'agri'], 2, 5),
  agri_valve_actuator: entry('agri_valve_actuator', 'advanced_autonomy', ['module-18'], ['m18-l4', 'm18-l6'], ['m18-lab-02', 'm18-lab-03'], ['m18-project'], 'Precision Irrigation Valve', ['1 in Brass', '12V latching'], ['irrigation', 'valve', 'agri'], 3, 12),
  drone_landing_pad: entry('drone_landing_pad', 'advanced_autonomy', ['module-18'], ['m18-l5', 'm18-l6'], ['m18-lab-03'], ['m18-project'], 'RTK Drone Landing & Charge Pad', ['±5 cm RTK tag', '100W inductive'], ['pad', 'rtk', 'drone'], 2, 24),
};
