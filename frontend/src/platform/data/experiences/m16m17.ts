import type { LessonExperience } from '../../types/lessonActivities';

export const EXPERIENCES_M16_M17: Record<string, LessonExperience> = {
  // ═══ MODULE 16: Industrial Robotics ═══
  'm16-l1': {
    lessonId: 'm16-l1',
    tagline: 'Program repeatable 6-axis industrial cycles using structured waypoints.',
    activities: [
      {
        id: 'm16-l1-3d', type: 'explore_3d_studio', title: 'Inspect the 6-Axis Industrial Manipulator',
        prompt: 'Orbit, explode, and review the base pedestal, shoulder servo reducer, and vacuum EOAT.',
        modelId: 'industrial_arm_6dof', modelTitle: '6-Axis Industrial Robotic Arm', focusPartId: 'wrist_eoat',
        missionHint: 'Notice how rigid cast links resist deflection under high-speed palletizing loads.',
      },
      {
        id: 'm16-l1-lab', type: 'interactive_lab', title: 'Teach-Pendant Waypoint Sequencer',
        prompt: 'Step through each programmed MOVEJ and MOVEL instruction from HOME to PLACE_PALLET.',
        labKind: 'm16_arm_program',
      },
      {
        id: 'm16-l1-tl', type: 'studio_timeline', title: 'Industrial Cell Startup Sequence',
        prompt: 'Walk through the exact startup handshake before executing production motion cycles.',
        steps: [
          { id: 's1', title: 'Homing & Brakes', phase: 'Step 1', summary: 'Verify all 6 encoders and release holding brakes.', technicalDetail: 'Absolute multi-turn encoders retain zero offset.', metricLabel: 'Axes', metricValue: '6 Ready', stateTag: 'info' },
          { id: 's2', title: 'Dry-Run Slow Check', phase: 'Step 2', summary: 'Trace taught waypoints at 15% speed override.', technicalDetail: 'Confirms fixture & clamp clearances safely.', metricLabel: 'Speed', metricValue: '15%', stateTag: 'info' },
          { id: 's3', title: 'Auto Production', phase: 'Step 3', summary: 'Close perimeter guard and enable full cycle rate.', technicalDetail: 'Continuous interlock supervision active.', metricLabel: 'Mode', metricValue: 'AUTO', stateTag: 'ok' },
        ],
      },
      {
        id: 'm16-l1-flip', type: 'studio_flip_cards', title: 'Coordinate Frames on a 6-Axis Robot',
        prompt: 'Flip each card to distinguish World, Tool, and User frames during teaching.',
        cards: [
          { id: 'f1', tag: 'WORLD', title: 'Base / World Frame', frontSummary: 'Fixed floor reference origin.', principle: 'All axes jog relative to the bolted pedestal X/Y/Z directions.', specs: 'Fixed zero', realWorld: 'Primary frame when lifting crates straight up (+Z).', prosCons: 'Simple until a pallet sits skewed.', glyph: 'plc' },
          { id: 'f2', tag: 'TOOL', title: 'TCP (Tool Center Point)', frontSummary: 'Origin at the suction cup face.', principle: 'Rotates wrist around the workpiece contact tip without translating sideways.', specs: 'Measured via 4-point teach', realWorld: 'Critical for welding torches and glue nozzles.', prosCons: 'Re-teach whenever gripper swaps.', glyph: 'encoder' },
        ],
      },
      {
        id: 'm16-l1-apps', type: 'applications', title: 'Shop-Floor Programming Discipline',
        prompt: 'Why industrial integrators separate approach points from contact points.',
        applications: [{ title: 'CNC Machine Tending', detail: 'Approach points clear chuck doors before slow linear insertion.' }],
        mistakes: [{ title: 'Skipping intermediate lift waypoints', fix: 'Always retract vertically above fixtures before swinging laterally.' }],
      },
    ],
  },
  'm16-l2': {
    lessonId: 'm16-l2',
    tagline: 'Choose joint-space arcs or straight Cartesian paths for cycle speed and safety.',
    activities: [
      {
        id: 'm16-l2-lab', type: 'interactive_lab', title: 'MOVEJ vs MOVEL Speed & Cycle Time',
        prompt: 'Compare arc slews against straight linear paths across 20–100% speed override.',
        labKind: 'm16_joint_motion',
      },
      {
        id: 'm16-l2-ba', type: 'studio_before_after', title: 'Joint Arc vs Linear Approach',
        prompt: 'Toggle to see why tight machine fixtures demand MOVEL.',
        beforeLabel: 'MOVEJ in Fixture', afterLabel: 'MOVEL in Fixture', toggleNote: 'Use MOVEJ in open air; MOVEL near workpieces.',
        beforeTitle: 'Curved TCP Risk', afterTitle: 'Straight-Line Precision',
        beforeSummary: 'Unpredictable curved wrist arc risks clipping vertical jig clamps.',
        afterSummary: 'Tool center point tracks exact vertical path inside narrow slots.',
        metrics: [{ label: 'Clearance Safety', before: 'Collision Risk', after: 'Exact Vector', deltaNote: 'Zero fixture scrapes', better: 'after' }],
        visualKind: 'openloop_vs_pid',
      },
      {
        id: 'm16-l2-dd', type: 'studio_drag_drop', title: 'Select Motion Instruction Per Task',
        prompt: 'Match each factory segment to MOVEJ, MOVEL, or MOVEC.',
        layout: 'zones',
        items: [
          { id: 'm_air', label: 'Wide air transit', sublabel: 'No nearby obstacles' },
          { id: 'm_slot', label: 'Vertical bin insert', sublabel: 'Tight wall clearance' },
          { id: 'm_pipe', label: 'Circular seam weld', sublabel: 'Constant radius bead' },
        ],
        zones: [
          { id: 'z_j', label: 'MOVEJ (PTP)', hint: 'Fastest joint slew', acceptedItemIds: ['m_air'], correctNote: 'MOVEJ minimizes cycle time in open air.', wrongNote: 'Use MOVEJ for obstacle-free transfers.' },
          { id: 'z_l', label: 'MOVEL (Linear)', hint: 'Straight TCP path', acceptedItemIds: ['m_slot'], correctNote: 'MOVEL holds exact vertical insertion paths.', wrongNote: 'Tight slots need straight MOVEL.' },
          { id: 'z_c', label: 'MOVEC (Circular)', hint: 'Smooth arc speed', acceptedItemIds: ['m_pipe'], correctNote: 'MOVEC tracks exact arcs with uniform weld speed.', wrongNote: 'Round seams require circular MOVEC.' },
        ],
        successSummary: 'Motion interpolation modes matched cleanly.',
      },
      {
        id: 'm16-l2-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: Wrist Singularity Physics',
        prompt: 'Expose why J4 and J6 align near J5 = 0° and spike angular velocity.',
        schematic: 'encoder_quadrature', coverLabel: 'Scratch to reveal wrist singularity geometry',
        revealTitle: 'Why J5 = 0° Breaks Linear Motion',
        revealSummary: 'When Joint 4 and Joint 6 become collinear during MOVEL, the inverse Jacobian blows up—demanding infinite wrist speed for tiny TCP steps.',
        revealSpecs: [{ label: 'Trigger', value: 'J5 ≈ 0°', note: 'Collinear axes' }, { label: 'Symptom', value: 'Axis over-speed', note: 'Abrupt wrist flip' }, { label: 'Fix', value: 'Tilt ≥ 10°', note: 'Or switch to MOVEJ' }],
      },
      {
        id: 'm16-l2-apps', type: 'applications', title: 'Welding & Dispensing Paths',
        prompt: 'Where constant TCP speed matters most.',
        applications: [{ title: 'Adhesive Bead Dispensing', detail: 'MOVEL maintains uniform bead thickness across straight aluminum seams.' }],
        mistakes: [{ title: 'Driving MOVEL through a wrist singularity', fix: 'Tilt wrist axis 10° or switch transition segments to MOVEJ.' }],
      },
    ],
  },
  'm16-l3': {
    lessonId: 'm16-l3',
    tagline: 'Coordinate end-of-arm suction confirmation with indexed pallet grids.',
    activities: [
      {
        id: 'm16-l3-lab', type: 'interactive_lab', title: 'Vacuum EOAT Pick-and-Place Cell',
        prompt: 'Toggle vacuum suction pressure and fill all 6 pallet bays sequentially.',
        labKind: 'm16_pick_place',
      },
      {
        id: 'm16-l3-tl', type: 'studio_timeline', title: 'Verified Pick-and-Place Handshake',
        prompt: 'Inspect the sensor confirmation required at every step of a reliable cycle.',
        steps: [
          { id: 's1', title: 'Approach & Dwell', phase: 'Step 1', summary: 'Lower TCP straight down until suction cups compress lightly.', technicalDetail: 'Avoid slamming cups hard onto cartons.', metricLabel: 'Offset', metricValue: '+15 mm', stateTag: 'info' },
          { id: 's2', title: 'Vacuum Seal Verify', phase: 'Step 2', summary: 'Energize solenoid and wait for -60 kPa pressure switch HIGH.', technicalDetail: 'Prevents lifting empty air if box slipped.', metricLabel: 'Seal', metricValue: '-62 kPa', stateTag: 'ok' },
          { id: 's3', title: 'Lift & Index', phase: 'Step 3', summary: 'Retract vertically, transport over next free bay, and vent blow-off.', technicalDetail: 'Quick air puff guarantees crisp release.', metricLabel: 'Cycle', metricValue: '2.8 s', stateTag: 'ok' },
        ],
      },
      {
        id: 'm16-l3-3d', type: 'explore_3d_studio', title: 'Inspect the Pneumatic Vacuum EOAT',
        prompt: 'Rotate around the wrist tool flange to inspect suction cup spacing and mounting plate.',
        modelId: 'industrial_arm_6dof', modelTitle: 'Industrial EOAT Flange & Cups', focusPartId: 'wrist_eoat',
        missionHint: 'Click wrist_eoat to check suction force rating.',
      },
      {
        id: 'm16-l3-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: Venturi Vacuum Generator',
        prompt: 'See how compressed shop air creates negative suction with zero spinning pumps.',
        schematic: 'plc_io_isolation', coverLabel: 'Scratch to reveal pneumatic Venturi flow',
        revealTitle: 'Compressed Air → Instant Vacuum',
        revealSummary: 'Forcing 6 bar air through a constricted Venturi nozzle accelerates flow and drops static pressure below -70 kPa with millisecond solenoid switching.',
        revealSpecs: [{ label: 'Supply Air', value: '5–6 bar', note: 'Dry filtered air' }, { label: 'Vacuum', value: '-65 to -85 kPa', note: 'Safety factor ≥ 2×' }, { label: 'Release', value: 'Blow-off pulse', note: 'Fast carton drop' }],
      },
      {
        id: 'm16-l3-apps', type: 'applications', title: 'End-of-Line Packaging',
        prompt: 'Scaling repeatability to 24/7 factory shifts.',
        applications: [{ title: 'Beverage Case Palletizing', detail: 'Four-cup manifolds stack 18 cartons per minute accurately.' }],
        mistakes: [{ title: 'No vacuum feedback check', fix: 'Always confirm pressure switch before accelerating upward.' }],
      },
    ],
  },
  'm16-l4': {
    lessonId: 'm16-l4',
    tagline: 'Synchronize arm intercept trajectories with moving production conveyors.',
    activities: [
      {
        id: 'm16-l4-lab', type: 'interactive_lab', title: 'Conveyor Tracking Sync Lab',
        prompt: 'Raise belt velocity until it exceeds the safe intercept window and spot the over-speed fault.',
        labKind: 'm16_conveyor_auto',
      },
      {
        id: 'm16-l4-connect', type: 'studio_connect', title: 'Wire Conveyor Tracking Signals',
        prompt: 'Connect encoder feedback and part presence into the robot motion cabinet.',
        nodes: [
          { id: 'k_enc', label: 'Belt Encoder', role: 'Pulse Speed', column: 0, row: 0 },
          { id: 'k_pe', label: 'Photo-Eye Sensor', role: 'Part Trigger', column: 0, row: 1 },
          { id: 'k_rc', label: 'Robot Controller', role: 'Dynamic Offset', column: 1, row: 0 },
          { id: 'k_arm', label: '6-Axis Arm', role: 'Intercept Pick', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'k_enc', to: 'k_rc', label: 'Speed Hz' },
          { from: 'k_pe', to: 'k_rc', label: 'Latch Trigger' },
          { from: 'k_rc', to: 'k_arm', label: 'Track Vector' },
        ],
        packetLabel: 'SYNC', successSummary: 'Dynamic conveyor tracking loop fully connected.',
      },
      {
        id: 'm16-l4-flip', type: 'studio_flip_cards', title: 'Line-Tracking Hardware Essentials',
        prompt: 'Flip each card for encoder resolution and trigger timing tips.',
        cards: [
          { id: 'e1', tag: 'ENC', title: 'Non-Driven Idler Mount', frontSummary: 'Prevents false belt speed.', principle: 'Measuring on the drive drum includes rubber slip; an idler wheel reflects true part motion.', specs: '1024–4096 PPR', realWorld: 'Keeps pick offset inside ±1.0 mm.', prosCons: 'Simple spring-loaded bracket.', glyph: 'encoder' },
          { id: 'e2', tag: 'WIN', title: 'Intercept Queue Buffer', frontSummary: 'Handles multi-part bursts.', principle: 'Controller latches each photo-eye crossing into a FIFO queue tracked by encoder ticks.', specs: 'Up to 32 active parts', realWorld: 'Skips unreachable parts safely rather than crashing.', prosCons: 'Smooth continuous throughput.', glyph: 'plc' },
        ],
      },
      {
        id: 'm16-l4-ba', type: 'studio_before_after', title: 'Indexed Stop-Go vs Continuous Tracking',
        prompt: 'Compare mechanically stopped belts against encoder-synchronized picking.',
        beforeLabel: 'Stop-Go Index', afterLabel: 'Line Tracking', toggleNote: 'Acceleration stops limit throughput and shake parts.',
        beforeTitle: 'Frequent Belt Starts & Jerk', afterTitle: 'Smooth Continuous Motion',
        beforeSummary: 'Stoppers halt product every pick, cutting rate and scuffing delicate packages.',
        afterSummary: 'Robot matches belt speed smoothly mid-flight with zero stoppers.',
        metrics: [{ label: 'Line Rate', before: '28 / min', after: '62 / min', deltaNote: '+121% throughput', better: 'after' }],
        visualKind: 'standby_vs_active',
      },
      {
        id: 'm16-l4-apps', type: 'applications', title: 'High-Speed Food & Parcel Lines',
        prompt: 'Zero-stop continuous picking.',
        applications: [{ title: 'Bakery Packaging', detail: 'Delta and 6-axis robots track moving belts using optical encoders without stopping the line.' }],
        mistakes: [{ title: 'Ignoring encoder slippage', fix: 'Mount tracking encoders on non-driven idler rollers.' }],
      },
    ],
  },
  'm16-l5': {
    lessonId: 'm16-l5',
    tagline: 'Check reach radius, inner singularities, and rated payload before mounting.',
    activities: [
      {
        id: 'm16-l5-lab', type: 'interactive_lab', title: 'Workspace Envelope & Payload Validator',
        prompt: 'Test target distances and tool+part masses against the 1.1 m reach and 10 kg payload spec.',
        labKind: 'm16_workspace_reach',
      },
      {
        id: 'm16-l5-flip', type: 'studio_flip_cards', title: 'Workcell Layout Rules',
        prompt: 'Flip each card for practical mechanical sizing tips.',
        cards: [
          { id: 'c1', tag: 'MASS', title: 'EOAT Counts as Payload', frontSummary: 'Tool mass subtracts from part capacity.', principle: 'A 10 kg arm carrying a 2.5 kg vacuum gripper can lift at most 7.5 kg of product.', specs: 'Check center-of-gravity too', realWorld: 'Overloading causes gearbox overheating and positional droop.', prosCons: 'Size 20–30% margin above worst-case lift.', glyph: 'plc' },
          { id: 'c2', tag: 'REACH', title: 'Inner Dead Zone', frontSummary: 'Avoid targets too close to the waist.', principle: 'Extreme joint bending limits wrist orientation directly above the pedestal.', specs: '0.25–1.10 m sweet spot', realWorld: 'Mount pallet tables cleanly inside 45–85% of max reach.', prosCons: 'Higher stiffness and shorter cycle times.', glyph: 'scada' },
        ],
      },
      {
        id: 'm16-l5-dd', type: 'studio_drag_drop', title: 'Audit Workcell Mechanical Specs',
        prompt: 'Place each payload & reach measurement into Safe Envelope or Over-Spec.',
        layout: 'zones',
        items: [
          { id: 'w_ok1', label: '0.72 m · 6.5 kg total', sublabel: 'Mid-reach sweet spot' },
          { id: 'w_ok2', label: '0.95 m · 8.0 kg total', sublabel: 'Inside rated envelope' },
          { id: 'w_bad1', label: '0.14 m · 4.0 kg total', sublabel: 'Inner dead-zone singularity' },
          { id: 'w_bad2', label: '0.80 m · 12.2 kg total', sublabel: 'Exceeds 10 kg wrist rating' },
        ],
        zones: [
          { id: 'z_safe', label: 'Safe Operating Envelope', hint: '0.25–1.10 m & ≤10 kg', acceptedItemIds: ['w_ok1', 'w_ok2'], correctNote: 'Well inside rated reach and torque limits.', wrongNote: 'Check both reach band and total tool+part mass.' },
          { id: 'z_over', label: 'Rejected / Redesign', hint: 'Dead zone or overload', acceptedItemIds: ['w_bad1', 'w_bad2'], correctNote: 'Flagged before anchor bolts hit concrete.', wrongNote: 'Inner dead zone or >10 kg violates spec.' },
        ],
        successSummary: 'All four workcell reach & payload scenarios audited.',
      },
      {
        id: 'm16-l5-tl', type: 'studio_timeline', title: 'Anchor-Bolt Pre-Install Checklist',
        prompt: 'Confirm zero collisions before bolting a 150 kg manipulator pedestal to concrete.',
        steps: [
          { id: 'p1', title: 'Reach Corner Sweep', phase: 'CAD', summary: 'Verify all 4 pallet corners plus top layer inside 85% reach.', technicalDetail: 'Check wrist pitch clearance too.', metricLabel: 'Margin', metricValue: '≥ 15%', stateTag: 'info' },
          { id: 'p2', title: 'Floor Slab Rating', phase: 'Civil', summary: 'Confirm dynamic overturning torque against anchor pullout rating.', technicalDetail: 'Epoxy chemical anchors standard.', metricLabel: 'Safety', metricValue: '4× factor', stateTag: 'info' },
          { id: 'p3', title: 'Cable Dresspack Check', phase: 'Mech', summary: 'Route air & power hoses so full ±180° J1 sweep never pinches.', technicalDetail: 'Use coiled energy chains.', metricLabel: 'Wear', metricValue: 'Zero pinch', stateTag: 'ok' },
        ],
      },
      {
        id: 'm16-l5-apps', type: 'applications', title: 'Pre-Build CAD Reach Audits',
        prompt: 'Prevent costly anchor-bolt rework.',
        applications: [{ title: 'Fixture Placement', detail: 'Always verify all 12 pallet corners in simulation before bolting steel frames.' }],
        mistakes: [{ title: 'Forgetting gripper length in mass calculation', fix: 'Enter accurate tool mass + CoG offset into controller settings.' }],
      },
    ],
  },
  'm16-l6': {
    lessonId: 'm16-l6',
    tagline: 'Enforce fail-safe dual-channel NC loops, light curtains, and perimeter guarding.',
    activities: [
      {
        id: 'm16-l6-lab', type: 'interactive_lab', title: 'ISO 10218-2 Safety Interlock Simulator',
        prompt: 'Trip the E-stop, light curtain, and fence gate individually to verify Category-0 safe stops.',
        labKind: 'm16_collision_safety',
      },
      {
        id: 'm16-l6-ba', type: 'studio_before_after', title: 'NO vs Dual-Channel NC Safety Wiring',
        prompt: 'Compare unsafe normally-open contacts against fail-safe normally-closed loops.',
        beforeLabel: 'NO Wiring (Unsafe)', afterLabel: 'Dual NC Loop (Safe)', toggleNote: 'A severed cable MUST stop the machine.',
        beforeTitle: 'Silent Cut-Wire Failure', afterTitle: 'Fail-Safe Immediate Halt',
        beforeSummary: 'If a wire snaps on a normally-open E-stop, pressing the button does nothing.',
        afterSummary: 'Any broken wire OR button press immediately opens the loop and cuts servo power.',
        metrics: [{ label: 'Wire-Break Detection', before: 'None', after: 'Instant Stop', deltaNote: 'ISO 13850 compliant', better: 'after' }],
        visualKind: 'no_estop_vs_nc_estop',
      },
      {
        id: 'm16-l6-connect', type: 'studio_connect', title: 'Wire the Dual-Channel Safety Relay Loop',
        prompt: 'Chain E-Stop, Gate Switch, and Light Curtain cleanly into the Safe Torque Off input.',
        nodes: [
          { id: 'sf_es', label: 'E-Stop Pedestal', role: 'Dual NC Contact', column: 0, row: 0 },
          { id: 'sf_lc', label: 'Light Curtain', role: 'OSSD Beam Pair', column: 0, row: 1 },
          { id: 'sf_rl', label: 'Safety Relay', role: 'PLd / Cat 3', column: 1, row: 0 },
          { id: 'sf_sto', label: 'Drive STO Input', role: 'Cuts Servo Power', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'sf_es', to: 'sf_rl', label: 'CH1/CH2 NC' },
          { from: 'sf_lc', to: 'sf_rl', label: 'OSSD Pair' },
          { from: 'sf_rl', to: 'sf_sto', label: 'STO Drop' },
        ],
        packetLabel: 'SAFE', successSummary: 'Fail-safe dual-channel interlock chain validated.',
      },
      {
        id: 'm16-l6-3d', type: 'explore_3d_studio', title: 'Audit Industrial Cell Safety Hardware',
        prompt: 'Locate the dual-channel E-Stop pedestal and robot cabinet clearance zones.',
        modelId: 'industrial_arm_6dof', modelTitle: 'Industrial Safety Cell Audit', focusPartId: 'base_link',
        missionHint: 'Confirm safe reach distance outside guarded swing radius.',
      },
      {
        id: 'm16-l6-apps', type: 'applications', title: 'Real Factory Safety Auditing',
        prompt: 'Safety precedes cycle-time optimization.',
        applications: [{ title: 'Light Curtain Entry Bays', detail: 'Operators swap empty pallets safely while optical beams guard live robot swings.' }],
        mistakes: [{ title: 'Bypassing gate interlocks during tuning', fix: 'Use reduced-speed teach mode with a 3-position enabling switch.' }],
      },
    ],
  },

  // ═══ MODULE 17: Digital Twin Engineering ═══
  'm17-l1': {
    lessonId: 'm17-l1',
    tagline: 'Distinguish static CAD models, live Shadows, and bidirectional Digital Twins.',
    activities: [
      {
        id: 'm17-l1-lab', type: 'interactive_lab', title: 'Model vs Shadow vs Twin Explorer',
        prompt: 'Switch between integration tiers to compare data direction and engineering capability.',
        labKind: 'm17_dt_arch',
      },
      {
        id: 'm17-l1-3d', type: 'explore_3d_studio', title: 'Inspect the Instrumented Turbine Twin',
        prompt: 'Explore the physical rotor, thermal IR camera, and live state mirror console side by side.',
        modelId: 'digital_twin_machine', modelTitle: 'Digital Twin Turbine Cell', focusPartId: 'twin_console',
        liveControls: 'industrial_cell', missionHint: 'Adjust RPM to watch the virtual twin turbine mirror speed live.',
      },
      {
        id: 'm17-l1-dd', type: 'studio_drag_drop', title: 'Classify Real Assets by Twin Maturity',
        prompt: 'Assign each engineering example to Digital Model, Shadow, or True Twin.',
        layout: 'zones',
        items: [
          { id: 't_cad', label: 'Offline STEP assembly', sublabel: 'No live sensors' },
          { id: 't_dash', label: 'Read-only KPI wallboard', sublabel: 'One-way stream' },
          { id: 't_opt', label: 'Auto pitch-tuning turbine', sublabel: 'Closed-loop feedback' },
        ],
        zones: [
          { id: 'z_mod', label: 'Digital Model', hint: 'Manual sync only', acceptedItemIds: ['t_cad'], correctNote: 'Static CAD has no live hardware link.', wrongNote: 'Offline geometry = Digital Model.' },
          { id: 'z_shd', label: 'Digital Shadow', hint: 'Physical → Virtual', acceptedItemIds: ['t_dash'], correctNote: 'Live monitoring without write-back is a Shadow.', wrongNote: 'One-way dashboards = Digital Shadow.' },
          { id: 'z_twn', label: 'Digital Twin', hint: 'Physical ⇄ Virtual', acceptedItemIds: ['t_opt'], correctNote: 'Bidirectional optimization closes the twin loop.', wrongNote: 'True twins feed safe actions back.' },
        ],
        successSummary: 'All three Digital Twin maturity levels distinguished accurately.',
      },
      {
        id: 'm17-l1-flip', type: 'studio_flip_cards', title: 'Core Pillars of a Production Twin',
        prompt: 'Flip each card to see why geometry alone never delivers ROI.',
        cards: [
          { id: 'dt1', tag: 'DATA', title: 'Semantic Asset Schema', frontSummary: 'Standardized tag dictionary.', principle: 'Maps `spindle.vib_rms_mm_s` cleanly across physical PLCs, MQTT, and 3D views.', specs: 'OPC-UA / AAS', realWorld: 'Reuse one twin dashboard across 20 identical machines.', prosCons: 'Upfront naming saves months later.', glyph: 'gateway' },
          { id: 'dt2', tag: 'LOOP', title: 'Safe Write-Back Guards', frontSummary: 'Clamp twin recommendations.', principle: 'Physical PLCs enforce hard min/max speed and temp envelopes before applying advisor setpoints.', specs: 'PLC overrides cloud', realWorld: 'Prevents network hiccups from harming rotors.', prosCons: 'Keeps safety strictly local.', glyph: 'mtls' },
        ],
      },
      {
        id: 'm17-l1-apps', type: 'applications', title: 'Industrial Digital Twin Value',
        prompt: 'Where bidirectional twins repay engineering effort.',
        applications: [{ title: 'Wind Turbine Fleets', detail: 'Twins continuously tune blade pitch angles to reduce fatigue and boost MWh yield.' }],
        mistakes: [{ title: 'Calling a static 3D render a Digital Twin', fix: 'A true twin requires live synchronized telemetry and actionable feedback loops.' }],
      },
    ],
  },
  'm17-l2': {
    lessonId: 'm17-l2',
    tagline: 'Calibrate virtual physics baselines against real sensor envelopes.',
    activities: [
      {
        id: 'm17-l2-lab', type: 'interactive_lab', title: 'Virtual Turbine Baseline Calibration',
        prompt: 'Sweep rotor RPM and mechanical load to inspect predicted stator temperature and vibration.',
        labKind: 'm17_virtual_asset',
      },
      {
        id: 'm17-l2-scratch', type: 'studio_scratch', title: 'Bearing Physics & Thermal Cross-Section',
        prompt: 'Scratch to reveal the monitored wear zones modeled inside rotating machinery twins.',
        schematic: 'bearing_cross_section', coverLabel: 'Scratch to inspect monitored bearing zones',
        revealTitle: 'Physics-Informed Twin Features',
        revealSummary: 'Combining sensor data with physics baselines isolates real faults from normal load changes.',
        revealSpecs: [{ label: 'Baseline Temp', value: '28–68 °C', note: 'Load-compensated' }, { label: 'Nominal Vib', value: '< 2.8 mm/s', note: 'ISO 10816 Zone A/B' }, { label: 'Drift Limit', value: '±5%', note: 'Triggers recalibration' }],
      },
      {
        id: 'm17-l2-ba', type: 'studio_before_after', title: 'Static Threshold vs Load-Normalized Baseline',
        prompt: 'Compare dumb fixed alarms against physics-compensated residual alerts.',
        beforeLabel: 'Fixed 65 °C Alarm', afterLabel: 'Residual (Actual − Model)', toggleNote: 'Healthy machines run hotter at 100% load.',
        beforeTitle: 'False Alarms During Peak Shift', afterTitle: 'Early Real-Fault Detection',
        beforeSummary: 'Heavy production pushes healthy stators past 65 °C, annoying operators into muting alerts.',
        afterSummary: 'Flags +6 °C unexpected rise even at half load—catching cooling blockage days early.',
        metrics: [{ label: 'False Alerts', before: '14 / wk', after: '0.5 / wk', deltaNote: '96% noise cut', better: 'after' }],
        visualKind: 'reactive_vs_predictive',
      },
      {
        id: 'm17-l2-tl', type: 'studio_timeline', title: 'Model Calibration Workflow',
        prompt: 'Align virtual physics constants against real commissioning measurements.',
        steps: [
          { id: 'c1', title: 'Baseline Capture', phase: 'Step 1', summary: 'Log clean sensor runs across 30%, 60%, and 90% load points.', technicalDetail: 'Verify healthy bearing baseline.', metricLabel: 'Samples', metricValue: '10k pts', stateTag: 'info' },
          { id: 'c2', title: 'Fit Coefficients', phase: 'Step 2', summary: 'Tune thermal resistance and damping constants to shrink residuals.', technicalDetail: 'Target RMSE < 1.5 °C.', metricLabel: 'Fit', metricValue: 'R² = 0.98', stateTag: 'info' },
          { id: 'c3', title: 'Monitor Residuals', phase: 'Step 3', summary: 'Track live drift continuously to trigger maintenance or recalibration.', technicalDetail: 'Auto-flags gradual fouling.', metricLabel: 'Drift', metricValue: '±5% band', stateTag: 'ok' },
        ],
      },
      {
        id: 'm17-l2-apps', type: 'applications', title: 'Virtual Commissioning',
        prompt: 'Verify PLC & HMI screens before delivery.',
        applications: [{ title: 'Spindle Test Rigs', detail: 'Run simulated load ramps against real control software weeks before metal cutting.' }],
        mistakes: [{ title: 'Hardcoding fixed alarm limits ignoring RPM', fix: 'Scale expected temperature and vibration baselines with live operating load.' }],
      },
    ],
  },
  'm17-l3': {
    lessonId: 'm17-l3',
    tagline: 'Track round-trip latency, staleness, and sync drift across edge gateways.',
    activities: [
      {
        id: 'm17-l3-lab', type: 'interactive_lab', title: 'Telemetry Sync Latency & Drift Monitor',
        prompt: 'Drag round-trip latency across 10–500 ms to see synchronized vs stale twin states.',
        labKind: 'm17_telemetry_sync',
      },
      {
        id: 'm17-l3-dd', type: 'studio_drag_drop', title: 'Order the Bidirectional Sync Loop',
        prompt: 'Arrange stages from physical sensor sample back to twin-recommended setpoint.',
        layout: 'sequence',
        items: [
          { id: 'd_opt', label: 'Twin Optimizer', sublabel: 'Proposes safe setpoint' },
          { id: 'd_plc', label: 'PLC / Sensor', sublabel: 'Samples RPM & temp' },
          { id: 'd_gw', label: 'OPC-UA Gateway', sublabel: 'Timestamps & normalizes' },
          { id: 'd_mir', label: 'State Mirror', sublabel: 'Updates virtual asset' },
        ],
        zones: [
          { id: 'z1', label: '1. Physical Read', hint: 'Field data source', acceptedItemIds: ['d_plc'], correctNote: 'Every sync cycle starts with real hardware tags.', wrongNote: 'Start at the PLC / sensor.' },
          { id: 'z2', label: '2. Edge Normalize', hint: 'Timestamp framing', acceptedItemIds: ['d_gw'], correctNote: 'Gateways unify OPC-UA/MQTT schemas.', wrongNote: 'Gateway normalizes next.' },
          { id: 'z3', label: '3. Virtual Update', hint: 'Live 3D/model sync', acceptedItemIds: ['d_mir'], correctNote: 'State mirror reconciles predicted vs actual.', wrongNote: 'Update the mirror before optimizing.' },
          { id: 'z4', label: '4. Feedback Loop', hint: 'Closed-loop tuning', acceptedItemIds: ['d_opt'], correctNote: 'Optimizer returns bounded setpoint advice.', wrongNote: 'Optimization closes the loop.' },
        ],
        successSummary: 'Bidirectional Digital Twin sync loop verified.',
      },
      {
        id: 'm17-l3-connect', type: 'studio_connect', title: 'Connect Edge Sync & Time Authority',
        prompt: 'Wire field sensors, NTP clock, and OPC-UA gateway cleanly into the live mirror.',
        nodes: [
          { id: 'sy_ntp', label: 'PTP / NTP Clock', role: 'Time Sync', column: 0, row: 1 },
          { id: 'sy_plc', label: 'Turbine PLC', role: 'Field Tags', column: 0, row: 0 },
          { id: 'sy_gw', label: 'OPC-UA Gateway', role: 'Buffer + TLS', column: 1, row: 0 },
          { id: 'sy_tw', label: 'State Mirror', role: 'Live Twin', column: 2, row: 0 },
        ],
        requiredLinks: [
          { from: 'sy_ntp', to: 'sy_gw', label: 'UTC Epoch' },
          { from: 'sy_plc', to: 'sy_gw', label: '50 Hz Tags' },
          { from: 'sy_gw', to: 'sy_tw', label: 'mTLS Stream' },
        ],
        packetLabel: 'SYNC', successSummary: 'Timestamped, buffered twin sync link established.',
      },
      {
        id: 'm17-l3-flip', type: 'studio_flip_cards', title: 'Synchronization Protocol Comparison',
        prompt: 'Flip each card to match update rate to the right industrial transport.',
        cards: [
          { id: 'p1', tag: 'EDGE', title: 'OPC-UA PubSub', frontSummary: 'Rich industrial metadata.', principle: 'Embeds units, engineering ranges, and data quality flags right beside every sample.', specs: '10–100 ms LAN', realWorld: 'Factory PLC-to-gateway backbone.', prosCons: 'Heavier schema than raw MQTT.', glyph: 'plc' },
          { id: 'p2', tag: 'WAN', title: 'MQTT Sparkplug B', frontSummary: 'Birth/death state awareness.', principle: 'Automatic RBIRTH/DBIRTH packets declare tag sets and mark stale devices offline instantly.', specs: 'Compact protobuf', realWorld: 'Remote turbines & pipelines.', prosCons: 'Survives intermittent cellular links.', glyph: 'mqtt' },
        ],
      },
      {
        id: 'm17-l3-apps', type: 'applications', title: 'Handling Stale Telemetry',
        prompt: 'Never display frozen old data as "live".',
        applications: [{ title: 'Remote Substations', detail: 'Operators rely on heartbeat badges showing exact age of the latest packet.' }],
        mistakes: [{ title: 'Using client receive time instead of device timestamp', fix: 'Always attach monotonic UTC timestamps at the edge sensor.' }],
      },
    ],
  },
  'm17-l4': {
    lessonId: 'm17-l4',
    tagline: 'Fuse vibration RMS and thermal readings into one clear asset health score.',
    activities: [
      {
        id: 'm17-l4-lab', type: 'interactive_lab', title: 'Condition Monitoring Health Index',
        prompt: 'Adjust RMS vibration and bearing temperature to watch asset health drop from green to critical.',
        labKind: 'm17_condition_mon',
      },
      {
        id: 'm17-l4-ba', type: 'studio_before_after', title: 'Run-to-Failure vs Condition-Based Care',
        prompt: 'Toggle to compare unplanned downtime against predictive scheduling.',
        beforeLabel: 'Reactive Repair', afterLabel: 'Condition-Based Twin', toggleNote: 'Maintenance during planned shifts saves huge cost.',
        beforeTitle: 'Emergency Midnight Breakdown', afterTitle: 'Planned Bearing Swap',
        beforeSummary: 'Seized bearings destroy shafts and halt production unexpectedly for 18+ hours.',
        afterSummary: 'Rising 145 Hz vibration triggers a planned 45-minute weekend swap.',
        metrics: [{ label: 'Unplanned Downtime', before: '18 hrs', after: '0 hrs', deltaNote: 'Scheduled maintenance', better: 'after' }],
        visualKind: 'reactive_vs_predictive',
      },
      {
        id: 'm17-l4-scratch', type: 'studio_scratch', title: 'Scratch to Reveal: ISO 10816 Vibration Zones',
        prompt: 'Uncover the standard severity bands used across industrial motors and turbines.',
        schematic: 'bearing_cross_section', coverLabel: 'Scratch to reveal ISO 10816 RMS zones',
        revealTitle: 'Global Rotating-Asset Severity Scale',
        revealSummary: 'Zones A/B signify healthy operation, Zone C warns of emerging degradation requiring planned inspection, and Zone D risks imminent structural damage.',
        revealSpecs: [{ label: 'Zone A (Good)', value: '< 1.8 mm/s', note: 'New / freshly balanced' }, { label: 'Zone C (Alert)', value: '4.5–7.1 mm/s', note: 'Plan bearing swap' }, { label: 'Zone D (Trip)', value: '> 7.1 mm/s', note: 'Emergency shutdown' }],
      },
      {
        id: 'm17-l4-3d', type: 'explore_3d_studio', title: 'Inspect Condition Monitoring Sensor Mounts',
        prompt: 'Check thermal camera alignment and rotating shaft inspection angles on the turbine skid.',
        modelId: 'digital_twin_machine', modelTitle: 'Thermal & Vibration Sensor Rig', focusPartId: 'thermal_cam',
        missionHint: 'Click thermal_cam to review non-contact temperature bounds.',
      },
      {
        id: 'm17-l4-apps', type: 'applications', title: 'Composite Health Scoring',
        prompt: 'Give maintenance teams one actionable KPI.',
        applications: [{ title: 'HVAC Chiller Plants', detail: 'Combine current clamp, pressure, and delta-T into daily reliability rankings.' }],
        mistakes: [{ title: 'Single-metric alerts', fix: 'Cross-check vibration with current/temperature to avoid false alarms during load spikes.' }],
      },
    ],
  },
  'm17-l5': {
    lessonId: 'm17-l5',
    tagline: 'Rehearse overheat, bearing wear, and sensor loss safely inside the twin.',
    activities: [
      {
        id: 'm17-l5-lab', type: 'interactive_lab', title: 'Safe Fault Injection Sandbox',
        prompt: 'Inject overheat, bearing wear, and sensor dropout scenarios to verify twin alert responses.',
        labKind: 'm17_fault_sim',
      },
      {
        id: 'm17-l5-flip', type: 'studio_flip_cards', title: 'Core Fault Signature Library',
        prompt: 'Flip each card to recognize classic rotating-machine faults early.',
        cards: [
          { id: 'c1', tag: 'MECH', title: 'Bearing Inner-Race Wear', frontSummary: 'High-frequency harmonic spikes.', principle: 'Micro-pits produce periodic impacts every shaft revolution.', specs: '> 4.5 mm/s RMS', realWorld: 'Caught weeks before catastrophic seizure.', prosCons: 'Needs accelerometer mounted rigidly near bearing cap.', glyph: 'vibration' },
          { id: 'c2', tag: 'DATA', title: 'Frozen Sensor Dropout', frontSummary: 'Identical repeated reading.', principle: 'Zero variance across 20 consecutive frames signals stuck ADC or dropped link.', specs: 'Stale watchdog timer', realWorld: 'Switches control to safe physics fallback.', prosCons: 'Prevents blind PID runaway.', glyph: 'gateway' },
        ],
      },
      {
        id: 'm17-l5-connect', type: 'studio_connect', title: 'Route Fault Alarms to Safe Escalation',
        prompt: 'Wire anomaly detection through verification into operator alerts and derate control.',
        nodes: [
          { id: 'f_inj', label: 'Sensor Stream', role: 'Vib + Temp + Amps', column: 0, row: 0 },
          { id: 'f_det', label: 'Anomaly Engine', role: 'Residual Check', column: 1, row: 0 },
          { id: 'f_alm', label: 'Operator Alert', role: 'Work Order Ticket', column: 2, row: 0 },
          { id: 'f_drv', label: 'Safe Derate', role: 'Limit Max RPM', column: 2, row: 1 },
        ],
        requiredLinks: [
          { from: 'f_inj', to: 'f_det', label: 'Live Telemetry' },
          { from: 'f_det', to: 'f_alm', label: 'Fault Ticket' },
          { from: 'f_det', to: 'f_drv', label: 'Derate Cmd' },
        ],
        packetLabel: 'ALM', successSummary: 'Automated fault-to-response chain verified.',
      },
      {
        id: 'm17-l5-tl', type: 'studio_timeline', title: 'Chaos-Testing Drill Protocol',
        prompt: 'Verify alarms fire reliably before trusting an automated plant overnight.',
        steps: [
          { id: 'x1', title: 'Inject Synthetic Spike', phase: 'Inject', summary: 'Override twin tag stream with +35 °C stator ramp.', technicalDetail: 'Tagged `sim_fault=true` so KPIs stay clean.', metricLabel: 'Peak', metricValue: '+35 °C', stateTag: 'info' },
          { id: 'x2', title: 'Confirm Alert Latency', phase: 'Verify', summary: 'Measure seconds from threshold breach to operator notification.', technicalDetail: 'Target < 3.0 s end to end.', metricLabel: 'RTT', metricValue: '1.4 s', stateTag: 'info' },
          { id: 'x3', title: 'Clear & Audit', phase: 'Reset', summary: 'Restore healthy stream and confirm auto-recovery log entry.', technicalDetail: 'Prevents stuck latched alarms.', metricLabel: 'Audit', metricValue: 'PASSED', stateTag: 'ok' },
        ],
      },
      {
        id: 'm17-l5-apps', type: 'applications', title: 'Operator Readiness Drills',
        prompt: 'Practice rare emergencies safely.',
        applications: [{ title: 'Grid & Turbine Simulators', detail: 'Teams train recovery steps on injected faults without risking physical assets.' }],
        mistakes: [{ title: 'Only testing happy-path telemetry', fix: 'Validate every alarm rule with repeatable injected fault scenarios.' }],
      },
    ],
  },
  'm17-l6': {
    lessonId: 'm17-l6',
    tagline: 'Optimize energy per unit and cycle speed virtually before touching live PLCs.',
    activities: [
      {
        id: 'm17-l6-lab', type: 'interactive_lab', title: 'What-If Throughput vs Energy Lab',
        prompt: 'Sweep line speed from 50–115% to locate the minimum kWh/unit sweet spot.',
        labKind: 'm17_virtual_opt',
      },
      {
        id: 'm17-l6-ba', type: 'studio_before_after', title: 'Max Speed vs Pareto-Optimal Speed',
        prompt: 'Compare pushing motors at 110% against balanced 78% energy-optimal operation.',
        beforeLabel: '110% Overdrive', afterLabel: '78% Sweet Spot', toggleNote: 'Friction & heat rise quadratically with speed.',
        beforeTitle: 'High Power & Rapid Wear', afterTitle: 'Lowest Cost Per Part',
        beforeSummary: 'Over-driving motors adds +42% electricity cost per unit and doubles bearing wear.',
        afterSummary: 'Cuts energy cost dramatically while keeping stable target shift output.',
        metrics: [{ label: 'Energy / Unit', before: '0.57 kWh', after: '0.42 kWh', deltaNote: '26% saved', better: 'after' }],
        visualKind: 'reactive_vs_predictive',
      },
      {
        id: 'm17-l6-dd', type: 'studio_drag_drop', title: 'Sequence the Virtual What-If Optimization Loop',
        prompt: 'Order the steps from parameter sweep to safe physical deployment.',
        layout: 'sequence',
        items: [
          { id: 'op_dep', label: 'Apply Bounded Setpoint', sublabel: 'PLC-verified deploy' },
          { id: 'op_swp', label: 'Sweep Candidate Speeds', sublabel: '50% → 115% runs' },
          { id: 'op_scr', label: 'Score Multi-KPIs', sublabel: 'kWh, wear & yield' },
          { id: 'op_val', label: 'Check Safety Bounds', sublabel: 'Temp & vib limits' },
        ],
        zones: [
          { id: 'z1', label: '1. Explore', hint: 'Virtual sweep', acceptedItemIds: ['op_swp'], correctNote: 'Test risky speeds strictly in the twin first.', wrongNote: 'Start with virtual sweep.' },
          { id: 'z2', label: '2. Evaluate', hint: 'Compare tradeoffs', acceptedItemIds: ['op_scr'], correctNote: 'Balance output against wear and energy.', wrongNote: 'Score tradeoffs before checking limits.' },
          { id: 'z3', label: '3. Gate Safety', hint: 'Hard constraints', acceptedItemIds: ['op_val'], correctNote: 'Reject any setpoint breaching thermal/ISO limits.', wrongNote: 'Validate safety before deploying.' },
          { id: 'z4', label: '4. Deploy', hint: 'Closed-loop write', acceptedItemIds: ['op_dep'], correctNote: 'Commit bounded setpoint cleanly to PLC.', wrongNote: 'Deploy only after safety checks pass.' },
        ],
        successSummary: 'Virtual optimization loop mastered.',
      },
      {
        id: 'm17-l6-3d', type: 'explore_3d_studio', title: 'Review the Optimized Turbine Twin',
        prompt: 'Sweep RPM inside the live 3D turbine model to inspect steady-state rotor motion.',
        modelId: 'digital_twin_machine', modelTitle: 'Digital Twin Optimization Cell', focusPartId: 'turbine_core',
        liveControls: 'industrial_cell', missionHint: 'Hold RPM near nominal efficiency band.',
      },
      {
        id: 'm17-l6-apps', type: 'applications', title: 'Virtual Trial Rollouts',
        prompt: 'Zero-risk continuous improvement.',
        applications: [{ title: 'Smart Injection Molding', detail: 'Digital twins trim cooling time by 8% while keeping dimensional tolerances intact.' }],
        mistakes: [{ title: 'Maximizing throughput alone ignoring energy cost', fix: 'Evaluate multi-objective KPIs: throughput, wear rate, and kWh per unit.' }],
      },
    ],
  },
};
