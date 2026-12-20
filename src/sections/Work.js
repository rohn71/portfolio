import React from 'react';
import { EXPERIENCE_TIMELINE } from '../constants';
import './Work.css';

const short = period => period.replace(/January|February|March|April|May|June|July|August|September|October|November|December/g, m => m.slice(0, 3));

export default function Work() {
  return (
    <section id="work" className="section work">
      <div className="wrap">
        <h2 className="section-head" data-reveal>Where I've worked</h2>
        <p className="section-lede" data-reveal>From intern to engineer II at Ping Identity, with a stint at LexisNexis before that.</p>

        <div className="jobs">
          {EXPERIENCE_TIMELINE.map(job => {
            const roles = job.roles || [{ role: job.title, period: job.period, points: job.points }];
            return (
              <article key={job.company} className="job" data-reveal>
                <header className="job-head">
                  <h3 className="job-company">{job.company}</h3>
                  <p className="job-meta">{job.location}</p>
                </header>
                <ol className="roles">
                  {roles.map(r => (
                    <li key={r.role} className="role">
                      <p className="role-when">{short(r.period)}</p>
                      <div>
                        <h4 className="role-title">{r.role}</h4>
                        <ul className="role-points">
                          {r.points.map((p, i) => <li key={i}>{p}</li>)}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="job-stack"><span>Tools</span> {job.techStack}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
