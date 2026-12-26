import React from 'react';
import './ConnectPanel.css';

/** Back of the card in the Connect pose: the card sits at the bottom of the screen, footer on its top strip. */
export default function ConnectBack({ revealed = false }) {
  return (
    <div className={`connect-back${revealed ? ' is-revealed' : ''}`}>
      <footer className="connect-footer">
        <span>Designed & built by Rohhun Laiju</span>
        <span className="connect-footer-dot">·</span>
        <span>{new Date().getFullYear()}</span>
        <span className="connect-footer-dot">·</span>
        <span>React + Node.js</span>
        <span className="connect-footer-dot">·</span>
        <span>
          Name set in{' '}
          <a href="https://weird-type.kiyo-n-zane.com/type/obese/" target="_blank" rel="noopener noreferrer">
            Obese Type
          </a>{' '}
          by Zane Chen (MIT)
        </span>
        <span className="connect-footer-dot">·</span>
        <span>
          Card doodles via{' '}
          <a href="https://www.pinterest.com/pin/321092648455122463/" target="_blank" rel="noopener noreferrer">
            Pinterest
          </a>
        </span>
      </footer>
    </div>
  );
}
