import CapstoneActivity from '../models/CapstoneActivity.js';
import CapstoneSubmission from '../models/CapstoneSubmission.js';

const CAPSTONE_PROJECTS = [
  {
    id: 'warehouse-robot',
    capstoneNumber: 1,
    title: 'Autonomous Warehouse Robot',
    shortTitle: 'Warehouse AMR',
    description: 'Design a virtual robot, configure sensors, and program autonomous navigation for package delivery.',
  },
  {
    id: 'smart-agriculture',
    capstoneNumber: 2,
    title: 'Intelligent IoT Agriculture System',
    shortTitle: 'IoT Agriculture',
    description: 'Build a connected agricultural field with environmental sensors, smart valves, and rule-based irrigation.',
  },
  {
    id: 'smart-factory',
    capstoneNumber: 3,
    title: 'Smart Factory Automation Cell',
    shortTitle: 'Smart Factory',
    description: 'Architect an industrial pick-and-place cell with PLC control, conveyors, and predictive telemetry.',
  },
];

const MILESTONE_DEFS = [
  { id: 'initiated', label: 'Project Initiated', events: ['project_started', 'workspace_opened'] },
  { id: 'design', label: 'Hardware & Design Configuration', events: ['component_updated', 'schematic_updated'] },
  { id: 'code', label: 'Code Development (Ctrl+S)', events: ['code_saved'] },
  { id: 'simulation', label: 'Simulation Executed', events: ['simulation_run'] },
  { id: 'validation', label: 'Testing & Validation', events: ['test_passed', 'validation_completed'] },
  { id: 'report', label: 'Engineering Report', events: ['report_generated'] },
  { id: 'submission', label: 'Final Submission', events: ['project_submitted'] },
  { id: 'review', label: 'Review & Showcase', events: ['review_updated', 'showcase_published'] },
];

function buildProjectTracker(proj, events, submission) {
  const projEvents = events.filter((e) => e.projectId === proj.id);
  const eventTypes = new Set(projEvents.map((e) => e.eventType));
  const isSubmitted = Boolean(submission) || eventTypes.has('project_submitted');
  const isApproved = submission?.status === 'approved' || eventTypes.has('showcase_published');

  const milestones = MILESTONE_DEFS.map((m) => {
    let completed = m.events.some((ev) => eventTypes.has(ev));
    if (m.id === 'submission' && isSubmitted) completed = true;
    if (m.id === 'review' && isApproved) completed = true;
    return {
      id: m.id,
      label: m.label,
      completed,
    };
  });

  const completedCount = milestones.filter((m) => m.completed).length;
  const percent = Math.round((completedCount / milestones.length) * 100);
  const lastEvent = projEvents[0] || null;

  let status = 'not_started';
  if (isApproved) status = 'approved';
  else if (isSubmitted) status = 'submitted';
  else if (projEvents.length > 0) status = 'in_progress';

  return {
    ...proj,
    status,
    percent,
    completedMilestones: completedCount,
    totalMilestones: milestones.length,
    milestones,
    simulationsCount: projEvents.filter((e) => e.eventType === 'simulation_run').length,
    validationsCount: projEvents.filter((e) => e.eventType === 'validation_completed' || e.eventType === 'test_passed').length,
    failedTestsCount: projEvents.filter((e) => e.eventType === 'test_failed').length,
    codeSavesCount: projEvents.filter((e) => e.eventType === 'code_saved').length,
    reportsCount: projEvents.filter((e) => e.eventType === 'report_generated').length,
    lastActivityAt: lastEvent?.timestamp || submission?.submittedAt || null,
    currentStage: milestones.find((m) => !m.completed)?.label || 'Complete',
  };
}

export async function recordCapstoneEvent(req, res) {
  try {
    const studentId = req.student.id;
    const projectId = String(req.body.projectId || '').trim();
    const eventType = String(req.body.eventType || '').trim();
    const title = String(req.body.title || eventType).trim();
    const detail = String(req.body.detail || '').trim();
    const meta = req.body.meta && typeof req.body.meta === 'object' ? req.body.meta : {};

    if (!projectId || !eventType) {
      return res.status(400).json({ success: false, message: 'projectId and eventType are required.' });
    }

    const created = await CapstoneActivity.create({
      studentId,
      projectId,
      eventType,
      title,
      detail,
      meta,
      timestamp: new Date(),
    });

    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
}

export async function getCapstoneProgress(req, res) {
  try {
    const studentId = req.student.id;
    const [events, submissions] = await Promise.all([
      CapstoneActivity.find({ studentId }).sort({ timestamp: -1 }).limit(500).lean(),
      CapstoneSubmission.find({ studentId }).lean(),
    ]);

    const subByNum = new Map(submissions.map((s) => [s.capstoneNumber, s]));
    const projects = CAPSTONE_PROJECTS.map((proj) =>
      buildProjectTracker(proj, events, subByNum.get(proj.capstoneNumber))
    );

    const overallPercent = Math.round(
      projects.reduce((acc, p) => acc + p.percent, 0) / Math.max(1, projects.length)
    );

    const summary = {
      overallPercent,
      totalProjects: projects.length,
      started: projects.filter((p) => p.status !== 'not_started').length,
      inProgress: projects.filter((p) => p.status === 'in_progress').length,
      submitted: projects.filter((p) => p.status === 'submitted' || p.status === 'approved').length,
      approved: projects.filter((p) => p.status === 'approved').length,
      totalSimulations: events.filter((e) => e.eventType === 'simulation_run').length,
      totalValidations: events.filter((e) => e.eventType === 'validation_completed' || e.eventType === 'test_passed').length,
      totalCodeSaves: events.filter((e) => e.eventType === 'code_saved').length,
      totalReports: events.filter((e) => e.eventType === 'report_generated').length,
      totalFailedTests: events.filter((e) => e.eventType === 'test_failed').length,
    };

    const achievements = [
      { id: 'first_start', label: 'First Project Started', unlocked: summary.started >= 1 },
      { id: 'first_sim', label: 'First Successful Simulation', unlocked: summary.totalSimulations >= 1 },
      { id: 'first_val', label: 'First Successful Validation', unlocked: summary.totalValidations >= 1 },
      { id: 'first_report', label: 'First Engineering Report', unlocked: summary.totalReports >= 1 },
      { id: 'first_submit', label: 'First Project Submission', unlocked: summary.submitted >= 1 },
      { id: 'first_approved', label: 'First Approved Project', unlocked: summary.approved >= 1 },
      { id: 'all_done', label: 'All Three Projects Completed', unlocked: summary.submitted >= 3 },
    ];

    return res.status(200).json({
      success: true,
      data: {
        summary,
        projects,
        achievements,
        recentActivity: events.slice(0, 30),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getCapstoneProjectProgress(req, res) {
  try {
    const studentId = req.student.id;
    const projectId = String(req.params.projectId || '').trim();
    const proj = CAPSTONE_PROJECTS.find((p) => p.id === projectId);
    if (!proj) {
      return res.status(404).json({ success: false, message: 'Capstone project not found.' });
    }
    const [events, submission] = await Promise.all([
      CapstoneActivity.find({ studentId, projectId }).sort({ timestamp: -1 }).lean(),
      CapstoneSubmission.findOne({ studentId, capstoneNumber: proj.capstoneNumber }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        project: buildProjectTracker(proj, events, submission),
        activity: events.slice(0, 50),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getCapstoneActivity(req, res) {
  try {
    const studentId = req.student.id;
    const projectId = req.query.projectId ? String(req.query.projectId) : null;
    const filter = projectId ? { studentId, projectId } : { studentId };
    const events = await CapstoneActivity.find(filter).sort({ timestamp: -1 }).limit(100).lean();
    return res.status(200).json({ success: true, data: events });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

export async function getCapstoneAnalytics(req, res) {
  try {
    const studentId = req.student.id;
    const [events, submissions] = await Promise.all([
      CapstoneActivity.find({ studentId }).sort({ timestamp: 1 }).lean(),
      CapstoneSubmission.find({ studentId }).lean(),
    ]);
    const subByNum = new Map(submissions.map((s) => [s.capstoneNumber, s]));
    const projectComparison = CAPSTONE_PROJECTS.map((proj) => {
      const t = buildProjectTracker(proj, events, subByNum.get(proj.capstoneNumber));
      return {
        name: proj.shortTitle,
        completion: t.percent,
        simulations: t.simulationsCount,
        validations: t.validationsCount,
        codeSaves: t.codeSavesCount,
      };
    });

    const dailyMap = new Map();
    for (const ev of events) {
      const d = new Date(ev.timestamp).toISOString().slice(0, 10);
      dailyMap.set(d, (dailyMap.get(d) || 0) + 1);
    }
    const activityByDay = Array.from(dailyMap.entries())
      .slice(-14)
      .map(([date, count]) => ({ date: date.slice(5), count }));

    return res.status(200).json({
      success: true,
      data: { projectComparison, activityByDay },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
