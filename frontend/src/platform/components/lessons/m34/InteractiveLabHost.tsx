import type { InteractiveLabKind } from '../../../types/lessonActivities';
import { DcMotorLab3D } from '../../../../modules/module-04/lessons/DcMotorLab3D';
import { EnvSensorLab3D } from '../../../../modules/module-03/lessons/EnvSensorLab3D';
import { FeedbackControlLab } from '../../../../modules/module-04/lessons/FeedbackControlLab';
import { IrSensorLab3D } from '../../../../modules/module-03/lessons/IrSensorLab3D';
import { LightProximityLab3D } from '../../../../modules/module-03/lessons/LightProximityLab3D';
import { MotorControlStation } from '../../../../modules/module-04/lessons/MotorControlStation';
import { MotorDriverLab3D } from '../../../../modules/module-04/lessons/MotorDriverLab3D';
import { PirMotionLab3D } from '../../../../modules/module-03/lessons/PirMotionLab3D';
import { SensorCalibrationLab } from '../../../../modules/module-03/lessons/SensorCalibrationLab';
import { ServoLab3D } from '../../../../modules/module-04/lessons/ServoLab3D';
import { StepperLab3D } from '../../../../modules/module-04/lessons/StepperLab3D';
import { UltrasonicLab3D } from '../../../../modules/module-03/lessons/UltrasonicLab3D';
import { DofArmLab3D } from '../../../../modules/module-05/lessons/DofArmLab3D';
import { GearsTorqueLab3D } from '../../../../modules/module-05/lessons/GearsTorqueLab3D';
import { KinematicsLab3D } from '../../../../modules/module-05/lessons/KinematicsLab3D';
import { LocomotionDriveLab3D } from '../../../../modules/module-05/lessons/LocomotionDriveLab3D';
import { RobotAssemblyLab3D } from '../../../../modules/module-05/lessons/RobotAssemblyLab3D';
import { RobotChassisLab3D } from '../../../../modules/module-05/lessons/RobotChassisLab3D';
import { ControlAlgorithmsLab3D } from '../../../../modules/module-06/lessons/ControlAlgorithmsLab3D';
import { DebuggingWorkstationLab } from '../../../../modules/module-06/lessons/DebuggingWorkstationLab';
import { EmbeddedCppLab } from '../../../../modules/module-06/lessons/EmbeddedCppLab';
import { MicroPythonLab } from '../../../../modules/module-06/lessons/MicroPythonLab';
import { PythonRoboticsLab } from '../../../../modules/module-06/lessons/PythonRoboticsLab';
import { SensorProgrammingLab } from '../../../../modules/module-06/lessons/SensorProgrammingLab';
import { D2DCommLab } from '../../../../modules/module-07/lessons/D2DCommLab';
import { DataLifecycleLab } from '../../../../modules/module-07/lessons/DataLifecycleLab';
import { DeviceRegistryLab } from '../../../../modules/module-07/lessons/DeviceRegistryLab';
import { EdgeCloudLab } from '../../../../modules/module-07/lessons/EdgeCloudLab';
import { GatewayRoutingLab } from '../../../../modules/module-07/lessons/GatewayRoutingLab';
import { IotEcosystemLab3D } from '../../../../modules/module-07/lessons/IotEcosystemLab3D';
import { BleGattLab } from '../../../../modules/module-08/lessons/BleGattLab';
import { HttpWebSocketLab } from '../../../../modules/module-08/lessons/HttpWebSocketLab';
import { LoRaWanLab } from '../../../../modules/module-08/lessons/LoRaWanLab';
import { MqttBrokerLab } from '../../../../modules/module-08/lessons/MqttBrokerLab';
import { WifiLab } from '../../../../modules/module-08/lessons/WifiLab';
import { ZigbeeMeshLab } from '../../../../modules/module-08/lessons/ZigbeeMeshLab';
import {
  M9AutoNotificationsLab,
  M9CloudDatabaseLab,
  M9DeviceConnectivityLab,
  M9LiveDashboardsLab,
  M9RealtimeTelemetryLab,
  M9RestApiLab,
} from '../../../../modules/module-09/lessons/M9LessonLabs';
import {
  M10AccessControlLab,
  M10ApplianceControlLab,
  M10AutomationRulesLab,
  M10EnergyMonitoringLab,
  M10MotionAutomationLab,
  M10SmartLightingLab,
} from '../../../../modules/module-10/lessons/M10LessonLabs';
import {
  M11IndustrialAutoLab,
  M11IndustrialSensorsLab,
  M11MachineMonitoringLab,
  M11PlcFundamentalsLab,
  M11PredictiveMaintLab,
  M11ScadaSimulationLab,
} from '../../../../modules/module-11/lessons/M11LessonLabs';
import {
  M12AccessControlLab,
  M12DeviceAuthLab,
  M12FirmwareSecurityLab,
  M12OtaSecurityLab,
  M12SecureCommLab,
  M12ThreatDefenseLab,
} from '../../../../modules/module-12/lessons/M12LessonLabs';
import {
  M13AutonomousMoveLab,
  M13LineFollowingLab,
  M13ObstacleAvoidLab,
  M13PathPlanningLab,
  M13PidControlLab,
  M13RobotNavigationLab,
} from '../../../../modules/module-13/lessons/M13LessonLabs';
import {
  M14GazeboSimLab,
  M14PubSubLab,
  M14RobotCommLab,
  M14Ros2ArchLab,
  M14TfDebugLab,
  M14UrdfBuilderLab,
} from '../../../../modules/module-14/lessons/M14LessonLabs';
import {
  M15AiDecisionLab,
  M15ComputerVisionLab,
  M15EdgeAiLab,
  M15IntelligentCtrlLab,
  M15ObjectDetectLab,
  M15OpenCvProcLab,
} from '../../../../modules/module-15/lessons/M15LessonLabs';
import {
  M16ArmProgramLab,
  M16CollisionSafetyLab,
  M16ConveyorAutoLab,
  M16JointMotionLab,
  M16PickPlaceLab,
  M16WorkspaceReachLab,
} from '../../../../modules/module-16/lessons/M16LessonLabs';
import {
  M17ConditionMonLab,
  M17DtArchLab,
  M17FaultSimLab,
  M17TelemetrySyncLab,
  M17VirtualAssetLab,
  M17VirtualOptLab,
} from '../../../../modules/module-17/lessons/M17LessonLabs';
import {
  M18DroneSimLab,
  M18IntegratedAutoLab,
  M18MultiRobotLab,
  M18PrecisionAgriLab,
  M18SmartCityLab,
  M18SwarmSimLab,
} from '../../../../modules/module-18/lessons/M18LessonLabs';

interface InteractiveLabHostProps {
  labKind: InteractiveLabKind;
  onInteracted: () => void;
}

export function InteractiveLabHost({ labKind, onInteracted }: InteractiveLabHostProps) {
  switch (labKind) {
    // Module 03 & 04
    case 'ultrasonic_3d':
      return <UltrasonicLab3D onInteracted={onInteracted} />;
    case 'ir_sensor_3d':
      return <IrSensorLab3D onInteracted={onInteracted} />;
    case 'env_sensors_3d':
      return <EnvSensorLab3D onInteracted={onInteracted} />;
    case 'pir_motion_3d':
      return <PirMotionLab3D onInteracted={onInteracted} />;
    case 'light_proximity_3d':
      return <LightProximityLab3D onInteracted={onInteracted} />;
    case 'sensor_calibration':
      return <SensorCalibrationLab onInteracted={onInteracted} />;
    case 'dc_motor_3d':
      return <DcMotorLab3D onInteracted={onInteracted} />;
    case 'servo_sg90_3d':
      return <ServoLab3D onInteracted={onInteracted} />;
    case 'stepper_motor_3d':
      return <StepperLab3D onInteracted={onInteracted} />;
    case 'motor_driver_3d':
      return <MotorDriverLab3D onInteracted={onInteracted} />;
    case 'motor_control_station':
      return <MotorControlStation onInteracted={onInteracted} />;
    case 'feedback_pid':
      return <FeedbackControlLab onInteracted={onInteracted} />;
    // Module 05: Robotics Mechanical Systems
    case 'robot_chassis_3d':
      return <RobotChassisLab3D onInteracted={onInteracted} />;
    case 'locomotion_drive_3d':
      return <LocomotionDriveLab3D onInteracted={onInteracted} />;
    case 'gears_torque_3d':
      return <GearsTorqueLab3D onInteracted={onInteracted} />;
    case 'dof_arm_3d':
      return <DofArmLab3D onInteracted={onInteracted} />;
    case 'kinematics_lab_3d':
      return <KinematicsLab3D onInteracted={onInteracted} />;
    case 'robot_assembly_3d':
      return <RobotAssemblyLab3D onInteracted={onInteracted} />;
    // Module 06: Robotics Programming
    case 'python_robotics_ws':
      return <PythonRoboticsLab onInteracted={onInteracted} />;
    case 'embedded_cpp_ws':
      return <EmbeddedCppLab onInteracted={onInteracted} />;
    case 'micropython_esp32_ws':
      return <MicroPythonLab onInteracted={onInteracted} />;
    case 'sensor_programming_ws':
      return <SensorProgrammingLab onInteracted={onInteracted} />;
    case 'control_algorithms_3d':
      return <ControlAlgorithmsLab3D onInteracted={onInteracted} />;
    case 'debugging_workstation':
      return <DebuggingWorkstationLab onInteracted={onInteracted} />;
    // Module 07: IoT Architecture
    case 'iot_ecosystem_3d':
      return <IotEcosystemLab3D onInteracted={onInteracted} />;
    case 'd2d_comm_lab':
      return <D2DCommLab onInteracted={onInteracted} />;
    case 'edge_cloud_lab':
      return <EdgeCloudLab onInteracted={onInteracted} />;
    case 'gateway_routing_lab':
      return <GatewayRoutingLab onInteracted={onInteracted} />;
    case 'data_lifecycle_lab':
      return <DataLifecycleLab onInteracted={onInteracted} />;
    case 'device_registry_lab':
      return <DeviceRegistryLab onInteracted={onInteracted} />;
    // Module 08: IoT Communication Protocols
    case 'wifi_network_lab':
      return <WifiLab onInteracted={onInteracted} />;
    case 'ble_gatt_lab':
      return <BleGattLab onInteracted={onInteracted} />;
    case 'mqtt_broker_lab':
      return <MqttBrokerLab onInteracted={onInteracted} />;
    case 'http_websocket_lab':
      return <HttpWebSocketLab onInteracted={onInteracted} />;
    case 'zigbee_mesh_lab':
      return <ZigbeeMeshLab onInteracted={onInteracted} />;
    case 'lorawan_lab':
      return <LoRaWanLab onInteracted={onInteracted} />;
    // Module 09: Cloud IoT & Live Monitoring
    case 'm9_device_connectivity':
      return <M9DeviceConnectivityLab onInteracted={onInteracted} />;
    case 'm9_rest_api_playground':
      return <M9RestApiLab onInteracted={onInteracted} />;
    case 'm9_realtime_telemetry':
      return <M9RealtimeTelemetryLab onInteracted={onInteracted} />;
    case 'm9_cloud_database':
      return <M9CloudDatabaseLab onInteracted={onInteracted} />;
    case 'm9_live_dashboards':
      return <M9LiveDashboardsLab onInteracted={onInteracted} />;
    case 'm9_auto_notifications':
      return <M9AutoNotificationsLab onInteracted={onInteracted} />;
    // Module 10: Smart Home Automation
    case 'm10_smart_lighting':
      return <M10SmartLightingLab onInteracted={onInteracted} />;
    case 'm10_appliance_control':
      return <M10ApplianceControlLab onInteracted={onInteracted} />;
    case 'm10_motion_automation':
      return <M10MotionAutomationLab onInteracted={onInteracted} />;
    case 'm10_access_control':
      return <M10AccessControlLab onInteracted={onInteracted} />;
    case 'm10_energy_monitoring':
      return <M10EnergyMonitoringLab onInteracted={onInteracted} />;
    case 'm10_automation_rules':
      return <M10AutomationRulesLab onInteracted={onInteracted} />;
    // Module 11: Industrial IoT (IIoT)
    case 'm11_industrial_sensors':
      return <M11IndustrialSensorsLab onInteracted={onInteracted} />;
    case 'm11_machine_monitoring':
      return <M11MachineMonitoringLab onInteracted={onInteracted} />;
    case 'm11_plc_fundamentals':
      return <M11PlcFundamentalsLab onInteracted={onInteracted} />;
    case 'm11_scada_simulation':
      return <M11ScadaSimulationLab onInteracted={onInteracted} />;
    case 'm11_predictive_maint':
      return <M11PredictiveMaintLab onInteracted={onInteracted} />;
    case 'm11_industrial_auto':
      return <M11IndustrialAutoLab onInteracted={onInteracted} />;
    // Module 12: IoT Cybersecurity
    case 'm12_device_auth':
      return <M12DeviceAuthLab onInteracted={onInteracted} />;
    case 'm12_secure_comm':
      return <M12SecureCommLab onInteracted={onInteracted} />;
    case 'm12_firmware_security':
      return <M12FirmwareSecurityLab onInteracted={onInteracted} />;
    case 'm12_access_control':
      return <M12AccessControlLab onInteracted={onInteracted} />;
    case 'm12_ota_security':
      return <M12OtaSecurityLab onInteracted={onInteracted} />;
    case 'm12_threat_defense':
      return <M12ThreatDefenseLab onInteracted={onInteracted} />;
    // Module 13: Autonomous Robotics
    case 'm13_line_following':
      return <M13LineFollowingLab onInteracted={onInteracted} />;
    case 'm13_obstacle_avoid':
      return <M13ObstacleAvoidLab onInteracted={onInteracted} />;
    case 'm13_path_planning':
      return <M13PathPlanningLab onInteracted={onInteracted} />;
    case 'm13_robot_navigation':
      return <M13RobotNavigationLab onInteracted={onInteracted} />;
    case 'm13_pid_control':
      return <M13PidControlLab onInteracted={onInteracted} />;
    case 'm13_autonomous_move':
      return <M13AutonomousMoveLab onInteracted={onInteracted} />;
    // Module 14: ROS 2 & Robotics Simulation
    case 'm14_ros2_arch':
      return <M14Ros2ArchLab onInteracted={onInteracted} />;
    case 'm14_pub_sub':
      return <M14PubSubLab onInteracted={onInteracted} />;
    case 'm14_robot_comm':
      return <M14RobotCommLab onInteracted={onInteracted} />;
    case 'm14_urdf_builder':
      return <M14UrdfBuilderLab onInteracted={onInteracted} />;
    case 'm14_gazebo_sim':
      return <M14GazeboSimLab onInteracted={onInteracted} />;
    case 'm14_tf_debug':
      return <M14TfDebugLab onInteracted={onInteracted} />;
    // Module 15: AI-Powered Robotics
    case 'm15_computer_vision':
      return <M15ComputerVisionLab onInteracted={onInteracted} />;
    case 'm15_object_detect':
      return <M15ObjectDetectLab onInteracted={onInteracted} />;
    case 'm15_opencv_proc':
      return <M15OpenCvProcLab onInteracted={onInteracted} />;
    case 'm15_edge_ai':
      return <M15EdgeAiLab onInteracted={onInteracted} />;
    case 'm15_ai_decision':
      return <M15AiDecisionLab onInteracted={onInteracted} />;
    case 'm15_intelligent_ctrl':
      return <M15IntelligentCtrlLab onInteracted={onInteracted} />;
    // Module 16: Industrial Robotics
    case 'm16_arm_program':
      return <M16ArmProgramLab onInteracted={onInteracted} />;
    case 'm16_joint_motion':
      return <M16JointMotionLab onInteracted={onInteracted} />;
    case 'm16_pick_place':
      return <M16PickPlaceLab onInteracted={onInteracted} />;
    case 'm16_conveyor_auto':
      return <M16ConveyorAutoLab onInteracted={onInteracted} />;
    case 'm16_workspace_reach':
      return <M16WorkspaceReachLab onInteracted={onInteracted} />;
    case 'm16_collision_safety':
      return <M16CollisionSafetyLab onInteracted={onInteracted} />;
    // Module 17: Digital Twin Engineering
    case 'm17_dt_arch':
      return <M17DtArchLab onInteracted={onInteracted} />;
    case 'm17_virtual_asset':
      return <M17VirtualAssetLab onInteracted={onInteracted} />;
    case 'm17_telemetry_sync':
      return <M17TelemetrySyncLab onInteracted={onInteracted} />;
    case 'm17_condition_mon':
      return <M17ConditionMonLab onInteracted={onInteracted} />;
    case 'm17_fault_sim':
      return <M17FaultSimLab onInteracted={onInteracted} />;
    case 'm17_virtual_opt':
      return <M17VirtualOptLab onInteracted={onInteracted} />;
    // Module 18: Advanced Autonomous Systems
    case 'm18_multi_robot':
      return <M18MultiRobotLab onInteracted={onInteracted} />;
    case 'm18_swarm_sim':
      return <M18SwarmSimLab onInteracted={onInteracted} />;
    case 'm18_smart_city':
      return <M18SmartCityLab onInteracted={onInteracted} />;
    case 'm18_precision_agri':
      return <M18PrecisionAgriLab onInteracted={onInteracted} />;
    case 'm18_drone_sim':
      return <M18DroneSimLab onInteracted={onInteracted} />;
    case 'm18_integrated_auto':
      return <M18IntegratedAutoLab onInteracted={onInteracted} />;
    default:
      return null;
  }
}
