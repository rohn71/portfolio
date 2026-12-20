import React from 'react';
import { SKILL_TILES } from '../constants';
import './Skills.css';

const GROUPS = [
  { name: 'Frontend', items: ['React', 'JavaScript', 'TypeScript', 'Redux', 'CSS3', 'SCSS'] },
  { name: 'Backend', items: ['Node.js', 'Express', 'MongoDB', 'MySQL', 'Java'] },
  { name: 'Tooling and identity', items: ['Docker', 'Git', 'Git / GitHub', 'Jest', 'IAM'] },
];

export default function Skills() {
  const byName = Object.fromEntries(SKILL_TILES.map(s => [s.name, s]));
  return (
    <section id="skills" className="section skills">
      <div className="wrap skills-grid">
        <div>
          <h2 className="section-head" data-reveal>What I work with</h2>
          <p className="section-lede" data-reveal>The everyday kit, and still learning more of it.</p>
        </div>
        <div className="skill-groups" data-reveal>
          {GROUPS.map(g => (
            <div key={g.name} className="skill-group">
              <h3 className="skill-group-name">{g.name}</h3>
              <ul className="skill-list">
                {g.items.map(n => byName[n]).filter(Boolean).map(({ name, Icon, url }) => (
                  <li key={name}>
                    <a className="skill" href={url} target="_blank" rel="noopener noreferrer">
                      <Icon aria-hidden="true" className="skill-icon" />
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
