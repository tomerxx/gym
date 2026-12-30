import React, { useEffect, useRef, useState } from 'react';

/** האובייקט בתלת ממד, שזז לפי הטלפון. object - 'phone' | 'dumbbell' */
export default function MotionStage({ subscribe, object, className }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let scene = null;
    import('./scene.js')
      .then(({ createMotionScene }) => {
        if (active) scene = createMotionScene(ref.current, object);
      })
      .catch(() => active && setFailed(true));
    const unsubscribe = subscribe((pose) => scene?.setPose(pose));
    return () => {
      active = false;
      unsubscribe();
      scene?.destroy();
    };
  }, [subscribe, object]);

  return (
    <div ref={ref} className={className}>
      {failed && 'הטלוויזיה הזאת לא מצליחה להציג תלת ממד'}
    </div>
  );
}
