import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import SectionTitle from './SectionTitle.jsx';
import { getAdvice } from '../data/coach.js';
import { COACH_TINT } from '../data/theme.js';
import '../styles/coach-advice.css';

/** דעת המאמן על התוכנית שבעריכה, עם הוספה בלחיצה של מה שחסר. */
export default function CoachAdvice({ exerciseIds, isVisible, onAdd, onRemove }) {
  // מה שנוסף מכאן נשאר ככפתור, כדי שהפוקוס של השלט לא ייעלם ואפשר יהיה לבטל
  const [added, setAdded] = useState({});
  const { minutes, areas, tips } = getAdvice(exerciseIds, isVisible);
  if (areas.length === 0) return null;

  const renderPart = (area, part) => {
    const key = `${area.id}/${part.name}`;
    const addedId = exerciseIds.includes(added[key]?.id) ? added[key].id : null;
    if (addedId) {
      return (
        <button
          key={key}
          type="button"
          className="btn coach__add coach__add--done"
          aria-label={`הסרת ${added[key].title}`}
          onClick={() => onRemove(addedId)}
        >
          ✓ {part.name}: {added[key].title}
        </button>
      );
    }
    if (part.covered) {
      return (
        <span key={key} className="coach__part">
          ✓ {part.name}
        </span>
      );
    }
    if (!part.suggestion) {
      return (
        <span key={key} className="coach__part coach__part--missing">
          {part.name}: אין תרגיל פעיל במאגר
        </span>
      );
    }
    return (
      <button
        key={key}
        type="button"
        className="btn coach__add"
        onClick={() => {
          setAdded({ ...added, [key]: part.suggestion });
          onAdd(part.suggestion.id);
        }}
      >
        + חסר {part.name}: {part.suggestion.title}
      </button>
    );
  };

  return (
    <section className="panel coach" aria-label="דעת המאמן">
      <div className="coach__header">
        <SectionTitle Icon={Sparkles} tint={COACH_TINT} className="coach__title">
          דעת המאמן
        </SectionTitle>
        <span className="coach__time">
          {exerciseIds.length} תרגילים, בערך {minutes} דקות
        </span>
      </div>
      {tips.map((tip) => (
        <p key={tip} className="coach__tip">
          {tip}
        </p>
      ))}
      <ul className="coach__areas">
        {areas.map((area) => (
          <li key={area.id} className="coach__area">
            <p className="coach__focus">
              <strong>{area.name}:</strong> {area.focus}{' '}
              <span className="coach__dose">{area.dose}.</span>
            </p>
            {area.parts.length > 0 && (
              <div className="coach__parts">{area.parts.map((part) => renderPart(area, part))}</div>
            )}
          </li>
        ))}
      </ul>
      <p className="coach__note">
        עצות כלליות לפי כללי אימון מקובלים. אם משהו כואב, עוצרים ומתייעצים עם איש מקצוע.
      </p>
    </section>
  );
}
