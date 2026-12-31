import React from 'react';
import { IconChip } from '../components/SectionTitle.jsx';
import { MORE_ITEMS } from '../data/interface.js';
import { SECTIONS } from '../data/theme.js';
import '../styles/new-interface.css';

/** "עוד": המסכים שפחות משתמשים בהם. lastId - המסך שחזרו ממנו */
export default function MoreScreen({ lastId, onNavigate }) {
  const focusId = MORE_ITEMS.some(({ id }) => id === lastId) ? lastId : MORE_ITEMS[0].id;
  return (
    <main className="tiles">
      {MORE_ITEMS.map(({ id, name, hint }) => (
        <button
          key={id}
          type="button"
          className="btn tile"
          data-autofocus={id === focusId || undefined}
          onClick={() => onNavigate(id)}
        >
          <IconChip {...SECTIONS[id]} />
          <span>
            <span className="tile__name">{name}</span>
            <span className="tile__hint">{hint}</span>
          </span>
        </button>
      ))}
    </main>
  );
}
