import { useEffect, useRef, useState } from 'react';

// Replace null with an imported video file from ../assets/ when provided.
const VIDEO_SRC = null;

const PROGRAM_SPECS = [
  { value: '18', label: 'Structured Modules' },
  { value: '108', label: 'Interactive Lessons' },
  { value: '54', label: 'Practical Labs' },
  { value: '18', label: 'Mini Projects' },
  { value: '3', label: 'Capstone Projects' },
];

const PHASES = [
  {
    id: 'phase-01',
    tag: 'PHASE 01',
    title: 'Robotics & Electronics Foundations',
    description:
      'Build rock-solid engineering fundamentals across circuit design, microcontrollers, sensors, actuators, and embedded C/C++ programming.',
  },
  {
    id: 'phase-02',
    tag: 'PHASE 02',
    title: 'Internet of Things & Connected Systems',
    description:
      'Design connected hardware architectures using wireless protocols, edge telemetry, cloud dashboards, and real-time device communication.',
  },
  {
    id: 'phase-03',
    tag: 'PHASE 03',
    title: 'Advanced Robotics & Intelligent Automation',
    description:
      'Integrate kinematics, autonomous navigation, control loops, and intelligent automation into production-grade robotics capstones.',
  },
];

export default function ProgramIntroSection() {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const targets = root.querySelectorAll('.cp-scroll-reveal');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleTogglePlay = () => {
    if (!VIDEO_SRC || !videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  return (
    <section id="program" ref={sectionRef} className="cp-program-section">
      <div className="cp-container">
        <div className="cp-program-header cp-scroll-reveal">
          <div>
            <p className="cp-section-eyebrow">INTRODUCING THE PROGRAM</p>
            <h2 className="cp-section-title">ENGINEER BEYOND LIMITS.</h2>
          </div>
          <p className="cp-section-desc">
            A practical 90-day engineering journey designed to help learners
            build intelligent machines, understand connected systems and develop
            real-world robotics solutions.
          </p>
        </div>

        <div className="cp-specs-grid">
          {PROGRAM_SPECS.map((spec) => (
            <div key={spec.label} className="cp-spec-card">
              <div className="cp-spec-num">{spec.value}</div>
              <div className="cp-spec-label">{spec.label}</div>
            </div>
          ))}
        </div>

        <div className="cp-phases-flow">
          {PHASES.map((phase, idx) => (
            <div key={phase.tag} className="cp-phase-step">
              <article id={phase.id} className="cp-phase-card">
                <div>
                  <span className="cp-phase-tag">{phase.tag}</span>
                  <h3 className="cp-phase-title">{phase.title}</h3>
                  <p className="cp-phase-text">{phase.description}</p>
                </div>
              </article>
              {idx < PHASES.length - 1 && (
                <div className="cp-phase-connector" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14" />
                    <path d="M13 6l6 6-6 6" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
