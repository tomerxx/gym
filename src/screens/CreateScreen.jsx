import React from 'react';
import { ListChecks } from 'lucide-react';
import SectionTitle, { IconChip } from '../components/SectionTitle.jsx';
import { SECTIONS } from '../data/theme.js';
import '../styles/users.css';
import '../styles/new-interface.css';

/** יצירת תוכנית בממשק החדש: כניסה אחת, ובה בוחרים איך */
export default function CreateScreen({ onBody, onManual }) {
  const options = [
    { Icon: SECTIONS.body.Icon, tint: SECTIONS.body.tint, name: 'לפי שרירים', hint: 'מסמנים שרירים על הגוף, והתוכנית נבנית לבד', onClick: onBody },
    { Icon: ListChecks, tint: SECTIONS.exercises.tint, name: 'לבחור תרגילים לבד', hint: 'בוחרים אחד-אחד מתוך הרשימה', onClick: onManual },
  ];
  return (
    <main className="users panel">
      <SectionTitle as="h1" {...SECTIONS.programs} className="users__title">
        איך יוצרים את התוכנית?
      </SectionTitle>
      {options.map(({ Icon, tint, name, hint, onClick }, i) => (
        <button
          key={name}
          type="button"
          className="btn tile"
          data-autofocus={i === 0 || undefined}
          onClick={onClick}
        >
          <IconChip Icon={Icon} tint={tint} />
          <span>
            <span className="tile__name">{name}</span>
            <span className="tile__hint">{hint}</span>
          </span>
        </button>
      ))}
    </main>
  );
}
