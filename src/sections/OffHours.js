import React from 'react';
import { GiShuttlecock } from 'react-icons/gi';
import { MdDirectionsBike, MdSportsEsports, MdSportsTennis } from 'react-icons/md';
import { HOBBIES } from '../constants';
import './OffHours.css';

const ICONS = { fifa: MdSportsEsports, badminton: GiShuttlecock, cycling: MdDirectionsBike, tennis: MdSportsTennis };

export default function OffHours() {
  return (
    <section id="off-hours" className="section offhours">
      <div className="wrap">
        <h2 className="section-head" data-reveal>Off hours</h2>
        <ul className="hobbies" data-reveal>
          {HOBBIES.map(h => {
            const Icon = ICONS[h.id];
            return (
              <li key={h.id} className={`hobby${h.id === 'tennis' ? ' hobby--new' : ''}`}>
                <Icon className="hobby-icon" aria-hidden="true" />
                <span className="hobby-name">{h.name}</span>
                <span className="hobby-note">{h.note}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
