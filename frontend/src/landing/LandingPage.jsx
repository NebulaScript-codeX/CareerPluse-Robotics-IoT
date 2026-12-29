import Navbar from './components/Navbar';
import HeroSection from './sections/HeroSection';
import ProgramIntroSection from './sections/ProgramIntroSection';
import CurriculumSection from './sections/CurriculumSection';
import LabsSection from './sections/LabsSection';
import ProjectsSection from './sections/ProjectsSection';
import AboutSection from './sections/AboutSection';
import BrandSignatureSection from './sections/BrandSignatureSection';
import './styles/landing.css';

export default function LandingPage({ onStartLearning }) {
  const handleStartLearning = () => {
    if (typeof onStartLearning === 'function') {
      onStartLearning();
      return;
    }
    const programEl = document.getElementById('program');
    if (programEl) {
      programEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="cp-landing">
      <Navbar onStartLearning={handleStartLearning} />
      <main>
        <HeroSection onStartLearning={handleStartLearning} />
        <ProgramIntroSection />
        <CurriculumSection />
        <LabsSection />
        <ProjectsSection />
        <AboutSection onStartLearning={handleStartLearning} />
      </main>
      <BrandSignatureSection />
    </div>
  );
}
