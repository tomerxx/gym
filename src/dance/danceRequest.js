import { useEffect, useState } from 'react';

/*
 * הטלוויזיה מבקשת מהטלפון להתחיל את הדמות הרוקדת, דרך השדה danceRequest בחשבון: { id, at }.
 * חייבים לחיצה בטלפון, כי בלעדיה הוא לא נותן לקרוא את החיישנים.
 */
const FIELD = 'danceRequest';
const MAX_AGE_MS = 5 * 60 * 1000; // השעונים של המכשירים לא תמיד זהים

export const sendDanceRequest = (link) =>
  link.send(FIELD, { id: Math.random().toString(36).slice(2), at: Date.now() });

export const clearDanceRequest = (link) => link.send(FIELD, {}).catch(() => {});

/** הטלפון: מחזיר [id של הבקשה שמחכה או null, סגירה שלה במכשיר הזה] */
export function useDanceRequest(link, enabled) {
  const [request, setRequest] = useState(null);
  const [closedId, setClosedId] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setRequest(null);
      return undefined;
    }
    let timer;
    const stop = link.watch(FIELD, (next) => {
      clearTimeout(timer);
      const left = next?.id ? next.at + MAX_AGE_MS - Date.now() : 0;
      setRequest(left > 0 ? next.id : null);
      if (left > 0) timer = setTimeout(() => setRequest(null), left);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [enabled]);

  return [request === closedId ? null : request, () => setClosedId(request)];
}
