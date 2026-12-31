import React, { useState } from 'react';
import { Play } from 'lucide-react';
import BodyFigure from '../components/BodyFigure.jsx';
import { findExercise } from '../data/exercises.js';
import { getMuscle } from '../data/muscles.js';
import { loadLastProgramId } from '../data/workoutLog.js';
import '../styles/new-interface.css';

const FIRST_PROGRAM_ID = 'starter-quick-push'; // קצרה, למי שעוד לא התאמן
const OTHERS = 3;

/** המסך הראשי בממשק החדש: אימון אחד גדול שמתחילים בלחיצה, ועוד כמה לבחירה */
export default function HomeScreen({ programs, favoriteIds, isVisible, onStart, onAll }) {
  const [lastId] = useState(loadLastProgramId);
  const visibleOf = (program) =>
    program.exerciseIds.map(findExercise).filter((ex) => ex && isVisible(ex));
  const ready = programs.filter((program) => visibleOf(program).length > 0);
  const last = ready.find(({ id }) => id === lastId);
  const main = last ?? ready.find(({ id }) => id === FIRST_PROGRAM_ID) ?? ready[0];
  const isFavorite = ({ id }) => favoriteIds.includes(id);
  const rest = ready.filter((program) => program !== main);
  const others = [
    ...rest.filter(isFavorite),
    ...rest.filter((program) => !isFavorite(program)),
  ].slice(0, OTHERS);

  const renderFigures = (program) => {
    const muscles = [...new Set(visibleOf(program).map((ex) => getMuscle(ex.id)))];
    return (
      <span className="home__figures">
        <BodyFigure view="front" marked={muscles} />
        <BodyFigure view="back" marked={muscles} />
      </span>
    );
  };

  return (
    <main className="home">
      <h1 className="home__title">
        {last ? 'מה עושים היום?' : 'ברוכים הבאים! מתחילים בלחיצה אחת'}
      </h1>
      {main && (
        <button
          type="button"
          className="btn home__main"
          data-autofocus
          aria-label={`התחלת אימון: ${main.name}`}
          onClick={() => onStart(main)}
        >
          <span className="home__text">
            <span className="home__label">{last ? 'האימון האחרון שלכם' : 'אימון מומלץ להתחלה'}</span>
            <span className="home__name">{main.name}</span>
            <span className="home__meta">{visibleOf(main).length} תרגילים</span>
            <span className="home__start">
              <Play fill="currentColor" aria-hidden="true" />
              התחלת אימון
            </span>
          </span>
          {renderFigures(main)}
        </button>
      )}
      {others.length > 0 && (
        <>
          <h2 className="home__subtitle">או אימון אחר</h2>
          <div className="home__others">
            {others.map((program) => (
              <button
                key={program.id}
                type="button"
                className="btn home__other"
                aria-label={`התחלת אימון: ${program.name}`}
                onClick={() => onStart(program)}
              >
                {renderFigures(program)}
                <span>
                  <span className="home__other-name">{program.name}</span>
                  <span className="home__meta">{visibleOf(program).length} תרגילים</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      <button
        type="button"
        className="btn home__all"
        data-autofocus={!main || undefined}
        onClick={onAll}
      >
        לכל התוכניות
      </button>
    </main>
  );
}
