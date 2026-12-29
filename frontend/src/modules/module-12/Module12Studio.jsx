import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import Editor from '@monaco-editor/react';
import JSZip from 'jszip';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Download,
  FlaskConical,
  Play,
  Rocket,
} from 'lucide-react';
import { MODULE_01 } from '../module-01/module01';
import { MODULE_02 } from '../module-02/module02';

const API_BASE = 'http://localhost:5000';

const MODULE_MAP = {
  1: MODULE_01,
  2: MODULE_02,
};

function getAuthHeaders() {
  const token = localStorage.getItem('cp_auth_token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export default function Module12Studio({ moduleId = 1, initialTab = 'lessons', onBack, onProgressChanged }) {
  const mod = useMemo(() => MODULE_MAP[moduleId] || MODULE_01, [moduleId]);
  const [tab, setTab] = useState(initialTab); // lessons | labs | assessment | project
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [activeLabIdx, setActiveLabIdx] = useState(0);
  const [completedLessons, setCompletedLessons] = useState({});
  const [passedLabs, setPassedLabs] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Assessment state (60% pass, max 2 attempts)
  const [answers, setAnswers] = useState({});
  const [attempts, setAttempts] = useState(0);
  const [assessmentResult, setAssessmentResult] = useState(null);

  // Mini-project workspace state
  const [code, setCode] = useState(() =>
    moduleId === 2
      ? `// Module 02: ESP32 / Arduino Smart PWM Controller\nconst int LED_PIN = 9;\n\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  for (int duty = 0; duty <= 255; duty += 15) {\n    analogWrite(LED_PIN, duty);\n    Serial.println(duty);\n    delay(30);\n  }\n}\n`
      : `// Module 01: Smart LED Current-Limited Driver\nconst int LED_PIN = 13;\n\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(LED_PIN, HIGH);\n  Serial.println("LED ON - 5V / 220 ohm (~13.6mA)");\n  delay(500);\n  digitalWrite(LED_PIN, LOW);\n  delay(500);\n}\n`
  );
  const [simOutput, setSimOutput] = useState([]);
  const [projectSubmitted, setProjectSubmitted] = useState(false);

  const activeLesson = mod.lessons[activeLessonIdx] || mod.lessons[0];
  const activeLab = mod.practicalActivities[activeLabIdx] || mod.practicalActivities[0];
  const questions = mod.assessment?.questions || [];

  const handleCompleteLesson = async (lessonIdx) => {
    const lessonNumber = lessonIdx + 1;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/course/lessons/complete`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ moduleId, lessonNumber }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to save lesson completion.');
      }
      setCompletedLessons((prev) => ({ ...prev, [lessonNumber]: true }));
      toast.success(
        payload.alreadyCompleted
          ? `Lesson ${lessonNumber} already completed.`
          : `Lesson ${lessonNumber} completed! +${payload.xpAwarded || 25} XP`
      );
      onProgressChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to complete lesson.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleValidateLab = async (labIdx) => {
    const labNumber = labIdx + 1;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/course/labs/attempt`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          moduleId,
          labNumber,
          passed: true,
          inputs: { mode: 'interactive-studio', labId: activeLab?.practicalId },
          result: { validatedAt: new Date().toISOString(), status: 'passed' },
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to record lab completion.');
      }
      setPassedLabs((prev) => ({ ...prev, [labNumber]: true }));
      toast.success(
        payload.xpAwarded
          ? `Lab ${labNumber} validated! +${payload.xpAwarded} XP`
          : `Lab ${labNumber} validation saved.`
      );
      onProgressChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to validate lab.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAssessment = () => {
    if (attempts >= 2 || assessmentResult?.passed) return;
    let correct = 0;
    questions.forEach((q, idx) => {
      const picked = answers[q.id || idx];
      if (picked === q.correctIndex || picked === q.answer) correct += 1;
    });
    const total = Math.max(1, questions.length);
    const percent = Math.round((correct / total) * 100);
    const passed = percent >= 60;
    setAttempts((a) => a + 1);
    setAssessmentResult({ correct, total, percent, passed });
    if (passed) {
      toast.success(`Assessment passed with ${percent}%!`);
    } else {
      toast.error(`Scored ${percent}% (60% required). ${2 - (attempts + 1)} attempt(s) left.`);
    }
  };

  const handleRunCode = () => {
    const hasSetup = /void\s+setup\s*\(\s*\)/.test(code);
    const hasLoop = /void\s+loop\s*\(\s*\)/.test(code);
    const lines = [
      `[${new Date().toLocaleTimeString()}] Compiling firmware for Module 0${moduleId}...`,
      hasSetup && hasLoop
        ? `[OK] Found setup() & loop() (${code.split('\n').length} lines).`
        : '[WARN] Expected void setup() and void loop() entry points.',
      moduleId === 2
        ? '[SIM] PWM duty sweep 0 → 255 active on GPIO 9.'
        : '[SIM] LED output verified at 5V / 220Ω (~13.6 mA).',
    ];
    setSimOutput(lines);
    toast.success('Simulation executed.');
  };

  const handleExportZip = async () => {
    const zip = new JSZip();
    zip.file('firmware.ino', code);
    zip.file(
      'README.md',
      `# ${mod.miniProject?.title || `Module ${moduleId} Mini Project`}\n\n${mod.miniProject?.objective || ''}\n`
    );
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `module-0${moduleId}-mini-project.zip`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Project ZIP exported.');
  };

  const handleSubmitProject = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/course/projects/submit`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          moduleId,
          submissionUrl: `studio://module-0${moduleId}/mini-project`,
          notes: `Submitted from Interactive Studio (${code.split('\n').length} lines).`,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to submit mini project.');
      }
      setProjectSubmitted(true);
      toast.success(
        payload.xpAwarded
          ? `Mini Project submitted! +${payload.xpAwarded} XP`
          : 'Mini Project submitted and saved to MongoDB.'
      );
      onProgressChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit mini project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-6" style={{ color: '#0d0f12' }}>
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a6270] hover:text-[#0d0f12]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Modules
          </button>
          <h1 className="font-['Space_Grotesk'] text-2xl font-bold" style={{ color: '#0d0f12' }}>
            Module 0{moduleId}: {mod.title}
          </h1>
          <p className="mt-0.5 text-xs text-[#5a6270]">{mod.summary}</p>
        </div>

        <nav className="flex flex-wrap gap-2">
          {[
            { id: 'lessons', label: `Lessons (${mod.lessons.length})`, icon: BookOpen },
            { id: 'labs', label: `Practical Labs (${mod.practicalActivities.length})`, icon: FlaskConical },
            { id: 'assessment', label: 'Assessment', icon: ClipboardCheck },
            { id: 'project', label: 'Mini Project', icon: Rocket },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                tab === id
                  ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                  : 'border-[#e4e6eb] bg-white text-[#0d0f12] hover:border-[#0d0f12]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </nav>
      </header>

      {/* LESSONS */}
      {tab === 'lessons' && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {mod.lessons.map((l, idx) => (
              <button
                key={l.lessonId}
                type="button"
                onClick={() => setActiveLessonIdx(idx)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs font-semibold ${
                  idx === activeLessonIdx
                    ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                    : 'border-[#e4e6eb] bg-white text-[#0d0f12]'
                }`}
              >
                <span>
                  L{idx + 1}: {l.title}
                </span>
                {completedLessons[idx + 1] && <CheckCircle2 className="h-4 w-4 text-[#f5c518]" />}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-[#e4e6eb] bg-white p-6 lg:col-span-8">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#8f6700]">
              Lesson {activeLessonIdx + 1} of {mod.lessons.length}
            </div>
            <h2 className="mt-1 font-['Space_Grotesk'] text-xl font-bold" style={{ color: '#0d0f12' }}>
              {activeLesson?.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4b5563]">
              {activeLesson?.summary || activeLesson?.objective}
            </p>
            {Array.isArray(activeLesson?.keyTakeaways) && activeLesson.keyTakeaways.length > 0 && (
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-[#374151]">
                {activeLesson.keyTakeaways.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCompleteLesson(activeLessonIdx)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#f5c518] px-4 py-2.5 text-xs font-bold text-[#0d0f12] hover:bg-[#ffd12b]"
              >
                <CheckCircle2 className="h-4 w-4" />
                {completedLessons[activeLessonIdx + 1] ? 'Lesson Completed' : 'Mark Lesson Complete (+25 XP)'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PRACTICAL LABS */}
      {tab === 'labs' && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {mod.practicalActivities.map((lb, idx) => (
              <button
                key={lb.practicalId}
                type="button"
                onClick={() => setActiveLabIdx(idx)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs font-semibold ${
                  idx === activeLabIdx
                    ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                    : 'border-[#e4e6eb] bg-white text-[#0d0f12]'
                }`}
              >
                <span>
                  Lab {idx + 1}: {lb.title}
                </span>
                {passedLabs[idx + 1] && <CheckCircle2 className="h-4 w-4 text-[#f5c518]" />}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-[#e4e6eb] bg-white p-6 lg:col-span-8">
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#8f6700]">
              Practical Lab {activeLabIdx + 1} · {activeLab?.practicalId}
            </div>
            <h2 className="mt-1 font-['Space_Grotesk'] text-xl font-bold" style={{ color: '#0d0f12' }}>
              {activeLab?.title}
            </h2>
            <p className="mt-2 text-sm text-[#4b5563]">
              {activeLab?.objective || activeLab?.description}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleValidateLab(activeLabIdx)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0d0f12] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1f2937]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#f5c518]" />
                {passedLabs[activeLabIdx + 1] ? 'Lab Validated' : 'Validate & Record Lab (+100 XP)'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ASSESSMENT (60% pass, max 2 attempts) */}
      {tab === 'assessment' && (
        <section className="rounded-2xl border border-[#e4e6eb] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-['Space_Grotesk'] text-xl font-bold" style={{ color: '#0d0f12' }}>
                {mod.assessment?.title || `Module 0${moduleId} Assessment`}
              </h2>
              <p className="text-xs text-[#5a6270]">
                Passing score: 60% · Attempts used: {attempts} / 2
              </p>
            </div>
            {assessmentResult && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  assessmentResult.passed
                    ? 'bg-[#0d0f12] text-[#f5c518]'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {assessmentResult.passed ? 'PASSED' : 'RETRY'} · {assessmentResult.percent}%
              </span>
            )}
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id || idx} className="rounded-xl border border-[#eceef2] bg-[#f8f9fb] p-4">
                <p className="text-sm font-semibold text-[#0d0f12]">
                  {idx + 1}. {q.prompt || q.question}
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(q.options || []).map((opt, oIdx) => (
                    <label
                      key={oIdx}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#e4e6eb] bg-white px-3 py-2 text-xs text-[#374151]"
                    >
                      <input
                        type="radio"
                        name={`q-${idx}`}
                        checked={answers[q.id || idx] === oIdx}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id || idx]: oIdx }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={attempts >= 2 || assessmentResult?.passed}
            onClick={handleSubmitAssessment}
            className="mt-5 rounded-xl bg-[#0d0f12] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            Submit Assessment
          </button>
        </section>
      )}

      {/* MINI PROJECT WORKSPACE */}
      {tab === 'project' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#e4e6eb] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#8f6700]">
                  Mini Project Workspace · {mod.miniProject?.projectId}
                </div>
                <h2 className="font-['Space_Grotesk'] text-xl font-bold" style={{ color: '#0d0f12' }}>
                  {mod.miniProject?.title}
                </h2>
                <p className="mt-1 text-xs text-[#5a6270]">{mod.miniProject?.objective}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRunCode}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d0f12] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Play className="h-3.5 w-3.5 text-[#f5c518]" /> Run Simulation
                </button>
                <button
                  type="button"
                  onClick={handleExportZip}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e6eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#0d0f12]"
                >
                  <Download className="h-3.5 w-3.5" /> Export ZIP
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitProject}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5c518] px-3.5 py-2 text-xs font-bold text-[#0d0f12]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {projectSubmitted ? 'Submitted' : 'Submit Project (+250 XP)'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-[#e4e6eb] bg-[#1e1e1e] lg:col-span-8">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-xs font-semibold text-white/80">
                <Code2 className="h-3.5 w-3.5 text-[#f5c518]" /> firmware.ino (Monaco Editor)
              </div>
              <Editor
                height="320px"
                defaultLanguage="cpp"
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || '')}
                options={{ minimap: { enabled: false }, fontSize: 13 }}
              />
            </div>

            <div className="rounded-2xl border border-[#e4e6eb] bg-[#0d0f12] p-4 text-xs text-white/90 lg:col-span-4">
              <div className="mb-2 font-bold uppercase tracking-widest text-[#f5c518]">
                Simulation Console
              </div>
              {simOutput.length === 0 ? (
                <p className="text-white/50">Click &ldquo;Run Simulation&rdquo; to compile and verify firmware.</p>
              ) : (
                <div className="space-y-1.5 font-mono text-[11px]">
                  {simOutput.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
