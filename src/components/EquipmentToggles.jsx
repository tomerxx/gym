import React from 'react';
import { EQUIPMENT, EXERCISES } from '../data/exercises.js';

/** כיבוי והפעלה של סוגי ציוד, בכל קבוצות השרירים יחד. */
export default function EquipmentToggles({ hiddenEquipment, onToggle }) {
  return (
    <section className="panel panel--managing" aria-label="הציוד בחדר הכושר שלי">
      <h2 className="equipment-toggles__title">הציוד בחדר הכושר שלי</h2>
      <p className="manage-notice">
        לחיצה על סוג ציוד או על תרגיל מכבה או מפעילה אותו. מה שכבוי מוסתר בכל האתר, ולא נמחק.
      </p>
      <div className="equipment-toggles">
        {EQUIPMENT.map(({ id, name }) => {
          const enabled = !hiddenEquipment.includes(id);
          const count = EXERCISES.filter((ex) => ex.equipment === id).length;
          return (
            <button
              key={id}
              type="button"
              role="switch"
              aria-checked={enabled}
              className={`btn equipment-toggles__item${enabled ? '' : ' equipment-toggles__item--off'}`}
              onClick={() => onToggle(id)}
            >
              {enabled ? '✓' : '✕'} <span className="equipment-toggles__name">{name}</span> ({count})
            </button>
          );
        })}
      </div>
    </section>
  );
}
