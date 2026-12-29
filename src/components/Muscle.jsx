import React from 'react';
import BodyFigure from './BodyFigure.jsx';
import { MUSCLE_THEME } from '../data/theme.js';
import '../styles/section-title.css';

/** ציור קטן של קבוצת השרירים, מתוך מפת הגוף. */
export function MuscleIcon({ muscle }) {
  const { tint, view, marked, crop } = MUSCLE_THEME[muscle];
  return (
    <span className="muscle-icon" style={{ '--tint': tint }}>
      <BodyFigure view={view} marked={marked} viewBox={crop} />
    </span>
  );
}

/** שם קבוצת השרירים של תרגיל, בצבע שלה. */
export function MuscleLabel({ exercise }) {
  return (
    <span className="muscle-label" style={{ color: MUSCLE_THEME[exercise.muscle].tint }}>
      {exercise.muscleLabel}
    </span>
  );
}
