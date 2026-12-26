import React from 'react';
import { FiArrowDown } from 'react-icons/fi';
import {
  EDUCATION,
  EXPERIENCE_TIMELINE,
  PROJECT_TIMELINE,
  TYPE_META,
} from '../../constants';
import ObeseTitle from '../obese/ObeseTitle';
import './ResumeBack.css';

function TimelineCard({ item, meta, org, hideTypeTag = false }) {
  const showTitleDateRow = hideTypeTag && item.period;

  return (
    <div className="timeline-entry">
      <div className="timeline-node" />

      <article className="timeline-card">
        <div className={`timeline-card-head ${hideTypeTag ? 'no-type-tag' : ''}`}>
          {!hideTypeTag && (
            <span className="timeline-type-tag">
              {meta.label}
            </span>
          )}
          {!showTitleDateRow && item.period && <span className="timeline-period">{item.period}</span>}
        </div>

        {showTitleDateRow ? (
          <div className="timeline-title-row">
            <h3 className="timeline-title timeline-title-inline">{item.title}</h3>
            <span className="timeline-period timeline-period-inline">{item.period}</span>
          </div>
        ) : (
          <h3 className="timeline-title">{item.title}</h3>
        )}

        {org && (
          <p className="timeline-org">
            {org}
            {item.location && <><span className="timeline-sep" aria-hidden="true">·</span><span className="timeline-location">{item.location}</span></>}
          </p>
        )}

        {item.roles && (
          <div className="timeline-roles">
            {item.roles.map((roleItem, idx) => (
              <div key={`${roleItem.role}-${idx}`} className="timeline-role-block">
                <p className="timeline-role-heading">
                  {roleItem.role}
                  {roleItem.period && (
                    <>
                      <span className="timeline-sep timeline-role-sep" aria-hidden="true">·</span>
                      <span className="timeline-role-period">{roleItem.period}</span>
                    </>
                  )}
                </p>
                <ul className="timeline-points">
                  {roleItem.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {item.points && (
          <ul className="timeline-points">
            {item.points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        )}

        {item.techStack && <p className="timeline-tech">{item.techStack}</p>}
      </article>
    </div>
  );
}

/** Back of the card in the Resume pose: the full resume, laid flat on a tall card. */
export default function ResumeBack({ revealed = false }) {
  const educationItem = {
    type: EDUCATION.type,
    title: EDUCATION.title,
    period: EDUCATION.period,
    location: EDUCATION.location,
  };

  return (
    <div className={`resume-back${revealed ? ' is-revealed' : ''}`}>
      <div className="resume-header">
        <ObeseTitle className="resume-heading" text="The journey" />
      </div>

      <div className="resume-columns">
        <div className="resume-column">
          <h3 className="resume-column-heading">Experience</h3>
          <div className="resume-column-stack">
            {EXPERIENCE_TIMELINE.map((item, idx) => (
              <TimelineCard
                key={`exp-${idx}`}
                item={item}
                meta={TYPE_META[item.type]}
                org={item.company}
                hideTypeTag
              />
            ))}
          </div>
        </div>

        <div className="resume-column">
          <h3 className="resume-column-heading">Projects</h3>
          <div className="resume-column-stack">
            {PROJECT_TIMELINE.map((item, idx) => (
              <TimelineCard
                key={`proj-${idx}`}
                item={item}
                meta={TYPE_META[item.type]}
                org={null}
              />
            ))}
          </div>

          <h3 className="resume-column-heading resume-column-heading-secondary">Education</h3>
          <div className="resume-column-stack">
            <TimelineCard
              item={educationItem}
              meta={TYPE_META.education}
              org={EDUCATION.institution}
              hideTypeTag
            />
          </div>
        </div>
      </div>

      {/* at the end of the journey, in the card's bottom-right corner */}
      <div className="resume-footer">
        <a
          href="/Rohhun_Laiju_Resume.pdf"
          className="btn btn--primary"
          download="Rohhun_Laiju_Resume.pdf"
        >
          Download CV
          {/* two arrows on a track, like the Connect links: on hover the first drops out of view
              and the second comes down in behind it */}
          <span className="btn-arrow" aria-hidden="true">
            <span className="btn-arrow-track">
              <FiArrowDown />
              <FiArrowDown />
            </span>
          </span>
        </a>
      </div>
    </div>
  );
}
