import aboutHandsImg from '../assets/about-hands.jpg';

export default function AboutSection({ onStartLearning }) {
  return (
    <section
      id="about"
      className="cp-about-section cp-about-showcase cp-about-dark"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(9, 10, 13, 0.92) 0%, rgba(9, 10, 13, 0.68) 55%, rgba(9, 10, 13, 0.9) 100%), url(${aboutHandsImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center bottom',
      }}
    >
      <div className="cp-container cp-about-center">
        <p className="cp-about-kicker">LEARN &nbsp;·&nbsp; DESIGN &nbsp;·&nbsp; AUTOMATE</p>
        <h2 className="cp-about-display">
          Turn Your Ideas Into{' '}
          <span className="cp-about-accent-word">Intelligent Machines.</span>
        </h2>
        <p className="cp-about-sub">
          A 90-day, simulation-led engineering journey across 18 modules, 108
          interactive lessons, and 54 practical labs—bridging human creativity
          with autonomous robotics &amp; IoT.
        </p>

        <div className="cp-about-cta-bottom">
          <button
            type="button"
            className="cp-btn cp-btn-lg cp-btn-primary"
            onClick={onStartLearning}
          >
            <span>START LEARNING</span>
            <span className="cp-btn-arrow-badge" aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </section>
  );
}
