import React from 'react';
import { SKILL_TILES } from '../../constants';
import ObeseTitle from '../obese/ObeseTitle';
import './SkillsBack.css';

// skills grouped by where they sit in the stack (names must match SKILL_TILES)
const GROUPS = [
  { name: 'Frontend', items: ['React', 'JavaScript', 'TypeScript', 'Redux', 'CSS3', 'SCSS'] },
  { name: 'Backend', items: ['Node.js', 'Express', 'Python', 'Java', 'Kafka', 'MongoDB', 'MySQL'] },
  { name: 'Tooling and identity', items: ['Docker', 'Git', 'Jest', 'Playwright', 'IAM', 'OAuth 2.0'] },
];

const BY_NAME = Object.fromEntries(SKILL_TILES.map((s) => [s.name, s]));

/** Back of the card in the Skills pose: the kit, grouped, as one-colour chips. */
export default function SkillsBack({ revealed = false }) {
  let i = 0; // running index for the staggered reveal

  return (
    <div className={`skills-back${revealed ? ' is-revealed' : ''}`}>
      <div className="skills-head">
        <ObeseTitle className="skills-title" text="What I work with" />
        <p className="skills-lede">The everyday kit, and still learning more of it.</p>
      </div>

      <div className="skill-groups">
        {GROUPS.map((g) => (
          <div className="skill-group" key={g.name} role="group" aria-label={g.name}>
            <h3 className="skill-group-name">{g.name}</h3>
            <ul className="skill-list">
              {g.items.map((n) => BY_NAME[n]).filter(Boolean).map(({ name, Icon, url, color }) => (
                <li key={name} style={{ '--i': i++ }}>
                  <a className="skill-chip" href={url} target="_blank" rel="noopener noreferrer" style={{ '--brand': color }}>
                    <Icon className="skill-chip-icon" aria-hidden="true" />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
