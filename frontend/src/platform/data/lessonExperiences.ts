import type { LessonExperience } from '../types/lessonActivities';

export const LESSON_EXPERIENCES: Record<string, LessonExperience> = {
  /* ==================== MODULE 01 ==================== */
  'm1-l1': {
    lessonId: 'm1-l1',
    tagline: 'Voltage pressure, electron flow, and resistance in a closed DC loop',
    activities: [
      {
        id: 'm1-l1-intro',
        type: 'intro',
        title: 'How Electricity Moves in a Closed Loop',
        subtitle: 'Every electronic circuit obeys a continuous path from source through load back to ground.',
        visualKind: 'electron_loop',
        coreTakeaway:
          'Voltage pushes charge, current measures the rate of flow, and resistance regulates how fast charge can move safely.',
        keyMetrics: [
          { label: 'Potential (V)', value: 'Volts', note: 'Energy per unit charge (J/C)' },
          { label: 'Current (I)', value: 'Amps', note: 'Rate of charge flow (C/s)' },
          { label: 'Opposition (R)', value: 'Ohms (Ω)', note: 'Limits current & drops voltage' },
        ],
        bullets: [
          'Without a complete return path to GND (0 V), current cannot flow — that is an open circuit.',
          'Conventional current flows from higher potential (+V) to lower potential (GND); electrons drift opposite.',
          'Power dissipated as heat follows P = V × I, measured in watts (W) or milliwatts (mW).',
        ],
      },
      {
        id: 'm1-l1-explore',
        type: 'explore_3d',
        title: 'Inspect the Basic Loop Components',
        prompt: 'Orbit each component in 3D and click terminal pins to see how power, resistance, and light emitters connect.',
        components: ['supply_5v', 'resistor_220', 'led_red', 'ground_node'],
        callouts: [
          { pin: '+5V', role: 'Voltage Source', note: 'Establishes a regulated 5.0 V electrical potential relative to GND.' },
          { pin: 'A / B', role: 'Non-Polarized', note: 'Resistors work identically in either direction to limit loop current.' },
          { pin: 'Anode (+)', role: 'LED Entry', note: 'Longer lead — must connect toward the higher voltage side.' },
          { pin: 'GND (0 V)', role: 'Return Reference', note: 'Closes the circuit loop so charge returns to the source.' },
        ],
      },
      {
        id: 'm1-l1-cards',
        type: 'flip_cards',
        title: 'Core Electrical Quantities',
        prompt: 'Click each card to flip and reveal the physical equation, engineering intuition, and water analogy.',
        cards: [
          {
            id: 'v',
            tag: 'Quantity 01',
            title: 'Voltage (V)',
            prompt: 'What pushes current through a circuit?',
            explanation: 'Voltage is the electric potential difference between two nodes. Without a voltage difference across a load, net current is zero.',
            formula: 'V = I × R',
            analogy: 'Water pressure created by a pump or elevated tank.',
            svgKind: 'voltage',
          },
          {
            id: 'i',
            tag: 'Quantity 02',
            title: 'Current (I)',
            prompt: 'How do we quantify flowing charge?',
            explanation: 'Current is the rate at which electric charge passes a cross-section per second. LEDs typically run safely between 5 mA and 20 mA.',
            formula: 'I = V / R',
            analogy: 'Gallons per minute flowing through a pipe.',
            svgKind: 'current',
          },
          {
            id: 'r',
            tag: 'Quantity 03',
            title: 'Resistance (R)',
            prompt: 'How do we protect delicate components?',
            explanation: 'Resistance opposes charge flow and converts excess electrical energy into heat, preventing excessive current from destroying LEDs.',
            formula: 'R = V / I',
            analogy: 'A narrow valve or constriction restricting pipe flow.',
            svgKind: 'resistance',
          },
        ],
      },
      {
        id: 'm1-l1-exp',
        type: 'experiment',
        title: 'Ohm’s Law Live Circuit Simulator',
        prompt: 'Sweep the supply voltage and series resistance to observe real-time current, resistor drop, power dissipation, and LED safety.',
        kind: 'ohms_law',
      },
      {
        id: 'm1-l1-apps',
        type: 'applications',
        title: 'Real-World Context & Mistakes',
        prompt: 'See how engineers apply Ohm’s Law daily and the classic pitfalls that burn out hardware on the bench.',
        applications: [
          { title: 'LED Current Limiting', detail: 'Every indicator LED on a PCB pairs with a calculated series resistor to lock current near 10–15 mA.' },
          { title: 'Sensor Voltage Dividers', detail: 'Two resistors convert a changing resistance (LDR or thermistor) into a measurable voltage.' },
          { title: 'Battery Runtime Estimates', detail: 'Dividing battery mAh capacity by measured circuit current predicts real operating life.' },
        ],
        mistakes: [
          { title: 'Wiring an LED directly to 5 V', fix: 'Always place a series resistor (220 Ω–330 Ω for 5 V) in the loop before powering on.' },
          { title: 'Forgetting the ground return', fix: 'Verify a continuous wire back to the exact same GND reference as the supply.' },
          { title: 'Mixing up mA and A in formulas', fix: 'Convert 15 mA to 0.015 A before calculating R = V / I.' },
        ],
      },
    ],
  },

  'm1-l2': {
    lessonId: 'm1-l2',
    tagline: 'Identifying passive components, reading color bands, and assembling your first safe LED loop',
    activities: [
      {
        id: 'm1-l2-explore',
        type: 'explore_3d',
        title: 'Component Gallery Inspection',
        prompt: 'Compare resistors, LEDs, switches, and capacitors in 3D before placing them on a circuit.',
        components: ['resistor_220', 'led_red', 'push_button', 'toggle_switch', 'capacitor_100u'],
        callouts: [
          { pin: 'Bands', role: 'Color Code', note: 'Four color rings encode resistance value and manufacturing tolerance.' },
          { pin: 'Flat Rim', role: 'Cathode (−)', note: 'LED body has a flat edge on the negative side for quick identification.' },
          { pin: '100 µF', role: 'Polarized Cap', note: 'Electrolytic capacitors have a stripe marking the negative leg.' },
        ],
      },
      {
        id: 'm1-l2-scratch',
        type: 'scratch_reveal',
        title: 'Scratch to Decode Resistor Color Bands',
        prompt: 'Scratch across the ceramic resistor sleeve below to reveal what each color band encodes.',
        subject: 'resistor',
        coverLabel: 'Scratch to reveal the 4-band code underneath',
        revealTitle: '220 Ω ±5% (Red · Red · Brown · Gold)',
        revealSummary: 'Read from the side opposite the metallic tolerance band: Digit 1, Digit 2, ×10 Multiplier, and Tolerance.',
        revealSpecs: [
          { label: 'Band 1 (Red)', value: '2', note: 'First significant digit' },
          { label: 'Band 2 (Red)', value: '2', note: 'Second significant digit' },
          { label: 'Band 3 (Brown)', value: '×10¹', note: 'Multiplier → 22 × 10 = 220 Ω' },
          { label: 'Band 4 (Gold)', value: '±5%', note: 'Safe range: 209 Ω to 231 Ω' },
        ],
      },
      {
        id: 'm1-l2-dd',
        type: 'drag_drop',
        title: 'Build the Safe LED Loop',
        prompt: 'Drag (or click) each component into its correct slot in the series loop to energize the LED safely.',
        mode: 'circuit_slots',
        items: [
          { id: 'item_psu', label: '+5V Supply', sublabel: 'Power source', componentId: 'supply_5v' },
          { id: 'item_res', label: '220 Ω Resistor', sublabel: 'Current limiter', componentId: 'resistor_220' },
          { id: 'item_led', label: 'Red LED', sublabel: 'Polarized emitter', componentId: 'led_red' },
          { id: 'item_gnd', label: 'Ground (0 V)', sublabel: 'Return node', componentId: 'ground_node' },
        ],
        slots: [
          { id: 's1', label: 'Slot 1 · Source', hint: 'Supplies regulated potential', acceptedItemId: 'item_psu', explanation: 'The +5V source sets the electrical pressure driving the loop.' },
          { id: 's2', label: 'Slot 2 · Limiter', hint: 'Drops excess voltage', acceptedItemId: 'item_res', explanation: 'The 220 Ω resistor drops 3.0 V so current settles safely at 13.6 mA.' },
          { id: 's3', label: 'Slot 3 · Load', hint: 'Emits light when forward biased', acceptedItemId: 'item_led', explanation: 'The LED converts forward current into visible light (~2.0 V drop).' },
          { id: 's4', label: 'Slot 4 · Return', hint: 'Closes the electrical loop', acceptedItemId: 'item_gnd', explanation: 'GND completes the path back to the power supply reference.' },
        ],
        successSummary: 'Loop energized! With 5.0 V across a 220 Ω resistor + red LED (Vf ≈ 2.0 V), steady current is 13.6 mA — bright and well under the 20 mA rating.',
      },
      {
        id: 'm1-l2-exp',
        type: 'experiment',
        title: 'LED Polarity & Reverse-Bias Test',
        prompt: 'Flip the LED orientation and adjust the supply voltage to see why diodes only conduct in one direction.',
        kind: 'led_polarity',
      },
      {
        id: 'm1-l2-cmp',
        type: 'comparison',
        title: 'Common Component Reference',
        prompt: 'Compare electrical role, polarity rules, and practical datasheet specs across key beginner parts.',
        kind: 'components_compare',
      },
      {
        id: 'm1-l2-apps',
        type: 'applications',
        title: 'Bench Best Practices',
        prompt: 'Professional habits that prevent damaged LEDs and unstable prototypes.',
        applications: [
          { title: 'Status Indicators', detail: 'Power-good, TX/RX serial blink, and fault LEDs on every embedded board.' },
          { title: 'Decoupling Capacitors', detail: '100 µF electrolytic caps smooth sudden current spikes when motors or relays switch.' },
          { title: 'Tactile User Inputs', detail: 'Momentary push buttons wake low-power devices or trigger reset lines.' },
        ],
        mistakes: [
          { title: 'Installing an LED backwards', fix: 'Check both the longer anode lead and the flat notch on the plastic flange.' },
          { title: 'Assuming resistor orientation matters', fix: 'Carbon and metal-film resistors are completely bidirectional.' },
        ],
      },
    ],
  },

  'm1-l3': {
    lessonId: 'm1-l3',
    tagline: 'Seeing beneath the plastic — internal copper spring strips, power rails, and the center isolation gap',
    activities: [
      {
        id: 'm1-l3-explore',
        type: 'explore_3d',
        title: 'Examine the Solderless Breadboard',
        prompt: 'Orbit the breadboard to inspect how the red/blue power rails align alongside the center IC ravine.',
        components: ['breadboard', 'wire_mm', 'resistor_220'],
        callouts: [
          { pin: '+ Rail', role: 'Power Bus', note: 'Runs horizontally along the entire edge for distributing +5 V or +3.3 V.' },
          { pin: '− Rail', role: 'Ground Bus', note: 'Runs horizontally to give every sub-circuit an easy GND connection.' },
          { pin: 'A–E / F–J', role: '5-Hole Strip', note: 'Each vertical group of 5 holes shares a single hidden copper clip.' },
        ],
      },
      {
        id: 'm1-l3-scratch',
        type: 'scratch_reveal',
        title: 'X-Ray Scratch: Inside the Breadboard',
        prompt: 'Scratch away the white plastic top shell to expose the real copper spring strips underneath.',
        subject: 'breadboard',
        coverLabel: 'Scratch away the housing to see internal copper strips',
        revealTitle: 'Hidden Copper Bus Architecture',
        revealSummary: 'Outer rails run horizontally; inner terminal strips run vertically in 5-hole groups split by a non-conductive center trench.',
        revealSpecs: [
          { label: 'Outer + / − Rails', value: 'Horizontal', note: 'Single continuous clip running left-to-right' },
          { label: 'Rows A–E', value: '5 holes linked', note: 'Electrically connected vertically per column' },
          { label: 'Center Gap', value: 'Isolated', note: 'Prevents opposite pins on DIP chips from shorting' },
          { label: 'Rows F–J', value: '5 holes linked', note: 'Isolated from A–E in the same column' },
        ],
      },
      {
        id: 'm1-l3-diag',
        type: 'diagram',
        title: 'Interactive Breadboard Connectivity Map',
        prompt: 'Switch between Normal, Internal Connections, and Simplified views. Click any hole to highlight its full hidden electrical node.',
        kind: 'breadboard_interactive',
      },
      {
        id: 'm1-l3-dd',
        type: 'drag_drop',
        title: 'Place Components Without Shorting',
        prompt: 'Assign each breadboard connection rule to the matching physical zone on a solderless board.',
        mode: 'breadboard_place',
        items: [
          { id: 'bb_rail_p', label: '+5V Jumper', sublabel: 'Power distribution' },
          { id: 'bb_bridge', label: 'Resistor / IC', sublabel: 'Spans two nodes' },
          { id: 'bb_strip', label: 'LED Anode + Res B', sublabel: 'Shared junction' },
          { id: 'bb_rail_n', label: 'GND Return Wire', sublabel: '0 V reference bus' },
        ],
        slots: [
          { id: 'b1', label: 'Top Red Rail (+)', hint: 'Horizontal positive power bus', acceptedItemId: 'bb_rail_p', explanation: 'Feeding +5V into the red rail makes power available at every column.' },
          { id: 'b2', label: 'Across Center Trench (E → F)', hint: 'Two isolated 5-hole strips', acceptedItemId: 'bb_bridge', explanation: 'Straddling the center gap keeps both legs of a resistor or IC electrically separate.' },
          { id: 'b3', label: 'Same Vertical Group (e.g., 5A & 5B)', hint: 'Internally shorted together', acceptedItemId: 'bb_strip', explanation: 'Placing two leads in the same 5-hole strip joins them directly without an extra wire.' },
          { id: 'b4', label: 'Bottom Blue Rail (−)', hint: 'Horizontal ground bus', acceptedItemId: 'bb_rail_n', explanation: 'Returning all cathodes to the blue rail eliminates messy ground wire stacks.' },
        ],
        successSummary: 'Clean breadboard layout achieved — zero accidental shorts across strips and clear power distribution.',
      },
      {
        id: 'm1-l3-apps',
        type: 'applications',
        title: 'Prototyping Discipline',
        prompt: 'Why clean breadboard routing saves hours during debugging.',
        applications: [
          { title: 'Rapid Circuit Iteration', detail: 'Swap resistor values, sensors, or microcontrollers in seconds with zero soldering.' },
          { title: 'Color-Coded Wire Discipline', detail: 'Red for power, black for ground, yellow/blue for signals keeps complex rigs readable.' },
        ],
        mistakes: [
          { title: 'Putting both resistor legs in one column (A5 & E5)', fix: 'That bypasses the resistor completely — bridge across columns or across the center gap.' },
          { title: 'Forcing thick leads into spring clips', fix: 'Use standard 22 AWG solid jumper wires or 0.64 mm square pins to preserve spring tension.' },
        ],
      },
    ],
  },

  'm1-l4': {
    lessonId: 'm1-l4',
    tagline: 'Compare how current and voltage divide across series chains and parallel branches in real time',
    activities: [
      {
        id: 'm1-l4-cmp',
        type: 'comparison',
        title: 'Interactive Series vs Parallel Lab',
        prompt: 'Toggle between Series and Parallel, adjust resistor values, and disconnect a branch to observe live Req, current, and voltage behavior.',
        kind: 'series_parallel',
      },
      {
        id: 'm1-l4-cards',
        type: 'flip_cards',
        title: 'Topology Rules at a Glance',
        prompt: 'Flip both cards to memorize the exact Kirchhoff laws for current and voltage distribution.',
        cards: [
          {
            id: 'ser',
            tag: 'Single Path',
            title: 'Series Circuit Rules',
            prompt: 'What stays constant across every component in series?',
            explanation: 'Current (I) is identical at every point in a single loop. Voltage splits proportionally across each resistor, and total resistance adds directly.',
            formula: 'R_eq = R1 + R2   |   V_total = V1 + V2',
            analogy: 'One narrow hallway — everyone walks through both doors at the same rate.',
            svgKind: 'series',
          },
          {
            id: 'par',
            tag: 'Multiple Branches',
            title: 'Parallel Circuit Rules',
            prompt: 'What happens to total resistance when you add a parallel branch?',
            explanation: 'Each branch receives the full source voltage (V). Total resistance always drops below the smallest branch, and total current is the sum of branch currents.',
            formula: '1/R_eq = 1/R1 + 1/R2   |   I_total = I1 + I2',
            analogy: 'Adding checkout lanes lets more total shoppers pass at once.',
            svgKind: 'parallel',
          },
        ],
      },
      {
        id: 'm1-l4-apps',
        type: 'applications',
        title: 'Where Each Topology Appears',
        prompt: 'Real hardware designs combine series and parallel sections intentionally.',
        applications: [
          { title: 'Home Mains Wiring (Parallel)', detail: 'Every lamp and outlet gets the full line voltage so unplugging one device never turns off the rest.' },
          { title: 'Resistor Voltage Dividers (Series)', detail: 'Two resistors in series step a 5 V signal down to 3.3 V for safe ESP32 input.' },
          { title: 'Multi-Cell Battery Packs', detail: 'Series cells raise voltage (4 × 1.5 V = 6 V); parallel cells increase runtime capacity (mAh).' },
        ],
        mistakes: [
          { title: 'Sharing one resistor between parallel LEDs', fix: 'Give each LED its own series resistor so slight forward-voltage differences do not cause thermal runaway.' },
          { title: 'Expecting parallel Req to increase', fix: 'Adding any parallel path always provides another route for current, lowering Req.' },
        ],
      },
    ],
  },

  'm1-l5': {
    lessonId: 'm1-l5',
    tagline: 'Visualizing DC, AC, digital logic, PWM duty cycles, and continuous analog waveforms',
    activities: [
      {
        id: 'm1-l5-intro',
        type: 'intro',
        title: 'How Information Travels as Voltage',
        subtitle: 'From steady power rails to high-speed pulses that dim LEDs and spin motors.',
        visualKind: 'signals_intro',
        coreTakeaway:
          'Digital signals snap cleanly between 0 V and Vcc; analog signals vary smoothly; PWM fakes analog power using rapid digital switching.',
        keyMetrics: [
          { label: 'Logic HIGH', value: '5V / 3.3V', note: 'Binary 1 (UNO vs ESP32)' },
          { label: 'PWM Range', value: '0 – 100%', note: 'V_avg = V_peak × Duty' },
          { label: 'Analog', value: 'Continuous', note: 'Infinite intermediate levels' },
        ],
        bullets: [
          'Frequency (Hz) counts how many complete cycles occur each second.',
          'Period (T) equals 1 / f — a 500 Hz PWM signal repeats every 2 milliseconds.',
          'Average voltage under PWM scales linearly with the fraction of time spent HIGH (duty cycle).',
        ],
      },
      {
        id: 'm1-l5-diag',
        type: 'diagram',
        title: 'Interactive Signal Waveform Explorer',
        prompt: 'Switch between DC, AC, Digital, and PWM waveforms. Tune frequency, amplitude, and duty cycle to see live V_avg and period calculations.',
        kind: 'signal_waveform',
      },
      {
        id: 'm1-l5-cards',
        type: 'flip_cards',
        title: 'Signal Vocabulary',
        prompt: 'Flip each card to contrast binary logic, pulse-width modulation, and continuous waveforms.',
        cards: [
          {
            id: 'dig',
            tag: 'Discrete',
            title: 'HIGH / LOW Logic',
            prompt: 'How do microcontrollers reject small electrical noise?',
            explanation: 'Digital pins use voltage thresholds. Any clean voltage near Vcc reads as HIGH (1); anything near 0 V reads as LOW (0).',
            formula: 'UNO: 5 V logic   |   ESP32: 3.3 V logic',
            svgKind: 'digital_high_low',
          },
          {
            id: 'pwm',
            tag: 'Switched',
            title: 'PWM Duty Cycle',
            prompt: 'How does a digital pin dim an LED without a DAC?',
            explanation: 'By switching ON and OFF hundreds of times per second faster than the eye can see. 25% duty cycle delivers 25% average power.',
            formula: 'V_avg = V_peak × (Duty / 100)',
            svgKind: 'pwm_duty',
          },
          {
            id: 'ana',
            tag: 'Continuous',
            title: 'Analog Waveforms',
            prompt: 'What kind of signals come from microphones and sensors?',
            explanation: 'Physical phenomena like light, temperature, and sound produce smooth, continuous voltages that an ADC digitizes into integers.',
            formula: 'Step size = V_ref / (2^bits − 1)',
            svgKind: 'analog_wave',
          },
        ],
      },
      {
        id: 'm1-l5-apps',
        type: 'applications',
        title: 'Signals in Real Hardware',
        prompt: 'Every sensor and actuator relies on matching the right signal type.',
        applications: [
          { title: 'LED Dimming & Motor Speed', detail: 'PWM controls brightness and torque with minimal heat loss compared to linear resistors.' },
          { title: 'Hobby Servo Positioning', detail: 'SG90 servos read a 50 Hz PWM signal where 1 ms–2 ms pulse widths set angle from 0° to 180°.' },
          { title: 'Audio & Sensor Telemetry', detail: 'Analog microphones and potentiometers feed ADCs to sample physical quantities cleanly.' },
        ],
        mistakes: [
          { title: 'Confusing PWM with true DC analog voltage', fix: 'An oscilloscope reveals a full-height square wave; only the average power varies.' },
          { title: 'Sending 5 V logic into a 3.3 V pin', fix: 'Always use a level shifter or resistor divider between UNO (5 V) and ESP32 (3.3 V).' },
        ],
      },
    ],
  },

  'm1-l6': {
    lessonId: 'm1-l6',
    tagline: 'Systematic fault isolation with a virtual multimeter — before advancing to the Smart LED capstone',
    activities: [
      {
        id: 'm1-l6-exp',
        type: 'experiment',
        title: 'Fault Diagnosis & Virtual DMM Bench',
        prompt: 'Select different injected circuit faults, inspect multimeter voltage/continuity readings, and verify the engineering fix.',
        kind: 'troubleshoot_fault',
      },
      {
        id: 'm1-l6-scratch',
        type: 'scratch_reveal',
        title: 'Scratch to Inspect Inside an LED',
        prompt: 'Scratch away the epoxy dome to see the internal semiconductor die, anvil, and bond wire that fail under over-current.',
        subject: 'led',
        coverLabel: 'Scratch the epoxy lens to reveal internal LED anatomy',
        revealTitle: 'Internal Semiconductor Die & Bond Wire',
        revealSummary: 'Inside the plastic lens sits a microscopic P-N junction crystal bonded by a hair-thin gold wire to the anode post.',
        revealSpecs: [
          { label: 'Anode Post (+)', value: 'Smaller', note: 'Connected to the tiny bond wire' },
          { label: 'Cathode Cup (−)', value: 'Larger', note: 'Reflective anvil holds the LED crystal' },
          { label: 'Thermal Failure', value: '> 30 mA', note: 'Over-current fuses the gold bond wire open' },
        ],
      },
      {
        id: 'm1-l6-apps',
        type: 'applications',
        title: 'Troubleshooting Playbook & Capstone',
        prompt: 'Adopt this four-step diagnostic sequence on every practical lab, assessment, and Mini Project.',
        applications: [
          { title: '1. Visual & Polarity Sweep', detail: 'Confirm every wire matches a valid terminal and LEDs/capacitors face the right way.' },
          { title: '2. Power Rail Check (DMM V DC)', detail: 'Measure directly between the + rail and − rail before probing individual parts.' },
          { title: '3. Continuity Check (Power OFF)', detail: 'Trace open breaks in jumper wires, breadboard rows, or faulty switches.' },
        ],
        mistakes: [
          { title: 'Measuring resistance on a live circuit', fix: 'Always power down before switching a multimeter to Ω or continuity mode.' },
          { title: 'Changing three things at once', fix: 'Test and revert one hypothesis at a time so you know what solved the fault.' },
        ],
        capstoneNote:
          'Ready to put Module 01 together? Open the Module 01 Mini Project (Smart LED Indicator System) from the sidebar to engineer, wire, and validate your own multi-component circuit.',
      },
    ],
  },

  /* ==================== MODULE 02 ==================== */
  'm2-l1': {
    lessonId: 'm2-l1',
    tagline: 'Inside the ATmega328P microcontroller: clock, memory, power rails, and 5 V I/O architecture',
    activities: [
      {
        id: 'm2-l1-explore',
        type: 'explore_3d',
        title: 'Inspect the Arduino UNO R3',
        prompt: 'Rotate the UNO R3 in 3D and click the USB connector, digital header, analog header, and power rails.',
        components: ['arduino_uno', 'led_red', 'resistor_220'],
        callouts: [
          { pin: 'D0–D13', role: 'Digital I/O', note: '14 pins supporting 5 V input/output; D3, D5, D6, D9, D10, D11 support PWM (~).' },
          { pin: 'A0–A5', role: '10-bit ADC', note: 'Reads continuous 0–5 V voltages as integers from 0 to 1023.' },
          { pin: '5V / 3.3V / GND', role: 'Power Rails', note: 'Onboard regulators feed external sensors and breadboard buses.' },
        ],
      },
      {
        id: 'm2-l1-scratch',
        type: 'scratch_reveal',
        title: 'Scratch to Reveal UNO Pin Functions',
        prompt: 'Scratch across the masked PCB silkscreen to uncover the core hardware blocks around the ATmega328P.',
        subject: 'arduino',
        coverLabel: 'Scratch the silkscreen mask to uncover board blocks',
        revealTitle: 'Arduino UNO R3 Functional Architecture',
        revealSummary: 'Built around the 8-bit ATmega328P running at 16 MHz with 32 KB Flash, 2 KB SRAM, and a built-in USB-to-serial bridge.',
        revealSpecs: [
          { label: 'MCU Core', value: 'ATmega328P', note: '16 MHz clock, 5 V TTL logic' },
          { label: 'Flash / SRAM', value: '32 KB / 2 KB', note: 'Stores sketch code & runtime variables' },
          { label: 'Hardware PWM', value: '6 channels', note: 'Marked with ~ (D3, 5, 6, 9, 10, 11)' },
          { label: 'ADC Precision', value: '10-bit', note: '1024 discrete steps across 0–5 V' },
        ],
      },
      {
        id: 'm2-l1-diag',
        type: 'diagram',
        title: 'Interactive Arduino UNO Pinout Explorer',
        prompt: 'Click any highlighted pin group on the UNO diagram to inspect its exact electrical role, current limit, and capability.',
        kind: 'arduino_pinout',
      },
      {
        id: 'm2-l1-cmp',
        type: 'comparison',
        title: 'Digital vs Analog vs PWM Pins',
        prompt: 'Compare when to pick a standard digital pin, a PWM timer pin, or an analog ADC input.',
        kind: 'digital_analog_pins',
      },
      {
        id: 'm2-l1-intro',
        type: 'intro',
        title: 'Inside the Microcontroller Bus',
        subtitle: 'How CPU, Flash, SRAM, Timers, and GPIO ports coordinate every microsecond.',
        visualKind: 'mcu_architecture',
        coreTakeaway:
          'Your C++ sketch executes sequentially in Flash memory, flipping hardware registers that directly drive voltages on physical copper pins.',
        keyMetrics: [
          { label: 'Clock Speed', value: '16 MHz', note: '16 million cycles per second' },
          { label: 'Pin Limit', value: '20 mA safe', note: '40 mA absolute maximum per pin' },
          { label: 'Logic High', value: '5.0 V', note: 'TTL compatible I/O levels' },
        ],
        bullets: [
          'Flash stores your compiled program permanently even when power is removed.',
          'SRAM holds variables while the board runs — clearing completely on reset.',
          'Hardware timers generate PWM signals accurately in the background.',
        ],
      },
    ],
  },

  'm2-l2': {
    lessonId: 'm2-l2',
    tagline: 'Dual-core 3.3 V processing, 12-bit ADCs, and integrated Wi-Fi / Bluetooth IoT connectivity',
    activities: [
      {
        id: 'm2-l2-explore',
        type: 'explore_3d',
        title: 'Inspect the ESP32 DevKit V1',
        prompt: 'Orbit the ESP32 board and note its shielded RF antenna module, CP2102 USB bridge, and dense GPIO headers.',
        components: ['esp32_devkit', 'oled_display', 'dht11_sensor'],
        callouts: [
          { pin: '3V3', role: 'Strict 3.3 V Logic', note: 'Do NOT apply 5 V directly to ESP32 GPIO pins.' },
          { pin: 'GPIO 32–39', role: 'Input / ADC1', note: 'Reliable 12-bit analog channels (0–4095) even with Wi-Fi active.' },
          { pin: 'GPIO 2', role: 'Built-in LED', note: 'Onboard status LED ideal for first blink verification.' },
        ],
      },
      {
        id: 'm2-l2-diag-pin',
        type: 'diagram',
        title: 'Interactive ESP32 Pinout Explorer',
        prompt: 'Click pins on the ESP32 DevKit diagram to see ADC1/ADC2 status, strapping warnings, and safe output recommendations.',
        kind: 'esp32_pinout',
      },
      {
        id: 'm2-l2-diag-iot',
        type: 'diagram',
        title: 'Wi-Fi & BLE Wireless Architecture',
        prompt: 'Switch between Wi-Fi Telemetry and BLE Direct modes to visualize how the ESP32 links field sensors to dashboards and phones.',
        kind: 'wireless_iot',
      },
      {
        id: 'm2-l2-cmp',
        type: 'comparison',
        title: 'Arduino UNO vs ESP32 DevKit',
        prompt: 'Evaluate clock speed, logic voltage, ADC resolution, memory, and wireless capability side by side.',
        kind: 'uno_vs_esp32',
      },
      {
        id: 'm2-l2-apps',
        type: 'applications',
        title: 'Choosing the Right Board',
        prompt: 'Match microcontroller capabilities to project constraints instead of over-building.',
        applications: [
          { title: 'Smart Home Nodes', detail: 'ESP32 reads temperature sensors and publishes MQTT telemetry over local Wi-Fi.' },
          { title: '5 V Robotics Controllers', detail: 'Arduino UNO pairs seamlessly with legacy 5 V ultrasonic sensors and relay modules.' },
        ],
        mistakes: [
          { title: 'Connecting 5 V sensors straight to ESP32 GPIO', fix: 'Use a resistor voltage divider or bidirectional logic-level shifter.' },
          { title: 'Using input-only pins (GPIO 34–39) as outputs', fix: 'Pins 34, 35, 36, and 39 lack internal output drivers and pull-up resistors.' },
        ],
      },
    ],
  },

  'm2-l3': {
    lessonId: 'm2-l3',
    tagline: 'Configuring data-direction registers and driving real loads from digitalWrite() calls',
    activities: [
      {
        id: 'm2-l3-intro',
        type: 'intro',
        title: 'How a Line of Code Flips a Copper Pin',
        subtitle: 'Mapping pinMode() and digitalWrite() directly to internal transistor switches.',
        visualKind: 'gpio_register',
        coreTakeaway:
          'Every GPIO pin behaves like a software-controlled switch connecting the pin to either Vcc (HIGH) or GND (LOW) — once configured as OUTPUT.',
        keyMetrics: [
          { label: 'HIGH', value: '5.0 V / 3.3 V', note: 'Sources current out to LED' },
          { label: 'LOW', value: '0.0 V', note: 'Sinks pin cleanly to ground' },
          { label: 'Default', value: 'INPUT', note: 'High-impedance until set' },
        ],
        bullets: [
          'Always call pinMode(pin, OUTPUT) inside setup() before writing HIGH or LOW.',
          'Leaving a pin as INPUT causes digitalWrite(pin, HIGH) to enable a weak pull-up instead of driving full current.',
          'External transistors or relays are required for motors drawing more than 20 mA.',
        ],
      },
      {
        id: 'm2-l3-exp',
        type: 'experiment',
        title: 'Live GPIO Output & Code Sync',
        prompt: 'Switch between OUTPUT/INPUT mode and HIGH/LOW logic levels to watch the live code, internal switch diagram, voltage, and LED react.',
        kind: 'gpio_output',
      },
      {
        id: 'm2-l3-cards',
        type: 'flip_cards',
        title: 'Essential Output Functions',
        prompt: 'Flip each card to inspect syntax, parameter behavior, and hardware side effects.',
        cards: [
          {
            id: 'pm',
            tag: 'Setup',
            title: 'pinMode(pin, mode)',
            prompt: 'Why must this run before driving an LED?',
            explanation: 'Configures the pin’s internal direction register as OUTPUT (active driver), INPUT (high-Z reader), or INPUT_PULLUP (internal ~20 kΩ to Vcc).',
            formula: 'pinMode(9, OUTPUT);',
            svgKind: 'pinmode',
          },
          {
            id: 'dw',
            tag: 'Control',
            title: 'digitalWrite(pin, state)',
            prompt: 'What voltage appears on D9 when written HIGH?',
            explanation: 'Connects an OUTPUT pin internally to Vcc (HIGH = 5 V on UNO / 3.3 V on ESP32) or GND (LOW = 0 V).',
            formula: 'digitalWrite(9, HIGH);',
            svgKind: 'digitalwrite',
          },
        ],
      },
      {
        id: 'm2-l3-apps',
        type: 'applications',
        title: 'Digital Output Engineering Tips',
        prompt: 'Reliable habits when driving LEDs, buzzers, and indicator lines.',
        applications: [
          { title: 'Named Pin Constants', detail: 'Use const int LED_PIN = 9; instead of raw numbers so wiring changes take one edit.' },
          { title: 'Logic-Level Debugging', detail: 'Blink a spare status LED at different rates to show firmware state without a laptop.' },
        ],
        mistakes: [
          { title: 'Driving DC motors straight from a GPIO pin', fix: 'High motor current destroys the microcontroller output stage — use a MOSFET or L298N driver.' },
          { title: 'Forgetting pinMode(pin, OUTPUT)', fix: 'The LED will appear barely dim because only the weak internal pull-up supplies current.' },
        ],
      },
    ],
  },

  'm2-l4': {
    lessonId: 'm2-l4',
    tagline: 'Reading tactile switches reliably with pull-up and pull-down resistors — eliminating floating noise',
    activities: [
      {
        id: 'm2-l4-exp',
        type: 'experiment',
        title: 'Pull-Up vs Pull-Down Interactive Circuit',
        prompt: 'Switch between Floating (broken), External Pull-Down, and Internal INPUT_PULLUP modes. Press the button to observe exact pin voltages and digitalRead() logic.',
        kind: 'button_pullup',
      },
      {
        id: 'm2-l4-cards',
        type: 'flip_cards',
        title: 'Mastering Button Input Logic',
        prompt: 'Flip both cards to compare idle voltage, pressed state, and external parts needed.',
        cards: [
          {
            id: 'pup',
            tag: 'Active-LOW',
            title: 'INPUT_PULLUP',
            prompt: 'Why is this the default choice in professional firmware?',
            explanation: 'Uses the microcontroller’s built-in ~20 kΩ resistor to pull the pin cleanly to HIGH when idle. Pressing the button shorts the pin to GND → reads LOW.',
            formula: 'Idle: HIGH (1)   |   Pressed: LOW (0)',
            svgKind: 'pullup',
          },
          {
            id: 'pdn',
            tag: 'Active-HIGH',
            title: 'External Pull-Down',
            prompt: 'When does a button read HIGH when pressed?',
            explanation: 'An external 10 kΩ resistor anchors the pin to GND when released. Pressing connects the pin to Vcc → reads HIGH.',
            formula: 'Idle: LOW (0)   |   Pressed: HIGH (1)',
            svgKind: 'pulldown',
          },
        ],
      },
      {
        id: 'm2-l4-apps',
        type: 'applications',
        title: 'Reliable Switch Interfacing',
        prompt: 'How real products handle noisy mechanical contacts.',
        applications: [
          { title: 'Software Debouncing', detail: 'Wait 20–50 ms after detecting a press to ignore microscopic spring bounce spikes.' },
          { title: 'Emergency Stop & Limit Switches', detail: 'Normally-closed pull-up loops detect broken wires immediately as a fault.' },
        ],
        mistakes: [
          { title: 'Leaving an input pin floating', fix: 'Unanchored pins act like antennas, randomly toggling between HIGH and LOW.' },
          { title: 'Expecting HIGH on INPUT_PULLUP when pressed', fix: 'Active-LOW wiring means a press returns LOW (0).' },
        ],
      },
    ],
  },

  'm2-l5': {
    lessonId: 'm2-l5',
    tagline: 'Bridge the continuous physical world and integer firmware with PWM output and ADC quantization',
    activities: [
      {
        id: 'm2-l5-exp',
        type: 'experiment',
        title: 'PWM Dimming & ADC Quantization Lab',
        prompt: 'Slide the potentiometer knob to see real-time 10-bit (UNO) vs 12-bit (ESP32) ADC counts, PWM duty cycle, live waveform, and simulated LED brightness.',
        kind: 'pwm_adc',
      },
      {
        id: 'm2-l5-apps',
        type: 'applications',
        title: 'Closed-Loop Sensor-to-Actuator Design',
        prompt: 'How ADC input and PWM output form the backbone of embedded control systems.',
        applications: [
          { title: 'Automatic Night Lights', detail: 'Map an LDR voltage divider on A0 directly to LED PWM brightness on D9.' },
          { title: 'Fan Speed Control', detail: 'Read a thermistor via ADC and raise PWM duty cycle smoothly as temperature climbs.' },
          { title: 'Servo Positioning', detail: 'Potentiometer angle read on A0 controls robotic arm angle via timer pulses.' },
        ],
        mistakes: [
          { title: 'Using analogWrite() on a non-PWM pin', fix: 'On UNO, only D3, D5, D6, D9, D10, and D11 support smooth hardware PWM.' },
          { title: 'Using 1023 instead of 4095 on ESP32', fix: 'Always match the ADC divisor to your board’s bit depth (10-bit = 1023, 12-bit = 4095).' },
        ],
      },
    ],
  },

  'm2-l6': {
    lessonId: 'm2-l6',
    tagline: 'Write, compile, and execute real embedded C++ sketches with live Serial Monitor telemetry',
    activities: [
      {
        id: 'm2-l6-exp',
        type: 'experiment',
        title: 'Live Embedded C++ Sandbox',
        prompt: 'Edit setup() and loop(), switch between Arduino UNO and ESP32 timing presets, and run your sketch against the built-in C++ runtime and Serial Monitor.',
        kind: 'code_sandbox',
      },
      {
        id: 'm2-l6-apps',
        type: 'applications',
        title: 'Firmware Engineering Habits',
        prompt: 'Write readable, debuggable sketches ready for the Module 02 assessment and Mini Project.',
        applications: [
          { title: 'Serial Telemetry Debugging', detail: 'Print pin values and loop states with Serial.println() to verify math before blaming hardware.' },
          { title: 'Non-Blocking Timing (millis)', detail: 'Avoid long delay() calls in real robots so buttons and sensors remain responsive.' },
        ],
        mistakes: [
          { title: 'Missing semicolons or mismatched braces', fix: 'Read the compiler line number directly — most syntax errors occur on or just above that line.' },
          { title: 'Forgetting Serial.begin(9600) in setup()', fix: 'Initialize the UART peripheral before calling Serial.println().' },
        ],
        capstoneNote:
          'You are ready to test your mastery! Open the Module 02 Practical Assessment or jump into the Interactive Mini Project from the sidebar.',
      },
    ],
  },

  /* =========================================================================
   * MODULE 03 — SENSORS & SMART DETECTION
   * ========================================================================= */
  'm3-l1': {
    lessonId: 'm3-l1',
    tagline: 'Measure non-contact distance with 40 kHz acoustic bursts, echo Time-of-Flight, and angle deflection',
    activities: [
      {
        id: 'm3-l1-intro',
        type: 'intro',
        title: 'How Ultrasonic Rangefinders See with Sound',
        subtitle: 'Time-of-Flight physics behind the HC-SR04 transducer pair',
        visualKind: 'signals_intro',
        coreTakeaway: 'Send a 10 µs TRIG pulse, measure how long ECHO stays HIGH, and divide the round-trip distance by 2.',
        keyMetrics: [
          { label: 'Carrier Frequency', value: '40 kHz', note: 'Above human hearing (~20 kHz)' },
          { label: 'Speed of Sound', value: '343 m/s', note: '0.0343 cm/µs at 20 °C' },
          { label: 'Operating Range', value: '2–400 cm', note: 'Optimal inside ±15° cone' },
        ],
        bullets: [
          'TX transducer converts an electrical pulse into an 8-cycle ultrasonic pressure wave.',
          'Echo returns to RX only when the target surface reflects sound back within the cone.',
          'Steeply angled or soft foam targets absorb or deflect echoes, causing timeout readings.',
        ],
      },
      {
        id: 'm3-l1-lab',
        type: 'interactive_lab',
        title: '3D Ultrasonic Rangefinder Bench',
        prompt: 'Slide the obstacle distance, tilt its surface angle past ±35°, toggle the TX/RX wave visualization, and click HC-SR04 pins to inspect wiring roles.',
        labKind: 'ultrasonic_3d',
      },
      {
        id: 'm3-l1-3d',
        type: 'explore_3d',
        title: 'Inspect the HC-SR04 Module in 3D',
        prompt: 'Orbit around the ultrasonic rangefinder and click VCC, TRIG, ECHO, and GND to review voltage and timing rules.',
        components: ['hc_sr04'],
        callouts: [
          { pin: 'VCC', role: '5V Supply', note: 'Powers the dual transducer drive amplifier.' },
          { pin: 'TRIG', role: 'Input Pulse', note: 'Hold HIGH for 10 µs to launch a 40 kHz burst.' },
          { pin: 'ECHO', role: 'Output Pulse', note: 'Stays HIGH for round-trip acoustic travel time.' },
          { pin: 'GND', role: 'Ground', note: 'Common 0V reference tied to Arduino GND.' },
        ],
      },
      {
        id: 'm3-l1-apps',
        type: 'applications',
        title: 'Real-World Ultrasonic Engineering',
        prompt: 'Where acoustic sensing excels—and mistakes to avoid before launching Lab 01.',
        applications: [
          { title: 'Autonomous Robot Bumpers', detail: 'Prevents collisions without physical contact or sensitivity to room lighting.' },
          { title: 'Smart Tank Level Sensing', detail: 'Measures liquid height from above without submerging electronics.' },
        ],
        mistakes: [
          { title: 'Forgetting to divide by 2', fix: 'Echo time counts outbound + return travel; divide by 2 for one-way distance.' },
          { title: 'Ignoring 5V echo on 3.3V MCUs', fix: 'Use a resistor voltage divider before connecting HC-SR04 ECHO to an ESP32.' },
        ],
        capstoneNote: 'Launch Practical Lab 01 — Measure Obstacle Distance to wire and program an HC-SR04 on your Arduino UNO.',
      },
    ],
  },

  'm3-l2': {
    lessonId: 'm3-l2',
    tagline: 'Test surface reflectivity, photodiode response, and comparator threshold tuning on active IR modules',
    activities: [
      {
        id: 'm3-l2-intro',
        type: 'intro',
        title: 'Active Infrared Reflection & Thresholding',
        subtitle: 'Why matte black absorbs while white and foil bounce 940 nm beams',
        visualKind: 'signals_intro',
        coreTakeaway: 'IR modules compare reflected photodiode voltage (AO) against a potentiometer threshold to produce a crisp digital output (DO).',
        keyMetrics: [
          { label: 'Emitter Wavelength', value: '940 nm', note: 'Invisible near-infrared LED' },
          { label: 'Comparator IC', value: 'LM393', note: 'Converts AO level to DO HIGH/LOW' },
          { label: 'Typical Range', value: '2–30 cm', note: 'Depends on surface albedo' },
        ],
        bullets: [
          'White paper and metallic foil reflect strong IR signals back to the dark photodiode.',
          'Matte black surfaces absorb energy, reducing reflected signal strength dramatically.',
          'Adjusting the onboard trim pot tunes sensitivity for your target material.',
        ],
      },
      {
        id: 'm3-l2-lab',
        type: 'interactive_lab',
        title: '3D Infrared Reflectivity & Comparator Lab',
        prompt: 'Switch target materials, move the obstacle closer or farther, and turn the comparator threshold potentiometer to watch DO toggle cleanly.',
        labKind: 'ir_sensor_3d',
      },
      {
        id: 'm3-l2-cards',
        type: 'flip_cards',
        title: 'IR Signal Conditioning Concepts',
        prompt: 'Flip each card to reinforce analog vs digital IR outputs.',
        cards: [
          {
            id: 'm3-l2-c1',
            tag: 'Digital DO',
            title: 'Comparator Trigger Output',
            prompt: 'When does DO flip from HIGH to LOW?',
            explanation: 'Whenever the reflected photodiode signal crosses the threshold voltage set by the blue trimmer potentiometer.',
            svgKind: 'digital_high_low',
          },
          {
            id: 'm3-l2-c2',
            tag: 'Analog AO',
            title: 'Continuous Reflectivity Curve',
            prompt: 'Why read AO instead of DO on a line follower?',
            explanation: 'Analog readings distinguish shades of gray and edge position smoothly for proportional steering.',
            svgKind: 'analog_wave',
          },
        ],
      },
      {
        id: 'm3-l2-apps',
        type: 'applications',
        title: 'Field Deployment Tips for IR Modules',
        prompt: 'Prevent ambient light interference in real prototypes.',
        applications: [
          { title: 'Line-Following Arrays', detail: 'Detects dark tape lines on bright white competition tracks.' },
          { title: 'Conveyor Part Counters', detail: 'Triggers crisp digital edges as cartons pass the emitter.' },
        ],
        mistakes: [
          { title: 'Using outdoors in direct sunlight', fix: 'Sunlight contains strong 940 nm IR; shield sensors or use modulated 38 kHz IR.' },
        ],
      },
    ],
  },

  'm3-l3': {
    lessonId: 'm3-l3',
    tagline: 'Compare DHT11 and DHT22 side by side in 3D with real range clamping and live telemetry plots',
    activities: [
      {
        id: 'm3-l3-lab',
        type: 'interactive_lab',
        title: '3D DHT11 vs DHT22 Climate Chamber',
        prompt: 'Push temperature below 0 °C or above 50 °C and humidity past 80 %RH to see where DHT11 clamps while DHT22 keeps tracking smoothly.',
        labKind: 'env_sensors_3d',
      },
      {
        id: 'm3-l3-3d',
        type: 'explore_3d',
        title: 'Inspect DHT22 Climate Sensor Pins',
        prompt: 'Orbit the white perforated DHT22 enclosure and click VCC, DATA/SIG, and GND.',
        components: ['dht22_sensor', 'dht11_sensor'],
        callouts: [
          { pin: 'VCC', role: '3.3–5V Power', note: 'Compatible with both Arduino UNO and ESP32.' },
          { pin: 'SIG', role: 'Single-Wire Data', note: 'Bidirectional serial bus; often paired with a 10 kΩ pull-up.' },
          { pin: 'GND', role: 'Ground', note: 'Common 0V reference.' },
        ],
      },
      {
        id: 'm3-l3-apps',
        type: 'applications',
        title: 'Selecting the Right Climate Sensor',
        prompt: 'Match sensor tolerance to your environment before starting Practical Lab 02.',
        applications: [
          { title: 'Cold-Chain Freezers', detail: 'Use DHT22 (−40 °C minimum) whenever sub-zero telemetry is required.' },
          { title: 'Indoor Desk Stations', detail: 'DHT11 handles basic room comfort ranges (0–50 °C) at minimal cost.' },
        ],
        mistakes: [
          { title: 'Polling too fast', fix: 'Wait ≥1 s between DHT11 reads and ≥2 s between DHT22 reads.' },
        ],
        capstoneNote: 'Launch Practical Lab 02 — Calibrate Environment Sensors to apply gain and offset correction in code.',
      },
    ],
  },

  'm3-l4': {
    lessonId: 'm3-l4',
    tagline: 'Explore passive infrared Fresnel cones, walking motion triggers, hold timers, and thermal false positives',
    activities: [
      {
        id: 'm3-l4-intro',
        type: 'intro',
        title: 'Passive Infrared Motion Sensing (HC-SR501)',
        subtitle: 'Why PIR sensors emit nothing and detect moving heat gradients',
        visualKind: 'signals_intro',
        coreTakeaway: 'A dual-slot pyroelectric crystal behind a faceted Fresnel dome triggers HIGH only when a warm object crosses segments.',
        keyMetrics: [
          { label: 'Detection Range', value: '3–7 m', note: 'Adjustable via sensitivity trim pot' },
          { label: 'Hold Time', value: '0.3–300 s', note: 'Keeps output HIGH after trigger' },
          { label: 'Output Logic', value: '3.3V HIGH', note: 'Directly safe for UNO & ESP32' },
        ],
        bullets: [
          'Stationary warm objects do not trigger PIR because both differential slots see equal heat.',
          'HVAC vents, space heaters, and sunlit curtains cause false triggers by shifting IR gradients.',
        ],
      },
      {
        id: 'm3-l4-lab',
        type: 'interactive_lab',
        title: '3D PIR Fresnel Dome & Motion Zone Lab',
        prompt: 'Walk the articulated figure through the detection cone, adjust sensitivity/range, and toggle the heater source to trigger a false positive.',
        labKind: 'pir_motion_3d',
      },
      {
        id: 'm3-l4-apps',
        type: 'applications',
        title: 'Smart Occupancy & Security Integration',
        prompt: 'Best practices for dependable PIR placement.',
        applications: [
          { title: 'Automatic Corridor Lighting', detail: 'Combines motion latching with an ambient light check to cut wasted power.' },
          { title: 'Intrusion Alarm Panels', detail: 'Pairs PIR sensors with door reed switches for multi-zone verification.' },
        ],
        mistakes: [
          { title: 'Aiming directly at radiators or windows', fix: 'Angle the dome away from rapid thermal drafts and direct sunlight.' },
        ],
      },
    ],
  },

  'm3-l5': {
    lessonId: 'm3-l5',
    tagline: 'Model LDR resistance curves, voltage dividers, 10-bit vs 12-bit ADC counts, and shadow alerts',
    activities: [
      {
        id: 'm3-l5-lab',
        type: 'interactive_lab',
        title: '3D Light & Shadow Proximity Bench',
        prompt: 'Adjust the overhead lamp brightness, slide the shadow blocker over the LDR, and compare 10-bit UNO vs 12-bit ESP32 ADC readouts.',
        labKind: 'light_proximity_3d',
      },
      {
        id: 'm3-l5-cards',
        type: 'flip_cards',
        title: 'Voltage Divider & ADC Resolution',
        prompt: 'Flip both cards to master analog light measurement.',
        cards: [
          {
            id: 'm3-l5-c1',
            tag: 'Divider',
            title: 'Why Pair an LDR with 10 kΩ?',
            prompt: 'Why can’t a microcontroller read ohms directly?',
            explanation: 'ADC pins measure voltage. A fixed resistor converts changing LDR resistance into a clean 0–V_in voltage swing.',
            formula: 'V_out = V_in × R_fixed / (R_ldr + R_fixed)',
            svgKind: 'resistance',
          },
          {
            id: 'm3-l5-c2',
            tag: 'ADC Bits',
            title: '10-bit vs 12-bit Scaling',
            prompt: 'Why does mid-scale read 512 on UNO and 2048 on ESP32?',
            explanation: 'UNO has 1,024 steps (0–1023) across 5V, while ESP32 has 4,096 steps (0–4095) across 3.3V.',
            svgKind: 'analog_wave',
          },
        ],
      },
      {
        id: 'm3-l5-apps',
        type: 'applications',
        title: 'Optical Sensing & Alert Circuits',
        prompt: 'Ready to wire a live alert system in Practical Lab 03.',
        applications: [
          { title: 'Automatic Streetlights', detail: 'Switches relays ON smoothly as twilight drops lux below threshold.' },
          { title: 'Display Auto-Dimming', detail: 'Samples room illuminance to balance screen legibility and battery life.' },
        ],
        mistakes: [
          { title: 'Reusing 512 threshold on ESP32', fix: 'Scale thresholds properly (50% on 12-bit ESP32 is ~2048, not 512).' },
        ],
        capstoneNote: 'Launch Practical Lab 03 — Trigger Motion or Light Alerts to build and verify a live warning circuit.',
      },
    ],
  },

  'm3-l6': {
    lessonId: 'm3-l6',
    tagline: 'Capture noisy sensor samples, tune linear offset and gain, and minimize RMSE error',
    activities: [
      {
        id: 'm3-l6-intro',
        type: 'intro',
        title: 'From Raw Drift to Calibrated Telemetry',
        subtitle: 'Correcting zero-offset bias and slope gain error with linear regression',
        visualKind: 'signals_intro',
        coreTakeaway: 'Two parameters — gain (slope) and offset (intercept) — bring drifted real-world sensors back onto the reference line.',
        keyMetrics: [
          { label: 'Model', value: 'g·x + b', note: 'Linear two-point calibration' },
          { label: 'Metric', value: 'RMSE', note: 'Lower root-mean-square error = better fit' },
          { label: 'Best Practice', value: 'Multi-Point', note: 'Sample low, mid, and high range' },
        ],
        bullets: [
          'Constant bias shifts the entire curve vertically (fixed by adjusting offset).',
          'Gain error tilts the slope relative to ideal (fixed by adjusting multiplier gain).',
        ],
      },
      {
        id: 'm3-l6-lab',
        type: 'interactive_lab',
        title: 'Interactive Sensor Calibration Workshop',
        prompt: 'Collect noisy readings, manually adjust Offset and Gain to lower RMSE, then test Auto-Fit to compare against the least-squares solution.',
        labKind: 'sensor_calibration',
      },
      {
        id: 'm3-l6-apps',
        type: 'applications',
        title: 'Calibration Across Robotics & IoT',
        prompt: 'Complete Module 03 by applying calibration in your Assessment and Smart Environmental Monitoring System.',
        applications: [
          { title: 'Drone IMU Calibration', detail: 'Removes accelerometer bias before flight stabilization.' },
          { title: 'Industrial Process Sensors', detail: 'Maintains certified accuracy over months of thermal cycling.' },
        ],
        mistakes: [
          { title: 'Single-point calibration when slope drifts', fix: 'Always verify at least two separated reference points across the full span.' },
        ],
        capstoneNote: 'You have finished all 6 Module 03 lessons! Open the Module 03 Assessment or the Smart Environmental Monitoring System Mini Project.',
      },
    ],
  },

  /* =========================================================================
   * MODULE 04 — MOTORS & ACTUATORS
   * ========================================================================= */
  'm4-l1': {
    lessonId: 'm4-l1',
    tagline: 'Explore a 3D cutaway brushed DC motor: polarity flip, load torque, back-EMF, and stall current',
    activities: [
      {
        id: 'm4-l1-intro',
        type: 'intro',
        title: 'Inside a Brushed DC Motor',
        subtitle: 'Magnetic fields, copper armature windings, brushes, and split-ring commutation',
        visualKind: 'electron_loop',
        coreTakeaway: 'Supply voltage drives armature current against winding resistance and opposing back-EMF; reversing polarity reverses shaft direction.',
        keyMetrics: [
          { label: 'Speed Law', value: 'RPM ∝ V', note: 'Droops slightly under load torque' },
          { label: 'Torque Law', value: 'τ = Kt · I', note: 'Directly proportional to current' },
          { label: 'Stall Risk', value: 'E_b = 0V', note: 'Current spikes to V / R_a' },
        ],
        bullets: [
          'Stator magnets create a stationary N→S field across the spinning iron armature.',
          'The split-ring commutator reverses coil current every half-turn so torque stays continuous.',
          'Higher mechanical load slows RPM, lowers back-EMF, and sharply raises current draw.',
        ],
      },
      {
        id: 'm4-l1-lab',
        type: 'interactive_lab',
        title: '3D Brushed DC Motor Cutaway Lab',
        prompt: 'Sweep voltage from −12V to +12V, click Flip Polarity, add mechanical load torque, and click the red/black terminals to inspect them.',
        labKind: 'dc_motor_3d',
      },
      {
        id: 'm4-l1-apps',
        type: 'applications',
        title: 'DC Motor Sizing & Protection',
        prompt: 'Avoid common power-stage failures in mobile robots.',
        applications: [
          { title: 'Differential-Drive Chassis', detail: 'Two geared brushed DC motors provide agile forward, reverse, and pivot control.' },
          { title: 'Pumps & Cooling Fans', detail: 'Continuous high-speed rotation with simple PWM throttling.' },
        ],
        mistakes: [
          { title: 'Wiring a motor to an Arduino pin', fix: 'Microcontroller pins max out at ~20–40 mA; always use an H-bridge or MOSFET driver.' },
          { title: 'Omitting flyback diodes', fix: 'Inductive voltage spikes destroy switching transistors when a motor turns off.' },
        ],
      },
    ],
  },

  'm4-l2': {
    lessonId: 'm4-l2',
    tagline: 'Command an SG90 servo in 3D via 500–2500 µs PWM frames and observe live gear-train slewing',
    activities: [
      {
        id: 'm4-l2-lab',
        type: 'interactive_lab',
        title: '3D SG90 Servo & 50 Hz Pulse Lab',
        prompt: 'Sweep angle or raw pulse width (µs), click 0° / 90° / 180° presets, watch the translucent gears slew, and click the Brown/Red/Orange leads.',
        labKind: 'servo_sg90_3d',
      },
      {
        id: 'm4-l2-cards',
        type: 'flip_cards',
        title: 'Servo Timing Essentials',
        prompt: 'Flip each card to lock down 50 Hz servo control.',
        cards: [
          {
            id: 'm4-l2-c1',
            tag: 'Pulse Map',
            title: '500 µs → 1500 µs → 2500 µs',
            prompt: 'What angles do these pulse widths produce?',
            explanation: '500 µs = 0° (left limit), 1500 µs = 90° (center), 2500 µs = 180° (right limit), repeating every 20 ms.',
            svgKind: 'pwm_duty',
          },
          {
            id: 'm4-l2-c2',
            tag: 'Feedback',
            title: 'Internal Potentiometer Loop',
            prompt: 'How does a servo know when to stop turning?',
            explanation: 'A built-in potentiometer coupled to the output gear reports shaft angle to the control IC inside the housing.',
            svgKind: 'analog_wave',
          },
        ],
      },
      {
        id: 'm4-l2-apps',
        type: 'applications',
        title: 'Precision Angular Actuation',
        prompt: 'Ready to wire a live motor driver in Practical Lab 01.',
        applications: [
          { title: 'Robotic Grippers & Joints', detail: 'Holds target wrist and finger angles automatically against gravity.' },
          { title: 'Pan-Tilt Sensor Heads', detail: 'Sweeps ultrasonic or camera modules smoothly across a 180° room arc.' },
        ],
        mistakes: [
          { title: 'Powering large servos off USB 5V', fix: 'Use an external regulated 5V/6V supply sharing GND with the Arduino.' },
        ],
        capstoneNote: 'Launch Practical Lab 01 — Set DC Motor Speed and Direction to wire an L298N H-bridge and DC motor live.',
      },
    ],
  },

  'm4-l3': {
    lessonId: 'm4-l3',
    tagline: 'Energize four stator coils in Full-Step, Half-Step, and Microstep sequences in 3D',
    activities: [
      {
        id: 'm4-l3-lab',
        type: 'interactive_lab',
        title: '3D Stepper Stator & Sequence Lab',
        prompt: 'Switch between Full (4), Half (8), and Micro (16) step modes, pause to single-step one pulse at a time, reverse direction, and follow the live matrix.',
        labKind: 'stepper_motor_3d',
      },
      {
        id: 'm4-l3-3d',
        type: 'explore_3d',
        title: 'Inspect the 28BYJ-48 Stepper Motor',
        prompt: 'Orbit the geared stepper motor and click IN1–IN4 coil leads.',
        components: ['stepper_28byj'],
        callouts: [
          { pin: 'IN1', role: 'Coil A Phase', note: 'First stator winding drive input.' },
          { pin: 'IN2', role: 'Coil B Phase', note: 'Second stator winding drive input.' },
          { pin: 'IN3', role: 'Coil C Phase', note: 'Third stator winding drive input.' },
          { pin: 'IN4', role: 'Coil D Phase', note: 'Fourth stator winding drive input.' },
        ],
      },
      {
        id: 'm4-l3-apps',
        type: 'applications',
        title: 'Where Stepper Precision Wins',
        prompt: 'Positioning without optical encoders—ready for Practical Lab 02.',
        applications: [
          { title: '3D Printers & CNC Axes', detail: 'Exact repeatable micro-positioning across thousands of discrete steps.' },
          { title: 'Automated Pan/Dial Instruments', detail: 'Smooth indexing with holding torque when stopped.' },
        ],
        mistakes: [
          { title: 'Driving step rate above torque limit', fix: 'Ramp step frequency gradually to prevent missed steps under inertia.' },
        ],
        capstoneNote: 'Launch Practical Lab 02 — Set Servo Angle to wire and command an SG90 servo on the 3D workbench.',
      },
    ],
  },

  'm4-l4': {
    lessonId: 'm4-l4',
    tagline: 'Inspect the 3D L298N Dual H-Bridge PCB and trace switch states for Forward, Reverse, Brake, and Coast',
    activities: [
      {
        id: 'm4-l4-intro',
        type: 'intro',
        title: 'H-Bridge Power Stage Architecture',
        subtitle: 'Safe bidirectional motor switching from 5V microcontroller logic',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Diagonal switch pairs (S1+S4 or S3+S2) reverse current through a motor cleanly without moving relays.',
        keyMetrics: [
          { label: 'Channels', value: '2 Bridges', note: 'Drives 2 DC motors or 1 stepper' },
          { label: 'Supply Range', value: '5–35 V', note: 'Up to 2 A per channel' },
          { label: 'Modes', value: '4 States', note: 'Fwd, Rev, Active Brake, Coast' },
        ],
        bullets: [
          'ENA / ENB accept PWM signals to modulate speed independently of direction.',
          'Never leave both top and bottom switches ON on the same vertical leg (shoot-through short).',
        ],
      },
      {
        id: 'm4-l4-lab',
        type: 'interactive_lab',
        title: '3D L298N Board & H-Bridge Switch Lab',
        prompt: 'Toggle Forward, Reverse, Active Brake, and Coast to watch live switch states and current direction arrows; click terminals on the 3D L298N PCB.',
        labKind: 'motor_driver_3d',
      },
      {
        id: 'm4-l4-apps',
        type: 'applications',
        title: 'Driver Selection & Grounding Rules',
        prompt: 'Prevent brownouts and erratic switching in real robots.',
        applications: [
          { title: 'Dual-Motor Rover Control', detail: 'One L298N powers left and right drive motors independently for skid steering.' },
          { title: 'Bipolar Stepper Driving', detail: 'Bridges A and B energize two stepper coils with full current reversal.' },
        ],
        mistakes: [
          { title: 'Missing common GND jumper', fix: 'Always tie battery GND, L298N GND, and Arduino GND together.' },
        ],
      },
    ],
  },

  'm4-l5': {
    lessonId: 'm4-l5',
    tagline: 'Combine PWM duty cycle, direction logic, acceleration ramps, and live embedded C++ driving a 3D rotor',
    activities: [
      {
        id: 'm4-l5-lab',
        type: 'interactive_lab',
        title: 'Motor Speed & Direction Control Station',
        prompt: 'Adjust PWM duty cycle, acceleration ramp, or direction — or edit the Arduino C++ sketch and hit Run Code to drive the 3D rotor live.',
        labKind: 'motor_control_station',
      },
      {
        id: 'm4-l5-apps',
        type: 'applications',
        title: 'Smooth Velocity Control Practices',
        prompt: 'Ready to wire and sequence a stepper motor in Practical Lab 03.',
        applications: [
          { title: 'Warehouse AGV Ramping', detail: 'Soft start/stop profiles prevent cargo tipping and battery voltage sag.' },
          { title: 'Variable-Flow Fluid Pumps', detail: 'PWM adjusts flow rate cleanly with high electrical efficiency.' },
        ],
        mistakes: [
          { title: 'Instant direction flips at 100% duty', fix: 'Ramp speed down or briefly brake before reversing polarity.' },
        ],
        capstoneNote: 'Launch Practical Lab 03 — Drive a Stepper Sequence to wire a 28BYJ-48 stepper through an L298N driver.',
      },
    ],
  },

  'm4-l6': {
    lessonId: 'm4-l6',
    tagline: 'Tune Kp, Ki, and Kd gains on a live motor plant and compare Open-Loop drift vs Closed-Loop recovery',
    activities: [
      {
        id: 'm4-l6-intro',
        type: 'intro',
        title: 'Why Closed-Loop Feedback Beats Open-Loop Guessing',
        subtitle: 'Proportional, Integral, and Derivative action in real robotics',
        visualKind: 'gpio_register',
        coreTakeaway: 'Open-loop control cannot see disturbances; closed-loop PID measures error continuously and drives it toward zero.',
        keyMetrics: [
          { label: 'Kp (Proportional)', value: 'Present', note: 'Fast initial response' },
          { label: 'Ki (Integral)', value: 'Past', note: 'Removes steady-state droop' },
          { label: 'Kd (Derivative)', value: 'Future', note: 'Damps overshoot & ringing' },
        ],
        bullets: [
          'Start with Kp alone to feel proportional speed droop under load.',
          'Add Ki slowly to pull steady-state RPM cleanly onto the target line.',
          'Add modest Kd to calm overshoot when stepping targets rapidly.',
        ],
      },
      {
        id: 'm4-l6-lab',
        type: 'interactive_lab',
        title: 'Live Open-Loop vs PID Control Dashboard',
        prompt: 'Press Apply Load Disturbance in Open-Loop mode, then switch to Closed-Loop PID and tune Kp, Ki, and Kd to minimize tracking error.',
        labKind: 'feedback_pid',
      },
      {
        id: 'm4-l6-apps',
        type: 'applications',
        title: 'PID Control in Production Robotics',
        prompt: 'Finish Module 04 by completing the Module 04 Assessment and Automatic Robotics Motor Controller Mini Project.',
        applications: [
          { title: 'Drone Flight Controllers', detail: 'Cascaded PID loops run hundreds of times per second to stay level in wind gusts.' },
          { title: 'Self-Balancing Robots', detail: 'Maintains upright tilt continuously against pushes and floor slopes.' },
        ],
        mistakes: [
          { title: 'Excessive Ki causing oscillation', fix: 'Clamp integral windup and keep Ki modest relative to Kp.' },
        ],
        capstoneNote: 'You have completed all 6 Module 04 lessons! Open the Module 04 Assessment or launch the Automatic Robotics Motor Controller Mini Project.',
      },
    ],
  },

  // === MODULE 05: ROBOTICS MECHANICAL SYSTEMS ===
  'm5-l1': {
    lessonId: 'm5-l1',
    tagline: 'Inspect aluminum vs cast acrylic decks, solve Centre of Gravity balance, and sequence double-deck chassis hardware',
    activities: [
      {
        id: 'm5-l1-intro',
        type: 'intro',
        title: 'Structural Frame & Centre of Gravity',
        subtitle: 'Why chassis stiffness and mass placement decide traction, acceleration, and tip resistance',
        visualKind: 'signals_intro',
        coreTakeaway: 'Keeping heavy components low and centered inside the wheel-caster support polygon prevents wheel lift, caster drag, and braking pitch-over.',
        keyMetrics: [
          { label: 'Aluminum 6061-T6', value: '340 g', note: '2.5 kg payload, high torsional rigidity' },
          { label: 'Cast Acrylic 3 mm', value: '185 g', note: '0.8 kg payload, fast laser-cut iteration' },
          { label: 'Support Margin', value: 'Low CoG', note: 'Battery centered near drive axle' },
        ],
        bullets: [
          'Double-deck frames isolate high-current motor wiring on the bottom bay from sensitive logic and IMU sensors above.',
          'Center-of-gravity formula: x_CoG = Σ(mᵢ · xᵢ) / Σmᵢ — shifting a 250 g pack by 40 mm noticeably changes wheel load.',
        ],
      },
      {
        id: 'm5-l1-explore',
        type: 'explore_3d',
        title: 'Inspect the 3D Chassis Sub-Assembly',
        prompt: 'Orbit both structural plates and the brass standoff spacer to examine slotted mounting patterns, cutouts, and deck clearance.',
        components: ['chassis_aluminum', 'chassis_acrylic', 'standoff_spacer'],
        callouts: [
          { pin: 'Motor Rails', role: 'Lower Deck Slots', note: 'Slotted M3 cutouts allow wheelbase tuning and TT bracket alignment.' },
          { pin: 'Brass Standoffs', role: 'Inter-Deck Spacing', note: '25 mm hex spacers create room for battery packs and L298N heatsinks.' },
          { pin: 'Wire Pass-Through', role: 'Central Grommet Cutout', note: 'Routes motor leads vertically away from rotating rubber tires.' },
          { pin: 'Caster Flange', role: 'Rear Stability Point', note: '4-bolt M3 pattern keeps the swivel caster square to the floor.' },
        ],
      },
      {
        id: 'm5-l1-drag',
        type: 'drag_drop',
        title: 'Place Chassis Loads for Optimal Stability',
        prompt: 'Match each mechanical subsystem to its proper structural bay to keep CoG low and wiring isolated.',
        mode: 'circuit_slots',
        items: [
          { id: 'bat_pack', label: 'Battery Pack (250 g)', sublabel: 'Heaviest mass', colorSwatch: '#D4A843' },
          { id: 'mcu_board', label: 'MCU & Sensor Deck', sublabel: 'Clean logic', colorSwatch: '#0284C7' },
          { id: 'standoff', label: 'M3 Brass Standoffs', sublabel: '25 mm hex risers', colorSwatch: '#B45309' },
          { id: 'drive_motors', label: 'TT Drive Motors', sublabel: 'Traction axle', colorSwatch: '#141414' },
        ],
        slots: [
          { id: 'slot_axle', label: 'Lower Axle Center', hint: 'Heavy low mass', acceptedItemId: 'bat_pack', explanation: 'Centering the battery low near the axle maximizes traction and reduces tipping torque.' },
          { id: 'slot_side', label: 'Under-Deck Side Brackets', hint: 'Direct floor contact', acceptedItemId: 'drive_motors', explanation: 'Mounting drive motors symmetrically gives straight tracking and even wheel normal force.' },
          { id: 'slot_riser', label: 'Four Corner Pillars', hint: 'Deck separation', acceptedItemId: 'standoff', explanation: 'Hex standoffs lock both decks parallel and resist twisting under payload.' },
          { id: 'slot_upper', label: 'Upper Top Plate', hint: 'Clean EMF zone', acceptedItemId: 'mcu_board', explanation: 'Placing the microcontroller high and unobstructed keeps USB, buttons, and sensors easy to access.' },
        ],
        successSummary: 'Optimal double-deck mass layout confirmed: low CoG, clean EMI separation, and balanced axle loading.',
      },
      {
        id: 'm5-l1-lab',
        type: 'interactive_lab',
        title: '3D Robot Chassis & CoG Lab',
        prompt: 'Switch between aluminum and acrylic decks, slide Explode View to verify clearance, and drag the battery pack position to inspect real-time CoG and stability margin.',
        labKind: 'robot_chassis_3d',
      },
      {
        id: 'm5-l1-apps',
        type: 'applications',
        title: 'Frame Engineering in the Field',
        prompt: 'Apply these structural rules before launching Practical Lab 01.',
        applications: [
          { title: 'Warehouse AMRs', detail: 'Low CNC aluminum belly trays carry heavy LiFePO4 packs beneath the drive wheel center.' },
          { title: 'Competition Prototypes', detail: 'Laser-cut acrylic lets teams validate sensor geometry before committing to milled metal.' },
          { title: 'Inspection Rovers', detail: 'Tubular standoffs and gusset plates prevent flex across uneven ramps and joints.' },
        ],
        mistakes: [
          { title: 'Top-heavy battery mounting', fix: 'Drop the battery pack to the lower deck inside the wheel-caster triangle.' },
          { title: 'Over-tightening bolts on acrylic', fix: 'Use stainless steel washers and nyloc nuts to avoid cracking PMMA edges.' },
        ],
        capstoneNote: 'Next: Assemble your own balanced platform in Practical Lab 01 — Assemble a Mobile Chassis.',
      },
    ],
  },

  'm5-l2': {
    lessonId: 'm5-l2',
    tagline: 'Compare 2WD, 4WD, and omni concepts, calculate ωL/ωR turning radii, and drive live differential trajectories in 3D',
    activities: [
      {
        id: 'm5-l2-intro',
        type: 'intro',
        title: 'Differential Drive & Wheel Kinematics',
        subtitle: 'Converting independent left/right wheel speeds into linear velocity and heading rate',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Linear velocity v = r(ωR + ωL)/2 and yaw rate ω = r(ωR − ωL)/L link physical wheel radius and track width directly to robot path.',
        keyMetrics: [
          { label: 'Track Width (L)', value: '140–180 mm', note: 'Wider L improves yaw precision' },
          { label: 'Zero-Radius Turn', value: 'ωL = −ωR', note: 'Spins cleanly on axle midpoint' },
          { label: 'Wheel Scrub', value: '2WD Low', note: '4WD skid-steer trades drag for grip' },
        ],
        bullets: [
          'Doubling wheel radius doubles linear speed at the same motor RPM but halves tractive pushing force (F = τ / r).',
          'For constant unequal speeds, the instantaneous center of curvature (ICC) lies at R = (L/2) · (ωR + ωL)/(ωR − ωL).',
        ],
      },
      {
        id: 'm5-l2-explore',
        type: 'explore_3d',
        title: 'Inspect Drive Wheels, TT Motor & Caster',
        prompt: 'Rotate the drive wheel, TT geared motor, and swivel caster to inspect shaft flats, tire tread, and trailing offset geometry.',
        components: ['robot_wheel', 'tt_gear_motor', 'caster_wheel'],
        callouts: [
          { pin: 'D-Flat Shaft', role: 'Positive Torque Coupling', note: 'Prevents slip between motor output and wheel hub under braking.' },
          { pin: 'Rubber Tread', role: 'Friction Surface', note: 'High μ contact band prevents wheelspin on smooth lab tiles.' },
          { pin: 'Trailing Offset', role: 'Passive Caster Alignment', note: 'Offset pivot lets the caster automatically align behind motion direction.' },
        ],
      },
      {
        id: 'm5-l2-cards',
        type: 'flip_cards',
        title: 'Drivetrain Physics Flip Cards',
        prompt: 'Tap each card to check the exact differential-drive equation, analogy, and trade-off.',
        cards: [
          {
            id: 'm5-l2-c1',
            tag: 'Forward Travel',
            title: 'Matched Wheel Velocity',
            prompt: 'What path does a robot trace when ωL equals ωR?',
            explanation: 'Both wheels cover identical arc lengths per second, cancelling yaw rate (ω = 0) for straight travel.',
            formula: 'v = r · ω  |  ω_yaw = 0',
            analogy: 'Rowing a boat with equal force on both oars.',
            svgKind: 'series',
          },
          {
            id: 'm5-l2-c2',
            tag: 'Turning Arc',
            title: 'Turning Radius (R)',
            prompt: 'How do unequal left/right speeds curve a trajectory?',
            explanation: 'The faster outer wheel sweeps a larger arc; the ratio of speed sum to difference sets the curve radius.',
            formula: 'R = (L/2) · (ωR + ωL) / (ωR − ωL)',
            analogy: 'Car wheels taking different path lengths around a roundabout.',
            svgKind: 'parallel',
          },
          {
            id: 'm5-l2-c3',
            tag: 'Force vs Speed',
            title: 'Wheel Diameter Trade-Off',
            prompt: 'Why can oversized wheels make motors overheat on ramps?',
            explanation: 'A larger lever arm radius r cuts pushing force F = τ / r, demanding higher current to climb the same slope.',
            formula: 'F_drive = τ_wheel / r',
            analogy: 'Starting a bicycle in top gear vs low climbing gear.',
            svgKind: 'resistance',
          },
        ],
      },
      {
        id: 'm5-l2-lab',
        type: 'interactive_lab',
        title: '3D Locomotion & Differential Drive Lab',
        prompt: 'Toggle between 2WD+caster and 4WD skid-steer platforms, adjust wheel radius and ωL/ωR speeds, and inspect real-time velocity, turning radius, and ground trajectory trails.',
        labKind: 'locomotion_drive_3d',
      },
      {
        id: 'm5-l2-apps',
        type: 'applications',
        title: 'Selecting a Robot Drivetrain',
        prompt: 'Match wheel count and caster geometry to floor friction and turning demands.',
        applications: [
          { title: 'Hospital & Office Delivery', detail: '2WD + rear caster minimizes rolling scrub and extends battery runtime on smooth floors.' },
          { title: 'All-Terrain Rovers', detail: '4WD skid-steer distributes weight over four driven contact patches to cross thresholds.' },
          { title: 'Agile Warehouse Shuttles', detail: 'Omni and mecanum wheels enable sideways docking without wide turning aisles.' },
        ],
        mistakes: [
          { title: 'Caster height mismatch', fix: 'Measure exact ground clearance so both drive wheels stay firmly loaded without rocking.' },
          { title: 'Ignoring left/right motor mismatch', fix: 'Calibrate individual PWM scale factors or add wheel encoders for dead-straight runs.' },
        ],
      },
    ],
  },

  'm5-l3': {
    lessonId: 'm5-l3',
    tagline: 'Inspect involute spur gears, calculate compound ratios with stage losses, and spin meshed gear trains in 3D',
    activities: [
      {
        id: 'm5-l3-intro',
        type: 'intro',
        title: 'Gear Trains, Torque Multiplication & Efficiency',
        subtitle: 'Trading high shaft RPM for usable lifting torque across single and compound stages',
        visualKind: 'gpio_register',
        coreTakeaway: 'Every external gear mesh reverses rotation direction and drops ~8–15% efficiency to sliding friction — real output torque is τ_in × i × η^n.',
        keyMetrics: [
          { label: 'Gear Ratio (i)', value: 'Z_out / Z_in', note: 'e.g., 36T / 12T = 3:1 reduction' },
          { label: 'Speed Law', value: 'RPM_out = RPM_in / i', note: 'Higher torque always runs slower' },
          { label: 'Module Match', value: 'm = d / Z', note: 'Mating gears MUST share identical module' },
        ],
        bullets: [
          'Two-stage compound gearboxes (i = i₁ · i₂) hit high reduction ratios in compact frames without giant output gears.',
          'Center distance between mating spur gears equals m · (Z₁ + Z₂) / 2.',
        ],
      },
      {
        id: 'm5-l3-explore',
        type: 'explore_3d',
        title: 'Examine Spur Gears, Compound Box & Bearings',
        prompt: 'Inspect the 12T pinion, 36T spoked driven gear, compound gearbox housing, and 608ZZ deep-groove ball bearing.',
        components: ['spur_gear_small', 'spur_gear_large', 'compound_gearbox', 'bearing_608'],
        callouts: [
          { pin: 'Involute Teeth', role: 'Constant Velocity Mesh', note: 'Curved tooth flanks maintain uniform speed ratio across contact.' },
          { pin: '5-Spoke Relief', role: 'Low Rotational Inertia', note: 'Reduces mass on the large 36T wheel for faster acceleration.' },
          { pin: '608ZZ Bearing', role: 'Radial Load Support', note: 'Steel balls cut friction compared to bare shaft-in-plate holes.' },
        ],
      },
      {
        id: 'm5-l3-drag',
        type: 'drag_drop',
        title: 'Build a 2-Stage Compound Reduction Train',
        prompt: 'Order each mechanical element from motor input shaft to high-torque output shaft.',
        mode: 'circuit_slots',
        items: [
          { id: 'in_pinion', label: '12T Input Pinion', sublabel: 'Motor shaft driver', colorSwatch: '#D4A843' },
          { id: 'mid_wheel', label: '36T / 12T Cluster', sublabel: 'Shared layshaft', colorSwatch: '#141414' },
          { id: 'out_gear', label: '36T Output Gear', sublabel: 'Final driven stage', colorSwatch: '#0284C7' },
          { id: 'bear', label: '608ZZ Bearing Pair', sublabel: 'Low-friction support', colorSwatch: '#737373' },
        ],
        slots: [
          { id: 's1', label: 'Stage 1 Driver', hint: 'Fastest shaft', acceptedItemId: 'in_pinion', explanation: 'The small 12T pinion mounts on the motor shaft to turn the larger stage-1 driven gear.' },
          { id: 's2', label: 'Intermediate Layshaft', hint: 'Reverses direction once', acceptedItemId: 'mid_wheel', explanation: 'A 36T gear rigidly keyed to a second 12T pinion multiplies ratios (3:1 × 3:1 = 9:1).' },
          { id: 's3', label: 'Final Output Shaft', hint: 'Same direction as input', acceptedItemId: 'out_gear', explanation: 'Two external meshes flip direction twice, restoring input sense at 9× ideal torque.' },
          { id: 's4', label: 'Sideplate Bores', hint: 'Prevents binding', acceptedItemId: 'bear', explanation: 'Ball bearings keep tooth center distance rigid while minimizing friction losses.' },
        ],
        successSummary: '9:1 compound gearbox staged cleanly! With η = 0.90/stage, actual output torque is 9 × 0.81 = 7.29× input.',
      },
      {
        id: 'm5-l3-lab',
        type: 'interactive_lab',
        title: '3D Gears & Torque Simulator',
        prompt: 'Switch between Single Pair and 2-Stage Compound modes, vary tooth counts and efficiency per stage, and read live RPM, direction arrow, and real torque.',
        labKind: 'gears_torque_3d',
      },
      {
        id: 'm5-l3-apps',
        type: 'applications',
        title: 'Mechanical Transmission Sizing',
        prompt: 'Use real derated torque math when selecting motors and gears in Practical Lab 02.',
        applications: [
          { title: 'Manipulator Shoulders', detail: 'High gear reductions hold heavy arm segments against gravity with compact motors.' },
          { title: 'Autonomous Winches & Lifts', detail: 'Worm and planetary stages multiply torque densely without wide housings.' },
        ],
        mistakes: [
          { title: 'Mixing different gear modules', fix: 'Always match tooth module (pitch) so teeth roll cleanly without jamming.' },
          { title: 'Ignoring friction derating', fix: 'Include η^n in torque budgets — a 3-stage box at 85%/stage keeps only 61% ideal torque.' },
        ],
        capstoneNote: 'Next: Test 12T/36T and compound drivetrains in Practical Lab 02 — Compare Gear Ratios.',
      },
    ],
  },

  'm5-l4': {
    lessonId: 'm5-l4',
    tagline: 'Compare revolute vs prismatic joints, inspect a 6-DOF manipulator wrist, and actuate joints with real limits',
    activities: [
      {
        id: 'm5-l4-intro',
        type: 'intro',
        title: 'Joint Architecture & Degrees of Freedom',
        subtitle: 'Combining rotational hinges and linear slides to reach any 3D pose',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Three joints locate a wrist point in space (X, Y, Z); three orthogonal wrist joints orient the gripper tool (roll, pitch, yaw).',
        keyMetrics: [
          { label: 'Revolute (R)', value: '1 Rotational', note: 'Hinge or waist turret axis (θ)' },
          { label: 'Prismatic (P)', value: '1 Linear', note: 'Sliding rail/leadscrew axis (d)' },
          { label: '6-DOF Full Pose', value: '3 Pos + 3 Ori', note: 'Arbitrary target angle & point' },
        ],
        bullets: [
          'Each added joint expands reachability but introduces extra servo mass, compliance, and gravity torque on earlier joints.',
          'Always set software joint limits 3–5° inside physical hard stops to prevent servo stall damage.',
        ],
      },
      {
        id: 'm5-l4-explore',
        type: 'explore_3d',
        title: 'Inspect Joints, Gripper & 6-DOF Arm',
        prompt: 'Orbit each mechanical joint module to identify bearing pivots, linear rail screws, and parallel gripper fingers.',
        components: ['revolute_joint', 'prismatic_joint', 'end_effector_gripper', 'robot_arm_6dof'],
        callouts: [
          { pin: 'Clevis Yoke', role: 'Revolute Pivot', note: 'Supports both sides of the hinge shaft so heavy links do not twist.' },
          { pin: 'T8 Leadscrew', role: 'Prismatic Actuator', note: 'Converts rotary motor steps into accurate straight-line slide travel.' },
          { pin: 'Parallel Jaws', role: 'End-Effector', note: 'Geared jaws keep fingertips parallel while clamping irregular objects.' },
        ],
      },
      {
        id: 'm5-l4-cards',
        type: 'flip_cards',
        title: 'Degrees of Freedom Design Cards',
        prompt: 'Flip each card to match robot architecture with real industrial tasks.',
        cards: [
          {
            id: 'm5-l4-c1',
            tag: '2-DOF Planar',
            title: 'Two-Link Plane Arm',
            prompt: 'Where can a 2-DOF revolute arm move its tool?',
            explanation: 'Inside a single vertical or horizontal plane — great for compact drawing rigs and simple sorters.',
            formula: 'Pose = (x, y)',
            analogy: 'Your elbow and shoulder moving strictly along a tabletop.',
            svgKind: 'voltage',
          },
          {
            id: 'm5-l4-c2',
            tag: '3-DOF Spatial',
            title: 'Waist + Shoulder + Elbow',
            prompt: 'What does adding a rotating waist turret unlock?',
            explanation: 'Turns the 2D planar reach crescent into a full 3D dome covering X, Y, and Z positions.',
            formula: 'Pose = (x, y, z)',
            analogy: 'Swiveling a desk lamp base while tilting its upper arms.',
            svgKind: 'current',
          },
          {
            id: 'm5-l4-c3',
            tag: '6-DOF Dexterity',
            title: 'Full Position + Orientation',
            prompt: 'Why do welding robots need three extra wrist joints?',
            explanation: 'To hold a tool at any roll, pitch, and yaw angle around a fixed tip position without moving the arm base.',
            formula: 'Pose = (x, y, z, r, p, y)',
            analogy: 'Reaching inside a toolbox and rotating a screwdriver smoothly.',
            svgKind: 'pwm_duty',
          },
        ],
      },
      {
        id: 'm5-l4-lab',
        type: 'interactive_lab',
        title: '3D Articulated Arm & DOF Lab',
        prompt: 'Switch between 2-DOF, 3-DOF, and 6-DOF configurations, sweep every joint slider, open/close the parallel gripper, and track live end-effector coordinates.',
        labKind: 'dof_arm_3d',
      },
      {
        id: 'm5-l4-apps',
        type: 'applications',
        title: 'Picking the Right DOF Count',
        prompt: 'Minimize unnecessary joints to keep your mechanism rigid, affordable, and fast.',
        applications: [
          { title: 'SCARA Electronics Lines', detail: '4-DOF keeps PCB pick-and-place stiff horizontally and ultra-repeatable.' },
          { title: 'Gantry 3D Printers', detail: 'Three orthogonal prismatic axes simplify math and eliminate link sag.' },
          { title: 'Automotive Welding Cells', detail: '6-DOF arms snake around body panels to maintain exact torch angles.' },
        ],
        mistakes: [
          { title: 'Over-specifying DOF', fix: 'Extra wrist servos multiply mass and torque requirements at the shoulder.' },
          { title: 'Running without cable slack', fix: 'Leave service loops around every revolute joint so wires never shear or pull out.' },
        ],
      },
    ],
  },

  'm5-l5': {
    lessonId: 'm5-l5',
    tagline: 'Solve Forward & Inverse Kinematics interactively, visualize XYZ workspace axes, elbow branches, and trajectory trails',
    activities: [
      {
        id: 'm5-l5-intro',
        type: 'intro',
        title: 'Forward vs Inverse Kinematics (FK / IK)',
        subtitle: 'Mapping joint-angle space cleanly onto 3D Cartesian workspace targets',
        visualKind: 'gpio_register',
        coreTakeaway: 'FK has exactly one solution (θ → X,Y,Z). IK solves the reverse (X,Y,Z → θ) and can produce two branches (Elbow-Up / Down), singularities, or unreachable errors.',
        keyMetrics: [
          { label: 'Max Reach', value: 'L₁ + L₂', note: 'Straight-arm outer boundary' },
          { label: 'Min Reach', value: '|L₁ − L₂|', note: 'Folded-in inner dead zone' },
          { label: 'Singularity', value: 'θ₂ ≈ 0° / 180°', note: 'Loss of smooth directional control' },
        ],
        bullets: [
          'Law of cosines computes the elbow angle: cos(θ₂) = (x² + y² − L₁² − L₂²) / (2·L₁·L₂).',
          'Checking |cos(θ₂)| ≤ 1 before invoking acos() prevents NaN crashes on unreachable commands.',
        ],
      },
      {
        id: 'm5-l5-explore',
        type: 'explore_3d',
        title: 'Inspect Manipulator Reach & Brackets',
        prompt: 'Inspect the complete 6-DOF arm and U-channel servo bracket to understand physical link offsets (L₁, L₂) and dead-zone clearances.',
        components: ['robot_arm_6dof', 'servo_bracket', 'revolute_joint'],
        callouts: [
          { pin: 'Base Origin (0,0,0)', role: 'World Reference Frame', note: 'All X (red), Y (green), and Z (blue) target coordinates measure from here.' },
          { pin: 'Shoulder Joint θ₁', role: 'Link-1 Elevation', note: 'Lifts both downstream links and bears peak static gravity torque.' },
          { pin: 'Elbow Joint θ₂', role: 'Branch Selector', note: 'Positive vs negative θ₂ flips between Elbow-Up and Elbow-Down poses.' },
        ],
      },
      {
        id: 'm5-l5-drag',
        type: 'drag_drop',
        title: 'Order the Inverse Kinematics Solver Pipeline',
        prompt: 'Arrange the exact engineering steps an IK controller runs before commanding servo motors.',
        mode: 'circuit_slots',
        items: [
          { id: 'ik_check', label: '1. Reachability Clamp', sublabel: 'r ≤ L₁ + L₂ check', colorSwatch: '#D4A843' },
          { id: 'ik_cos', label: '2. Law of Cosines', sublabel: 'Solve cos(θ₂)', colorSwatch: '#0284C7' },
          { id: 'ik_branch', label: '3. Choose Elbow Branch', sublabel: '+θ₂ Up / −θ₂ Down', colorSwatch: '#141414' },
          { id: 'ik_limits', label: '4. Enforce Joint Limits', sublabel: 'Safe servo PWM', colorSwatch: '#16A34A' },
        ],
        slots: [
          { id: 'p1', label: 'First Guard', hint: 'Reject impossible targets', acceptedItemId: 'ik_check', explanation: 'Checking radial distance before trigonometry prevents NaN math exceptions.' },
          { id: 'p2', label: 'Core Solver', hint: 'Triangle angle math', acceptedItemId: 'ik_cos', explanation: 'The law of cosines directly solves the interior triangle elbow angle.' },
          { id: 'p3', label: 'Disambiguation', hint: 'Avoid obstacle collisions', acceptedItemId: 'ik_branch', explanation: 'Selecting Elbow-Up vs Elbow-Down keeps the forearm clear of the workbench.' },
          { id: 'p4', label: 'Actuator Output', hint: 'Protect physical stops', acceptedItemId: 'ik_limits', explanation: 'Clamping computed angles protects servo gears from binding against hard stops.' },
        ],
        successSummary: 'Clean IK pipeline locked in! Safe guards run both before trigonometry and before PWM output.',
      },
      {
        id: 'm5-l5-lab',
        type: 'interactive_lab',
        title: '3D FK/IK Kinematics Workspace Lab',
        prompt: 'Switch between Forward and Inverse Kinematics, toggle Elbow-Up/Down, inspect live XYZ axes and tip trajectory trail, and push past the shell to test unreachable/singularity guards.',
        labKind: 'kinematics_lab_3d',
      },
      {
        id: 'm5-l5-apps',
        type: 'applications',
        title: 'Kinematics Across Modern Robotics',
        prompt: 'Take these motion rules straight into Practical Lab 03.',
        applications: [
          { title: 'Quadruped Walking Dogs', detail: 'Each leg solves 3-DOF IK every millisecond to plant feet smoothly over stairs.' },
          { title: 'Pick-and-Place Vision Cells', detail: 'Overhead cameras output (x, y, z) targets that IK translates to exact joint trajectories.' },
        ],
        mistakes: [
          { title: 'Sweeping straight across singularities', fix: 'Interpolate in joint space or cap Cartesian speed near full arm extension.' },
          { title: 'Ignoring link collision volumes', fix: 'Check Elbow-Down paths so the elbow does not crash into the table.' },
        ],
        capstoneNote: 'Next: Practice coordinated joint motion inside Practical Lab 03 — Control Joint Movement.',
      },
    ],
  },

  'm5-l6': {
    lessonId: 'm5-l6',
    tagline: 'Execute a constrained bottom-up mobile robot assembly sequence with fastener discipline and electronics clearance checks',
    activities: [
      {
        id: 'm5-l6-intro',
        type: 'intro',
        title: 'Bottom-Up Assembly & Serviceability',
        subtitle: 'Building rigs that go together straight, stay tight under vibration, and stay easy to repair',
        visualKind: 'signals_intro',
        coreTakeaway: 'Never close the upper deck before mounting motors, wheels, and caster hardware — blocked wrench access forces costly teardowns.',
        keyMetrics: [
          { label: 'Build Order', value: '6 Locked Steps', note: 'Frame → Motors → Wheels → Caster → Standoffs → MCU' },
          { label: 'Torque Pattern', value: 'Diagonal', note: 'Tighten evenly after loose alignment' },
          { label: 'Vibration Guard', value: 'Nyloc Nuts', note: 'Prevents loosening during motion' },
        ],
        bullets: [
          'Spin every wheel by hand before bolting down the upper electronics deck to confirm rub-free alignment.',
          'Keep USB ports, reset switches, and power toggles accessible along the outer edge of the top plate.',
        ],
      },
      {
        id: 'm5-l6-explore',
        type: 'explore_3d',
        title: 'Inspect Assembly Fasteners & Completed Base',
        prompt: 'Compare the individual fastener kit and standoffs against the assembled 2WD mobile robot base.',
        components: ['fastener_kit', 'standoff_spacer', 'mobile_robot_base'],
        callouts: [
          { pin: 'M3 Nyloc Nuts', role: 'Anti-Vibration Lock', note: 'Nylon collar grips screw threads tightly across buzzing motor frames.' },
          { pin: 'Flat Washers', role: 'Load Distribution', note: 'Spreads bolt clamp pressure so acrylic and thin slots do not crack.' },
          { pin: 'Deck Alignment', role: 'Square Datum', note: 'Keep front bumper perpendicular to the drive axle for straight tracking.' },
        ],
      },
      {
        id: 'm5-l6-drag',
        type: 'drag_drop',
        title: 'Verify Pre-Power Mechanical Inspection',
        prompt: 'Assign each pre-flight mechanical check to its exact build stage.',
        mode: 'circuit_slots',
        items: [
          { id: 'chk_spin', label: 'Free Wheel Spin Test', sublabel: 'No rubbing or bind', colorSwatch: '#0284C7' },
          { id: 'chk_level', label: 'Flat Bench Rock Test', sublabel: 'Caster shim height', colorSwatch: '#D4A843' },
          { id: 'chk_wire', label: 'Harness Strain Relief', sublabel: 'Zip-tie clear of tire', colorSwatch: '#16A34A' },
          { id: 'chk_diag', label: 'Diagonal Final Torque', sublabel: 'Even deck seating', colorSwatch: '#141414' },
        ],
        slots: [
          { id: 'qa1', label: 'After Mounting Wheels', hint: 'Before top deck', acceptedItemId: 'chk_spin', explanation: 'Verifies axle concentricity and bracket alignment while wrenches still fit.' },
          { id: 'qa2', label: 'After Bolting Caster', hint: '3-point stance', acceptedItemId: 'chk_level', explanation: 'Ensures both drive wheels press solidly onto the bench without seesawing.' },
          { id: 'qa3', label: 'After Mounting Standoffs', hint: 'Before closing lid', acceptedItemId: 'chk_diag', explanation: 'Diagonal torquing pulls the top deck down flush without warping.' },
          { id: 'qa4', label: 'Before First Power-On', hint: 'Cable safety', acceptedItemId: 'chk_wire', explanation: 'Stray leads caught in a spinning wheel can yank headers off the controller.' },
        ],
        successSummary: 'All 4 QA sign-offs verified! Your mobile robot is mechanically ready for electrical power-up.',
      },
      {
        id: 'm5-l6-lab',
        type: 'interactive_lab',
        title: '3D Robot Assembly Sequence Lab',
        prompt: 'Click components strictly in valid bottom-up engineering order. Test clicking an upper deck early to inspect real mechanical access constraint feedback.',
        labKind: 'robot_assembly_3d',
      },
      {
        id: 'm5-l6-apps',
        type: 'applications',
        title: 'Production Robotics QA Standards',
        prompt: 'Ready to complete the Module 05 Assessment and Build Your Own Virtual Robot Mini Project.',
        applications: [
          { title: 'Standardized Work Instructions', detail: 'Factories record torque specs and build order so every unit drives identically.' },
          { title: 'Modular Field Repair', detail: 'Separating lower drivetrain and upper avionics lets techs swap sensors in minutes.' },
        ],
        mistakes: [
          { title: 'Pinching cables under brass standoffs', fix: 'Always route wires through dedicated slots and inspect visually before torquing.' },
          { title: 'Mixing loose metric thread sizes', fix: 'Standardize on M3 hardware where possible so one hex driver services the whole robot.' },
        ],
        capstoneNote: 'All 6 Module 05 lessons complete! Challenge yourself with the Module 05 Assessment or launch the Build Your Own Virtual Robot Mini Project.',
      },
    ],
  },

  // === MODULE 06: ROBOTICS PROGRAMMING ===
  'm6-l1': {
    lessonId: 'm6-l1',
    tagline: 'Write safe Python robotics scripts driving a live virtual mobile robot, inspect variables, and sequence sense-decide-act logic',
    activities: [
      {
        id: 'm6-l1-intro',
        type: 'intro',
        title: 'Python for Robotics Scripting',
        subtitle: 'Clean, readable sense–decide–act programs executed safely inside the browser',
        visualKind: 'gpio_register',
        coreTakeaway: 'Robotics scripts connect control flow (variables, if/else, loops, functions) directly to live sensor readings and motion commands.',
        keyMetrics: [
          { label: 'Runtime', value: 'Safe Subset', note: 'Zero eval(); bounded step simulator' },
          { label: 'API Surface', value: 'robot.*', note: 'forward(), turn_left(), read_distance()' },
          { label: 'Live Views', value: '3 Linked', note: 'Trajectory preview + console + variables' },
        ],
        bullets: [
          'CareerPluse executes Python through a safe client-side behavioural simulator subset designed specifically for robotics learning (no arbitrary server execution).',
          'Always test both clear-path and obstacle-blocked sensor cases before moving logic to hardware.',
        ],
      },
      {
        id: 'm6-l1-explore',
        type: 'explore_3d',
        title: 'Inspect Target Mobile Robot & Sonar',
        prompt: 'Orbit the mobile robot base and ultrasonic sensor to see the physical hardware your Python robot.* commands control.',
        components: ['mobile_robot_base', 'hc_sr04'],
        callouts: [
          { pin: 'robot.forward()', role: 'Matched Drive Output', note: 'Commands both left and right TT drive motors forward at identical speed.' },
          { pin: 'robot.read_distance()', role: 'Sonar Echo Input', note: 'Returns distance in centimeters to the nearest obstacle in front of the HC-SR04.' },
          { pin: 'robot.turn_left()', role: 'Differential Pivot', note: 'Reverses left wheel while driving right wheel forward to rotate in place.' },
        ],
      },
      {
        id: 'm6-l1-drag',
        type: 'drag_drop',
        title: 'Arrange the Sense–Decide–Act Loop',
        prompt: 'Drop each Python robotics block into the right stage of an autonomous loop.',
        mode: 'circuit_slots',
        items: [
          { id: 'py_sense', label: 'd = robot.read_distance()', sublabel: 'Acquire sonar cm', colorSwatch: '#0284C7' },
          { id: 'py_decide', label: 'if d < 25:', sublabel: 'Threshold branch', colorSwatch: '#D4A843' },
          { id: 'py_act_turn', label: 'robot.turn_right(90)', sublabel: 'Avoid obstacle', colorSwatch: '#DC2626' },
          { id: 'py_log', label: 'print("dist:", d)', sublabel: 'Telemetry trace', colorSwatch: '#16A34A' },
        ],
        slots: [
          { id: 'py1', label: '1. Sense Input', hint: 'Measure world first', acceptedItemId: 'py_sense', explanation: 'Always sample live sensors before branching or moving actuators.' },
          { id: 'py2', label: '2. Observe Log', hint: 'Inspect state', acceptedItemId: 'py_log', explanation: 'Printing raw readings makes debugging threshold tuning effortless.' },
          { id: 'py3', label: '3. Decide Branch', hint: 'Safety rule', acceptedItemId: 'py_decide', explanation: 'Comparing measured distance against a clearance margin selects safe behavior.' },
          { id: 'py4', label: '4. Act Output', hint: 'Drive motors', acceptedItemId: 'py_act_turn', explanation: 'Only trigger steering maneuvers when the decision branch asks for them.' },
        ],
        successSummary: 'Clean sense–log–decide–act loop ready! Try running variations inside the live Python workstation next.',
      },
      {
        id: 'm6-l1-lab',
        type: 'interactive_lab',
        title: 'Python Robotics Coding Workstation',
        prompt: 'Edit variables, loops, and obstacle thresholds in the Python editor, drag the simulated distance slider, and run to watch trajectory, console, and variables update live.',
        labKind: 'python_robotics_ws',
      },
      {
        id: 'm6-l1-apps',
        type: 'applications',
        title: 'Python in Modern Robotics Stacks',
        prompt: 'Move from rapid Python scripting toward deterministic embedded firmware next.',
        applications: [
          { title: 'ROS 2 Autonomy Nodes', detail: 'High-level planners, state machines, and camera pipelines run cleanly in Python.' },
          { title: 'Automated Bench QA', detail: 'Scripts sweep motor speeds and sensor thresholds while logging CSV results.' },
        ],
        mistakes: [
          { title: 'Mixing tabs and spaces', fix: 'Use consistent 4-space indentation inside every if, for, and def block.' },
          { title: 'Using = instead of == in conditions', fix: 'Single = assigns variables; double == checks equality inside if statements.' },
        ],
      },
    ],
  },

  'm6-l2': {
    lessonId: 'm6-l2',
    tagline: 'Scratch-reveal ATmega328P pin architecture, write Embedded C++ firmware, and drive live D13/D9 PWM outputs with Serial Monitor',
    activities: [
      {
        id: 'm6-l2-intro',
        type: 'intro',
        title: 'Embedded C++ Lifecycle & Hardware Pins',
        subtitle: 'Deterministic setup() configuration and cyclic loop() motor control',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Embedded C++ talks directly to MCU pins — configure direction once in setup(), then update PWM duty and telemetry continuously in loop().',
        keyMetrics: [
          { label: 'Logic Level', value: '5.0 V', note: 'ATmega328P digital HIGH level' },
          { label: '8-Bit PWM', value: '0–255', note: 'analogWrite() on D3, D5, D6, D9, D10, D11' },
          { label: 'Emulator', value: 'Behavioral', note: 'Client-side ArduinoSketchRunner' },
        ],
        bullets: [
          'Always call pinMode(pin, OUTPUT) in setup() before driving LEDs or L298N enable inputs.',
          'Runs inside CareerPluse’s safe client-side behavioral emulator (no native avr-gcc flashing required).',
        ],
      },
      {
        id: 'm6-l2-scratch',
        type: 'scratch_reveal',
        title: 'Scratch to Reveal: Arduino UNO Pin Architecture',
        prompt: 'Rub across the cover card to reveal the exact PWM pins, UART pins, and safe current limits used in your C++ sketch.',
        subject: 'arduino',
        coverLabel: 'Scratch to inspect ATmega328P hardware specs',
        revealTitle: 'Arduino UNO R3 Control Map',
        revealSummary: 'Dedicated hardware timers drive smooth PWM without blocking CPU execution.',
        revealSpecs: [
          { label: 'Hardware PWM Pins', value: 'D3, D5, D6, D9, D10, D11', note: 'Tilde (~) pins support analogWrite(0..255)' },
          { label: 'Built-In LED', value: 'Pin D13', note: 'Great heartbeat indicator during loop()' },
          { label: 'USB Serial', value: '9600–115200 baud', note: 'Streams live motor PWM & debug logs' },
          { label: 'Pin Current Limit', value: '20 mA Rec / 40 mA Max', note: 'Never drive motors directly without L298N' },
        ],
      },
      {
        id: 'm6-l2-explore',
        type: 'explore_3d',
        title: 'Inspect UNO + L298N + DC Motor Hardware',
        prompt: 'Inspect the three hardware blocks wired together by your Embedded C++ motor sketch.',
        components: ['arduino_uno', 'l298n_driver', 'dc_motor'],
        callouts: [
          { pin: 'UNO D9 (~PWM)', role: 'L298N ENA Speed', note: 'Controls average motor voltage via 0–255 duty cycle.' },
          { pin: 'L298N IN1/IN2', role: 'H-Bridge Direction', note: 'HIGH/LOW spins forward; LOW/HIGH reverses polarity safely.' },
          { pin: 'Common GND', role: 'Signal Reference', note: 'Must bridge battery negative and UNO GND or logic glitches.' },
        ],
      },
      {
        id: 'm6-l2-lab',
        type: 'interactive_lab',
        title: 'Embedded C++ Hardware Workstation',
        prompt: 'Modify the D9 PWM duty cycle and D13 LED toggle timing, then click Compile & Step to verify live pin states and Serial Monitor telemetry.',
        labKind: 'embedded_cpp_ws',
      },
      {
        id: 'm6-l2-apps',
        type: 'applications',
        title: 'Why Embedded C++ Powers Actuators',
        prompt: 'Understand when firmware demands deterministic C++ over interpreted scripts.',
        applications: [
          { title: 'Tight PID Motor Drives', detail: 'Microsecond interrupt latency tracks high-RPM encoders without garbage-collection pauses.' },
          { title: 'Safety Watchdogs', detail: 'Hardware timers cut bridge power cleanly if a main loop stalls.' },
        ],
        mistakes: [
          { title: 'Sending PWM > 255 to analogWrite()', fix: 'Always clamp 8-bit duty values to 0–255 or wrap-around will drop speed unexpectedly.' },
          { title: 'Forgetting Serial.begin(9600)', fix: 'Initialize the UART peripheral inside setup() before calling Serial.println().' },
        ],
      },
    ],
  },

  'm6-l3': {
    lessonId: 'm6-l3',
    tagline: 'Scratch-reveal ESP32 3.3V specs, map 12-bit ADC inputs to 10-bit MicroPython PWM, and inspect live square waves',
    activities: [
      {
        id: 'm6-l3-intro',
        type: 'intro',
        title: 'MicroPython on ESP32 DevKit V1',
        subtitle: 'Interactive REPL prototyping over 3.3V GPIO, hardware PWM, and 12-bit ADC',
        visualKind: 'gpio_register',
        coreTakeaway: 'Scale 12-bit ADC values (0–4095) with integer division (// 4) to drive 10-bit ESP32 MicroPython PWM duty (0–1023) safely.',
        keyMetrics: [
          { label: 'GPIO Ceiling', value: '3.3 V Max', note: '5V inputs can permanently damage ESP32' },
          { label: 'ADC Resolution', value: '12-bit', note: '4096 discrete steps on GPIO34' },
          { label: 'PWM Resolution', value: '10-bit', note: 'duty(0..1023) live square wave' },
        ],
        bullets: [
          'MicroPython runs through a safe client-side behavioural simulator mimicking ESP32 hardware PWM and REPL prints.',
          'Always verify voltage dividers before connecting 5V ultrasonic echo pins to ESP32 inputs.',
        ],
      },
      {
        id: 'm6-l3-scratch',
        type: 'scratch_reveal',
        title: 'Scratch to Reveal: ESP32 Logic & ADC Safety',
        prompt: 'Scratch across to uncover the critical voltage and bit-width differences between Arduino UNO and ESP32.',
        subject: 'esp32',
        coverLabel: 'Scratch to reveal ESP32 DevKit V1 specs',
        revealTitle: 'ESP32-WROOM-32 Quick Reference',
        revealSummary: 'Higher resolution and built-in Wi-Fi/BLE require stricter 3.3V electrical discipline.',
        revealSpecs: [
          { label: 'Max GPIO Voltage', value: '3.3 V Only', note: 'Use a 1 kΩ / 2 kΩ divider for 5V ECHO signals' },
          { label: 'Input-Only Pins', value: 'GPIO34, 35, 36, 39', note: 'Ideal for ADC reads; no internal pull-ups' },
          { label: 'ADC → PWM Scale', value: 'raw // 4', note: '4095 // 4 = 1023 (exact 100% duty)' },
          { label: 'Onboard LED', value: 'GPIO2', note: 'Built-in blue status LED' },
        ],
      },
      {
        id: 'm6-l3-cards',
        type: 'flip_cards',
        title: 'Bit-Width & Scaling Flip Cards',
        prompt: 'Flip each card to confirm exact bit math when converting between sensors and PWM.',
        cards: [
          {
            id: 'm6-l3-c1',
            tag: 'ADC Input',
            title: '12-Bit Analog Steps',
            prompt: 'How many discrete levels does ESP32 read from 0 V to 3.3 V?',
            explanation: '2¹² equals 4096 values (0 to 4095), giving 4× finer resolution than Arduino UNO’s 10-bit ADC.',
            formula: 'V = (raw / 4095) × 3.3 V',
            analogy: 'A ruler marked in 0.8 mV ticks instead of 4.9 mV ticks.',
            svgKind: 'analog_wave',
          },
          {
            id: 'm6-l3-c2',
            tag: 'PWM Output',
            title: '10-Bit Duty Ratio',
            prompt: 'What voltage average does duty(512) produce on a 3.3V pin?',
            explanation: '512 / 1023 ≈ 50% ON time, delivering an effective average voltage around 1.65 V.',
            formula: 'V_avg = 3.3 V × (duty / 1023)',
            analogy: 'Blinking a lamp on and off equally fast to dim it halfway.',
            svgKind: 'pwm_duty',
          },
          {
            id: 'm6-l3-c3',
            tag: 'Safety Margin',
            title: 'Protecting 3.3V Pins',
            prompt: 'What happens if a 5V HC-SR04 ECHO connects directly to GPIO34?',
            explanation: 'It exceeds the ESP32 input maximum rating and can degrade or kill the silicon pad.',
            formula: 'V_out = 5V × (2k / (1k + 2k)) = 3.33V',
            analogy: 'Stepping down pipe pressure before a delicate gauge.',
            svgKind: 'digital_high_low',
          },
        ],
      },
      {
        id: 'm6-l3-lab',
        type: 'interactive_lab',
        title: 'MicroPython ESP32 Workstation',
        prompt: 'Drag the GPIO34 analog slider, edit the duty() mapping formula, and click Run to watch the GPIO2 LED, live PWM waveform, and REPL output.',
        labKind: 'micropython_esp32_ws',
      },
      {
        id: 'm6-l3-apps',
        type: 'applications',
        title: 'Connected Edge Robotics',
        prompt: 'Deploy MicroPython when fast iteration and wireless telemetry matter most.',
        applications: [
          { title: 'Wi-Fi Sensor Nodes', detail: 'Publish live battery, IMU, and temperature feeds over MQTT with minimal code.' },
          { title: 'Rapid Bench Bring-Up', detail: 'Test new I2C breakouts interactively in the REPL before committing final firmware.' },
        ],
        mistakes: [
          { title: 'Passing 0–255 duty thinking it is full speed', fix: 'On ESP32 MicroPython, 255 is only 25% duty cycle — use 0–1023.' },
          { title: 'Trying to drive output LEDs from GPIO34', fix: 'GPIO34–39 are strictly input-only; drive LEDs/PWM from GPIO2, 12–33.' },
        ],
      },
    ],
  },

  'm6-l4': {
    lessonId: 'm6-l4',
    tagline: 'Fuse HC-SR04, DHT22, LDR, PIR, and 5-channel IR line sensors in live code with real-time SVG telemetry plotting',
    activities: [
      {
        id: 'm6-l4-intro',
        type: 'intro',
        title: 'Multi-Sensor Acquisition & Telemetry',
        subtitle: 'Translating five distinct physical transducers into structured software decisions',
        visualKind: 'signals_intro',
        coreTakeaway: 'Never hardcode dummy sensor values — bind thresholds directly to live readings and reject out-of-range spikes cleanly.',
        keyMetrics: [
          { label: 'Range & Line', value: 'HC-SR04 + IR', note: 'Distance cm + 5-channel binary bar' },
          { label: 'Environment', value: 'DHT22 + LDR', note: 'Temp °C, Humidity %, Ambient Light' },
          { label: 'Occupancy', value: 'PIR Motion', note: 'Active-HIGH human presence trigger' },
        ],
        bullets: [
          'Combining multiple cues (e.g., PIR motion + ultrasonic distance) dramatically slashes false alarm rates.',
          'Keep sensors on clean filtered rails away from brushed DC motor current spikes.',
        ],
      },
      {
        id: 'm6-l4-explore',
        type: 'explore_3d',
        title: 'Inspect the 5-Sensor Suite',
        prompt: 'Orbit each sensor module to inspect connector pinouts, sensing elements, and trimmer potentiometers.',
        components: ['hc_sr04', 'dht22_sensor', 'ldr_module', 'pir_sensor', 'line_sensor_array'],
        callouts: [
          { pin: 'HC-SR04 TRIG/ECHO', role: 'Time-of-Flight', note: 'Distance (cm) = (pulse_µs × 0.0343) / 2.' },
          { pin: 'DHT22 DATA', role: '1-Wire Digital', note: 'Respect 2-second minimum polling interval for clean frames.' },
          { pin: '5-CH IR Array', role: 'Reflectance Line Bar', note: 'Outer vs center bits yield weighted line-following error.' },
        ],
      },
      {
        id: 'm6-l4-drag',
        type: 'drag_drop',
        title: 'Match Each Sensor to Its Signal Type',
        prompt: 'Route every sensor module to the proper MCU peripheral interface.',
        mode: 'circuit_slots',
        items: [
          { id: 'sen_ldr', label: 'LDR Photoresistor', sublabel: 'Continuous lux voltage', colorSwatch: '#D4A843' },
          { id: 'sen_pir', label: 'PIR Motion (HC-SR501)', sublabel: '3.3V HIGH/LOW trigger', colorSwatch: '#16A34A' },
          { id: 'sen_ultra', label: 'HC-SR04 Ultrasonic', sublabel: 'Pulse-width timing', colorSwatch: '#0284C7' },
          { id: 'sen_line', label: '5-Ch IR Line Array', sublabel: '5-bit digital bus', colorSwatch: '#141414' },
        ],
        slots: [
          { id: 'i1', label: 'ADC Analog Channel (A0)', hint: 'Variable voltage', acceptedItemId: 'sen_ldr', explanation: 'Voltage-divider LDR output sweeps continuously across illumination levels.' },
          { id: 'i2', label: 'Single Digital Input', hint: 'Binary event', acceptedItemId: 'sen_pir', explanation: 'PIR outputs a clean 3.3V HIGH pulse whenever warm motion crosses the Fresnel dome.' },
          { id: 'i3', label: 'Trigger + Echo Timer Pins', hint: 'µs pulse duration', acceptedItemId: 'sen_ultra', explanation: 'Firmware fires a 10 µs burst trigger and measures the echo HIGH width.' },
          { id: 'i4', label: '5× Parallel Digital Inputs', hint: 'Position array', acceptedItemId: 'sen_line', explanation: 'Weighted sum of five dark/light bits locates the line relative to chassis center.' },
        ],
        successSummary: 'Every transducer mapped to its ideal hardware peripheral interface.',
      },
      {
        id: 'm6-l4-lab',
        type: 'interactive_lab',
        title: 'Sensor Programming & Telemetry Lab',
        prompt: 'Sweep live HC-SR04, DHT22, LDR, PIR, and line array controls, edit threshold rules, and run to watch real-time alerts and the live SVG telemetry plot respond.',
        labKind: 'sensor_programming_ws',
      },
      {
        id: 'm6-l4-apps',
        type: 'applications',
        title: 'Industrial Multi-Sensor Pipelines',
        prompt: 'Put your live sensor acquisition skills directly to work in Practical Lab 01.',
        applications: [
          { title: 'Collaborative Safety Zones', detail: 'Dual ultrasonic and PIR sensors slow robot arms smoothly as operators step close.' },
          { title: 'Greenhouse & Lab Monitoring', detail: 'DHT22 and LDR streams trigger automated vents, misting, and grow lights.' },
        ],
        mistakes: [
          { title: 'Polling DHT22 too fast', fix: 'Wait at least 2000 ms between reads or the chip returns stale checksum errors.' },
          { title: 'Skipping sanity clamps', fix: 'Reject negative or spike readings beyond physical sensor limits before acting.' },
        ],
        capstoneNote: 'Next: Wire live telemetry in Practical Lab 01 — Read Simulated Sensor Data.',
      },
    ],
  },

  'm6-l5': {
    lessonId: 'm6-l5',
    tagline: 'Compare reactive obstacle avoidance vs closed-loop PID distance hold live inside a 3D mobile robot arena',
    activities: [
      {
        id: 'm6-l5-intro',
        type: 'intro',
        title: 'Closed-Loop Robot Control & PID Tuning',
        subtitle: 'Replacing blind bang-bang turns with smooth proportional, integral, and derivative response',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'u(t) = Kp·e + Ki·∫e dt + Kd·de/dt smoothly holds target distance without oscillation or overshoot.',
        keyMetrics: [
          { label: 'P — Proportional', value: 'Kp · error', note: 'Drives faster when far from target' },
          { label: 'I — Integral', value: 'Ki · Σ error', note: 'Eliminates stubborn steady-state offset' },
          { label: 'D — Derivative', value: 'Kd · Δerror', note: 'Damps approach speed to kill overshoot' },
        ],
        bullets: [
          'Reactive obstacle avoidance triggers a discrete pivot when measured clearance drops below a safety threshold.',
          'PID distance hold continuously adjusts wheel velocity so the robot glides right up to your target standoff and stops dead.',
        ],
      },
      {
        id: 'm6-l5-cards',
        type: 'flip_cards',
        title: 'PID Control Tuning Flip Cards',
        prompt: 'Flip each card to predict how changing Kp, Ki, or Kd reshapes robot motion.',
        cards: [
          {
            id: 'm6-l5-c1',
            tag: 'Proportional Gain',
            title: 'Effect of High Kp',
            prompt: 'What happens if Kp is cranked much too high?',
            explanation: 'Strong correction accelerates too aggressively, overshooting the target and oscillating back and forth.',
            formula: 'P_out = Kp · (target − measured)',
            analogy: 'Slamming the gas pedal straight toward a stop sign.',
            svgKind: 'voltage',
          },
          {
            id: 'm6-l5-c2',
            tag: 'Integral Gain',
            title: 'Removing Steady Error',
            prompt: 'Why might a pure P-controller stop 3 cm short of target?',
            explanation: 'Tiny remaining error creates too little drive torque to overcome static motor friction — Ki builds force until error hits zero.',
            formula: 'I_out = Ki · Σ(error · dt)',
            analogy: 'Gradually pressing harder when a door latch sticks.',
            svgKind: 'current',
          },
          {
            id: 'm6-l5-c3',
            tag: 'Derivative Gain',
            title: 'Braking & Damping',
            prompt: 'How does Kd prevent ringing around the target line?',
            explanation: 'When error shrinks quickly, the negative slope de/dt pulls drive command back early, acting like a shock absorber.',
            formula: 'D_out = Kd · (error − prev_error) / dt',
            analogy: 'Easing off the brake gently right as you reach the line.',
            svgKind: 'pwm_duty',
          },
        ],
      },
      {
        id: 'm6-l5-lab',
        type: 'interactive_lab',
        title: '3D Obstacle-Avoidance & PID Distance Hold Lab',
        prompt: 'Switch between Obstacle Avoidance and PID Distance Hold modes! Slide the obstacle block, tune Kp / Ki / Kd live, and inspect both 3D chassis motion and the real-time SVG error trace.',
        labKind: 'control_algorithms_3d',
      },
      {
        id: 'm6-l5-apps',
        type: 'applications',
        title: 'Control Loops in Autonomous Systems',
        prompt: 'Apply closed-loop discipline before building Practical Lab 02.',
        applications: [
          { title: 'Warehouse AGV Line Tracking', detail: 'PID steering on 5-channel IR error holds center smoothly at high aisle speeds.' },
          { title: 'Drone Altitude Hold', detail: 'Barometer/ToF distance loops blend Kp, Ki, and Kd to hover steadily in wind.' },
        ],
        mistakes: [
          { title: 'Integral windup during saturation', fix: 'Clamp the accumulated integral term when motors hit 100% PWM.' },
          { title: 'Too-small safety distance', fix: 'Always budget stopping distance for robot momentum plus sensor update period.' },
        ],
        capstoneNote: 'Next: Wire and program autonomous steering in Practical Lab 02 — Program Robot Movement.',
      },
    ],
  },

  'm6-l6': {
    lessonId: 'm6-l6',
    tagline: 'Use live diagnostics, execution traces, and probe hardware to isolate and patch logic, ZeroDivision, and NameError bugs',
    activities: [
      {
        id: 'm6-l6-intro',
        type: 'intro',
        title: 'Systematic Robotics Software Debugging',
        subtitle: 'Turning silent crashes and rogue robot turns into reproducible root-cause fixes',
        visualKind: 'gpio_register',
        coreTakeaway: 'Code that passes syntax checks can still crash at runtime or drive straight into a wall — isolate faults with line numbers, traces, and boundary tests.',
        keyMetrics: [
          { label: 'Case 1', value: 'Logic Fault', note: 'Inverted > vs < obstacle condition' },
          { label: 'Case 2', value: 'ZeroDivision', note: 'Unguarded speed == 0 divisor' },
          { label: 'Case 3', value: 'NameError', note: 'Misspelled telemetry identifier' },
        ],
        bullets: [
          'Always test zero, minimum, and maximum edge cases before clearing a robot script for live power.',
          'Read the very first failing line and exact error class before changing random lines elsewhere.',
        ],
      },
      {
        id: 'm6-l6-explore',
        type: 'explore_3d',
        title: 'Inspect Debugging Probes & Bench Instruments',
        prompt: 'Orbit the logic analyzer, digital multimeter, and oscilloscope used to isolate firmware crashes from wiring and signal faults.',
        components: ['logic_analyzer', 'multimeter', 'oscilloscope'],
        callouts: [
          { pin: 'Logic Analyzer', role: 'Bus Protocol Tap', note: 'Captures clean digital pulses on I2C, UART, and PWM lines.' },
          { pin: 'Multimeter (DMM)', role: 'Continuity & Rail Check', note: 'Verifies 5V / 3.3V supplies and common GND before blaming code.' },
          { pin: 'Oscilloscope', role: 'Noise & Timing Check', note: 'Spots motor-induced voltage dips and ultrasonic ECHO glitches.' },
        ],
      },
      {
        id: 'm6-l6-drag',
        type: 'drag_drop',
        title: 'Order the Root-Cause Debugging Protocol',
        prompt: 'Place each engineering triage step in proper sequence.',
        mode: 'circuit_slots',
        items: [
          { id: 'dbg_repro', label: '1. Reproduce Reliably', sublabel: 'Capture exact inputs', colorSwatch: '#DC2626' },
          { id: 'dbg_trace', label: '2. Read Line & Trace', sublabel: 'Inspect live vars', colorSwatch: '#0284C7' },
          { id: 'dbg_patch', label: '3. Fix Root Cause', sublabel: 'Minimal clean edit', colorSwatch: '#D4A843' },
          { id: 'dbg_verify', label: '4. Re-Test Edge Cases', sublabel: '0, min, max checks', colorSwatch: '#16A34A' },
        ],
        slots: [
          { id: 'd1', label: 'First Action', hint: 'Make it fail on demand', acceptedItemId: 'dbg_repro', explanation: 'If you cannot trigger a bug reliably, you cannot prove your fix works.' },
          { id: 'd2', label: 'Evidence Step', hint: 'Find exact failing line', acceptedItemId: 'dbg_trace', explanation: 'Execution traces reveal whether state diverged in math, logic, or naming.' },
          { id: 'd3', label: 'Targeted Repair', hint: 'Patch cause not symptom', acceptedItemId: 'dbg_patch', explanation: 'Fix the underlying guard or comparison without introducing unrelated changes.' },
          { id: 'd4', label: 'Regression Proof', hint: 'Lock down confidence', acceptedItemId: 'dbg_verify', explanation: 'Re-running normal plus boundary cases confirms the whole loop behaves safely.' },
        ],
        successSummary: 'Clean triage discipline locked in! Solve all 3 real bugs in the debugging workstation next.',
      },
      {
        id: 'm6-l6-lab',
        type: 'interactive_lab',
        title: 'Robotics Debugging Workstation',
        prompt: 'Work through all 3 fault cases, read the live console diagnostic and execution trace, fix the faulty line directly in the code editor, and click Run & Verify Fix.',
        labKind: 'debugging_workstation',
      },
      {
        id: 'm6-l6-apps',
        type: 'applications',
        title: 'Shipping Safe, Field-Ready Firmware',
        prompt: 'Finish Module 06 with Practical Lab 03, the Module 06 Assessment, and the Programmable Virtual Mobile Robot Mini Project.',
        applications: [
          { title: 'Flight & Rover Fault Trees', detail: 'Pre-flight checklists verify sensor bounds, division guards, and motor polarity.' },
          { title: 'Automated Regression Suites', detail: 'Replaying recorded edge-case logs stops old bugs from sneaking back in.' },
        ],
        mistakes: [
          { title: 'Swallowing errors silently', fix: 'Log explicit contextual messages when guarding zero-division or invalid sensor reads.' },
          { title: 'Editing five lines at once', fix: 'Change one hypothesis at a time so you know precisely which edit fixed the failure.' },
        ],
        capstoneNote: 'All 6 Module 06 lessons complete! Launch Practical Lab 03, take the Module 06 Assessment, or build your Programmable Virtual Mobile Robot Mini Project.',
      },
    ],
  },

  /* =========================================================================
   * MODULE 07 — IOT ARCHITECTURE
   * ========================================================================= */
  'm7-l1': {
    lessonId: 'm7-l1',
    tagline: 'Orbit a four-layer 3D IoT ecosystem from field sensors through gateways, routers, cloud ingest, and actuators',
    activities: [
      {
        id: 'm7-l1-intro',
        type: 'intro',
        title: 'Four-Layer IoT System Architecture',
        subtitle: 'Connecting physical sensors, edge microcontrollers, transport gateways, and cloud applications',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Every production IoT system cleanly separates Perception (sense/actuate), Network (transport/bridge), Processing (validate/store), and Application (control/UI).',
        keyMetrics: [
          { label: 'Layer 1', value: 'Perception', note: 'DHT22, PIR, Soil, Relays' },
          { label: 'Layer 2', value: 'Network', note: 'Gateways, Wi-Fi, LoRa, Zigbee' },
          { label: 'Layer 3–4', value: 'Compute & App', note: 'Edge, Cloud DB, Alerts' },
        ],
        bullets: [
          'Separating sensing from transport lets you swap Wi-Fi for LoRaWAN without rewriting sensor drivers.',
          'Failure in any single node isolates downstream telemetry unless local edge buffering or fallback rules exist.',
        ],
      },
      {
        id: 'm7-l1-lab',
        type: 'interactive_lab',
        title: '3D Four-Layer IoT Ecosystem Explorer',
        prompt: 'Filter by layer, pause/resume packet flow, click nodes to inspect protocols, and power devices OFF to see live link failures.',
        labKind: 'iot_ecosystem_3d',
      },
      {
        id: 'm7-l1-explore',
        type: 'explore_3d',
        title: 'Inspect Core IoT Infrastructure Hardware',
        prompt: 'Orbit the industrial IoT gateway, dual-band Wi-Fi router, and cloud server rack node to inspect antenna feeds and Ethernet ports.',
        components: ['iot_gateway', 'wifi_router', 'cloud_server'],
        callouts: [
          { pin: 'SMA Antenna', role: 'RF Front-End', note: 'External dipole improves SNR in shielded cabinets and labs.' },
          { pin: 'RJ45 Ports', role: 'Wired Backhaul', note: 'Ethernet gives deterministic uplink stability over congested Wi-Fi.' },
          { pin: 'Status LEDs', role: 'Field Diagnostics', note: 'PWR, LINK, and TX/RX blink codes speed up commissioning.' },
        ],
      },
      {
        id: 'm7-l1-apps',
        type: 'applications',
        title: 'Architecture Blueprints in Industry',
        prompt: 'Apply clean layer boundaries before opening Practical Lab 01.',
        applications: [
          { title: 'Smart Greenhouses', detail: 'Climate and soil sensors feed local ESP32 nodes, a gateway bridges Wi-Fi, and relays drive irrigation pumps.' },
          { title: 'Factory Predictive Maintenance', detail: 'Vibration and thermal probes report through DIN-rail gateways to time-series storage.' },
        ],
        mistakes: [
          { title: 'Exposing raw sensor nodes directly to the public internet', fix: 'Terminate field protocols at a managed gateway with encrypted uplink.' },
        ],
        capstoneNote: 'Next: Build a physical sensor-to-gateway stack in Practical Lab 01.',
      },
    ],
  },

  'm7-l2': {
    lessonId: 'm7-l2',
    tagline: 'Test direct peer-to-peer radio links versus gateway-bridged cross-subnet messaging with real failure handling',
    activities: [
      {
        id: 'm7-l2-lab',
        type: 'interactive_lab',
        title: 'Device-to-Device (D2D) Message Lab',
        prompt: 'Send JSON frames in Direct P2P vs Via Gateway modes. Take the receiver offline or push nodes out of range to inspect authentic delivery failures.',
        labKind: 'd2d_comm_lab',
      },
      {
        id: 'm7-l2-cards',
        type: 'flip_cards',
        title: 'P2P vs Gateway Trade-Off Cards',
        prompt: 'Flip both cards to decide when direct links outperform hub routing.',
        cards: [
          {
            id: 'm7-l2-c1',
            tag: 'Direct P2P',
            title: 'Lowest Hop Latency',
            prompt: 'When should two IoT nodes talk directly without a gateway?',
            explanation: 'When they sit within radio range on the same protocol and require instant local triggering (e.g., door switch to room relay).',
            analogy: 'Talking straight to a colleague across the workbench.',
            svgKind: 'series',
          },
          {
            id: 'm7-l2-c2',
            tag: 'Gateway Bridged',
            title: 'Cross-Protocol & Scale',
            prompt: 'Why do large fleets route messages through a gateway?',
            explanation: 'Gateways translate mismatched radios (BLE/Zigbee → IP), enforce authentication, and span separate subnets cleanly.',
            analogy: 'Sending mail through a central sorting office that speaks every local format.',
            svgKind: 'parallel',
          },
        ],
      },
      {
        id: 'm7-l2-apps',
        type: 'applications',
        title: 'Reliable D2D Design Checklist',
        prompt: 'Always design explicit ACK and timeout paths.',
        applications: [
          { title: 'Safety Interlocks', detail: 'Local P2P emergency-stop signals keep working even when cloud Wi-Fi drops.' },
          { title: 'Smart Home Hubs', detail: 'Bridges battery Zigbee buttons to mains-powered Wi-Fi relays seamlessly.' },
        ],
        mistakes: [
          { title: 'Assuming fire-and-forget packets always arrive', fix: 'Wait for explicit ACKs or surface offline/timeout errors clearly.' },
        ],
      },
    ],
  },

  'm7-l3': {
    lessonId: 'm7-l3',
    tagline: 'Compare Edge vs Cloud processing latency, bandwidth, daily storage, and WAN outage resilience with transparent math',
    activities: [
      {
        id: 'm7-l3-intro',
        type: 'intro',
        title: 'Edge Computing vs Cloud Computing',
        subtitle: 'Balancing real-time local autonomy against elastic fleet analytics',
        visualKind: 'signals_intro',
        coreTakeaway: 'Edge filtering cuts WAN bandwidth and keeps critical control loops alive during outages; the cloud excels at long-term storage and cross-site dashboards.',
        keyMetrics: [
          { label: 'Edge Latency', value: '12–30 ms', note: 'No round-trip across WAN' },
          { label: 'Cloud RTT', value: '2× WAN + Ingest', note: 'Halts if backhaul drops' },
          { label: 'Hybrid Best', value: 'Edge + Cloud', note: 'Act locally, sync summaries' },
        ],
        bullets: [
          'Every telemetry packet pays framing overhead (~42 bytes TCP/MQTT headers) beyond its JSON payload.',
          'Aggregating readings at the edge (e.g., 75–90% reduction) dramatically reduces cellular data bills.',
        ],
      },
      {
        id: 'm7-l3-lab',
        type: 'interactive_lab',
        title: 'Edge vs Cloud Trade-Off Analyzer',
        prompt: 'Adjust sensor count, sampling interval, WAN latency, and edge filtering ratio. Toggle WAN Outage to prove why safety loops belong at the edge.',
        labKind: 'edge_cloud_lab',
      },
      {
        id: 'm7-l3-explore',
        type: 'explore_3d',
        title: 'Inspect Edge Computer & Smart Hub Hardware',
        prompt: 'Compare the finned heatsink edge computer with the compact smart home hub enclosure.',
        components: ['edge_computer', 'smart_home_hub'],
        callouts: [
          { pin: 'Heatsink Fins', role: 'Passive Thermal Design', note: 'Fanless aluminum cooling handles 24/7 industrial filtering without moving parts.' },
          { pin: 'Local Rules Engine', role: 'Autonomous Control', note: 'Executes threshold alerts and actuator interlocks even when WAN is unplugged.' },
        ],
      },
    ],
  },

  'm7-l4': {
    lessonId: 'm7-l4',
    tagline: 'Cut WAN uplink mid-stream to fill the gateway FIFO flash buffer, trigger overflow drops, and flush cleanly on reconnect',
    activities: [
      {
        id: 'm7-l4-lab',
        type: 'interactive_lab',
        title: 'IoT Gateway Store-and-Forward Lab',
        prompt: 'Send telemetry while online, then click Go Offline to queue packets inside the 8-slot FIFO buffer. Exceed 8 to observe drops, then reconnect to flush.',
        labKind: 'gateway_routing_lab',
      },
      {
        id: 'm7-l4-apps',
        type: 'applications',
        title: 'Building Outage-Tolerant Gateways',
        prompt: 'Prepare for Practical Lab 02 by memorizing three buffering rules.',
        applications: [
          { title: 'Remote Solar Substations', detail: 'Cellular outages happen daily; ring buffers prevent losing billing and fault logs.' },
          { title: 'Cold-Chain Trucks', detail: 'Gateways cache GPS + temperature through tunnels and burst-upload at rest stops.' },
        ],
        mistakes: [
          { title: 'Infinite RAM queues on small MCUs', fix: 'Always enforce a bounded buffer size and explicitly track overflow drop counts.' },
        ],
        capstoneNote: 'Next: Wire and verify gateway-routed telemetry in Practical Lab 02.',
      },
    ],
  },

  'm7-l5': {
    lessonId: 'm7-l5',
    tagline: 'Trace telemetry through Sensor → Gateway → Broker → Validator → DB → Dashboard and inject bad JSON, out-of-range, and duplicates',
    activities: [
      {
        id: 'm7-l5-intro',
        type: 'intro',
        title: 'The Six-Stage IoT Data Lifecycle',
        subtitle: 'Validating, deduplicating, and enriching raw bytes into trusted operational charts',
        visualKind: 'gpio_register',
        coreTakeaway: 'Never write unvalidated sensor payloads straight into analytics dashboards — catch syntax errors, physical bounds violations, and duplicate msgIds at ingest.',
        keyMetrics: [
          { label: 'Schema Guard', value: 'JSON Parse', note: 'Reject malformed payloads' },
          { label: 'Bounds Guard', value: '-40..125 °C', note: 'Match datasheet limits' },
          { label: 'Idempotency', value: 'msgId Dedup', note: 'Blocks QoS 1 retries' },
        ],
        bullets: [
          'Enriching records with server ingest timestamps guards against drifted microcontroller clocks.',
          'Physical sensor glitches (e.g., 240 °C from a loose pull-up) distort averages unless filtered early.',
        ],
      },
      {
        id: 'm7-l5-lab',
        type: 'interactive_lab',
        title: 'Data Lifecycle & Payload Validation Lab',
        prompt: 'Generate valid packets to watch the trend chart build, then inject Bad JSON, Out-of-Range values, and Duplicate msgIds to test ingest guards.',
        labKind: 'data_lifecycle_lab',
      },
      {
        id: 'm7-l5-apps',
        type: 'applications',
        title: 'Clean Telemetry Pipelines in Production',
        prompt: 'Every dashboard chart is only as trustworthy as its ingest validator.',
        applications: [
          { title: 'Environmental Compliance Logs', detail: 'Separating raw and verified tables preserves audit traceability.' },
          { title: 'Alert Fatigue Prevention', detail: 'Filtering impossible sensor spikes stops false midnight SMS alerts.' },
        ],
        mistakes: [
          { title: 'Silently coercing bad strings to 0', fix: 'Quarantine invalid frames with explicit error reasons instead of faking zero readings.' },
        ],
      },
    ],
  },

  'm7-l6': {
    lessonId: 'm7-l6',
    tagline: 'Register unique virtual device IDs, validate hardware metadata, assign local simulated IPs, and manage device lifecycle states',
    activities: [
      {
        id: 'm7-l6-lab',
        type: 'interactive_lab',
        title: 'Local IoT Device Registry Console',
        prompt: 'Register new nodes, try submitting a duplicate Device ID to trigger validation, then deactivate, reactivate, and remove entries from the simulated fleet.',
        labKind: 'device_registry_lab',
      },
      {
        id: 'm7-l6-apps',
        type: 'applications',
        title: 'Fleet Identity Best Practices',
        prompt: 'Finish Module 07 with Practical Lab 03, the Assessment, and the Design Your Own IoT Network Mini Project.',
        applications: [
          { title: 'Provisioning Workflows', detail: 'Unique device IDs tie firmware versions, certificates, and deployment locations cleanly.' },
          { title: 'Safe Decommissioning', detail: 'Deactivating retired sensors immediately revokes stale telemetry ingestion.' },
        ],
        mistakes: [
          { title: 'Reusing identical IDs across two boards', fix: 'Always enforce uniqueness validation before issuing credentials or IP leases.' },
        ],
        capstoneNote: 'All 6 Module 07 lessons complete! Open Practical Lab 03, the Module 07 Assessment, or Design Your Own IoT Network Mini Project.',
      },
    ],
  },

  /* =========================================================================
   * MODULE 08 — IOT COMMUNICATION PROTOCOLS
   * ========================================================================= */
  'm8-l1': {
    lessonId: 'm8-l1',
    tagline: 'Configure a 2.4 / 5 GHz Wi-Fi Access Point, sweep RSSI and interference, inspect DHCP leases, and test packet loss bursts',
    activities: [
      {
        id: 'm8-l1-intro',
        type: 'intro',
        title: 'Wi-Fi (IEEE 802.11) for IoT Devices',
        subtitle: 'High bandwidth and native IP networking traded against elevated battery draw',
        visualKind: 'signals_intro',
        coreTakeaway: '2.4 GHz travels farther through walls for typical IoT sensors; 5 GHz boosts throughput at shorter range. Weak RSSI plus congestion drives exponential latency.',
        keyMetrics: [
          { label: '2.4 GHz', value: 'Longer Reach', note: 'Better wall penetration, crowded' },
          { label: '5 GHz', value: 'High Speed', note: 'Up to 150 Mbps, shorter reach' },
          { label: 'Security', value: 'WPA2 / WPA3', note: 'Never deploy Open Wi-Fi' },
        ],
        bullets: [
          'Wi-Fi suits mains-powered cameras, gateways, and smart appliances needing IP/TLS directly.',
          'Deep-sleep duty cycling helps ESP32 battery nodes survive longer between Wi-Fi bursts.',
        ],
      },
      {
        id: 'm8-l1-lab',
        type: 'interactive_lab',
        title: 'Wi-Fi AP & Signal Attenuation Lab',
        prompt: 'Switch between 2.4 GHz and 5 GHz, lower RSSI toward -90 dBm, raise channel interference, and run 10-frame burst tests to observe loss.',
        labKind: 'wifi_network_lab',
      },
      {
        id: 'm8-l1-explore',
        type: 'explore_3d',
        title: 'Inspect Wi-Fi Router & Access Point Hardware',
        prompt: 'Compare the desktop multi-antenna Wi-Fi router with the ceiling-mount enterprise access point.',
        components: ['wifi_router', 'wifi_access_point'],
        callouts: [
          { pin: 'External Dipoles', role: 'Omnidirectional Gain', note: 'Dual/quad antennas maximize horizontal room coverage.' },
          { pin: 'Ceiling Dome AP', role: 'Overhead Line-of-Sight', note: 'Reduces shadowing from racks, machinery, and walls.' },
        ],
      },
    ],
  },

  'm8-l2': {
    lessonId: 'm8-l2',
    tagline: 'Toggle BLE GAP advertising, scan nearby peripherals, connect GATT sessions, and Read, Write, or Subscribe to Notify streams',
    activities: [
      {
        id: 'm8-l2-lab',
        type: 'interactive_lab',
        title: 'BLE Advertising & GATT Explorer Lab',
        prompt: 'Scan advertising peripherals, connect to a Wearable, Beacon, or ESP32 node, read characteristics, write control values, and subscribe to live Notify updates.',
        labKind: 'ble_gatt_lab',
      },
      {
        id: 'm8-l2-explore',
        type: 'explore_3d',
        title: 'Inspect BLE Beacon & Wearable Sensor',
        prompt: 'Examine the compact coin-cell BLE beacon and wrist wearable hardware built for ultra-low power.',
        components: ['ble_beacon', 'wearable_sensor'],
        callouts: [
          { pin: '0x180D / 0x181A', role: 'Standard GATT UUIDs', note: 'Reusable service definitions let phones decode sensor data interoperably.' },
          { pin: 'Adv Interval', role: 'Battery Tuning', note: 'Longer advertising intervals extend coin-cell life from weeks to years.' },
        ],
      },
      {
        id: 'm8-l2-apps',
        type: 'applications',
        title: 'BLE in Connected Products',
        prompt: 'Keep BLE payloads short and favor NOTIFY over constant polling.',
        applications: [
          { title: 'Wi-Fi Provisioning', detail: 'Apps configure new smart devices over BLE before handing off to home Wi-Fi.' },
          { title: 'Wearable Biometrics', detail: 'Streams heart rate and step deltas cleanly on tiny LiPo cells.' },
        ],
        mistakes: [
          { title: 'Using READ polling loops instead of NOTIFY', fix: 'Subscribe to notifications so the peripheral wakes only when values change.' },
        ],
      },
    ],
  },

  'm8-l3': {
    lessonId: 'm8-l3',
    tagline: 'Publish JSON on a local EMQX/HiveMQ-style broker with QoS 0/1/2, Retained flags, +/# wildcards, and disconnect LWT alerts',
    activities: [
      {
        id: 'm8-l3-intro',
        type: 'intro',
        title: 'MQTT Publish / Subscribe Architecture',
        subtitle: 'Decoupling publishers from subscribers through a lightweight stateful broker',
        visualKind: 'mcu_architecture',
        coreTakeaway: 'Topics organize telemetry hierarchically (factory/bay-1/temp). Single-level "+" and multi-level "#" wildcards let dashboards scale cleanly without knowing publisher IPs.',
        keyMetrics: [
          { label: 'QoS 0', value: 'Fire & Forget', note: 'Lowest overhead, no ACK' },
          { label: 'QoS 1', value: 'At Least Once', note: 'PUBACK handshake' },
          { label: 'QoS 2', value: 'Exactly Once', note: '4-part PUBREC/REL/COMP' },
        ],
        bullets: [
          'Retained messages instantly deliver the last known state to newly joined subscribers.',
          'Last Will and Testament (LWT) lets the broker publish an offline alert if a device drops unexpectedly.',
        ],
      },
      {
        id: 'm8-l3-lab',
        type: 'interactive_lab',
        title: 'MQTT Broker & Topic Explorer Console',
        prompt: 'Publish retained JSON payloads, add wildcard subscribers (+ and #), switch QoS levels to inspect handshakes, and click Simulate Drop to trigger LWT.',
        labKind: 'mqtt_broker_lab',
      },
      {
        id: 'm8-l3-apps',
        type: 'applications',
        title: 'Why MQTT Dominates Industrial IoT',
        prompt: 'Ready to wire your own MQTT node in Practical Lab 01.',
        applications: [
          { title: 'Fleet Telemetry Fan-Out', detail: 'One sensor publish feeds live UI, DB writer, and anomaly detector simultaneously.' },
          { title: 'Unreliable Cellular Links', detail: 'Compact 2-byte fixed headers minimize bytes billed on roaming SIMs.' },
        ],
        mistakes: [
          { title: 'Leading slashes in topic names', fix: 'Use "factory/bay-1/temp" instead of "/factory/bay-1/temp" to avoid empty root levels.' },
        ],
        capstoneNote: 'Next: Build and verify MQTT pub/sub routing in Practical Lab 01.',
      },
    ],
  },

  'm8-l4': {
    lessonId: 'm8-l4',
    tagline: 'Test GET, POST, PUT, PATCH, and DELETE against a local REST endpoint, then open a full-duplex WebSocket stream side by side',
    activities: [
      {
        id: 'm8-l4-lab',
        type: 'interactive_lab',
        title: 'HTTP REST & WebSocket Console',
        prompt: 'Create and update JSON resources via HTTP REST (watch real 200/201/400/404 codes), then switch to WebSocket Stream to exchange full-duplex frames.',
        labKind: 'http_websocket_lab',
      },
      {
        id: 'm8-l4-cards',
        type: 'flip_cards',
        title: 'REST vs WebSocket Selection Cards',
        prompt: 'Flip each card to lock down when to pick HTTP versus WebSockets.',
        cards: [
          {
            id: 'm8-l4-c1',
            tag: 'HTTP / REST',
            title: 'Best for Config & Webhooks',
            prompt: 'Why is polling HTTP every 200 ms bad for IoT dashboards?',
            explanation: 'Every request repeats headers and TCP setup overhead, wasting battery and server sockets when nothing changed.',
            svgKind: 'voltage',
          },
          {
            id: 'm8-l4-c2',
            tag: 'WebSockets',
            title: 'Best for Live Control',
            prompt: 'What happens during the HTTP 101 upgrade?',
            explanation: 'Client and server keep a single TCP pipe open so either side can push compact JSON frames instantly with ~12 ms overhead.',
            svgKind: 'pwm_duty',
          },
        ],
      },
    ],
  },

  'm8-l5': {
    lessonId: 'm8-l5',
    tagline: 'Click Zigbee routers offline inside a live BFS mesh topology to watch self-healing rerouting and end-device isolation',
    activities: [
      {
        id: 'm8-l5-lab',
        type: 'interactive_lab',
        title: 'Zigbee Self-Healing Mesh Lab',
        prompt: 'Disable Router A to watch traffic hop through Router B automatically. Disable Router B too to observe real isolation when no relay path exists.',
        labKind: 'zigbee_mesh_lab',
      },
      {
        id: 'm8-l5-explore',
        type: 'explore_3d',
        title: 'Inspect Zigbee Coordinator & Router Nodes',
        prompt: 'Orbit the coordinator hub and mains-powered mesh router modules.',
        components: ['zigbee_coordinator', 'zigbee_router'],
        callouts: [
          { pin: 'Coordinator', role: 'Network Trust Center', note: 'One per PAN; forms the channel and bridges mesh traffic to IP.' },
          { pin: 'Mesh Router', role: 'Multi-Hop Repeater', note: 'Mains-powered nodes stay awake to forward neighbors’ frames.' },
          { pin: 'End Device', role: 'Sleeping Sensor', note: 'Sleeps deeply to save batteries and never forwards traffic for peers.' },
        ],
      },
      {
        id: 'm8-l5-apps',
        type: 'applications',
        title: 'Where Zigbee Shines',
        prompt: 'Always place mains-powered routers symmetrically between battery end nodes.',
        applications: [
          { title: 'Commercial Lighting Grids', detail: 'Hundreds of overhead bulbs act as free mesh relays spanning entire floors.' },
          { title: 'Building Automation', detail: 'Battery door contacts hop cleanly around concrete cores back to one coordinator.' },
        ],
        mistakes: [
          { title: 'Building a mesh out of battery end devices only', fix: 'End devices cannot forward packets; include always-on routers for redundancy.' },
        ],
      },
    ],
  },

  'm8-l6': {
    lessonId: 'm8-l6',
    tagline: 'Tune LoRaWAN SF7–SF12 and bandwidth to measure Time-on-Air, 1% duty-cycle compliance, approx range, and compare all 7 protocols',
    activities: [
      {
        id: 'm8-l6-intro',
        type: 'intro',
        title: 'LoRaWAN Long-Range Low-Power Architecture',
        subtitle: 'Chirp Spread Spectrum trade-offs between distance, airtime, and battery life',
        visualKind: 'signals_intro',
        coreTakeaway: 'Increasing Spreading Factor (SF7 → SF12) stretches link budget to multi-kilometer range, but roughly doubles airtime and battery draw per step.',
        keyMetrics: [
          { label: 'Topology', value: 'Star-of-Stars', note: 'Nodes → Gateways → Network Server' },
          { label: 'Duty Cycle', value: '1% Limit', note: 'Wait ≥ 99 × ToA between uplinks' },
          { label: 'Payloads', value: 'Tiny Bytes', note: 'Keep frames compact (12–51 B)' },
        ],
        bullets: [
          'Unlike Zigbee, LoRaWAN nodes do not relay packets for neighbors — all nodes transmit directly to multi-channel gateways.',
          'Always match protocol to range, power budget, and payload rate instead of defaulting everything to Wi-Fi.',
        ],
      },
      {
        id: 'm8-l6-lab',
        type: 'interactive_lab',
        title: 'LoRaWAN Airtime & 7-Protocol Matrix Lab',
        prompt: 'Slide Spreading Factor from SF7 to SF12 and watch Time-on-Air, 1% duty-cycle minimum interval, and approx range respond. Open Compare All 7 Protocols to plan your Mini Project.',
        labKind: 'lorawan_lab',
      },
      {
        id: 'm8-l6-explore',
        type: 'explore_3d',
        title: 'Inspect LoRaWAN Node & Outdoor Gateway',
        prompt: 'Examine the compact LoRa sensor node alongside the mast-mounted outdoor fiberglass LoRaWAN gateway.',
        components: ['lora_node', 'lorawan_gateway', 'soil_moisture_sensor'],
        callouts: [
          { pin: 'Fiberglass Mast', role: 'Outdoor Omni Antenna', note: 'Elevated line-of-sight dramatically extends sub-GHz link margin.' },
          { pin: 'Capacitive Probe', role: 'Corrosion-Free Soil Read', note: 'Resists oxidation far longer than exposed resistive forks.' },
        ],
      },
      {
        id: 'm8-l6-apps',
        type: 'applications',
        title: 'Capstone Protocol Selection Guide',
        prompt: 'Complete Module 08 with Practical Lab 03, the Assessment, and the Live IoT Messaging System Mini Project.',
        applications: [
          { title: 'Precision Agriculture', detail: 'Soil nodes run on AA lithium cells for years reporting hourly via LoRaWAN.' },
          { title: 'Smart Utility Metering', detail: 'Deep indoor penetration reaches basement water and gas meters cleanly.' },
        ],
        mistakes: [
          { title: 'Sending verbose JSON over LoRaWAN', fix: 'Pack sensor readings as compact binary bytes to protect airtime and battery life.' },
        ],
        capstoneNote: 'All 6 Module 08 lessons complete! Launch Practical Lab 03, take the Module 08 Assessment, or build your Live IoT Messaging System Mini Project.',
      },
    ],
  },
};

import { LESSON_EXPERIENCES_M9_TO_M13 } from './lessonExperiencesM9to13';
import { LESSON_EXPERIENCES_M14_TO_M18 } from './lessonExperiencesM14to18';
Object.assign(LESSON_EXPERIENCES, LESSON_EXPERIENCES_M9_TO_M13, LESSON_EXPERIENCES_M14_TO_M18);

