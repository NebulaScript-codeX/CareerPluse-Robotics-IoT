import type { ComponentTypeId } from './platform';

export interface FlipCardItem {
  id: string;
  tag: string;
  title: string;
  prompt: string;
  explanation: string;
  formula?: string;
  analogy?: string;
  svgKind:
    | 'voltage'
    | 'current'
    | 'resistance'
    | 'series'
    | 'parallel'
    | 'digital_high_low'
    | 'pwm_duty'
    | 'analog_wave'
    | 'pinmode'
    | 'digitalwrite'
    | 'pullup'
    | 'pulldown';
}

export interface DragDropSlot {
  id: string;
  label: string;
  hint: string;
  acceptedItemId: string;
  explanation: string;
}

export interface DragDropItem {
  id: string;
  label: string;
  sublabel: string;
  componentId?: ComponentTypeId;
  colorSwatch?: string;
}

export interface ScratchRevealSpec {
  label: string;
  value: string;
  note: string;
}

export interface ApplicationEntry {
  title: string;
  detail: string;
}

export interface MistakeEntry {
  title: string;
  fix: string;
}

export type InteractiveLabKind =
  | 'ultrasonic_3d'
  | 'ir_sensor_3d'
  | 'env_sensors_3d'
  | 'pir_motion_3d'
  | 'light_proximity_3d'
  | 'sensor_calibration'
  | 'dc_motor_3d'
  | 'servo_sg90_3d'
  | 'stepper_motor_3d'
  | 'motor_driver_3d'
  | 'motor_control_station'
  | 'feedback_pid'
  | 'robot_chassis_3d'
  | 'locomotion_drive_3d'
  | 'gears_torque_3d'
  | 'dof_arm_3d'
  | 'kinematics_lab_3d'
  | 'robot_assembly_3d'
  | 'python_robotics_ws'
  | 'embedded_cpp_ws'
  | 'micropython_esp32_ws'
  | 'sensor_programming_ws'
  | 'control_algorithms_3d'
  | 'debugging_workstation'
  | 'iot_ecosystem_3d'
  | 'd2d_comm_lab'
  | 'edge_cloud_lab'
  | 'gateway_routing_lab'
  | 'data_lifecycle_lab'
  | 'device_registry_lab'
  | 'wifi_network_lab'
  | 'ble_gatt_lab'
  | 'mqtt_broker_lab'
  | 'http_websocket_lab'
  | 'zigbee_mesh_lab'
  | 'lorawan_lab'
  // Module 09: Cloud IoT & Live Monitoring
  | 'm9_device_connectivity'
  | 'm9_rest_api_playground'
  | 'm9_realtime_telemetry'
  | 'm9_cloud_database'
  | 'm9_live_dashboards'
  | 'm9_auto_notifications'
  // Module 10: Smart Home Automation
  | 'm10_smart_lighting'
  | 'm10_appliance_control'
  | 'm10_motion_automation'
  | 'm10_access_control'
  | 'm10_energy_monitoring'
  | 'm10_automation_rules'
  // Module 11: Industrial IoT (IIoT)
  | 'm11_industrial_sensors'
  | 'm11_machine_monitoring'
  | 'm11_plc_fundamentals'
  | 'm11_scada_simulation'
  | 'm11_predictive_maint'
  | 'm11_industrial_auto'
  // Module 12: IoT Cybersecurity
  | 'm12_device_auth'
  | 'm12_secure_comm'
  | 'm12_firmware_security'
  | 'm12_access_control'
  | 'm12_ota_security'
  | 'm12_threat_defense'
  // Module 13: Autonomous Robotics
  | 'm13_line_following'
  | 'm13_obstacle_avoid'
  | 'm13_path_planning'
  | 'm13_robot_navigation'
  | 'm13_pid_control'
  | 'm13_autonomous_move'
  // Module 14: ROS 2 & Robotics Simulation
  | 'm14_ros2_arch'
  | 'm14_pub_sub'
  | 'm14_robot_comm'
  | 'm14_urdf_builder'
  | 'm14_gazebo_sim'
  | 'm14_tf_debug'
  // Module 15: AI-Powered Robotics
  | 'm15_computer_vision'
  | 'm15_object_detect'
  | 'm15_opencv_proc'
  | 'm15_edge_ai'
  | 'm15_ai_decision'
  | 'm15_intelligent_ctrl'
  // Module 16: Industrial Robotics
  | 'm16_arm_program'
  | 'm16_joint_motion'
  | 'm16_pick_place'
  | 'm16_conveyor_auto'
  | 'm16_workspace_reach'
  | 'm16_collision_safety'
  // Module 17: Digital Twin Engineering
  | 'm17_dt_arch'
  | 'm17_virtual_asset'
  | 'm17_telemetry_sync'
  | 'm17_condition_mon'
  | 'm17_fault_sim'
  | 'm17_virtual_opt'
  // Module 18: Advanced Autonomous Systems
  | 'm18_multi_robot'
  | 'm18_swarm_sim'
  | 'm18_smart_city'
  | 'm18_precision_agri'
  | 'm18_drone_sim'
  | 'm18_integrated_auto';

export type LessonActivity =
  | {
      id: string;
      type: 'intro';
      title: string;
      subtitle: string;
      visualKind: 'electron_loop' | 'signals_intro' | 'mcu_architecture' | 'gpio_register';
      coreTakeaway: string;
      keyMetrics: { label: string; value: string; note: string }[];
      bullets: string[];
    }
  | {
      id: string;
      type: 'explore_3d';
      title: string;
      prompt: string;
      components: ComponentTypeId[];
      callouts: { pin: string; role: string; note: string }[];
    }
  | {
      id: string;
      type: 'flip_cards';
      title: string;
      prompt: string;
      cards: FlipCardItem[];
    }
  | {
      id: string;
      type: 'scratch_reveal';
      title: string;
      prompt: string;
      subject: 'resistor' | 'breadboard' | 'led' | 'arduino' | 'esp32';
      coverLabel: string;
      revealTitle: string;
      revealSummary: string;
      revealSpecs: ScratchRevealSpec[];
    }
  | {
      id: string;
      type: 'drag_drop';
      title: string;
      prompt: string;
      mode: 'circuit_slots' | 'breadboard_place';
      items: DragDropItem[];
      slots: DragDropSlot[];
      successSummary: string;
    }
  | {
      id: string;
      type: 'experiment';
      title: string;
      prompt: string;
      kind:
        | 'ohms_law'
        | 'led_polarity'
        | 'gpio_output'
        | 'button_pullup'
        | 'pwm_adc'
        | 'troubleshoot_fault'
        | 'code_sandbox';
    }
  | {
      id: string;
      type: 'diagram';
      title: string;
      prompt: string;
      kind:
        | 'breadboard_interactive'
        | 'arduino_pinout'
        | 'esp32_pinout'
        | 'signal_waveform'
        | 'wireless_iot';
    }
  | {
      id: string;
      type: 'comparison';
      title: string;
      prompt: string;
      kind: 'series_parallel' | 'components_compare' | 'digital_analog_pins' | 'uno_vs_esp32';
    }
  | {
      id: string;
      type: 'interactive_lab';
      title: string;
      prompt: string;
      labKind: InteractiveLabKind;
    }
  | {
      id: string;
      type: 'applications';
      title: string;
      prompt: string;
      applications: ApplicationEntry[];
      mistakes: MistakeEntry[];
      capstoneNote?: string;
    }
  /* ── Modules 09–13 Engineering Studio Activity Types ── */
  | {
      id: string;
      type: 'explore_3d_studio';
      title: string;
      prompt: string;
      modelId: Studio3DModelId;
      modelTitle: string;
      allowExplode?: boolean;
      allowLayerToggle?: boolean;
      liveControls?: 'smart_room' | 'industrial_cell' | 'secure_gateway' | 'amr_drive' | 'none';
      focusPartId?: string;
      missionHint: string;
    }
  | {
      id: string;
      type: 'studio_scratch';
      title: string;
      prompt: string;
      schematic: StudioScratchKind;
      coverLabel: string;
      revealTitle: string;
      revealSummary: string;
      revealSpecs: ScratchRevealSpec[];
    }
  | {
      id: string;
      type: 'studio_flip_cards';
      title: string;
      prompt: string;
      cards: StudioFlipCardItem[];
    }
  | {
      id: string;
      type: 'studio_drag_drop';
      title: string;
      prompt: string;
      layout: 'sequence' | 'zones' | 'matrix';
      items: StudioDragItem[];
      zones: StudioDropZone[];
      successSummary: string;
    }
  | {
      id: string;
      type: 'studio_connect';
      title: string;
      prompt: string;
      nodes: StudioConnectNode[];
      requiredLinks: { from: string; to: string; label: string }[];
      packetLabel: string;
      successSummary: string;
    }
  | {
      id: string;
      type: 'studio_before_after';
      title: string;
      prompt: string;
      beforeLabel: string;
      afterLabel: string;
      toggleNote: string;
      beforeTitle: string;
      afterTitle: string;
      beforeSummary: string;
      afterSummary: string;
      metrics: { label: string; before: string; after: string; deltaNote: string; better: 'after' | 'neutral' }[];
      visualKind: StudioBeforeAfterVisual;
    }
  | {
      id: string;
      type: 'studio_timeline';
      title: string;
      prompt: string;
      steps: StudioTimelineStep[];
    };

export type Studio3DModelId =
  | 'iot_sensor_node'
  | 'cloud_db_rack'
  | 'smart_room'
  | 'rfid_lock_assembly'
  | 'industrial_cell'
  | 'secure_gateway'
  | 'autonomous_amr'
  | 'line_track_arena'
  | 'ros2_robot_stack'
  | 'urdf_arm_6dof'
  | 'edge_ai_camera'
  | 'ai_sorting_cell'
  | 'industrial_arm_6dof'
  | 'digital_twin_machine'
  | 'quadcopter_drone'
  | 'smart_city_block'
  | 'agri_sensor_zone';

export type StudioScratchKind =
  | 'iot_layers'
  | 'db_btree_schema'
  | 'smart_bulb_driver'
  | 'pir_fresnel_optics'
  | 'plc_io_isolation'
  | 'bearing_cross_section'
  | 'secure_boot_chain'
  | 'firmware_ab_flash'
  | 'packet_tls_layers'
  | 'ir_sensor_array'
  | 'lidar_optics'
  | 'encoder_quadrature';

export interface StudioFlipCardItem {
  id: string;
  tag: string;
  title: string;
  frontSummary: string;
  principle: string;
  specs: string;
  realWorld: string;
  prosCons: string;
  glyph:
    | 'mqtt'
    | 'http'
    | 'websocket'
    | 'wifi'
    | 'gateway'
    | 'timeseries'
    | 'bulb'
    | 'relay'
    | 'pir'
    | 'rfid'
    | 'plc'
    | 'scada'
    | 'vibration'
    | 'mtls'
    | 'cert'
    | 'hsm'
    | 'ota'
    | 'lidar'
    | 'ultrasonic'
    | 'encoder'
    | 'pid'
    | 'astar';
}

export interface StudioDragItem {
  id: string;
  label: string;
  sublabel: string;
  badge?: string;
}

export interface StudioDropZone {
  id: string;
  label: string;
  hint: string;
  acceptedItemIds: string[];
  correctNote: string;
  wrongNote: string;
}

export interface StudioConnectNode {
  id: string;
  label: string;
  role: string;
  column: 0 | 1 | 2 | 3;
  row: number;
}

export type StudioBeforeAfterVisual =
  | 'buffer_vs_drop'
  | 'plaintext_vs_tls'
  | 'no_hysteresis_vs_hysteresis'
  | 'standby_vs_active'
  | 'no_estop_vs_nc_estop'
  | 'unsigned_vs_signed'
  | 'openloop_vs_pid'
  | 'shared_key_vs_x509'
  | 'naive_vs_astar'
  | 'reactive_vs_predictive';

export interface StudioTimelineStep {
  id: string;
  title: string;
  phase: string;
  summary: string;
  technicalDetail: string;
  metricLabel: string;
  metricValue: string;
  stateTag: 'ok' | 'info' | 'warn';
}

export interface LessonExperience {
  lessonId: string;
  tagline: string;
  activities: LessonActivity[];
}
