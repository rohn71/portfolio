import React from 'react';
import { EDUCATION } from '../constants';
import './Education.css';

export default function Education() {
  return (
    <section id="education" className="section education">
      <div className="wrap edu" data-reveal>
        <h2 className="edu-school">{EDUCATION.institution}</h2>
        <div className="edu-meta">
          <p>{EDUCATION.title}</p>
          <p>{EDUCATION.location}</p>
          <p>{EDUCATION.period.replace('–', 'to')}</p>
        </div>
      </div>
    </section>
  );
}
