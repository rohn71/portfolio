import React, { useEffect, useRef, useState } from 'react';
import { HANDLES } from '../constants';
import { copyToClipboard } from '../utils';
import './Contact.css';

const REASONS = [
  { id: 'collab', label: 'A collab', subject: 'Let’s build something', body: 'Hi Rohhun,\n\nI have an idea I’d like to build with you:\n\n' },
  { id: 'job', label: 'A job opportunity', subject: 'A role you might like', body: 'Hi Rohhun,\n\nI’m reaching out about a role:\n\n' },
  { id: 'chat', label: 'Just a chat', subject: 'Saying hello', body: 'Hi Rohhun,\n\n' },
];

export default function Contact() {
  const email = HANDLES.find(h => h.platform === 'Email').handle;
  const socials = HANDLES.filter(h => h.platform !== 'Email');
  const [reason, setReason] = useState('collab');
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const r = REASONS.find(x => x.id === reason);
  const subject = name.trim() ? `${r.subject}, from ${name.trim()}` : r.subject;
  const href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(r.body + (name.trim() ? `\n\n${name.trim()}` : ''))}`;

  const copy = async () => {
    try {
      await copyToClipboard(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <section id="contact" className="section contact">
      <div className="wrap contact-grid">
        <div>
          <h2 className="contact-head" data-reveal>Say hello.</h2>
          <p className="section-lede" data-reveal>
            Whether it's a collab, a job opportunity, or just a chat, drop me a line. I respond to everything.
          </p>
          <ul className="socials" data-reveal>
            {socials.map(({ Icon, platform, handle, url }) => (
              <li key={platform}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="social">
                  <Icon aria-hidden="true" className="social-icon" />
                  <span className="social-platform">{platform}</span>
                  <span className="social-handle">{handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="composer" data-reveal>
          <p className="composer-title">Start an email</p>
          <fieldset className="composer-field">
            <legend>What's it about?</legend>
            <div className="seg composer-seg">
              {REASONS.map(x => (
                <label key={x.id}>
                  <input type="radio" name="reason" value={x.id} checked={reason === x.id} onChange={() => setReason(x.id)} />
                  {x.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="composer-field">
            <label htmlFor="c-name">Your name <span className="composer-optional">(optional)</span></label>
            <input id="c-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="composer-preview">
            <p><span>To</span> {email}</p>
            <p><span>Subject</span> {subject}</p>
          </div>
          <div className="composer-actions">
            <a className="btn btn--primary" href={href}>Open in my mail app</a>
            <button type="button" className="btn btn--quiet" onClick={copy} aria-live="polite">
              {copied ? 'Copied' : 'Copy address'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
