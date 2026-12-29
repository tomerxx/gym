import React, { useState } from 'react';
import BodyFigure from '../components/BodyFigure.jsx';
import ProgramDetails from '../components/ProgramDetails.jsx';
import { findExercise } from '../data/exercises.js';
import { getMuscle } from '../data/muscles.js';
import '../styles/programs.css';

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export default function ProgramsScreen({
  programs,
  getWeightText,
  isVisible,
  selectedId,
  onSelect,
  openedExerciseId,
  onOpenExercise,
  managing,
  onManagingChange,
  onStart,
  onCreate,
  onEdit,
  onDelete,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const selected = programs.find((program) => program.id === selectedId) || programs[0];

  const handleDelete = (id) => {
    if (confirmDeleteId === id) {
      setConfirmDeleteId(null);
      onDelete(id);
    } else {
      setConfirmDeleteId(id);
    }
  };

  return (
    <main className="programs">
      <section className={`panel${managing ? ' panel--managing' : ''}`} data-column>
        <div className="programs__header">
          <h2 className="panel__title">
            {managing ? 'עריכת תוכניות שמורות' : 'תוכניות שמורות'}
          </h2>
          {programs.length > 0 && (
            <button
              type="button"
              className={`btn manage-button${managing ? ' manage-button--active' : ''}`}
              aria-pressed={managing}
              aria-label={managing ? 'סיום מצב עריכה' : 'עריכת התוכניות השמורות'}
              data-autofocus={(managing && !openedExerciseId) || undefined}
              onClick={() => onManagingChange(!managing)}
            >
              {managing ? '✓ סיום' : <PencilIcon />}
            </button>
          )}
        </div>

        {managing && (
          <p className="manage-notice">מצב עריכה פעיל: אפשר לערוך או למחוק תוכניות.</p>
        )}
        {programs.length === 0 && <p className="programs__empty">אין עדיין תוכניות שמורות.</p>}

        <div className="programs__list" data-list>
          {programs.map((program) => {
            const isSelected = program === selected;
            const visible = program.exerciseIds
              .map(findExercise)
              .filter((ex) => ex && isVisible(ex));
            const visibleCount = visible.length;
            const muscles = visible.map((ex) => getMuscle(ex.id));
            const confirming = confirmDeleteId === program.id;
            return (
              <div key={program.id} className="program">
                <button
                  type="button"
                  className={`program__select${isSelected ? ' program__select--active' : ''}`}
                  aria-current={isSelected || undefined}
                  aria-label={
                    managing ? program.name : `${program.name}, ${visibleCount} תרגילים. התחלת אימון`
                  }
                  data-list-current={isSelected || undefined}
                  data-autofocus={(isSelected && !managing && !openedExerciseId) || undefined}
                  // מעבר על הכרטיס מציג את הפירוט, ולחיצה מתחילה אימון
                  onFocus={() => onSelect(program.id)}
                  onClick={() => (managing ? onSelect(program.id) : onStart(program))}
                >
                  <div>
                    <div className="program__name">{program.name}</div>
                    <div className="program__meta">{visibleCount} תרגילים</div>
                  </div>
                  {/* במצב עריכה המקום תפוס על ידי כפתורי העריכה והמחיקה */}
                  {!managing && (
                    <div className="program__muscles">
                      <BodyFigure view="front" marked={muscles} />
                      <BodyFigure view="back" marked={muscles} />
                    </div>
                  )}
                </button>

                {managing && (
                  <>
                    <button
                      type="button"
                      className="btn program__action"
                      aria-label={`עריכת ${program.name}`}
                      onClick={() => onEdit(program)}
                    >
                      עריכה
                    </button>
                    <button
                      type="button"
                      className="btn program__action program__action--delete"
                      aria-label={`${confirming ? 'אישור מחיקת' : 'מחיקת'} ${program.name}`}
                      onClick={() => handleDelete(program.id)}
                      onBlur={() => setConfirmDeleteId(null)}
                    >
                      {confirming ? 'למחוק?' : 'מחיקה'}
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn programs__create"
          data-autofocus={programs.length === 0 || undefined}
          onClick={onCreate}
        >
          + יצירת תוכנית חדשה
        </button>
      </section>

      {selected && (
        <ProgramDetails
          key={selected.id}
          program={selected}
          getWeightText={getWeightText}
          isVisible={isVisible}
          openedExerciseId={openedExerciseId}
          onOpenExercise={(id) => onOpenExercise(selected.id, id)}
        />
      )}
    </main>
  );
}
