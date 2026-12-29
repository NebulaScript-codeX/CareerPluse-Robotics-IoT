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
  compatibility = 'ESP32 DevKit, Arduino UNO, IoT Gateway'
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
    safetyNotes: ['Simulated educational engineering asset — follow real-world voltage & safety codes in physical builds.'],
    compatibility,
    symbolKey,
    defaultQty,
    placeable: true,
    footprintSize,
    terminals,
  };
}

export const CATALOG_M9_TO_M13 = {
  // ═══ MODULE 09: Cloud IoT & Live Monitoring ═══
  telemetry_streamer: makeSpec(
    'telemetry_streamer', 'Telemetry Streamer Node', 'Telemetry TX', 'boards',
    'Publishes timestamped JSON sensor streams over HTTP/MQTT to cloud ingestion pipelines.',
    'An edge telemetry publisher packaging ADC/I2C readings into structured JSON frames.',
    'Samples sensors on a configured interval and buffers packets during temporary drops.',
    [{ label: 'Interval', value: '0.2–60 s' }, { label: 'Format', value: 'JSON' }, { label: 'Transport', value: 'HTTP / MQTT' }],
    ['Live sensor dashboards', 'Fleet monitoring', 'Cloud data logging'], [1.4, 1.0],
    [
      { id: 'vcc', label: '5V', role: 'power', position: [-0.45, 0.14, 0.48], voltage: 5, description: '5V power rail.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.25, 0.14, 0.48], voltage: 0, description: 'Ground reference.' },
      { id: 'data', label: 'DATA', role: 'signal', position: [0.35, 0.14, 0.48], description: 'Telemetry bus / uplink.' },
    ], 'mcu', 3
  ),
  rest_api_server: makeSpec(
    'rest_api_server', 'REST API Ingestion Server', 'REST Server', 'boards',
    'Accepts GET/POST/PUT/DELETE JSON requests, validates payloads, and writes to time-series storage.',
    'A simulated cloud HTTP endpoint handling device provisioning and telemetry ingestion.',
    'Routes HTTP verbs to deterministic in-memory collections with real status codes (200/201/400/404).',
    [{ label: 'Protocol', value: 'HTTP / HTTPS' }, { label: 'Methods', value: 'GET/POST/PUT/DEL' }, { label: 'Port', value: '443 / 8080' }],
    ['Device ingestion APIs', 'Webhook endpoints', 'Cloud microservices'], [1.5, 1.0],
    [
      { id: 'lan', label: 'ETH', role: 'signal', position: [-0.35, 0.22, 0.48], description: 'Inbound HTTP request link.' },
      { id: 'db', label: 'DB', role: 'signal', position: [0.35, 0.22, 0.48], description: 'Database write link.' },
    ], 'mcu', 2
  ),
  timeseries_db_node: makeSpec(
    'timeseries_db_node', 'Time-Series Database Node', 'TSDB Node', 'boards',
    'Stores timestamped sensor collections indexed by device ID with configurable retention policies.',
    'A document/time-series store optimized for append-heavy IoT telemetry queries.',
    'Indexes records by `(deviceId, timestamp)` so range charts query quickly.',
    [{ label: 'Model', value: 'Collections/Docs' }, { label: 'Index', value: 'deviceId + ts' }, { label: 'Retention', value: '30 days (sim)' }],
    ['Historical trend charts', 'Anomaly backfill', 'Audit historians'], [1.2, 1.2],
    [
      { id: 'in', label: 'IN', role: 'signal', position: [-0.4, 0.2, 0], description: 'Ingestion write feed.' },
      { id: 'qry', label: 'QRY', role: 'signal', position: [0.4, 0.2, 0], description: 'Dashboard query feed.' },
    ], 'mcu', 2
  ),
  dashboard_display: makeSpec(
    'dashboard_display', 'Live Monitoring Dashboard Display', 'Dashboard', 'outputs',
    'Renders real-time line charts, gauges, bar comparisons, and device status panels.',
    'A widescreen visualization panel bound to live telemetry streams.',
    'Polls or subscribes to ingestion outputs and refreshes widgets smoothly.',
    [{ label: 'Widgets', value: 'Line/Bar/Gauge' }, { label: 'Refresh', value: 'Live stream' }, { label: 'Grouping', value: 'Multi-device' }],
    ['NOC monitoring walls', 'Smart building BMS', 'Lab telemetry stations'], [1.9, 0.65],
    [
      { id: 'feed', label: 'FEED', role: 'signal', position: [0, 0.14, 0.3], description: 'Live telemetry stream input.' },
    ], 'oled', 2
  ),
  alert_notifier: makeSpec(
    'alert_notifier', 'Threshold Alert Stack Tower', 'Alert Tower', 'outputs',
    'Visual/audible alert tower triggered when telemetry crosses warning or critical thresholds.',
    'A tri-color status stack light paired with cloud notification rules.',
    'Evaluates min/max thresholds and transitions between NORMAL, WARNING, CRITICAL, and ACKED.',
    [{ label: 'States', value: 'OK / WARN / CRIT' }, { label: 'Channels', value: 'Stack / Email / SMS' }, { label: 'Ack', value: 'Manual reset' }],
    ['Cold-chain alerts', 'Machine overheat alarms', 'Greenhouse warning beacons'], [0.85, 0.85],
    [
      { id: 'trig', label: 'TRIG', role: 'gpio', position: [0, 0.14, 0.36], description: 'Alert trigger input.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.22, 0.14, 0.36], voltage: 0, description: 'Ground.' },
    ], 'led', 3
  ),
  bh1750_light_sensor: makeSpec(
    'bh1750_light_sensor', 'BH1750 Ambient Lux Sensor', 'BH1750', 'sensors',
    'Digital I2C ambient light sensor measuring 1–65,535 lux accurately.',
    'A photodiode + 16-bit ADC breakout calibrated directly in lux.',
    'Reports ambient illumination over I2C to drive automated dimming rules.',
    [{ label: 'Range', value: '1–65,535 lx' }, { label: 'Interface', value: 'I2C (0x23)' }, { label: 'Supply', value: '3.3V' }],
    ['Smart daylight harvesting', 'Greenhouse PAR logging', 'Display auto-brightness'], [0.7, 0.65],
    [
      { id: 'vcc', label: 'VCC', role: 'power', position: [-0.2, 0.1, 0.26], voltage: 3.3, description: '3.3V supply.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.07, 0.1, 0.26], voltage: 0, description: 'Ground.' },
      { id: 'sda', label: 'SDA', role: 'signal', position: [0.06, 0.1, 0.26], description: 'I2C data.' },
      { id: 'scl', label: 'SCL', role: 'signal', position: [0.19, 0.1, 0.26], description: 'I2C clock.' },
    ], 'sensor', 4
  ),

  // ═══ MODULE 10: Smart Home Automation ═══
  smart_bulb: makeSpec(
    'smart_bulb', 'Dimmable Smart LED Bulb', 'Smart Bulb', 'outputs',
    'Wi-Fi/Zigbee dimmable LED bulb supporting 0–100% brightness and lighting groups (9 W · 230 V AC).',
    'A controllable solid-state lighting load paired with wireless dimming electronics.',
    'Internal AC/DC LED driver converts 230 V AC (Live/Neutral) to regulated DC current for dimming.',
    [{ label: 'Power', value: '9 W (800 lm)' }, { label: 'Voltage', value: '230 V AC · 50 Hz' }, { label: 'PF', value: '0.96 (LED)' }],
    ['Occupancy lighting', 'Daylight dimming', 'Scene groups'], [0.75, 0.75],
    [
      { id: 'l_in', label: 'L (Live)', role: 'power', position: [-0.22, 0.14, 0.24], voltage: 230, description: 'Mains Live (Brown) input terminal.' },
      { id: 'gnd', label: 'N (Neutral)', role: 'ground', position: [0.22, 0.14, 0.24], voltage: 0, description: 'Mains Neutral (Blue) return terminal.' },
    ], 'led', 6
  ),
  smart_ceiling_fan: makeSpec(
    'smart_ceiling_fan', 'Smart Variable-Speed Fan', 'Smart Fan', 'outputs',
    'Three-blade brushless ceiling fan controllable across 0–5 speed levels (35 W · 230 V AC).',
    'A high-efficiency smart home circulation appliance with automated thermal rules.',
    'Controller adjusts BLDC speed stage based on room temperature or occupancy.',
    [{ label: 'Power', value: '35 W max' }, { label: 'Speeds', value: '0–5 steps' }, { label: 'PF', value: '0.88' }],
    ['Climate comfort rules', 'Energy-saving cooling', 'Smart bedrooms'], [1.4, 1.4],
    [
      { id: 'pwr', label: 'L (Live)', role: 'power', position: [-0.24, 0.12, 0.28], voltage: 230, description: 'Mains Live (Brown) supply terminal.' },
      { id: 'neutral', label: 'N (Neutral)', role: 'ground', position: [0, 0.12, 0.28], voltage: 0, description: 'Mains Neutral (Blue) return terminal.' },
      { id: 'spd', label: 'SPD', role: 'pwm', position: [0.24, 0.12, 0.28], description: 'Low-voltage speed control signal.' },
    ], 'motor', 3
  ),
  smart_ac_unit: makeSpec(
    'smart_ac_unit', 'Split Smart AC Controller', 'Smart AC', 'outputs',
    'Thermostat-controlled inverter AC unit with setpoint temperature and eco mode (1,200 W · 230 V AC).',
    'A high-load HVAC appliance modeled with realistic wattage draw and power factor.',
    'Modulates compressor power according to room delta-T versus target setpoint.',
    [{ label: 'Power', value: '1,200 W peak' }, { label: 'Voltage', value: '230 V AC · 50 Hz' }, { label: 'PF', value: '0.92 (inductive)' }],
    ['Demand response', 'Peak-load shedding', 'Smart climate schedules'], [1.85, 0.72],
    [
      { id: 'live', label: 'L (Live)', role: 'power', position: [-0.46, 0.16, 0.26], voltage: 230, description: 'Mains Live (Brown) power input.' },
      { id: 'neutral', label: 'N (Neutral)', role: 'ground', position: [-0.14, 0.16, 0.26], voltage: 0, description: 'Mains Neutral (Blue) return.' },
      { id: 'earth', label: 'PE', role: 'ground', position: [0.16, 0.16, 0.26], voltage: 0, description: 'Protective Earth (Green/Yellow).' },
      { id: 'cmd', label: 'CMD', role: 'signal', position: [0.46, 0.16, 0.26], description: 'Thermostat / IR control input.' },
    ], 'oled', 2
  ),
  smart_plug: makeSpec(
    'smart_plug', 'Metered Smart Wall Plug', 'Smart Plug', 'outputs',
    'Inline relay socket with remote switching and live voltage/current pass-through.',
    'A compact smart outlet enabling legacy appliances to join automation rules.',
    'Internal latching relay toggles AC Live to Load L while shunt sensor reports wattage.',
    [{ label: 'Rating', value: '230 V · 10 A' }, { label: 'Metering', value: 'V / A / W' }, { label: 'Switch', value: 'Inline Relay' }],
    ['Phantom-load cut-off', 'Appliance scheduling', 'Energy audits'], [0.95, 0.72],
    [
      { id: 'l_in', label: 'L IN', role: 'power', position: [-0.44, 0.22, -0.14], voltage: 230, description: 'Incoming Live (Brown) from Energy Meter.' },
      { id: 'n_in', label: 'N IN', role: 'ground', position: [-0.44, 0.22, 0.14], voltage: 0, description: 'Incoming Neutral (Blue) from Energy Meter.' },
      { id: 'load_l', label: 'LOAD L', role: 'power', position: [0.44, 0.22, -0.14], voltage: 230, description: 'Switched Live (Brown) output to appliance.' },
      { id: 'load_n', label: 'LOAD N', role: 'ground', position: [0.44, 0.22, 0.14], voltage: 0, description: 'Neutral (Blue) output to appliance.' },
      { id: 'ctl', label: 'CTL', role: 'gpio', position: [-0.14, 0.14, 0.3], description: 'Low-voltage relay toggle signal.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.14, 0.14, 0.3], voltage: 0, description: 'Logic ground reference.' },
    ], 'switch', 4
  ),
  smart_door_lock: makeSpec(
    'smart_door_lock', 'RFID & PIN Smart Door Lock', 'Smart Lock', 'outputs',
    'Motorized deadbolt lock with 3×3 keypad, RFID authentication, and audit log.',
    'An electronic access control strike/lock verifying card UID or PIN before unlocking.',
    'Validates credentials against authorized table and logs every ALLOW/DENY event.',
    [{ label: 'Auth', value: 'RFID + PIN' }, { label: 'Actuator', value: 'Solenoid bolt' }, { label: 'Audit', value: 'Entry log' }],
    ['Main door security', 'Lab room access', 'Office keycards'], [0.7, 0.45],
    [
      { id: 'unl', label: 'UNLK', role: 'gpio', position: [-0.14, 0.12, 0.16], description: 'Unlock pulse input.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.14, 0.12, 0.16], voltage: 0, description: 'Ground.' },
    ], 'switch', 2
  ),
  rfid_reader_rc522: makeSpec(
    'rfid_reader_rc522', 'RC522 13.56 MHz RFID Reader', 'RFID RC522', 'sensors',
    'SPI contactless reader identifying MIFARE tags and smart keycards at 3–5 cm.',
    'An inductive RF transceiver reading unique card UIDs for access control.',
    'Energizes passive tag coil at 13.56 MHz and decodes its encrypted UID response.',
    [{ label: 'Freq', value: '13.56 MHz' }, { label: 'Interface', value: 'SPI' }, { label: 'Supply', value: '3.3V' }],
    ['Door access badges', 'Tool check-out logs', 'Asset tracking'], [1.0, 0.75],
    [
      { id: 'vcc', label: '3V3', role: 'power', position: [-0.32, 0.1, 0.3], voltage: 3.3, description: '3.3V supply.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [-0.12, 0.1, 0.3], voltage: 0, description: 'Ground.' },
      { id: 'ss', label: 'SDA/SS', role: 'signal', position: [0.12, 0.1, 0.3], description: 'SPI chip select.' },
      { id: 'sck', label: 'SCK', role: 'signal', position: [0.3, 0.1, 0.3], description: 'SPI clock.' },
    ], 'sensor', 3
  ),
  energy_meter_pzem: makeSpec(
    'energy_meter_pzem', 'PZEM-004T AC Energy Meter', 'Energy Meter', 'instruments',
    'CT-clamp power analyzer measuring RMS voltage (230 V AC), current, active power (W), and kWh.',
    'A smart DIN-rail panel meter computing real-time power draw and cumulative energy cost.',
    'Samples AC voltage and shunt/CT current, integrating `V × I × PF` into watt-hours and kWh.',
    [{ label: 'Supply', value: '230 V AC · 50 Hz' }, { label: 'Metrics', value: 'V / A / W / kWh' }, { label: 'CT Clamp', value: '100 A max' }],
    ['Whole-home metering', 'Appliance comparisons', 'Efficiency reports'], [1.45, 0.92],
    [
      { id: 'l_in', label: 'L IN', role: 'power', position: [-0.66, 0.22, -0.18], voltage: 230, description: 'Mains Live (Brown) input terminal.' },
      { id: 'n_in', label: 'N IN', role: 'ground', position: [-0.66, 0.22, 0.16], voltage: 0, description: 'Mains Neutral (Blue) input terminal.' },
      { id: 'l_out', label: 'L OUT', role: 'power', position: [0.66, 0.22, -0.18], voltage: 230, description: 'Metered Live (Brown) output to Smart Plug / load.' },
      { id: 'n_out', label: 'N OUT', role: 'ground', position: [0.66, 0.22, 0.16], voltage: 0, description: 'Metered Neutral (Blue) output to Smart Plug / load.' },
      { id: 'tx', label: 'TX', role: 'signal', position: [-0.18, 0.18, 0.44], description: 'UART telemetry output to ESP32.' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.18, 0.18, 0.44], voltage: 0, description: 'Isolated logic ground reference.' },
    ], 'multimeter', 2
  ),

  // ═══ MODULE 11: Industrial IoT (IIoT) ═══
  industrial_motor_3ph: makeSpec(
    'industrial_motor_3ph', '3-Phase Induction Motor (2.2 kW)', '3-Ph Motor', 'outputs',
    'Finned cast-iron industrial motor modeled with RPM, winding temp, and vibration RMS.',
    'A heavy-duty conveyor/pump prime mover monitored by vibration and thermal probes.',
    'Operates at nominal 1,450 RPM; bearing wear or overload drives vibration & heat up.',
    [{ label: 'Power', value: '2.2 kW (400 V)' }, { label: 'Rated RPM', value: '1,450 RPM' }, { label: 'Frame', value: 'IEC 90L' }],
    ['Factory conveyors', 'Centrifugal pumps', 'Predictive maintenance'], [1.5, 1.0],
    [
      { id: 'run', label: 'RUN', role: 'signal', position: [-0.5, 0.2, 0.45], description: 'VFD/PLC run command.' },
      { id: 'vib', label: 'VIB', role: 'adc', position: [0.5, 0.2, 0.45], description: 'Bearing vibration tap.' },
    ], 'motor', 2
  ),
  conveyor_belt_unit: makeSpec(
    'conveyor_belt_unit', 'Automated Production Conveyor', 'Conveyor', 'outputs',
    'Motorized industrial belt conveyor carrying workpieces past proximity and vision gates.',
    'A roller-driven factory transfer line controlled by PLC coils and safety interlocks.',
    'Moves product crates smoothly when PLC motor coil Q0.0 is energized.',
    [{ label: 'Length', value: '2.5 m (sim)' }, { label: 'Speed', value: '0.2–1.2 m/s' }, { label: 'Interlock', value: 'E-Stop NC' }],
    ['Assembly lines', 'Packaging sorting', 'Warehouse transfer'], [2.5, 1.0],
    [
      { id: 'drv', label: 'DRV', role: 'signal', position: [-1.0, 0.25, 0.45], description: 'PLC belt run input.' },
      { id: 'sns', label: 'SNS', role: 'gpio', position: [1.0, 0.25, 0.45], description: 'Part-present sensor out.' },
    ], 'motor', 2
  ),
  plc_controller: makeSpec(
    'plc_controller', 'DIN-Rail Industrial PLC (8DI/6DO)', 'PLC Unit', 'boards',
    'Programmable Logic Controller executing deterministic scan cycles over ladder logic rungs.',
    'A rugged industrial automation CPU with isolated 24V digital input/output modules.',
    'Reads inputs (I0.x), evaluates NO/NC contacts, timers, and coils (Q0.x), then updates outputs.',
    [{ label: 'I/O', value: '8 DI / 6 DO' }, { label: 'Scan Time', value: '10 ms' }, { label: 'Logic', value: 'Ladder (IEC 61131)' }],
    ['Conveyor interlocks', 'Batch control', 'SCADA field control'], [1.8, 0.75],
    [
      { id: 'i0', label: 'I0.0', role: 'gpio', position: [-0.1, 0.24, 0.32], description: 'Digital input 0.' },
      { id: 'i1', label: 'I0.1', role: 'gpio', position: [0.15, 0.24, 0.32], description: 'Digital input 1.' },
      { id: 'q0', label: 'Q0.0', role: 'signal', position: [0.45, 0.66, 0.32], description: 'Output coil 0.' },
    ], 'mcu', 2
  ),
  vibration_sensor: makeSpec(
    'vibration_sensor', 'Piezo Vibration Probe (mm/s RMS)', 'Vibration', 'sensors',
    'Stud-mounted accelerometer monitoring ISO 10816 machine vibration velocity.',
    'An industrial piezo sensor detecting imbalance, misalignment, and bearing spalling.',
    'Outputs RMS mm/s; healthy motors stay <2.8 mm/s, faults exceed 7.1 mm/s.',
    [{ label: 'Range', value: '0–25 mm/s RMS' }, { label: 'Alarm', value: '>4.5 mm/s' }, { label: 'Mount', value: 'M6 stud' }],
    ['Bearing fault detection', 'Shaft alignment checks', 'Predictive RUL'], [0.65, 0.65],
    [
      { id: 'out', label: 'OUT', role: 'adc', position: [0, 0.14, 0.24], description: '4–20 mA / RMS signal.' },
    ], 'sensor', 4
  ),
  pressure_sensor_ind: makeSpec(
    'pressure_sensor_ind', 'Industrial Pressure Transmitter', 'Pressure', 'sensors',
    'Stainless diaphragm transducer reading hydraulic/pneumatic line pressure (0–16 bar).',
    'A rugged process gauge converting bar pressure into linear telemetry values.',
    'Monitors nominal 6 bar pneumatic feed; flags leaks (<4 bar) or spikes (>9 bar).',
    [{ label: 'Range', value: '0–16 bar' }, { label: 'Output', value: '4–20 mA' }, { label: 'Media', value: 'Air / Oil' }],
    ['Pneumatic actuators', 'Hydraulic presses', 'Boiler loops'], [0.7, 0.45],
    [
      { id: 'sig', label: 'SIG', role: 'adc', position: [0, 0.12, 0.15], description: 'Pressure reading output.' },
    ], 'sensor', 3
  ),
  proximity_inductive: makeSpec(
    'proximity_inductive', 'M12 Inductive Proximity Sensor', 'Proximity', 'sensors',
    'Non-contact metallic target detector counting parts and checking end-of-travel stops.',
    'An eddy-current industrial switch detecting steel/aluminum parts within 4–8 mm.',
    'Resonant coil shifts amplitude when metal enters sensing zone, pulling PLC input HIGH.',
    [{ label: 'Range', value: '8 mm metallic' }, { label: 'Supply', value: '24 V DC PNP' }, { label: 'Rating', value: 'IP67' }],
    ['Part counting', 'Conveyor jam detection', 'Safety gates'], [0.95, 0.45],
    [
      { id: 'sig', label: 'PNP', role: 'gpio', position: [-0.3, 0.14, 0.15], description: '24V logic signal to PLC.' },
    ], 'sensor', 4
  ),
  scada_hmi_panel: makeSpec(
    'scada_hmi_panel', 'Industrial SCADA HMI Operator Panel', 'SCADA HMI', 'instruments',
    'Supervisory mimic screen displaying process state, alarms, trends, and Start/Stop buttons.',
    'A human-machine interface bridging field PLCs and plant-wide SCADA operators.',
    'Polls PLC tags live and renders alarm banners, trend plots, and manual overrides.',
    [{ label: 'Role', value: 'Mimic + Alarms' }, { label: 'Protocol', value: 'Modbus / OPC-UA' }, { label: 'Controls', value: 'Start/Stop/E-Stop' }],
    ['Plant control rooms', 'Line supervision', 'Alarm management'], [1.6, 0.85],
    [
      { id: 'bus', label: 'BUS', role: 'signal', position: [0, 0.12, 0.35], description: 'PLC communications bus.' },
    ], 'oled', 2
  ),

  // ═══ MODULE 12: IoT Cybersecurity ═══
  secure_element_atecc: makeSpec(
    'secure_element_atecc', 'ATECC608 Hardware Secure Element', 'Secure Elem', 'boards',
    'Tamper-resistant crypto coprocessor storing device private keys and signing challenges.',
    'A dedicated hardware root-of-trust chip keeping private keys out of main flash memory.',
    'Performs ECDSA P-256 signatures and mutual TLS handshakes safely inside silicon.',
    [{ label: 'Crypto', value: 'ECDSA P-256' }, { label: 'Storage', value: '16 key slots' }, { label: 'Interface', value: 'I2C' }],
    ['Device identity', 'Mutual TLS', 'Secure boot'], [0.85, 0.75],
    [
      { id: 'vcc', label: 'VCC', role: 'power', position: [-0.2, 0.1, 0.32], voltage: 3.3, description: '3.3V supply.' },
      { id: 'sda', label: 'SDA', role: 'signal', position: [0.1, 0.1, 0.32], description: 'I2C crypto bus.' },
    ], 'mcu', 3
  ),
  tls_firewall_gw: makeSpec(
    'tls_firewall_gw', 'TLS 1.3 Inspection Firewall Gateway', 'TLS Gateway', 'boards',
    'Terminates/validates mutual TLS sessions and blocks unauthenticated plaintext traffic.',
    'A defensive IoT edge boundary enforcing encryption and certificate pinning.',
    'Drops unknown device IDs and plaintext ports while logging security audit events.',
    [{ label: 'TLS', value: '1.2 / 1.3' }, { label: 'Cipher', value: 'AES-256-GCM' }, { label: 'Policy', value: 'Zero-Trust' }],
    ['Factory DMZ', 'Hospital IoT gateways', 'Secure MQTT brokers'], [1.7, 1.0],
    [
      { id: 'in', label: 'LAN', role: 'signal', position: [-0.45, 0.2, 0.46], description: 'Device side.' },
      { id: 'out', label: 'WAN', role: 'signal', position: [0.45, 0.2, 0.46], description: 'Encrypted uplink.' },
    ], 'mcu', 2
  ),
  cert_authority_node: makeSpec(
    'cert_authority_node', 'Private Certificate Authority (CA)', 'CA Server', 'boards',
    'Issues, validates, and revokes X.509 device certificates for fleet authentication.',
    'A PKI server governing cryptographic device trust and CRL revocation.',
    'Signs valid device CSRs and flags revoked/expired certificates on connection.',
    [{ label: 'Standard', value: 'X.509 / CRL' }, { label: 'Key Type', value: 'RSA / ECDSA' }, { label: 'Lifecycle', value: 'Issue / Revoke' }],
    ['Zero-trust fleets', 'Credential rotation', 'Device onboarding'], [1.25, 0.9],
    [
      { id: 'pki', label: 'PKI', role: 'signal', position: [0, 0.22, 0.44], description: 'Cert validation bus.' },
    ], 'mcu', 2
  ),
  ota_update_server: makeSpec(
    'ota_update_server', 'Signed OTA Firmware Server', 'OTA Server', 'boards',
    'Distributes versioned firmware bundles with cryptographic hashes and rollback guards.',
    'A managed over-the-air update repository rejecting tampered or unsigned binaries.',
    'Verifies SHA-256 digest & signature before promoting a staged firmware image.',
    [{ label: 'Check', value: 'Digest + Sig' }, { label: 'Safety', value: 'A/B Rollback' }, { label: 'Mode', value: 'Staged rollout' }],
    ['Patch management', 'Firmware signing', 'Safe field updates'], [1.3, 0.92],
    [
      { id: 'ota', label: 'OTA', role: 'signal', position: [0, 0.2, 0.44], description: 'Signed firmware stream.' },
    ], 'mcu', 2
  ),
  siem_monitor_node: makeSpec(
    'siem_monitor_node', 'Defensive SIEM / Alert Console', 'SIEM SOC', 'instruments',
    'Aggregates synthetic security alerts, device isolation actions, and incident reports.',
    'A defensive security operations console visualizing anomaly trends and RBAC logs.',
    'Correlates auth failures, tampering alerts, and abnormal spikes by severity.',
    [{ label: 'Severity', value: 'LOW/MED/HIGH/CRIT' }, { label: 'Actions', value: 'Isolate / Revoke' }, { label: 'Scope', value: 'Defensive only' }],
    ['Threat triage', 'Credential abuse detection', 'Incident reporting'], [1.8, 0.65],
    [
      { id: 'log', label: 'LOGS', role: 'signal', position: [0, 0.14, 0.3], description: 'Audit event feed.' },
    ], 'oled', 2
  ),
  hsm_key_vault: makeSpec(
    'hsm_key_vault', 'Hardware Key Vault (HSM)', 'Key Vault', 'boards',
    'Physical-security key storage protecting root CA keys and OTA signing keys.',
    'A hardened cryptographic vault isolating master signing secrets from operators.',
    'Signs payloads internally without ever exporting raw private key material.',
    [{ label: 'Role', value: 'Root Key Storage' }, { label: 'Access', value: 'RBAC Multi-admin' }, { label: 'Audit', value: 'Immutable log' }],
    ['PKI root protection', 'Firmware signing keys', 'Compliance vaults'], [1.1, 0.95],
    [
      { id: 'sig', label: 'SIGN', role: 'signal', position: [0, 0.2, 0.46], description: 'Signing API link.' },
    ], 'mcu', 2
  ),

  // ═══ MODULE 13: Autonomous Robotics ═══
  lidar_scanner_2d: makeSpec(
    'lidar_scanner_2d', '360° 2D Planar LiDAR Scanner', '2D LiDAR', 'sensors',
    'Spinning laser time-of-flight rangefinder mapping room walls, racks, and obstacles.',
    'An optical SLAM sensor returning polar distance sweeps around the robot chassis.',
    'Rotates an IR laser diode + photodiode to measure distance across 360° bins.',
    [{ label: 'FOV', value: '360° planar' }, { label: 'Range', value: '0.15–12 m' }, { label: 'Scan', value: '10 Hz' }],
    ['Warehouse SLAM', 'Obstacle mapping', 'Autonomous docking'], [0.95, 0.95],
    [
      { id: 'tx', label: 'UART', role: 'signal', position: [0, 0.14, 0.44], description: 'Range scan stream.' },
    ], 'sensor', 2
  ),
  differential_robot_bot: makeSpec(
    'differential_robot_bot', 'Autonomous Differential-Drive AMR', 'AMR Robot', 'outputs',
    'Complete mobile robot base with twin drive wheels, IR line bar, caster, and LiDAR puck.',
    'A programmable warehouse mobile robot driven by independent left/right wheel speeds.',
    'Forward kinematics converts `(vL, vR)` into linear velocity and yaw rate (`ω`).',
    [{ label: 'Drive', value: '2WD + Caster' }, { label: 'Sensors', value: 'IR5 + US + LiDAR' }, { label: 'Control', value: 'PID + A*' }],
    ['Line following', 'Obstacle avoidance', 'Warehouse delivery'], [1.45, 1.25],
    [
      { id: 'cmd', label: 'CMD', role: 'signal', position: [-0.4, 0.22, 0.5], description: 'Velocity/PID command.' },
      { id: 'odom', label: 'ODOM', role: 'signal', position: [0.4, 0.22, 0.5], description: 'Encoder odometry out.' },
    ], 'motor', 2
  ),
  warehouse_rack: makeSpec(
    'warehouse_rack', 'Warehouse Pallet Storage Rack', 'Storage Rack', 'outputs',
    'Steel pallet shelving unit defining warehouse aisles and navigation map obstacles.',
    'A 3-tier industrial rack loaded with crates used in autonomous route planning.',
    'Blocks straight-line robot paths so A* plans clean aisle detours.',
    [{ label: 'Tiers', value: '3 levels' }, { label: 'Nav Role', value: 'Static obstacle' }, { label: 'Frame', value: 'Steel / Orange' }],
    ['Warehouse digital twins', 'A* map testing', 'AMR aisle routing'], [1.6, 0.9],
    [], 'motor', 4
  ),
  delivery_station: makeSpec(
    'delivery_station', 'Marked Delivery Drop Station', 'Drop Bay', 'outputs',
    'High-visibility floor bay serving as pickup or drop-off waypoint for autonomous runs.',
    'A safety-striped target zone where robots dock and complete delivery missions.',
    'Marks goal coordinates `(gx, gy)` in the navigation planner.',
    [{ label: 'Role', value: 'Waypoint / Goal' }, { label: 'Marking', value: 'Safety yellow' }, { label: 'Payload', value: 'Tote / Crate' }],
    ['Pick-and-place missions', 'Multi-stop AMR loops', 'Hospital delivery bays'], [1.5, 1.3],
    [], 'motor', 3
  ),
  charging_dock: makeSpec(
    'charging_dock', 'Autonomous Inductive Charging Dock', 'Charge Dock', 'power',
    'Auto-docking base station replenishing AMR battery packs between delivery missions.',
    'A spring-contact dock with IR homing beacon and green charge status LED.',
    'Robot navigates to home pose and closes copper charge contacts cleanly.',
    [{ label: 'Output', value: '24 V · 5 A (sim)' }, { label: 'Homing', value: 'IR Beacon' }, { label: 'Status', value: 'LED indicator' }],
    ['24/7 fleet uptime', 'Low-battery return', 'Autonomous depots'], [1.0, 0.9],
    [
      { id: 'pwr', label: '+24V', role: 'power', position: [-0.2, 0.14, 0.24], voltage: 5, description: 'Charging pad (+).' },
      { id: 'gnd', label: 'GND', role: 'ground', position: [0.2, 0.14, 0.24], voltage: 0, description: 'Charging pad (−).' },
    ], 'battery', 2
  ),
  obstacle_crate: makeSpec(
    'obstacle_crate', 'Dynamic Warehouse Obstacle Crate', 'Obstacle', 'outputs',
    'Wooden shipping crate used to block aisles and test real-time obstacle avoidance & replanning.',
    'A movable hazard block detected by ultrasonic rangefinders and 2D LiDAR.',
    'Forces emergency stop or dynamic A* re-routing when placed inside robot path.',
    [{ label: 'Size', value: '0.78 m cube' }, { label: 'Nav Role', value: 'Dynamic hazard' }, { label: 'Test', value: 'Stop & replan' }],
    ['Safety stop verification', 'Blocked-path tests', 'SLAM validation'], [0.85, 0.85],
    [], 'motor', 5
  ),
};
