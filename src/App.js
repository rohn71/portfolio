import React, { useEffect } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import DoodleBackground from './components/DoodleBackground';
import CardStage from './components/card/CardStage';
import SkillsSection from './components/SkillsSection';
import ResumeSection from './components/ResumeSection';
import ConnectSection from './components/ConnectSection';
import { useActiveSection } from './hooks/useActiveSection';
import { startSmoothScroll } from './lib/smoothScroll';

function App() {
  const { active, navigate } = useActiveSection();

  // smooth, inertial scrolling for the whole page
  useEffect(() => startSmoothScroll(), []);

  return (
    <div className="App">
      <DoodleBackground />
      <Navbar active={active} onNavigate={navigate} />
      <CardStage active={active} onNavigate={navigate} />
      <main>
        {/* hero + about live on the card; these sections only give it scroll room */}
        <section id="hero" className="card-spacer" aria-hidden="true" />
        <section id="about" className="card-spacer card-spacer--about" data-nav-at="-0.23" aria-hidden="true" />
        {/* not moved onto the card yet (later phases) */}
        <SkillsSection />
        <ResumeSection />
        <ConnectSection />
      </main>
    </div>
  );
}

export default App;
