import { useEffect, useRef, useState } from 'react';
import careerPluseLogo from '../assets/careerpluse-logo.jpg';

const NAV_ITEMS = [
  { label: 'Program', href: '#program' },
  { label: 'Curriculum', href: '#curriculum' },
  { label: 'Labs', href: '#labs' },
  { label: 'Projects', href: '#projects' },
  { label: 'About', href: '#about' },
];

export default function Navbar({ onStartLearning }) {
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 12 : false
  );
  const [isCompact, setIsCompact] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastScrollY = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 12);

      const delta = currentY - lastScrollY.current;
      if (Math.abs(delta) < 6) return;

      if (currentY <= 12) {
        setIsCompact(false);
      } else if (delta > 0 && currentY > 40) {
        setIsCompact(true);
      } else if (delta < 0) {
        setIsCompact(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className={`cp-navbar ${scrolled ? 'is-scrolled' : ''} ${isCompact ? 'is-compact' : ''}`}>
      <div className="cp-container cp-navbar-inner">
        <a href="#top" className="cp-brand" aria-label="CareerPluse Home">
          <img src={careerPluseLogo} alt="CareerPluse logo" className="cp-brand-img" />
          <span className="cp-brand-wordmark">CareerPluse</span>
        </a>

        <nav aria-label="Primary Navigation">
          <ul className="cp-nav-links">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className="cp-nav-link"
                  onClick={(e) => handleNavClick(e, item.href)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="cp-nav-actions">
          <a
            href="#top"
            className="cp-btn cp-btn-sm cp-btn-outline"
            onClick={(e) => handleNavClick(e, '#top')}
          >
            Back to CareerPluse
          </a>
          <button
            type="button"
            className="cp-btn cp-btn-sm cp-btn-primary"
            onClick={onStartLearning}
          >
            <span>Start Learning</span>
            <span className="cp-btn-arrow-badge" aria-hidden="true">↗</span>
          </button>

          <button
            type="button"
            className="cp-mobile-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M3 7h18M3 12h18M3 17h18" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="cp-mobile-menu">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="cp-nav-link"
              onClick={(e) => handleNavClick(e, item.href)}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#top"
            className="cp-nav-link"
            onClick={(e) => handleNavClick(e, '#top')}
          >
            Back to CareerPluse
          </a>
        </div>
      )}
    </header>
  );
}
