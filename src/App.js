import React from 'react';
import './App.css';
import Navbar from './components/Navbar';
import Hero from './sections/Hero';
import About from './sections/About';
import OffHours from './sections/OffHours';
import Work from './sections/Work';
import Projects from './sections/Projects';
import Skills from './sections/Skills';
import Education from './sections/Education';
import Contact from './sections/Contact';
import { useReveal } from './hooks/useReveal';

export default function App() {
  useReveal();
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <OffHours />
        <Work />
        <Projects />
        <Skills />
        <Education />
        <Contact />
      </main>
      <footer className="site-footer">
        <p>Designed and built by Rohhun Laiju, {new Date().getFullYear()}.</p>
        <a href="#top">Back to top</a>
      </footer>
    </>
  );
}
