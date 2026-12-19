import React, { useState } from 'react';
import { HANDLES } from '../../constants';
import { copyToClipboard } from '../../utils';
import ObeseTitle from '../obese/ObeseTitle';
import './ConnectPanel.css';

/** Connect: "say hello" + handles, shown on the page above the card once it has slid down. */
export default function ConnectPanel({ shown = false }) {
  const [copied, setCopied] = useState(false);

  const copyEmail = () => {
    copyToClipboard(HANDLES.find((h) => h.platform === 'Email').handle);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`connect-panel${shown ? ' is-shown' : ''}`} aria-hidden={!shown}>
      <div className="connect-header">
        <ObeseTitle className="connect-heading" text="Say hello" />
        <p className="connect-sub">
          Whether it's a collab, a job opportunity, or just a chat,
          drop me a line. I respond to everything.
        </p>
      </div>

      <div className="connect-handles">
        {HANDLES.map(({ Icon, ...h }) => (
          <a
            key={h.platform}
            href={h.url}
            className="handle-card"
            target={h.platform !== 'Email' ? '_blank' : undefined}
            rel="noopener noreferrer"
            tabIndex={shown ? undefined : -1}
          >
            <span className="handle-icon" aria-hidden="true"><Icon /></span>
            <div className="handle-info">
              <span className="handle-platform">{h.platform}</span>
              <span className="handle-name">{h.handle}</span>
            </div>
            <span className="handle-arrow" aria-hidden="true">↗&#xFE0E;</span>
          </a>
        ))}
      </div>

      <div className="connect-email-bar">
        <button className="btn" onClick={copyEmail} tabIndex={shown ? undefined : -1}>
          {copied ? 'Copied ✓' : 'Copy email'}
        </button>
      </div>
    </div>
  );
}
