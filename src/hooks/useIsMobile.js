import { useSyncExternalStore } from 'react';

/*
 * טלפון: מסך צר, או מסך מגע נמוך (טלפון לרוחב).
 * טלוויזיה מדווחת על 960x540 לפחות, ולכן היא תמיד נשארת בעיצוב הרגיל.
 */
const query = window.matchMedia(
  '(min-width: 1px) and (max-width: 700px), (min-height: 1px) and (max-height: 480px) and (pointer: coarse)'
);

function subscribe(onChange) {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export const useIsMobile = () => useSyncExternalStore(subscribe, () => query.matches);
