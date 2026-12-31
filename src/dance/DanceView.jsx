import React, { useEffect, useRef, useState } from 'react';
import '../styles/dance.css';

const STEPS = {
  down: { title: 'מורידים את היד לצד הגוף', hint: 'ולא זזים, עד הצפצוף' },
  point: { title: 'מצביעים עם היד לטלוויזיה', hint: 'ולא זזים, עד הצפצוף הארוך' },
};

/** הטלוויזיה: הדמות שרוקדת עם מי שמחזיק את הטלפון. step - 'down' | 'point' | 'on' */
export default function DanceView({ subscribe, step, live }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  const [cheer, setCheer] = useState(false);

  useEffect(() => {
    let active = true;
    let scene = null;
    import('./danceScene.js')
      .then(({ createDanceScene }) => {
        if (active) scene = createDanceScene(ref.current);
      })
      .catch(() => active && setFailed(true));
    const unsubscribe = subscribe((pose) => scene?.setPose(pose));
    return () => {
      active = false;
      unsubscribe();
      scene?.destroy();
    };
  }, [subscribe]);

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
        {!live && <div className="dance__title">הטלפון לא מחובר</div>}
        {live && guide && (
          <>
            <div className="dance__title">{guide.title}</div>
            <div className="dance__hint">{guide.hint}</div>
          </>
        )}
        {live && !guide && cheer && <div className="dance__title">רוקדים!</div>}
      </div>
    </main>
  );
}
