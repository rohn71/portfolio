import React, { Suspense, lazy, useEffect } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import CardStage from './components/card/CardStage';
import { useActiveSection } from './hooks/useActiveSection';
import { startSmoothScroll } from './lib/smoothScroll';

// colour experiments: loaded in local development only, so none of it ships in the built site
const ThemeLab = process.env.NODE_ENV === 'development'
  ? lazy(() => import('./components/dev/ThemeLab'))
  : null;

function App() {
  const { active, navigate } = useActiveSection();

  // smooth, inertial scrolling for the whole page
  useEffect(() => startSmoothScroll(), []);

  return (
    <div className="App">
      <Navbar active={active} onNavigate={navigate} />
      <CardStage onNavigate={navigate} />
      {ThemeLab && <Suspense fallback={null}><ThemeLab /></Suspense>}
      <main>
        {/* every section lives on the card (Connect's links sit above it); these sections only give it
            scroll room. data-nav-at = where a nav click lands, in screen heights
            past the section top (the point where the card has settled) */}
        <section id="hero" className="card-spacer" aria-hidden="true" />
        <section id="about" className="card-spacer card-spacer--about" data-nav-at="-0.38" aria-hidden="true" />
        <section id="skills" className="card-spacer" data-nav-at="-0.22" aria-hidden="true" />
        <section id="resume" className="card-spacer card-spacer--resume" data-nav-at="-0.06" aria-hidden="true" />
        <section id="connect" className="card-spacer card-spacer--connect" data-nav-at="0.1" aria-hidden="true" />
      </main>
    </div>
  );
}

export default App;
