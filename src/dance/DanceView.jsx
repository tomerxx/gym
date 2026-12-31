import React, { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { demoPose } from './demoDance.js';
import '../styles/dance.css';

const STEPS = {
  down: { title: 'מורידים את היד לצד הגוף', hint: 'ולא זזים, עד הצפצוף' },
  point: { title: 'מצביעים עם היד לטלוויזיה', hint: 'ולא זזים, עד הצפצוף הארוך' },
};

const PRAISE = ['ננסה שוב בפעם הבאה', 'כמעט!', 'יפה מאוד!', 'מושלם!'];

const Stars = ({ count }) => (
  <span className="dance__stars" aria-label={`${count} כוכבים מתוך 3`}>
    {[1, 2, 3].map((n) => (
      <Star key={n} className={n <= count ? 'dance__star--full' : ''} aria-hidden="true" />
    ))}
  </span>
);

/** השם של התנועה, הציון של הקודמת וסך הכוכבים. */
function LessonInfo({ move }) {
  return (
    <>
      {/* key חדש בכל תנועה מפעיל מחדש את ההופעה */}
      <div key={move.name} className="dance__title dance__title--new">
        {move.name}
      </div>
      <div className="dance__hint">הבא: {move.next}</div>
      {move.stars !== null && (
        <div key={`${move.name}-stars`} className="dance__result dance__title--new">
          <Stars count={move.stars} />
          {PRAISE[move.stars]}
        </div>
      )}
      <div className="dance__total">
        <Star className="dance__star--full" aria-hidden="true" />
        {move.total}
      </div>
    </>
  );
}

/**
 * הטלוויזיה: הדמות שרוקדת עם מי שמחזיק את הטלפון. step - 'down' | 'point' | 'on'
 * waiting - מה שכתוב כשהטלפון עוד לא מחובר. בינתיים הדמות רוקדת לבד
 */
export default function DanceView({ subscribe, step, live, waiting }) {
  const ref = useRef(null);
  const sceneRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [move, setMove] = useState(null); // התנועה בשיעור
  const [lesson, setLesson] = useState(false);

  useEffect(() => {
    let active = true;
    let scene = null;
    import('./danceScene.js')
      .then(({ createDanceScene }) => {
        if (active) scene = sceneRef.current = createDanceScene(ref.current, setMove);
      })
      .catch(() => active && setFailed(true));
    const unsubscribe = subscribe((pose) => {
      scene?.setPose(pose);
      if (pose?.dance) setLesson(Boolean(pose.dance.lesson));
    });
    return () => {
      active = false;
      unsubscribe();
      scene?.destroy();
      sceneRef.current = null;
    };
  }, [subscribe]);

  const demo = Boolean(waiting);
  useEffect(() => {
    if (!demo) return undefined;
    const start = performance.now();
    const timer = setInterval(
      () => sceneRef.current?.setPose(demoPose((performance.now() - start) / 1000)),
      33
    );
    return () => clearInterval(timer);
  }, [demo]);

  useEffect(() => {
    if (step !== 'on') return undefined;
    setCheer(true);
    const timer = setTimeout(() => setCheer(false), 2500);
    return () => clearTimeout(timer);
  }, [step]);

  const guide = STEPS[step];
  return (
    <main className="dance">
      <div ref={ref} className="dance__stage">
        {failed && 'הטלוויזיה הזאת לא מצליחה להציג תלת ממד'}
      </div>
      <div className="dance__text" role="status">
        {waiting}
        {!waiting && !live && <div className="dance__title">הטלפון לא מחובר</div>}
        {!waiting && live && guide && (
          <>
            <div className="dance__title">{guide.title}</div>
            <div className="dance__hint">{guide.hint}</div>
          </>
        )}
        {!waiting && live && !guide && lesson && !move && <div className="dance__title">המדריכה מגיעה!</div>}
        {!waiting && live && !guide && lesson && move && <LessonInfo move={move} />}
        {!waiting && live && !guide && !lesson && cheer && <div className="dance__title">רוקדים!</div>}
      </div>
    </main>
  );
}
