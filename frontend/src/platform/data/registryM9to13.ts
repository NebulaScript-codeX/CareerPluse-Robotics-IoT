import type { AssetRegistryEntry, InventoryCategoryDef } from './assetRegistry';
import type { ComponentTypeId } from '../types/platform';

export const EXTRA_INVENTORY_CATEGORIES_M9_TO_M13: InventoryCategoryDef[] = [
  { id: 'cloud_monitoring', label: 'Cloud & Telemetry', modules: ['module-09'] },
  { id: 'smart_home_iot', label: 'Smart Home', modules: ['module-10'] },
  { id: 'industrial_iiot', label: 'IIoT & PLC', modules: ['module-11'] },
  { id: 'iot_cybersecurity', label: 'Cybersecurity', modules: ['module-12'] },
  { id: 'autonomous_amr', label: 'Autonomy & Warehouse', modules: ['module-13'] },
];

const STD_BOARDS: ComponentTypeId[] = ['esp32_devkit', 'arduino_uno', 'nodemcu_esp8266'];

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
  recommendedV = 5
): AssetRegistryEntry {
  return {
    id,
    subCategory,
    modules,
    lessons,
    labs,
    projects,
    operatingVoltage: { min: 3.3, max: Math.max(5, recommendedV), recommended: recommendedV },
    compatibleBoards: STD_BOARDS,
    hasExplodedView: false,
    assetRef: `cad://m9_13/${id}`,
    datasheetRef,
    datasheetHighlights: highlights,
    stockQty,
    tags,
  };
}

export const REGISTRY_M9_TO_M13: Partial<Record<ComponentTypeId, AssetRegistryEntry>> = {
  // Module 09
  telemetry_streamer: entry('telemetry_streamer', 'cloud_monitoring', ['module-09'], ['m9-l1', 'm9-l3'], ['m9-lab-01', 'm9-lab-02'], ['m9-project'], 'JSON Telemetry Streamer Node', ['Configurable interval', 'Timestamped payloads'], ['telemetry', 'cloud', 'json'], 4),
  rest_api_server: entry('rest_api_server', 'cloud_monitoring', ['module-09'], ['m9-l2'], ['m9-lab-01'], ['m9-project'], 'REST API Ingestion Endpoint', ['GET/POST/PUT/DELETE', 'Status validation'], ['rest', 'api', 'http'], 2),
  timeseries_db_node: entry('timeseries_db_node', 'cloud_monitoring', ['module-09'], ['m9-l4'], ['m9-lab-02'], ['m9-project'], 'Time-Series Cloud Database', ['Collections & docs', 'Indexed timestamps'], ['database', 'timeseries'], 2),
  dashboard_display: entry('dashboard_display', 'cloud_monitoring', ['module-09'], ['m9-l5'], ['m9-lab-02'], ['m9-project'], 'Live Dashboard Wall Panel', ['Line/bar/gauge', 'Real-time binding'], ['dashboard', 'charts'], 2),
  alert_notifier: entry('alert_notifier', 'cloud_monitoring', ['module-09'], ['m9-l6'], ['m9-lab-03'], ['m9-project'], 'Threshold Alert Tower', ['WARN/CRIT/ACK', 'Animated notifications'], ['alert', 'threshold', 'notification'], 3),
  bh1750_light_sensor: entry('bh1750_light_sensor', 'cloud_monitoring', ['module-09', 'module-10'], ['m9-l1', 'm10-l1'], ['m9-lab-01', 'm10-lab-01'], ['m9-project', 'm10-project'], 'BH1750 I2C Ambient Lux Sensor', ['1-65535 lux', '3.3V digital'], ['lux', 'light', 'bh1750'], 4, 3.3),

  // Module 10
  smart_bulb: entry('smart_bulb', 'smart_home_iot', ['module-10'], ['m10-l1'], ['m10-lab-01', 'm10-lab-02'], ['m10-project'], 'Dimmable Smart LED Bulb (9W)', ['0-100% dimming', 'Group scenes'], ['bulb', 'lighting', 'smart'], 6),
  smart_ceiling_fan: entry('smart_ceiling_fan', 'smart_home_iot', ['module-10'], ['m10-l2'], ['m10-lab-02', 'm10-lab-03'], ['m10-project'], 'Smart Variable-Speed Fan (35W)', ['5 speed steps', 'Automation ready'], ['fan', 'appliance'], 3),
  smart_ac_unit: entry('smart_ac_unit', 'smart_home_iot', ['module-10'], ['m10-l2', 'm10-l5'], ['m10-lab-02', 'm10-lab-03'], ['m10-project'], 'Split Smart Inverter AC (1.2kW)', ['Eco setpoint', 'High-load metering'], ['ac', 'hvac', 'appliance'], 2),
  smart_plug: entry('smart_plug', 'smart_home_iot', ['module-10'], ['m10-l2', 'm10-l5'], ['m10-lab-02', 'm10-lab-03'], ['m10-project'], 'Metered Smart Wall Plug', ['Relay switching', 'Power draw readout'], ['plug', 'relay', 'meter'], 4),
  smart_door_lock: entry('smart_door_lock', 'smart_home_iot', ['module-10'], ['m10-l4'], [], ['m10-project'], 'RFID & PIN Smart Door Lock', ['Keypad + card auth', 'Entry audit log'], ['lock', 'access', 'rfid'], 2),
  rfid_reader_rc522: entry('rfid_reader_rc522', 'smart_home_iot', ['module-10'], ['m10-l4'], [], ['m10-project'], 'RC522 13.56MHz RFID Reader', ['SPI card UID read', '3.3V module'], ['rfid', 'rc522', 'access'], 3, 3.3),
  energy_meter_pzem: entry('energy_meter_pzem', 'smart_home_iot', ['module-10'], ['m10-l5'], ['m10-lab-03'], ['m10-project'], 'PZEM-004T AC Energy Meter', ['V / A / W / kWh', 'CT current clamp'], ['energy', 'power', 'kwh'], 2),

  // Module 11
  industrial_motor_3ph: entry('industrial_motor_3ph', 'industrial_iiot', ['module-11'], ['m11-l2'], ['m11-lab-01', 'm11-lab-03'], ['m11-project'], '3-Phase Induction Motor (2.2kW)', ['1450 RPM nominal', 'Thermal/vib telemetry'], ['motor', 'iiot', '3phase'], 2, 24),
  conveyor_belt_unit: entry('conveyor_belt_unit', 'industrial_iiot', ['module-11'], ['m11-l6'], ['m11-lab-01', 'm11-lab-02'], ['m11-project'], 'Automated Production Conveyor', ['PLC-driven belt', 'Safety interlock'], ['conveyor', 'factory'], 2, 24),
  plc_controller: entry('plc_controller', 'industrial_iiot', ['module-11'], ['m11-l3', 'm11-l6'], ['m11-lab-02'], ['m11-project'], 'DIN-Rail PLC (8DI/6DO)', ['Executable ladder', 'TON timer + coil'], ['plc', 'ladder', 'automation'], 2, 24),
  vibration_sensor: entry('vibration_sensor', 'industrial_iiot', ['module-11'], ['m11-l1', 'm11-l5'], ['m11-lab-01', 'm11-lab-03'], ['m11-project'], 'Piezo Vibration Sensor (RMS)', ['ISO 10816 bands', 'Bearing diagnostics'], ['vibration', 'predictive'], 4, 24),
  pressure_sensor_ind: entry('pressure_sensor_ind', 'industrial_iiot', ['module-11'], ['m11-l1', 'm11-l2'], ['m11-lab-01', 'm11-lab-03'], ['m11-project'], 'Industrial Pressure Transmitter', ['0-16 bar', '4-20 mA output'], ['pressure', 'iiot'], 3, 24),
  proximity_inductive: entry('proximity_inductive', 'industrial_iiot', ['module-11'], ['m11-l1', 'm11-l6'], ['m11-lab-02'], ['m11-project'], 'M12 Inductive Proximity Switch', ['8mm metal detect', 'PNP 24V'], ['proximity', 'plc'], 4, 24),
  scada_hmi_panel: entry('scada_hmi_panel', 'industrial_iiot', ['module-11'], ['m11-l4'], ['m11-lab-02', 'm11-lab-03'], ['m11-project'], 'SCADA HMI Operator Panel', ['Process mimic', 'Alarms & trends'], ['scada', 'hmi'], 2, 24),

  // Module 12
  secure_element_atecc: entry('secure_element_atecc', 'iot_cybersecurity', ['module-12'], ['m12-l1', 'm12-l3'], ['m12-lab-01'], ['m12-project'], 'ATECC608 Secure Element', ['Hardware key slot', 'ECDSA signing'], ['crypto', 'identity', 'secure'], 3, 3.3),
  tls_firewall_gw: entry('tls_firewall_gw', 'iot_cybersecurity', ['module-12'], ['m12-l2'], ['m12-lab-01'], ['m12-project'], 'TLS 1.3 Inspection Firewall', ['Mutual TLS', 'Plaintext drop'], ['tls', 'firewall', 'security'], 2),
  cert_authority_node: entry('cert_authority_node', 'iot_cybersecurity', ['module-12'], ['m12-l1', 'm12-l4'], ['m12-lab-01'], ['m12-project'], 'Private Certificate Authority', ['X.509 issue/revoke', 'CRL check'], ['ca', 'pki', 'certs'], 2),
  ota_update_server: entry('ota_update_server', 'iot_cybersecurity', ['module-12'], ['m12-l3', 'm12-l5'], ['m12-lab-02'], ['m12-project'], 'Signed OTA Firmware Server', ['Digest & signature', 'A/B rollback'], ['ota', 'firmware', 'signing'], 2),
  siem_monitor_node: entry('siem_monitor_node', 'iot_cybersecurity', ['module-12'], ['m12-l6'], ['m12-lab-03'], ['m12-project'], 'Defensive SIEM / Alert Console', ['Alert triage', 'Incident report'], ['siem', 'soc', 'alerts'], 2),
  hsm_key_vault: entry('hsm_key_vault', 'iot_cybersecurity', ['module-12'], ['m12-l3', 'm12-l4'], ['m12-lab-02'], ['m12-project'], 'Hardware Key Vault (HSM)', ['Root key isolation', 'RBAC policy'], ['hsm', 'vault', 'rbac'], 2),

  // Module 13
  lidar_scanner_2d: entry('lidar_scanner_2d', 'autonomous_amr', ['module-13'], ['m13-l2', 'm13-l4'], ['m13-lab-02', 'm13-lab-03'], ['m13-project'], '360° 2D Planar LiDAR', ['12m range', '10 Hz scan'], ['lidar', 'slam', 'robot'], 2),
  differential_robot_bot: entry('differential_robot_bot', 'autonomous_amr', ['module-13'], ['m13-l1', 'm13-l5', 'm13-l6'], ['m13-lab-01', 'm13-lab-02', 'm13-lab-03'], ['m13-project'], 'Autonomous Differential-Drive AMR', ['IR5 + US + LiDAR', 'PID & A* ready'], ['robot', 'amr', 'diffdrive'], 2, 12),
  warehouse_rack: entry('warehouse_rack', 'autonomous_amr', ['module-13'], ['m13-l3', 'm13-l4'], ['m13-lab-03'], ['m13-project'], 'Warehouse Pallet Rack', ['Aisle obstacle', '3-tier steel'], ['warehouse', 'rack'], 4),
  delivery_station: entry('delivery_station', 'autonomous_amr', ['module-13'], ['m13-l4', 'm13-l6'], ['m13-lab-03'], ['m13-project'], 'Marked Delivery Drop Bay', ['Waypoint target', 'Safety markings'], ['station', 'waypoint'], 3),
  charging_dock: entry('charging_dock', 'autonomous_amr', ['module-13'], ['m13-l6'], [], ['m13-project'], 'Autonomous Charging Dock', ['IR homing beacon', 'Auto-recharge'], ['dock', 'charger'], 2, 24),
  obstacle_crate: entry('obstacle_crate', 'autonomous_amr', ['module-13'], ['m13-l2', 'm13-l3'], ['m13-lab-02', 'm13-lab-03'], ['m13-project'], 'Dynamic Obstacle Crate', ['Hazard test block', 'Triggers replan'], ['obstacle', 'crate'], 5),
};
