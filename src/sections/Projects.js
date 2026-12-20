import React, { Suspense } from 'react';
import { PROJECT_TIMELINE } from '../constants';
import FormBuilder from './FormBuilder';
import { ProjectView, WEBGL } from '../three/lazy';
import { useThemeContext } from '../hooks/ThemeContext';
import { useTurntableCtl } from '../hooks/useTurntableCtl';
import './Projects.css';

const KINDS = ['getlance', 'fraud'];

function ProjectCard({ p, kind, theme }) {
  const { ctl, zone, handlers, turn } = useTurntableCtl();
  return (
    <article className="project" data-reveal {...handlers}>
      {WEBGL && kind && (
        <div className="project-stage" ref={zone}>
          <Suspense fallback={null}>
            <ProjectView kind={kind} ctl={ctl} theme={theme} className="stage-view" />
          </Suspense>
          <button type="button" className="turn-btn" onClick={turn} aria-label={`Turn the ${p.title} model`}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.2h-3.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      )}
      <h3 className="project-name">{p.title}</h3>
      {p.points.map((pt, i) => <p key={i} className="project-text">{pt}</p>)}
      <p className="project-stack">{p.techStack}</p>
    </article>
  );
}

export default function Projects() {
  const [theme] = useThemeContext();
  const [featured, ...rest] = PROJECT_TIMELINE;
  const [name, award] = featured.title.split(' — ');

  return (
    <section id="projects" className="section projects">
      <div className="wrap">
        <h2 className="section-head" data-reveal>Things I've built</h2>

        <div className="feature" data-reveal>
          <div className="feature-copy">
            <h3 className="feature-name">{name}</h3>
            {award && <p className="feature-award"><span className="hl-soft">{award}</span></p>}
            <p className="feature-text">{featured.points[0]}</p>
            <p className="feature-note">Try it below. The real build sent your prompt to an LLM; this replay uses saved responses so it works anywhere.</p>
          </div>
          <FormBuilder />
        </div>

        <div className="more">
          {rest.map((p, i) => <ProjectCard key={p.title} p={p} kind={KINDS[i]} theme={theme} />)}
        </div>
      </div>
    </section>
  );
}
