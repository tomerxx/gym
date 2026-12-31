import React from 'react';
import { Play } from 'lucide-react';
import { PhoneInviteButton } from '../components/RepFollow.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import '../styles/users.css';

/** לפני אימון: התחלה מיידית, ומתחתיה "מי מתאמן?" לשינוי המתאמנים. הניהול שלהם נמצא במסך "מתאמנים". */
export default function UsersScreen({ users, activeIds, programName, onToggle, onStart, phoneInvite, phoneLive }) {
  const activeCount = users.filter(({ id }) => activeIds.includes(id)).length;

  return (
    <main className="users panel">
      <SectionTitle as="h1" {...SECTIONS.programs} className="users__title">
        {programName}
      </SectionTitle>

      <button
        type="button"
        className="btn users__start"
        data-autofocus={activeCount > 0 || undefined}
        disabled={activeCount === 0}
        onClick={onStart}
      >
        {activeCount === 0 ? (
          'צריך לסמן לפחות מתאמן אחד'
        ) : (
          <>
            <Play className="btn__icon" fill="currentColor" aria-hidden="true" />
            התחלת אימון
          </>
        )}
      </button>

      {phoneLive && <div className="phone-ready">הטלפון מחובר, אפשר להתחיל</div>}
      {phoneInvite && !phoneLive && <PhoneInviteButton onSend={phoneInvite} />}

      <SectionTitle {...SECTIONS.trainees} className="users__question">
        מי מתאמן?
      </SectionTitle>

      <ul className="users__list">
        {users.map((user) => {
          const active = activeIds.includes(user.id);
          return (
            <li key={user.id} className="users__row">
              <button
                type="button"
                className={`btn users__toggle${active ? ' users__toggle--active' : ''}`}
                aria-pressed={active}
                onClick={() => onToggle(user.id)}
              >
                <span className="users__check" aria-hidden="true">
                  {active && '✓'}
                </span>
                {user.name}
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
