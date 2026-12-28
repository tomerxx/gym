import React, { useRef, useState } from 'react';
import { useExerciseFrame } from '../hooks/useExerciseFrame.js';
import { useNearViewport } from '../hooks/useNearViewport.js';
import '../styles/exercise-image.css';

/**
 * תמונות התרגיל. כשיש שתיים, הן מתחלפות במעבר חלק.
 * size: 'small' | 'medium' | 'large'
 * יש להעביר key={exercise.id} כדי שמצב הטעינה יתאפס בין תרגילים.
 */
export default function ExerciseImage({ exercise, paused = false, size = 'medium' }) {
  const { images, title } = exercise;
  const ref = useRef(null);
  const near = useNearViewport(ref);
  const [status, setStatus] = useState({}); // אינדקס תמונה -> 'loaded' | 'failed'

  const setImageStatus = (index, value) => setStatus((prev) => ({ ...prev, [index]: value }));

  // מתחלפים רק כששתי התמונות מוכנות, כדי שלא יופיע שלב ריק
  const animated = images.length === 2 && images.every((_, i) => status[i] === 'loaded');
  const frame = useExerciseFrame({ enabled: near && animated, paused });
  const failed = images.some((_, i) => status[i] === 'failed');

  return (
    <div ref={ref} className={`exercise-image exercise-image--${size}`}>
      {failed ? (
        <div className="exercise-image__missing">התמונה לא נטענה</div>
      ) : (
        near && (
          <div className="exercise-image__frames">
            {images.map((src, i) => (
              <img
                key={src}
                className={[
                  'exercise-image__frame',
                  i === frame && 'exercise-image__frame--visible',
                  src.endsWith('.svg') && 'exercise-image__frame--drawing',
                ]
                  .filter(Boolean)
                  .join(' ')}
                src={src}
                alt={images.length === 2 ? `${title} - שלב ${i + 1}` : title}
                aria-hidden={i !== frame}
                onLoad={() => setImageStatus(i, 'loaded')}
                onError={() => setImageStatus(i, 'failed')}
              />
            ))}
          </div>
        )
      )}
    </div>
  );
}
