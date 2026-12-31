import React from 'react';
import { Trophy } from 'lucide-react';
import SectionTitle from '../components/SectionTitle.jsx';
import { findExercise } from '../data/exercises.js';
import { COACH_TINT } from '../data/theme.js';
import '../styles/summary.css';

export default function SummaryScreen({ summary, getWeightText, onClose }) {
  return (
    <main className="summary">
      <SectionTitle as="h1" Icon={Trophy} tint={COACH_TINT} className="summary__title">
        כל הכבוד, סיימת את האימון!
      </SectionTitle>
      {summary.programName && <div className="summary__program">{summary.programName}</div>}
      <ul className="summary__list">
        {summary.completedIds.map((id) => (
          <li key={id} className="summary__item">
            <span>
              <span className="summary__check">✓</span> {findExercise(id).title}
            </span>
            <span className="summary__weight">{getWeightText(id)}</span>
          </li>
        ))}
        {summary.skippedIds.map((id) => (
          <li key={id} className="summary__item summary__item--skipped">
            <span className="summary__skipped-name">{findExercise(id).title}</span>
            <span>דילוג</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn summary__close" data-autofocus onClick={onClose}>
        {{ exercises: 'חזרה לתרגילים', home: 'חזרה למסך הראשי' }[summary.returnTo] ?? 'חזרה לתוכניות שלי'}
      </button>
    </main>
  );
}
