import { useState } from 'react';
import { CURRICULUM_PHASES } from '../data/curriculumData';
import labBgImg from '../assets/lab-bg.jpg';

const CAPSTONES = [
  {
    num: 'CAPSTONE 01',
    title: 'Autonomous Warehouse Robot',
    category: 'AUTONOMOUS NAVIGATION · SLAM · ROS 2',
    description:
      'Design and program an autonomous mobile robot capable of 2D LiDAR mapping, A* path planning, dynamic obstacle avoidance, and automated payload delivery.',
    highlights: ['2D LiDAR SLAM', 'A* Pathfinding', 'Fleet Telemetry'],
  },
  {
    num: 'CAPSTONE 02',
    title: 'Intelligent IoT Agriculture System',
    category: 'CONNECTED SYSTEMS · MQTT · CLOUD TELEMETRY',
    description:
      'Build a multi-node environmental sensing network with automated irrigation triggers, real-time cloud dashboards, and secure MQTT communication.',
    highlights: ['Multi-Node Mesh', 'Automated Irrigation', 'Cloud Alerts'],
  },
  {
    num: 'CAPSTONE 03',
    title: 'Autonomous Smart Factory',
    category: 'INDUSTRIAL ROBOTICS · DIGITAL TWIN · AI VISION',
    description:
      'Integrate 6-DOF robotic arm manipulation, AI object sorting, IIoT predictive maintenance, and a live synchronized 3D digital twin.',
    highlights: ['6-DOF Kinematics', 'AI Vision Sorting', '3D Digital Twin'],
  },
];

const ALL_MINI_PROJECTS = CURRICULUM_PHASES.flatMap((p) =>
  p.modules.map((m) => ({ number: m.number, title: m.miniProject }))
);

export default function ProjectsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeCap = CAPSTONES[activeIdx];

  return (
    <section id="projects" className="cp-projects-section">
      <div className="cp-container">
        <div className="cp-program-header">
          <div>
            <p className="cp-section-eyebrow">ENGINEERING SHOWCASE</p>
            <h2 className="cp-section-title">REAL-WORLD ROBOTICS &amp; IoT BUILDS.</h2>
          </div>
          <p className="cp-section-desc">
            Every module culminates in a hands-on mini project, leading up to
            three flagship capstones that prove end-to-end engineering mastery.
          </p>
        </div>

        {/* Interactive Asymmetric Capstone Spotlight */}
        <div className="cp-capstone-showcase">
          <div
            className="cp-capstone-spotlight"
            key={activeCap.num}
            style={{
              backgroundImage: `linear-gradient(105deg, rgba(8, 9, 12, 0.94) 38%, rgba(8, 9, 12, 0.65) 100%), url(${labBgImg})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center right',
            }}
          >
            <div className="cp-capstone-spot-inner">
              <span className="cp-capstone-num">{activeCap.num}</span>
              <h3 className="cp-capstone-spot-title">{activeCap.title}</h3>
              <p className="cp-capstone-cat">{activeCap.category}</p>
              <p className="cp-capstone-desc">{activeCap.description}</p>
              <div className="cp-capstone-tags">
                {activeCap.highlights.map((h) => (
                  <span key={h} className="cp-capstone-tag">{h}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="cp-capstone-selector" role="tablist" aria-label="Flagship Capstones">
            {CAPSTONES.map((cap, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={cap.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cp-cap-select-row ${isActive ? 'is-active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <span className="cp-cap-select-num">{cap.num}</span>
                  <span className="cp-cap-select-title">{cap.title}</span>
                  <span className="cp-cap-select-arrow" aria-hidden="true">→</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 18 Module Mini-Projects Index */}
        <div className="cp-mini-projects-wrap">
          <div className="cp-mini-header">
            <span className="cp-section-eyebrow">18 MODULE MINI PROJECTS</span>
          </div>
          <div className="cp-mini-grid">
            {ALL_MINI_PROJECTS.map((proj) => (
              <div key={proj.number} className="cp-mini-item">
                <span className="cp-mini-num">{proj.number}</span>
                <span className="cp-mini-name">{proj.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
