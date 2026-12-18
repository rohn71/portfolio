import React from 'react';
import { SKILL_TILES } from '../../constants';
import './SkillsBack.css';

// formation, back row → front row (15 skills: 3-4-4-4)
const FORMATION = [3, 4, 4, 4];
// row depth on the pitch (% from the far edge); the front of the card runs off-screen
const ROW_Y = [23, 42, 61, 80];

function lineup(tiles) {
  const out = [];
  let i = 0;
  FORMATION.forEach((count, row) => {
    for (let c = 0; c < count && i < tiles.length; c++, i++) {
      // even spacing across the row, every other row nudged sideways for a staggered look
      const nudge = row % 2 ? -3 : 3;
      out.push({ ...tiles[i], x: ((c + 0.5) / count) * 100 + (count === 3 ? 0 : nudge), y: ROW_Y[row], order: i });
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
