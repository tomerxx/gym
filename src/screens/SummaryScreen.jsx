import React from 'react';
import { findExercise } from '../data/exercises.js';
import '../styles/summary.css';

export default function SummaryScreen({ summary, getWeightText, onClose }) {
  return (
    <main className="summary">
      <h1 className="summary__title">כל הכבוד, סיימת את האימון! 💪</h1>
      {summary.programName && <div className="summary__program">{summary.programName}</div>}
      <ul className="summary__list">
        {summary.completedIds.map((id) => (
          <li key={id} className="summary__item">
            <span>✓ {findExercise(id).title}</span>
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
        {summary.returnTo === 'exercises' ? 'חזרה לתרגילים' : 'חזרה לתוכניות שלי'}
      </button>
    </main>
  );
}
