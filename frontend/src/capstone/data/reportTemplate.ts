import { DocSection, CapstoneProjectState } from '../types/studio';

export const REPORT_22_TITLES: Array<{ id: string; title: string; prompt: string }> = [
  { id: 'sec-01', title: '01. Title Page', prompt: 'Include project title, student name, cohort, mentor, institution, and submission date.' },
  { id: 'sec-02', title: '02. Abstract', prompt: 'Summarize the engineering problem, virtual architecture, validation methodology, and observed outcome in 150–250 words.' },
  { id: 'sec-03', title: '03. Introduction', prompt: 'Provide domain context and motivate why this automated robotics/IoT system matters.' },
  { id: 'sec-04', title: '04. Problem Statement', prompt: 'Define the specific operational problem, constraints, and measurable success criteria.' },
  { id: 'sec-05', title: '05. Project Objectives', prompt: 'List concrete technical objectives (hardware selection, firmware control, simulation testing).' },
  { id: 'sec-06', title: '06. Literature / Existing System Study', prompt: 'Compare baseline manual or legacy approaches against automated virtual engineering alternatives.' },
  { id: 'sec-07', title: '07. Proposed System', prompt: 'Describe your proposed solution architecture, subsystems, and control loop behavior.' },
  { id: 'sec-08', title: '08. System Architecture', prompt: 'Document block flow from sensors -> controller -> actuators -> telemetry -> safety layer.' },
  { id: 'sec-09', title: '09. Hardware Requirements', prompt: 'Enumerate controllers, sensors, actuators, power buses, and communication modules with specs.' },
  { id: 'sec-10', title: '10. Software Requirements', prompt: 'List programming languages, simulation stack, protocols, and validation tooling used.' },
  { id: 'sec-11', title: '11. System Design', prompt: 'Explain mechanical/spatial layout, coordinate frames, piping/wiring, or cell zoning.' },
  { id: 'sec-12', title: '12. Component Specifications', prompt: 'Document key ratings (voltage, current, torque, range, accuracy, interfaces) for selected parts.' },
  { id: 'sec-13', title: '13. Implementation', prompt: 'Describe step-by-step configuration, parameter tuning, and simulation assembly.' },
  { id: 'sec-14', title: '14. Code Explanation', prompt: 'Walk through your firmware/control script logic, thresholds, and safety handlers.' },
  { id: 'sec-15', title: '15. Simulation Methodology', prompt: 'Explain nominal and failure scenarios tested inside CareerPluse Engineering Studio.' },
  { id: 'sec-16', title: '16. Testing and Validation', prompt: 'Record test IDs, initial conditions, expected outputs, actual measured values, and pass/fail status.' },
  { id: 'sec-17', title: '17. Results and Discussion', prompt: 'Analyze telemetry curves, actuator diagnostics, battery aging, latency, and observed anomalies.' },
  { id: 'sec-18', title: '18. Limitations', prompt: 'Note prototype simulation boundaries (e.g., deterministic QC logic, browser-based runtime).' },
  { id: 'sec-19', title: '19. Future Scope', prompt: 'Propose hardware-in-the-loop deployment, ROS 2 migration, real sensors, or ML vision upgrades.' },
  { id: 'sec-20', title: '20. Conclusion', prompt: 'Summarize how your validated system addresses the original engineering objectives.' },
  { id: 'sec-21', title: '21. References', prompt: 'Cite datasheets, textbooks, standards, and engineering documentation used.' },
  { id: 'sec-22', title: '22. Appendix', prompt: 'Attach raw console traces, configuration JSON, additional screenshots, and revision logs.' },
];

export function expandTo22SectionReport(project: CapstoneProjectState): DocSection[] {
  const existing = project.docSections;
  const now = Date.now();
  return REPORT_22_TITLES.map((tpl, idx) => {
    // Attempt to preserve existing content matched by keyword or index
    const matched = existing.find((s) =>
      s.title.toLowerCase().includes(tpl.title.replace(/^\d+\.\s*/, '').split(' ')[0].toLowerCase())
    );
    if (matched) {
      return {
        ...matched,
        id: tpl.id,
        title: tpl.title,
      };
    }

    if (idx === 8) {
      const comps = project.components
        .map((c) => `- ${c.name} (${c.partNumber}) — ${c.enabled ? 'Enabled' : 'Disabled'}`)
        .join('\n');
      return {
        id: tpl.id,
        title: tpl.title,
        origin: 'generated',
        content: `Configured hardware modules:\n${comps}`,
        updatedAt: now,
      };
    }

    if (idx === 15) {
      const tests = project.tests
        .map((t) => `- ${t.title}: ${t.status}${t.measuredValue ? ` (${t.measuredValue})` : ''}`)
        .join('\n');
      return {
        id: tpl.id,
        title: tpl.title,
        origin: 'generated',
        content: `Recorded validation results:\n${tests}`,
        updatedAt: now,
      };
    }

    return {
      id: tpl.id,
      title: tpl.title,
      origin: 'manual',
      content: `[Student input required] ${tpl.prompt}`,
      updatedAt: now,
    };
  });
}
