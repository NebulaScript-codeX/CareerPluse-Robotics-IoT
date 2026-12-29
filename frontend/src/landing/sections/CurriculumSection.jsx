import { useState } from 'react';
import { CURRICULUM_PHASES } from '../data/curriculumData';

export default function CurriculumSection() {
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);

  const activePhase = CURRICULUM_PHASES[activePhaseIdx];
  const activeModule = activePhase.modules[activeModuleIdx] || activePhase.modules[0];

  const handlePhaseChange = (idx) => {
    setActivePhaseIdx(idx);
    setActiveModuleIdx(0);
  };

  return (
    <section
      id="curriculum"
      className="cp-curriculum-section"
      data-phase={activePhaseIdx}
    >
      <div className="cp-container">
        <div className="cp-program-header">
          <div>
            <p className="cp-section-eyebrow">THE LEARNING BLUEPRINT</p>
            <h2 className="cp-section-title">
              YOUR JOURNEY FROM ELECTRONICS TO INTELLIGENT ROBOTICS.
            </h2>
          </div>
          <p className="cp-section-desc">
            Explore 18 carefully structured modules across three progressive
            phases. Select any phase and module below to inspect its interactive
            lessons, practical labs, and engineering mini project.
          </p>
        </div>

        {/* Phase Selector Tabs */}
        <div className="cp-phase-tabs" role="tablist" aria-label="Curriculum Phases">
          {CURRICULUM_PHASES.map((phase, idx) => {
            const isActive = idx === activePhaseIdx;
            return (
              <button
                key={phase.phase}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`cp-phase-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => handlePhaseChange(idx)}
              >
                <div className="cp-phase-tab-top">
                  <span className="cp-phase-tab-num">{phase.phase}</span>
                  <span className="cp-phase-tab-range">{phase.dayRange}</span>
                </div>
                <div className="cp-phase-tab-title">{phase.title}</div>
                <div className="cp-phase-tab-mods">{phase.moduleRange}</div>
              </button>
            );
          })}
        </div>

        {/* Split-Pane Blueprint Inspector */}
        <div className="cp-blueprint-grid">
          {/* Left: 6 Modules of Active Phase */}
          <div className="cp-blueprint-list" role="list">
            {activePhase.modules.map((mod, idx) => {
              const isSelected = idx === activeModuleIdx;
              return (
                <button
                  key={mod.number}
                  type="button"
                  role="listitem"
                  className={`cp-blueprint-row ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setActiveModuleIdx(idx)}
                >
                  <span className="cp-blueprint-num">{mod.number}</span>
                  <div className="cp-blueprint-row-text">
                    <span className="cp-blueprint-row-title">{mod.title}</span>
                    <span className="cp-blueprint-row-desc">{mod.description}</span>
                  </div>
                  <span className="cp-blueprint-arrow" aria-hidden="true">→</span>
                </button>
              );
            })}
          </div>

          {/* Right: Live Module Inspector */}
          <div className="cp-blueprint-inspector" key={activeModule.number}>
            <div className="cp-inspector-head">
              <span className="cp-curr-phase-badge">
                {activePhase.phase} · MODULE {activeModule.number}
              </span>
              <h3 className="cp-inspector-title">{activeModule.title}</h3>
              <p className="cp-inspector-desc">{activeModule.description}</p>
            </div>

            <div className="cp-inspector-columns">
              <div>
                <h4 className="cp-inspector-label">6 INTERACTIVE LESSONS</h4>
                <ol className="cp-inspector-lessons">
                  {activeModule.lessons.map((lesson, lIdx) => (
                    <li key={lesson} className="cp-lesson-item">
                      <span className="cp-lesson-idx">0{lIdx + 1}</span>
                      <span className="cp-lesson-text">{lesson}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h4 className="cp-inspector-label">3 PRACTICAL LABS</h4>
                <ul className="cp-inspector-labs">
                  {activeModule.labs.map((lab) => (
                    <li key={lab} className="cp-lab-item">
                      <span className="cp-lab-dot" aria-hidden="true" />
                      <span>{lab}</span>
                    </li>
                  ))}
                </ul>

                <div className="cp-inspector-project">
                  <span className="cp-inspector-project-kicker">MINI PROJECT</span>
                  <div className="cp-inspector-project-name">
                    {activeModule.miniProject}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
