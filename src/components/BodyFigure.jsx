import React from 'react';
import { BODY_VIEWS } from '../data/bodyPaths.js';
import '../styles/body-figure.css';

/**
 * ציור הגוף מצד אחד, עם השרירים שצריך לצבוע באדום.
 * view   - 'front' | 'back'
 * marked - השרירים הצבועים
 * active - השרירים שבפוקוס, מקבלים מסגרת
 * viewBox - להצגת חלק מהציור בלבד
 * onMuscleClick, onMuscleHover - רק במפה שאפשר לסמן בה
 */
export default function BodyFigure({ view, marked, active = [], viewBox, onMuscleClick, onMuscleHover }) {
  const { viewBox: fullView, rest, muscles } = BODY_VIEWS[view];
  return (
    <svg className="body-figure" viewBox={viewBox ?? fullView} aria-hidden="true">
      <path className="body-figure__rest" d={rest} />
      {Object.entries(muscles).map(([muscle, d]) => (
        <path
          key={muscle}
          data-muscle={muscle}
          d={d}
          className={[
            'body-figure__muscle',
            marked.includes(muscle) && 'body-figure__muscle--marked',
            active.includes(muscle) && 'body-figure__muscle--active',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={onMuscleClick && (() => onMuscleClick(muscle))}
          onMouseEnter={onMuscleHover && (() => onMuscleHover(muscle))}
          onMouseLeave={onMuscleHover && (() => onMuscleHover(null))}
        />
      ))}
    </svg>
  );
}
