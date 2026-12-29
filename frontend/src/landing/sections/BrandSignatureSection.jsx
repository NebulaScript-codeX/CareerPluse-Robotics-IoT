import careerPluseLogo from '../assets/careerpluse-logo.jpg';

export default function BrandSignatureSection() {
  return (
    <footer className="cp-signature-section">
      <div className="cp-signature-grid-bg" aria-hidden="true" />
      <div className="cp-signature-spotlight" aria-hidden="true" />

      <div className="cp-container cp-signature-inner">
        <div className="cp-signature-brand">
          <img
            src={careerPluseLogo}
            alt="CareerPluse"
            className="cp-signature-logo"
          />
          <span className="cp-signature-wordmark">
            <span className="cp-brand-career">Career</span>
            <span className="cp-brand-pluse">Pluse</span>
          </span>
        </div>

        <blockquote className="cp-signature-quote">
          <span className="cp-quote-mark" aria-hidden="true">“</span>
          The Future Isn&apos;t Just Something We Imagine. It&apos;s Something We Engineer.
        </blockquote>

        <p className="cp-signature-sub">
          From curiosity to creation, CareerPluse empowers the next generation
          of innovators to turn ideas into intelligent solutions.
        </p>

        <div className="cp-signature-footer-line">
          <span>CareerPluse — Imagine. Engineer. Innovate.</span>
        </div>
      </div>
    </footer>
  );
}
