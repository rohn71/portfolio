import React from 'react';
import { SKILL_TILES } from '../../constants';
import './SkillsBack.css';

// the Skills card is portrait: five rows of three, back row → front row (15 skills).
// rows: % depth on the pitch from the far edge
const FORMATION = [3, 3, 3, 3, 3];
const ROWS = [14, 29, 44, 59, 74];

function lineup(tiles) {
  const out = [];
  let i = 0;
  FORMATION.forEach((count, row) => {
    for (let c = 0; c < count && i < tiles.length; c++, i++) {
      out.push({ ...tiles[i], x: ((c + 0.5) / count) * 100, y: ROWS[row], order: i });
    }
  });
  return out;
}

const PLAYERS = lineup(SKILL_TILES);

/** Back of the card in the Skills pose: the card tilts back and the skills stand on it like a match lineup. */
export default function SkillsBack({ revealed = false }) {
  return (
    <div className={`skills-back${revealed ? ' is-revealed' : ''}`}>
      <ul className="lineup" aria-label="Skills">
        {PLAYERS.map(({ name, Icon, color, url, x, y, order }) => (
          <li
            key={name}
            className="player"
            style={{ left: `${x}%`, top: `${y}%`, '--i': order, '--tint': color }}
          >
            <a className="player-stand" href={url} target="_blank" rel="noopener noreferrer">
              <span className="player-frame">
                <Icon className="player-icon" style={{ color }} aria-hidden="true" />
              </span>
              <span className="player-name">{name}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
