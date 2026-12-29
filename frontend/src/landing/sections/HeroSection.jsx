import { useEffect, useRef, useState } from 'react';
import StatsPanel from '../components/StatsPanel';
import heroRobotImg from '../assets/hero-robot.jpg';

// Replace null with an imported video file from ../assets/ when provided.
const VIDEO_SRC = null;

const AMBIENT_PARTICLES = [
  { top: '14%', left: '16%', delay: '0s', size: 4 },
  { top: '26%', right: '10%', delay: '1.2s', size: 3 },
  { top: '62%', left: '8%', delay: '2.1s', size: 3.5 },
  { top: '78%', right: '16%', delay: '0.8s', size: 4 },
  { top: '42%', left: '4%', delay: '1.7s', size: 2.5 },
  { top: '48%', right: '5%', delay: '2.6s', size: 3 },
];

export default function HeroSection({ onStartLearning }) {
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const chamberRef = useRef(null);
  const bgLayerRef = useRef(null);
  const midLayerRef = useRef(null);
  const fgLayerRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const chamber = chamberRef.current;
    if (!chamber) return;

    const handlePointerMove = (e) => {
      const rect = chamber.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = `translate(${nx * 18}px, ${ny * 14}px)`;
      }
      if (midLayerRef.current) {
        midLayerRef.current.style.transform = `translate(${-nx * 10}px, ${-ny * 8}px) scale(1.02)`;
      }
      if (fgLayerRef.current) {
        fgLayerRef.current.style.transform = `translate(${nx * 14}px, ${ny * 12}px)`;
      }
    };

    const handlePointerLeave = () => {
      if (bgLayerRef.current) bgLayerRef.current.style.transform = 'translate(0px, 0px)';
      if (midLayerRef.current) midLayerRef.current.style.transform = 'translate(0px, 0px) scale(1)';
      if (fgLayerRef.current) fgLayerRef.current.style.transform = 'translate(0px, 0px)';
    };

    chamber.addEventListener('pointermove', handlePointerMove);
    chamber.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      chamber.removeEventListener('pointermove', handlePointerMove);
      chamber.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  useEffect(() => {
    if (!videoModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setVideoModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [videoModalOpen]);

  const handleAboutProgram = () => {
    setVideoModalOpen(true);
  };

  return (
    <section id="top" className="cp-hero">
      <div className="cp-container cp-hero-grid">
        <div className="cp-hero-content">
          <p className="cp-eyebrow cp-anim-up">
            ENGINEERING THE FUTURE WITH INTELLIGENT SYSTEMS
          </p>

          <h1 className="cp-hero-title cp-anim-up cp-anim-delay-1">
            BUILD SMARTER
            <br />
            MACHINES POWERED BY
            <br />
            ROBOTICS &amp; IoT
          </h1>

          <p className="cp-hero-desc cp-anim-up cp-anim-delay-2">
            Transform your ideas into intelligent machines. Master robotics,
            electronics, embedded systems, IoT and automation through
            interactive lessons, hands-on simulations and real-world engineering
            projects.
          </p>

          <div className="cp-hero-actions cp-anim-up cp-anim-delay-3">
            <button
              type="button"
              className="cp-btn cp-btn-lg cp-btn-primary"
              onClick={onStartLearning}
            >
              <span>START LEARNING</span>
              <span className="cp-btn-arrow-badge" aria-hidden="true">↗</span>
            </button>
            <button
              type="button"
              className="cp-btn cp-btn-lg cp-btn-outline"
              onClick={handleAboutProgram}
            >
              <span>ABOUT THE PROGRAM</span>
              <span className="cp-btn-play-icon" aria-hidden="true">▶</span>
            </button>
          </div>

          <StatsPanel />
        </div>

        {/* Right Side: 3-Layer Futuristic Robot Activation Chamber */}
        <div className="cp-hero-visual cp-anim-robot">
          <div ref={chamberRef} className="cp-exhibition-chamber">
            {/* SVG ClipPath for organic asymmetrical sculpted silhouette */}
            <svg width="0" height="0" className="cp-svg-defs" aria-hidden="true">
              <defs>
                <clipPath id="cp-chamber-clip" clipPathUnits="objectBoundingBox">
                  <path d="M 0.24,0.03 C 0.42,0.0 0.66,0.01 0.82,0.08 C 0.96,0.14 0.99,0.28 0.98,0.48 C 0.97,0.68 0.95,0.84 0.83,0.93 C 0.70,1.01 0.46,0.99 0.26,0.96 C 0.08,0.93 0.02,0.79 0.02,0.58 C 0.02,0.38 0.05,0.12 0.24,0.03 Z" />
                </clipPath>
              </defs>
            </svg>

            {/* BACKGROUND LAYER: Luminous concentric rings, halo & ambient particles */}
            <div ref={bgLayerRef} className="cp-layer-bg" aria-hidden="true">
              <div className="cp-ambient-halo" />
              <span className="cp-orbital-ring ring-outer" />
              <span className="cp-orbital-ring ring-mid" />
              <span className="cp-orbital-ring ring-inner" />
              {AMBIENT_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  className="cp-ambient-particle"
                  style={{
                    top: p.top,
                    left: p.left,
                    right: p.right,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </div>

            {/* MIDDLE LAYER: Sculpted Robot Display Frame */}
            <div ref={midLayerRef} className="cp-layer-mid">
              <div className="cp-sculpted-silhouette">
                <img
                  src={heroRobotImg}
                  alt="Futuristic metallic humanoid robot"
                  className="cp-robot-img"
                  loading="eager"
                  decoding="async"
                />
                <div className="cp-chamber-sheen" aria-hidden="true" />
              </div>
            </div>

            {/* FOREGROUND LAYER: Fine orbital arcs, glowing sensor points & micro-annotations */}
            <div ref={fgLayerRef} className="cp-layer-fg" aria-hidden="true">
              <svg className="cp-fg-arcs" viewBox="0 0 500 440" fill="none">
                <path
                  d="M 46 130 A 220 220 0 0 1 180 28"
                  stroke="rgba(10,10,12,0.16)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <path
                  d="M 455 290 A 210 210 0 0 1 335 415"
                  stroke="rgba(10,10,12,0.16)"
                  strokeWidth="1"
                />
              </svg>

              <div className="cp-sensor-tag tag-sensor">
                <span className="cp-sensor-dot" />
                <span className="cp-sensor-line" />
                <div className="cp-sensor-copy">
                  <span className="cp-sensor-title">SENSOR TECHNOLOGY</span>
                  <span className="cp-sensor-sub">Real-Time Environment Detection</span>
                </div>
              </div>

              <div className="cp-sensor-tag tag-systems">
                <span className="cp-sensor-dot" />
                <span className="cp-sensor-line" />
                <div className="cp-sensor-copy">
                  <span className="cp-sensor-title">ROBOTIC SYSTEMS</span>
                  <span className="cp-sensor-sub">Mechanical Design &amp; Motion Control</span>
                </div>
              </div>

              <div className="cp-sensor-tag tag-automation">
                <span className="cp-sensor-dot" />
                <span className="cp-sensor-line" />
                <div className="cp-sensor-copy">
                  <span className="cp-sensor-title">INTELLIGENT AUTOMATION</span>
                  <span className="cp-sensor-sub">Embedded Systems &amp; IoT</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {videoModalOpen && (
        <div
          className="cp-video-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Course Overview Video"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="cp-video-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="cp-video-modal-close"
              aria-label="Close video dialog"
              onClick={() => setVideoModalOpen(false)}
            >
              ×
            </button>
            <div className="cp-video-container">
              {VIDEO_SRC ? (
                <video src={VIDEO_SRC} className="cp-video-element" controls autoPlay />
              ) : (
                <div className="cp-video-placeholder">
                  <div className="cp-video-grid-bg" aria-hidden="true" />
                  <button
                    type="button"
                    className="cp-video-play-btn"
                    aria-label="Play CareerPluse Robotics & IoT Course Introduction Video"
                  >
                    <span className="cp-video-play-triangle" aria-hidden="true">▶</span>
                  </button>
                  <div className="cp-video-meta">
                    <span className="cp-video-badge">COURSE OVERVIEW VIDEO</span>
                    <h3 className="cp-video-title">
                      Inside the CareerPluse Robotics &amp; IoT Master Engineering Program
                    </h3>
                    <p className="cp-video-caption">
                      Official program walkthrough video — ready for playback once uploaded to{' '}
                      <code>src/landing/assets/</code>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
