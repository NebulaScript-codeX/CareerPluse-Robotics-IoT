import type { LessonExperience } from '../../platform/types/lessonActivities';

export const EXPERIENCES_M18: Record<string, LessonExperience> = {
  // ═══ MODULE 18: Advanced Autonomous Systems ═══
  'm18-l1': {
    lessonId: 'm18-l1',
    tagline: 'Assign tasks across multi-robot fleets balancing distance and battery state.',
    activities: [
      {
        id: 'm18-l1-lab', type: 'interactive_lab', title: 'Fleet Task Allocation Simulator',
        prompt: 'Switch between Nearest Distance and Battery-Weighted dispatch to see which AMR wins.',
        labKind: 'm18_multi_robot',
      },
      {
        id: 'm18-l1-connect', type: 'studio_connect', title: 'Build the Multi-Robot Dispatch Mesh',
        prompt: 'Connect charging docks, fleet coordinator, and autonomous rovers cleanly.',
        nodes: [
          { id: 'r_wms', label: 'Fleet Coordinator', role: 'Task Auction', column: 0, row: 0 },
          { id: 'r_a1', label: 'Swarm Lead', role: 'Mesh Relay', column: 1, row: 0 },
          { id: 'r_f1', label: 'Follower Bots', role: 'Delivery Exec', column: 2, row: 0 },
          { id: 'r_dk', label: 'Charging Dock', role: 'Auto Recharge', column: 2, row: 1 },
        ],
        requiredLinks: [
          { from: 'r_wms', to: 'r_a1', label: 'Job Dispatch' },
          { from: 'r_a1', to: 'r_f1', label: 'UWB Offset' },
          { from: 'r_f1', to: 'r_dk', label: 'Low-Bat Homing' },
        ],
        packetLabel: 'FLEET', successSummary: 'Multi-robot dispatch and recharge loop connected.',
      },
      {
        id: 'm18-l1-ba', type: 'studio_before_after', title: 'Greedy Nearest vs Battery-Weighted Dispatch',
        prompt: 'Compare naive shortest-distance assignment against battery-aware fleet auctions.',
        beforeLabel: 'Nearest Only', afterLabel: 'Battery-Weighted', toggleNote: 'Low-SoC bots stall inside active aisles.',
        beforeTitle: 'Mid-Aisle Battery Stranding', afterTitle: 'Continuous 24/7 Fleet Uptime',
        beforeSummary: 'AMR-02 wins every close job until hitting 8% battery and blocking traffic.',
        afterSummary: 'Healthy AMR-01 handles heavy hauls while AMR-02 docks early for opportunity charging.',
        metrics: [{ label: 'Stranded Incidents', before: '3 / shift', after: '0 / shift', deltaNote: 'Zero tow-outs', better: 'after' }],
        visualKind: 'naive_vs_astar',
      },
      {
        id: 'm18-l1-flip', type: 'studio_flip_cards', title: 'Fleet Coordination Protocols',
        prompt: 'Flip each card to review collision-free multi-robot traffic rules.',
        cards: [
          { id: 'fl1', tag: 'TOKEN', title: 'Aisle Mutex Reservations', frontSummary: 'One bot per narrow lane.', principle: 'Coordinator grants time-stamped corridor tokens so two AMRs never face off deadlocked.', specs: 'VDA 5050 standard', realWorld: 'Hospital corridors and automated elevators.', prosCons: 'Requires reliable Wi-Fi/5G heartbeat.', glyph: 'gateway' },
          { id: 'fl2', tag: 'AUCT', title: 'Contract-Net Auctions', frontSummary: 'Distributed task bidding.', principle: 'Each robot bids cost = travel time + battery penalty + queue delay.', specs: '< 20 ms bid round', realWorld: 'Resilient even when central WMS slows.', prosCons: 'Self-balancing across mixed payloads.', glyph: 'mqtt' },
        ],
      },
      {
        id: 'm18-l1-apps', type: 'applications', title: 'Deadlock-Free Corridors',
        prompt: 'Prevent two robots from staring down one narrow aisle.',
        applications: [{ title: 'Hospital Supply Fleets', detail: 'Reservation tokens grant one robot exclusive access to single-lane elevators and doors.' }],
        mistakes: [{ title: 'Dispatching solely by shortest distance', fix: 'Include battery SoC and active load so bots never strand mid-aisle.' }],
      },
    ],
  },
  'm18-l2': {
    lessonId: 'm18-l2',
    tagline: 'Coordinate decentralized Line, Wedge, and Ring formations safely.',
    activities: [
      {
        id: 'm18-l2-lab', type: 'interactive_lab', title: 'Decentralized Swarm Formation Lab',
        prompt: 'Command Line, Wedge, and Ring shapes and observe neighbor separation bubbles.',
        labKind: 'm18_swarm_sim',
      },
      {
        id: 'm18-l2-flip', type: 'studio_flip_cards', title: 'Three Classic Swarm Rules (Boids)',
        prompt: 'Flip each card to see how simple local math yields coordinated global motion.',
        cards: [
          { id: 'c1', tag: 'RULE 1', title: 'Separation', frontSummary: 'Avoid crowding neighbors.', principle: 'Apply inverse-distance repulsion inside safety radius.', specs: '0.35 m buffer', realWorld: 'Prevents multi-drone midair collisions.', prosCons: 'Works even if leader radio drops.', glyph: 'lidar' },
          { id: 'c2', tag: 'RULE 2', title: 'Alignment & Cohesion', frontSummary: 'Match velocity & stay grouped.', principle: 'Steer gently toward neighbors’ average heading and centroid.', specs: 'Local UWB mesh', realWorld: 'Area-search robot teams sweep fields evenly.', prosCons: 'Gracefully handles individual unit failures.', glyph: 'gateway' },
        ],
      },
      {
        id: 'm18-l2-dd', type: 'studio_drag_drop', title: 'Match Swarm Rules to Emergent Behaviors',
        prompt: 'Drag each local vector force into the swarm safety goal it creates.',
        layout: 'zones',
        items: [
          { id: 'b_sep', label: 'Inverse-distance push', sublabel: 'Repel close neighbors' },
          { id: 'b_ali', label: 'Match average heading', sublabel: 'Align neighbor velocity' },
          { id: 'b_coh', label: 'Pull toward centroid', sublabel: 'Stay inside mesh range' },
        ],
        zones: [
          { id: 'z_sep', label: 'Collision Avoidance', hint: 'Safety bubble', acceptedItemIds: ['b_sep'], correctNote: 'Separation guarantees minimum inter-robot spacing.', wrongNote: 'Repulsion prevents collisions.' },
          { id: 'z_ali', label: 'Smooth Group Travel', hint: 'Parallel vectors', acceptedItemIds: ['b_ali'], correctNote: 'Alignment prevents chaotic swirling.', wrongNote: 'Match velocity for smooth headings.' },
          { id: 'z_coh', label: 'Mesh Connectivity', hint: 'Prevent stragglers', acceptedItemIds: ['b_coh'], correctNote: 'Cohesion keeps units within radio range.', wrongNote: 'Centroid pull holds formations together.' },
        ],
        successSummary: 'All three decentralized Boids forces mapped cleanly.',
      },
      {
        id: 'm18-l2-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: UWB Relative Ranging Mesh',
        prompt: 'Expose how swarms measure neighbor distances to ±10 cm without GPS.',
        schematic: 'lidar_optics', coverLabel: 'Scratch to reveal UWB peer-to-peer ranging',
        revealTitle: 'GPS-Denied Relative Localization',
        revealSummary: 'Ultra-Wideband time-of-flight pulses let every robot measure exact range to neighbors inside tunnels, warehouses, or dense forests.',
        revealSpecs: [{ label: 'Accuracy', value: '±10 cm', note: 'Time-of-flight' }, { label: 'Rate', value: '50 Hz mesh', note: 'Peer-to-peer' }, { label: 'GPS Needed', value: 'No', note: 'Indoor resilient' }],
      },
      {
        id: 'm18-l2-apps', type: 'applications', title: 'Resilient Swarm Robotics',
        prompt: 'Zero single-point failure.',
        applications: [{ title: 'Search & Rescue Mapping', detail: 'If one rover loses power, remaining units automatically expand coverage spacing.' }],
        mistakes: [{ title: 'Centralizing every wheel tick on one Wi-Fi router', fix: 'Keep collision repulsion local onboard each robot.' }],
      },
    ],
  },
  'm18-l3': {
    lessonId: 'm18-l3',
    tagline: 'Balance adaptive V2X traffic intersections and urban air-quality sensors.',
    activities: [
      {
        id: 'm18-l3-3d', type: 'explore_3d_studio', title: 'Explore the Smart City Intersection Block',
        prompt: 'Inspect the adaptive signal controller, solar weather mast, and V2X road grid.',
        modelId: 'smart_city_block', modelTitle: 'Smart City V2X Intersection', focusPartId: 'traffic_node',
        missionHint: 'Explode the scene to see independent sensing and control layers.',
      },
      {
        id: 'm18-l3-lab', type: 'interactive_lab', title: 'Adaptive Traffic Signal Optimizer',
        prompt: 'Shift North-South and East-West vehicle queues to compute proportional green-phase splits.',
        labKind: 'm18_smart_city',
      },
      {
        id: 'm18-l3-ba', type: 'studio_before_after', title: 'Fixed Timer vs Adaptive V2X Signals',
        prompt: 'Compare static 30s/30s cycles against real-time demand-responsive phases.',
        beforeLabel: 'Fixed 30/30 Timer', afterLabel: 'Adaptive V2X', toggleNote: 'Empty green lanes waste fuel and time.',
        beforeTitle: 'Idle Queues Facing Red Lights', afterTitle: 'Proportional Green Allocation',
        beforeSummary: 'Heavy North-South rush waits while empty East-West roads hold green light.',
        afterSummary: 'Reallocates surplus green time dynamically inside hard safety min/max limits.',
        metrics: [{ label: 'Avg Delay', before: '44 s', after: '21 s', deltaNote: '52% faster flow', better: 'after' }],
        visualKind: 'standby_vs_active',
      },
      {
        id: 'm18-l3-tl', type: 'studio_timeline', title: 'Emergency Vehicle Preemption Sequence',
        prompt: 'Step through how an ambulance requests safe priority green clearance.',
        steps: [
          { id: 'v1', title: 'Signed V2X Broadcast', phase: '200 m out', summary: 'Ambulance transmits authenticated emergency preemption token.', technicalDetail: 'PKI prevents spoofed green lights.', metricLabel: 'Auth', metricValue: 'ECDSA OK', stateTag: 'info' },
          { id: 'v2', title: 'Yellow + All-Red Clear', phase: 'Transition', summary: 'Cross traffic completes safe clearance interval—never snaps straight red.', technicalDetail: 'Hard local conflict monitor enforces safety.', metricLabel: 'Clear', metricValue: '4.0 s', stateTag: 'info' },
          { id: 'v3', title: 'Priority Corridor Green', phase: 'Pass', summary: 'Signals hold green until rear GPS crosses intersection, then resume normal cycle.', technicalDetail: 'Zero collision conflicts.', metricLabel: 'Saved', metricValue: '28 s / node', stateTag: 'ok' },
        ],
      },
      {
        id: 'm18-l3-apps', type: 'applications', title: 'Connected Urban Infrastructure',
        prompt: 'Measurable cuts in commute delay and idle emissions.',
        applications: [{ title: 'Emergency Vehicle Preemption', detail: 'Ambulances broadcast V2X priority requests to clear intersections safely ahead.' }],
        mistakes: [{ title: 'Removing minimum pedestrian/all-red clearance times', fix: 'Always clamp adaptive green phases inside hard safety bounds.' }],
      },
    ],
  },
  'm18-l4': {
    lessonId: 'm18-l4',
    tagline: 'Save water using soil-moisture hysteresis paired with local rain forecasts.',
    activities: [
      {
        id: 'm18-l4-lab', type: 'interactive_lab', title: 'Hysteresis & Rain-Delay Controller',
        prompt: 'Adjust soil VWC and rain probability to verify automatic irrigation shutoff.',
        labKind: 'm18_precision_agri',
      },
      {
        id: 'm18-l4-3d', type: 'explore_3d_studio', title: 'Explore the Precision Agriculture Zone',
        prompt: 'Inspect the monitored crop root bed, brass solenoid valve, and solar LoRa weather mast.',
        modelId: 'agri_sensor_zone', modelTitle: 'Precision Irrigation Sensor Zone', focusPartId: 'agri_valve',
        missionHint: 'Check how off-grid solar nodes span wide fields with zero trenching.',
      },
      {
        id: 'm18-l4-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: Capacitive Soil Moisture Probe',
        prompt: 'Discover why modern farms replaced corroded resistive forks with capacitive probes.',
        schematic: 'iot_layers', coverLabel: 'Scratch to reveal capacitive dielectric sensing',
        revealTitle: 'Corrosion-Free Root-Zone Telemetry',
        revealSummary: 'Measuring dielectric permittivity through sealed solder mask prevents electrolysis rust and lasts years buried in fertilized soil.',
        revealSpecs: [{ label: 'Range', value: '0–100% VWC', note: 'Calibrated per soil' }, { label: 'Radio', value: 'LoRaWAN 5 km', note: 'Sub-GHz penetration' }, { label: 'Life', value: '3–5 yrs', note: 'Solar + LiFePO4' }],
      },
      {
        id: 'm18-l4-ba', type: 'studio_before_after', title: 'Fixed Sprinkler Timer vs Hysteresis + Rain Delay',
        prompt: 'Compare blind daily watering against soil-and-weather-aware irrigation.',
        beforeLabel: 'Blind Daily Timer', afterLabel: 'Smart Hysteresis', toggleNote: 'Never water saturated roots ahead of rain.',
        beforeTitle: 'Watering During Rainstorms', afterTitle: 'Targeted Root Moisture',
        beforeSummary: 'Fixed schedule floods crops after storms, wasting 40% water and causing root rot.',
        afterSummary: 'Latching valves run only below 30% VWC with low rain forecast, saving huge volume.',
        metrics: [{ label: 'Water Used', before: '100%', after: '62%', deltaNote: '38% saved', better: 'after' }],
        visualKind: 'no_hysteresis_vs_hysteresis',
      },
      {
        id: 'm18-l4-apps', type: 'applications', title: 'Sustainable Smart Farming',
        prompt: 'Targeted root-zone moisture with dramatic water savings.',
        applications: [{ title: 'Orchard Drip Grids', detail: 'Zone valves irrigate sunny slopes independently from shaded low ground.' }],
        mistakes: [{ title: 'Single threshold causing valve chatter', fix: 'Use separate turn-ON (30%) and turn-OFF (48%) hysteresis limits.' }],
      },
    ],
  },
  'm18-l5': {
    lessonId: 'm18-l5',
    tagline: 'Balance thrust, altitude hold, wind disturbance, and LiPo flight endurance.',
    activities: [
      {
        id: 'm18-l5-3d', type: 'explore_3d_studio', title: 'Explore the Autonomous Quadcopter UAV',
        prompt: 'Inspect the carbon X-frame, four counter-rotating brushless rotors, and RTK landing pad.',
        modelId: 'quadcopter_drone', modelTitle: 'Autonomous Quadcopter & RTK Pad', focusPartId: 'propulsion',
        missionHint: 'Opposite diagonal rotors spin together to cancel net yaw torque.',
      },
      {
        id: 'm18-l5-flip', type: 'studio_flip_cards', title: 'Flight Stabilization Fundamentals',
        prompt: 'Flip each card to review multi-rotor balance and safe return logic.',
        cards: [
          { id: 'c1', tag: 'YAW', title: 'Counter-Rotating Props', frontSummary: 'Cancels net airframe spin.', principle: 'Two CW and two CCW brushless motors balance reaction torque.', specs: '450 mm X-frame', realWorld: 'Differential diagonal speed turns yaw cleanly.', prosCons: 'Simple mechanical layout with zero tail rotor.', glyph: 'encoder' },
          { id: 'c2', tag: 'SAFE', title: 'RTL Battery Reserve', frontSummary: 'Protects emergency landing margin.', principle: 'Return-to-Launch triggers at 25–30% SoC accounting for headwind.', specs: 'RTK ±5 cm pad', realWorld: 'Autonomous solar patrol docks stay reliable year-round.', prosCons: 'Trades peak flight time for guaranteed recovery.', glyph: 'pid' },
        ],
      },
      {
        id: 'm18-l5-lab', type: 'interactive_lab', title: 'Quadcopter Altitude & Endurance Lab',
        prompt: 'Test target altitudes and crosswinds to inspect required motor throttle and flight time.',
        labKind: 'm18_drone_sim',
      },
      {
        id: 'm18-l5-dd', type: 'studio_drag_drop', title: 'Map Motor Differential Commands to Maneuvers',
        prompt: 'Drop each rotor thrust pattern onto Pitch Forward, Yaw CW, or Climb.',
        layout: 'zones',
        items: [
          { id: 'd_clm', label: 'All 4 rotors +Δ%', sublabel: 'Equal extra thrust' },
          { id: 'd_pit', label: 'Rear +Δ%, Front −Δ%', sublabel: 'Nose dips downward' },
          { id: 'd_yaw', label: 'CW pair +Δ%, CCW −Δ%', sublabel: 'Net reaction torque' },
        ],
        zones: [
          { id: 'z_up', label: 'Climb (+Z)', hint: 'Vertical thrust > mg', acceptedItemIds: ['d_clm'], correctNote: 'Equal lift increases altitude smoothly.', wrongNote: 'Raise all four rotors equally to climb.' },
          { id: 'z_pt', label: 'Pitch Forward', hint: 'Tilt thrust vector', acceptedItemIds: ['d_pit'], correctNote: 'Higher rear thrust pitches nose forward.', wrongNote: 'Differential front/rear creates pitch.' },
          { id: 'z_yw', label: 'Yaw Rotation', hint: 'Torque imbalance', acceptedItemIds: ['d_yaw'], correctNote: 'Counter-rotating torque turns heading cleanly.', wrongNote: 'Diagonal motor imbalance controls yaw.' },
        ],
        successSummary: 'Quadcopter 4-motor mixing physics verified.',
      },
      {
        id: 'm18-l5-apps', type: 'applications', title: 'Automated Drone Docks',
        prompt: 'Hands-free solar and utility inspection.',
        applications: [{ title: 'Solar Farm Thermal Patrols', detail: 'Drones launch from RTK pads, flag hot panels, and auto-return for inductive recharge.' }],
        mistakes: [{ title: 'Planning missions without reserve RTL battery', fix: 'Trigger return-to-home at 25–30% remaining state of charge.' }],
      },
    ],
  },
  'm18-l6': {
    lessonId: 'm18-l6',
    tagline: 'Orchestrate UAVs, ground swarms, weather stations, and actuators into one system.',
    activities: [
      {
        id: 'm18-l6-lab', type: 'interactive_lab', title: 'Integrated Multi-Domain Mission Board',
        prompt: 'Complete every subsystem readiness check across weather, UAV, swarm, and irrigation.',
        labKind: 'm18_integrated_auto',
      },
      {
        id: 'm18-l6-tl', type: 'studio_timeline', title: 'End-to-End Autonomous Mission Lifecycle',
        prompt: 'Trace how all CareerPluse modules combine inside one modern autonomous platform.',
        steps: [
          { id: 's1', title: 'Sense & Verify', phase: 'Phase 1', summary: 'Solar weather mast checks wind safety before launch.', technicalDetail: 'LoRaWAN + TLS authenticated telemetry.', metricLabel: 'Wind Gate', metricValue: '< 10 m/s', stateTag: 'info' },
          { id: 's2', title: 'Aerial & Ground Scan', phase: 'Phase 2', summary: 'UAV maps crop stress; swarm rovers verify soil readings.', technicalDetail: 'ROS 2 + Edge AI defect detection.', metricLabel: 'Coverage', metricValue: '100% zone', stateTag: 'info' },
          { id: 's3', title: 'Actuate & Twin Log', phase: 'Phase 3', summary: 'Irrigation valves adjust automatically and archive KPIs in Digital Twin.', technicalDetail: 'Closed-loop verification & alerts.', metricLabel: 'Savings', metricValue: '38% water', stateTag: 'ok' },
        ],
      },
      {
        id: 'm18-l6-connect', type: 'studio_connect', title: 'Unify Aerial, Ground & Cloud Subsystems',
        prompt: 'Link weather safety, UAV aerial mapping, rover swarm, and twin actuation cleanly.',
        nodes: [
          { id: 'u_wx', label: 'Weather Mast', role: 'Wind Gate', column: 0, row: 0 },
          { id: 'u_uav', label: 'Quadcopter UAV', role: 'Thermal Map', column: 1, row: 0 },
          { id: 'u_swm', label: 'Ground Swarm', role: 'Soil Verify', column: 1, row: 1 },
          { id: 'u_vlv', label: 'Agri Valve + Twin', role: 'Closed Loop', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'u_wx', to: 'u_uav', label: 'Go/No-Go' },
          { from: 'u_uav', to: 'u_vlv', label: 'Stress Zones' },
          { from: 'u_swm', to: 'u_vlv', label: 'VWC Confirm' },
        ],
        packetLabel: 'AUTO', successSummary: 'Complete multi-domain autonomous ecosystem synchronized!',
      },
      {
        id: 'm18-l6-3d', type: 'explore_3d_studio', title: 'Inspect the Integrated UAV & RTK Ground Pad',
        prompt: 'Review how aerial autonomy interfaces with precision ground charging infrastructure.',
        modelId: 'quadcopter_drone', modelTitle: 'Master Autonomous System Rig', focusPartId: 'rtk_pad',
        missionHint: 'Click rtk_pad to verify inductive charging & landing tolerance.',
      },
      {
        id: 'm18-l6-apps', type: 'applications', title: 'Program Complete — Master Engineering Stack',
        prompt: 'Complete Module 18 Lab 03, the Assessment, and the final Autonomous Systems Mini Project.',
        applications: [{ title: 'Smart Campus & Agri-Tech Integration', detail: 'Combines embedded electronics, ROS 2, Edge AI, industrial safety, cybersecurity, and Digital Twins.' }],
        mistakes: [{ title: 'No cross-domain fault fallback', fix: 'Each subsystem must fail safely if another domain stops reporting.' }],
        capstoneNote: 'All 18 CareerPluse modules and 108 interactive lessons are now complete!',
      },
    ],
  },
};
