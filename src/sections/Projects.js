import React from 'react';
import { PROJECT_TIMELINE } from '../constants';
import FormBuilder from './FormBuilder';
import './Projects.css';

export default function Projects() {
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
          {rest.map(p => (
            <article key={p.title} className="project" data-reveal>
              <h3 className="project-name">{p.title}</h3>
              {p.points.map((pt, i) => <p key={i} className="project-text">{pt}</p>)}
              <p className="project-stack">{p.techStack}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
