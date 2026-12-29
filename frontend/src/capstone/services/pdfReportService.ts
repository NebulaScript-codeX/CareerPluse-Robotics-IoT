import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CapstoneProjectState, StudentProfile } from '../types/studio';
import { CAPSTONE_META } from '../data/capstones';
import { CAREERPLUSE_LOGO_URL } from '../components/BrandLogo';
import { formatDate, formatTime } from '../utils/cn';

// Color palette aligned with CareerPluse Engineering Studio
const INK: [number, number, number] = [23, 23, 23];          // #171717
const INK_SECONDARY: [number, number, number] = [104, 104, 104]; // #686868
const ACCENT: [number, number, number] = [242, 183, 5];      // #F2B705
const BORDER: [number, number, number] = [231, 231, 229];    // #E7E7E5
const MUTED: [number, number, number] = [247, 247, 245];     // #F7F7F5
const PASS_GREEN: [number, number, number] = [22, 163, 74];  // #16A34A
const FAIL_RED: [number, number, number] = [220, 38, 38];    // #DC2626

interface AutoTableDoc extends jsPDF {
  lastAutoTable?: { finalY: number };
}

function getFinalY(doc: AutoTableDoc, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

/**
 * Loads the official CareerPluse logo onto a clean white canvas
 * and converts it to a PNG data URL for crisp embedding in jsPDF.
 */
async function loadLogoDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = CAREERPLUSE_LOGO_URL;
  });
}

function formatConfigRows(project: CapstoneProjectState): Array<[string, string]> {
  if (project.id === 'warehouse') {
    const c = project.warehouseConfig;
    return [
      ['Target Delivery Bay', c.targetBay],
      ['Path Planner Algorithm', c.algorithm.toUpperCase()],
      ['Max Drive Speed', `${c.maxSpeed.toFixed(1)} m/s`],
      ['LiDAR Sensor Range', `${c.sensorRange.toFixed(1)} m`],
      ['Obstacle Avoidance', c.obstacleAvoidance ? 'Enabled' : 'Disabled'],
      ['Dynamic Aisle Obstacle', c.dynamicObstacleActive ? 'Enabled' : 'Disabled'],
    ];
  }
  if (project.id === 'agriculture') {
    const c = project.agricultureConfig;
    return [
      ['Environmental Scenario', c.scenario.charAt(0).toUpperCase() + c.scenario.slice(1)],
      ['Low Moisture Trigger', `${c.moistureThresholdLow}%`],
      ['High Moisture Cutoff', `${c.moistureThresholdHigh}%`],
      ['Auto Irrigation Rules', c.autoIrrigation ? 'Enabled' : 'Disabled'],
      ['Pump Flow Rate', `${c.flowRateLpm} L/min`],
      ['Ambient Temp / Humidity', `${c.ambientTempInput}°C / ${c.ambientHumidityInput}%`],
    ];
  }
  const c = project.factoryConfig;
  return [
    ['Conveyor Speed', `${c.conveyorSpeed.toFixed(1)} m/s`],
    ['Robot Cycle Multiplier', `${c.robotCycleSpeed.toFixed(1)}x`],
    ['Deterministic QC Threshold', `${c.inspectionThreshold} pts`],
    ['Digital Twin Wireframe Overlay', c.showDigitalTwin ? 'Enabled' : 'Hidden'],
    ['Fault Scenario', c.faultScenario.replace(/_/g, ' ')],
    ['Corrective Action Applied', c.correctiveActionApplied ? 'Yes' : 'No'],
  ];
}

function ensureSpace(doc: AutoTableDoc, y: number, needed: number, margin = 18): number {
  const pageH = doc.internal.pageSize.getHeight();
  if (y + needed > pageH - margin) {
    doc.addPage();
    return 24;
  }
  return y;
}

function drawSectionHeading(doc: AutoTableDoc, num: string, title: string, y: number): number {
  y = ensureSpace(doc, y, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...INK_SECONDARY);
  doc.text(`SECTION ${num}`, 18, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...INK);
  doc.text(title, 18, y + 6);

  // Subtle divider with short yellow anchor bar
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.line(18, y + 8.5, doc.internal.pageSize.getWidth() - 18, y + 8.5);
  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(0.9);
  doc.line(18, y + 8.5, 36, y + 8.5);

  return y + 15;
}

/**
 * Exports a comprehensive, vector-formatted PDF report containing the official
 * CareerPluse branding, cover page, configuration, hardware modules, full
 * documentation (distinguishing generated vs. manual sections), validation
 * test results, workflow milestones, telemetry summary, and captured evidence.
 */
export async function exportCapstonePdfReport(
  project: CapstoneProjectState,
  student: StudentProfile
): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' }) as AutoTableDoc;
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const contentW = pageW - marginX * 2;
  const meta = CAPSTONE_META[project.id];
  const generatedAt = Date.now();

  const logoDataUrl = await loadLogoDataUrl();

  const completedMilestones = project.milestones.filter((m) => m.completed).length;
  const passedTests = project.tests.filter((t) => t.status === 'PASS').length;
  const failedTests = project.tests.filter((t) => t.status === 'FAIL').length;

  // =========================================================================
  // PAGE 1 — COVER PAGE
  // =========================================================================
  // Top thin accent bar
  doc.setFillColor(...ACCENT);
  doc.rect(0, 0, pageW, 2.5, 'F');

  // Official Logo & Organization Lockup
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', marginX, 20, 20, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...INK);
    doc.text('CareerPluse Engineering Studio', marginX + 25, 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text('Build. Simulate. Validate. Engineer. · HEAL BHARAT SERVICES LLP', marginX + 25, 33.5);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...INK);
    doc.text('CareerPluse Engineering Studio', marginX, 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text('HEAL BHARAT SERVICES LLP', marginX, 34);
  }

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.line(marginX, 47, pageW - marginX, 47);

  // Title Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...INK_SECONDARY);
  doc.text(`COMPREHENSIVE ENGINEERING REPORT  ·  ${project.code.toUpperCase()}`, marginX, 74);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...INK);
  const titleLines = doc.splitTextToSize(project.title, contentW);
  doc.text(titleLines, marginX, 87);

  let coverY = 87 + titleLines.length * 10.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...INK_SECONDARY);
  const subLines = doc.splitTextToSize(project.subtitle, contentW - 12);
  doc.text(subLines, marginX, coverY + 2);
  coverY += subLines.length * 6 + 12;

  // Short accent rule
  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(1.4);
  doc.line(marginX, coverY, marginX + 28, coverY);
  coverY += 12;

  // Summary Snapshot Strip
  const boxW = (contentW - 9) / 4;
  const kpis = [
    { label: 'PROJECT STATUS', value: project.status },
    { label: 'MILESTONES', value: `${completedMilestones} / ${project.milestones.length}` },
    { label: 'TESTS PASSED', value: `${passedTests} / ${project.tests.length}` },
    { label: 'EVIDENCE ITEMS', value: String(project.evidence.length) },
  ];
  kpis.forEach((k, idx) => {
    const bx = marginX + idx * (boxW + 3);
    doc.setFillColor(...MUTED);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(bx, coverY, boxW, 20, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text(k.label, bx + 4, coverY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...INK);
    doc.text(k.value, bx + 4, coverY + 14.5);
  });

  // Author & Report Metadata Table anchored near bottom of cover
  autoTable(doc, {
    startY: pageH - 86,
    margin: { left: marginX, right: marginX },
    theme: 'plain',
    styles: {
      fontSize: 9,
      cellPadding: { top: 2.8, bottom: 2.8, left: 4, right: 4 },
      textColor: INK,
      lineColor: BORDER,
      lineWidth: { bottom: 0.25 },
    },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: 'bold', textColor: INK_SECONDARY },
      1: { cellWidth: 'auto' },
    },
    body: [
      ['Student Author', `${student.name} (${student.email})`],
      ['Program & Track', `${student.program}`],
      ['Cohort', student.cohort],
      ['Capstone Category', project.category],
      ['Simulation Environment', meta.environmentLabel],
      ['Controller Language', project.activeLanguage.toUpperCase()],
      ['Report Generated', `${formatDate(generatedAt)} at ${formatTime(generatedAt)}`],
    ],
  });

  // Honest prototype disclaimer box on cover
  doc.setFillColor(254, 249, 195);
  doc.setDrawColor(242, 183, 5);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, pageH - 29, contentW, 13, 1.2, 1.2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...INK);
  doc.text(
    'Prototype Report Notice: Simulation metrics, test outcomes, and telemetry originate from the CareerPluse browser prototype runtime (kinematic / deterministic models).',
    marginX + 3.5,
    pageH - 23.2,
    { maxWidth: contentW - 7 }
  );

  // =========================================================================
  // CONTENT PAGES
  // =========================================================================
  doc.addPage();
  let y = 24;

  // SECTION 01 — Executive Objective & Deliverables
  y = drawSectionHeading(doc, '01', 'Project Objective, Pass Condition & Deliverables', y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('Objective', marginX, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(50, 50, 50);
  const objLines = doc.splitTextToSize(meta.objective, contentW);
  doc.text(objLines, marginX, y + 5);
  y += 5 + objLines.length * 4.5 + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text('Validation Pass Condition', marginX, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(50, 50, 50);
  const passLines = doc.splitTextToSize(meta.passCondition, contentW);
  doc.text(passLines, marginX, y + 5);
  y += 5 + passLines.length * 4.5 + 5;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['#', 'Required Capstone Deliverable']],
    body: meta.deliverables.map((d, i) => [`0${i + 1}`, d]),
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.5, textColor: INK, cellPadding: 2.5 },
    alternateRowStyles: { fillColor: MUTED },
    columnStyles: { 0: { cellWidth: 14, halign: 'center' } },
  });
  y = getFinalY(doc, y + 30) + 12;

  // SECTION 02 — System Configuration & Hardware Modules
  y = drawSectionHeading(doc, '02', 'System Configuration & Hardware Modules', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Configuration Parameter', 'Active Value']],
    body: formatConfigRows(project),
    headStyles: { fillColor: MUTED, textColor: INK, fontSize: 8.5, fontStyle: 'bold', lineColor: BORDER, lineWidth: 0.25 },
    bodyStyles: { fontSize: 8.5, textColor: INK, cellPadding: 2.6, lineColor: BORDER, lineWidth: 0.2 },
    columnStyles: { 0: { cellWidth: 72, fontStyle: 'bold', textColor: INK_SECONDARY } },
  });
  y = getFinalY(doc, y + 35) + 7;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Module Name', 'Part No.', 'Category', 'State', 'Key Specifications']],
    body: project.components.map((c) => [
      c.name,
      c.partNumber,
      c.category,
      c.enabled ? 'Active' : 'Disabled',
      Object.entries(c.properties)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', '),
    ]),
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.8, textColor: INK, cellPadding: 2.4, valign: 'top' },
    alternateRowStyles: { fillColor: MUTED },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 24, font: 'courier' },
      2: { cellWidth: 25 },
      3: { cellWidth: 16 },
      4: { cellWidth: 'auto' },
    },
  });
  y = getFinalY(doc, y + 40) + 12;

  // SECTION 03 — Technical Documentation
  y = drawSectionHeading(doc, '03', 'Engineering Documentation', y);

  for (const sec of project.docSections) {
    const bodyLines = doc.splitTextToSize(sec.content || 'No content recorded.', contentW);
    const estHeight = 14 + bodyLines.length * 4.4;
    y = ensureSpace(doc, y, Math.min(estHeight, 45));

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...INK);
    doc.text(sec.title, marginX, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...INK_SECONDARY);
    const originText =
      sec.origin === 'generated'
        ? `Auto-generated from project state · Updated ${formatDate(sec.updatedAt)}`
        : `Manual student engineering note · Updated ${formatDate(sec.updatedAt)}`;
    doc.text(originText, marginX, y + 4);

    y += 8.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(45, 45, 45);
    for (const line of bodyLines) {
      y = ensureSpace(doc, y, 5.5);
      doc.text(line, marginX, y);
      y += 4.35;
    }
    y += 5;
  }

  y += 4;

  // SECTION 04 — Testing & Validation Results
  y = drawSectionHeading(doc, '04', 'Testing & Validation Results', y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...INK_SECONDARY);
  doc.text(
    `Summary: ${passedTests} Passed  ·  ${failedTests} Failed  ·  ${project.tests.length - passedTests - failedTests} Not Tested  (Total: ${project.tests.length} validation checks)`,
    marginX,
    y
  );
  y += 5;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Validation Check', 'Status', 'Criterion', 'Measured / Details', 'Run Time']],
    body: project.tests.map((t) => [
      t.title,
      t.status,
      t.criterion,
      [t.measuredValue, t.details].filter(Boolean).join(' — ') || 'Not executed yet',
      t.lastRunAt ? formatTime(t.lastRunAt) : '—',
    ]),
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.8, textColor: INK, cellPadding: 2.6, valign: 'top' },
    alternateRowStyles: { fillColor: MUTED },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: 21, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 36, font: 'courier', fontSize: 7 },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 18, halign: 'right', font: 'courier', fontSize: 7 },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 1) {
        const val = String(data.cell.raw || '');
        if (val === 'PASS') data.cell.styles.textColor = PASS_GREEN;
        else if (val === 'FAIL') data.cell.styles.textColor = FAIL_RED;
        else data.cell.styles.textColor = INK_SECONDARY;
      }
    },
  });
  y = getFinalY(doc, y + 36) + 12;

  // SECTION 05 — Workflow Milestones
  y = drawSectionHeading(doc, '05', 'Engineering Workflow Milestones', y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Stage', 'Milestone', 'Status', 'Validation Requirement']],
    body: project.milestones.map((m, i) => [
      `0${i + 1} · ${m.stage}`,
      m.title,
      m.completed ? 'Completed' : 'Pending',
      m.requirement,
    ]),
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8, textColor: INK, cellPadding: 2.4 },
    alternateRowStyles: { fillColor: MUTED },
    columnStyles: {
      0: { cellWidth: 28, font: 'courier', fontSize: 7.4 },
      1: { cellWidth: 46, fontStyle: 'bold' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 'auto' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 2) {
        data.cell.styles.textColor =
          data.cell.raw === 'Completed' ? PASS_GREEN : INK_SECONDARY;
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });
  y = getFinalY(doc, y + 40) + 12;

  // SECTION 06 — Telemetry & Captured Evidence
  y = drawSectionHeading(doc, '06', 'Telemetry Summary & Captured Evidence', y);

  if (project.telemetryHistory.length > 0) {
    const recent = project.telemetryHistory.slice(-10);
    const keys = Object.keys(recent[0]).filter((k) => k !== 'time' && k !== 't');
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Time', ...keys]],
      body: recent.map((row) => [row.time, ...keys.map((k) => String(row[k] ?? '—'))]),
      headStyles: { fillColor: MUTED, textColor: INK, fontSize: 7.5, fontStyle: 'bold', lineColor: BORDER, lineWidth: 0.25 },
      bodyStyles: { fontSize: 7.3, font: 'courier', textColor: INK, cellPadding: 2, lineColor: BORDER, lineWidth: 0.2 },
    });
    y = getFinalY(doc, y + 28) + 8;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text(
      'No simulation telemetry series recorded at export time. Run the 3D simulation to capture live readings.',
      marginX,
      y
    );
    y += 9;
  }

  // Embedded Evidence Items & Real Screenshots
  if (project.evidence.length > 0) {
    for (const ev of project.evidence.slice(0, 6)) {
      if (ev.type === 'screenshot' && ev.dataUrl) {
        y = ensureSpace(doc, y, 74);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text(`${ev.title} (${ev.milestoneId})`, marginX, y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...INK_SECONDARY);
        doc.text(`${ev.description} · ${formatDate(ev.createdAt)} ${formatTime(ev.createdAt)}`, marginX, y + 4);
        try {
          doc.setDrawColor(...BORDER);
          doc.setLineWidth(0.3);
          doc.rect(marginX, y + 6, 118, 60);
          doc.addImage(ev.dataUrl, 'PNG', marginX + 0.5, y + 6.5, 117, 59);
          y += 72;
        } catch {
          doc.text('(Screenshot preview could not be embedded.)', marginX, y + 10);
          y += 15;
        }
      } else {
        y = ensureSpace(doc, y, 24);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...INK);
        doc.text(`[${ev.type.toUpperCase()}] ${ev.title} — ${formatDate(ev.createdAt)}`, marginX, y);
        const summary = (ev.payloadSummary || ev.description).slice(0, 380);
        doc.setFont('courier', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(65, 65, 65);
        const lines = doc.splitTextToSize(summary, contentW);
        doc.text(lines.slice(0, 6), marginX, y + 4.5);
        y += 6 + Math.min(6, lines.length) * 3.1 + 4;
      }
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text('No evidence screenshots or log captures attached yet.', marginX, y);
  }

  // =========================================================================
  // RUNNING HEADERS & FOOTERS (Content pages only)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    // Header
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...INK_SECONDARY);
    doc.text(`CareerPluse Engineering Studio  ·  ${project.code}: ${project.title}`, marginX, 11);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(marginX, 13.5, pageW - marginX, 13.5);

    // Footer
    doc.line(marginX, pageH - 13, pageW - marginX, pageH - 13);
    doc.text('HEAL BHARAT SERVICES LLP  ·  Prototype Report', marginX, pageH - 8.5);
    doc.text(`Page ${i} of ${totalPages}`, pageW - marginX, pageH - 8.5, { align: 'right' });
  }

  const fileName = `careerpluse-${project.id}-engineering-report.pdf`;
  doc.save(fileName);
  return fileName;
}
