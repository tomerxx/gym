import { useEffect, useState } from 'react';

/*
 * הטלוויזיה מבקשת מהטלפון להתחבר אליה, דרך שדה בחשבון: { id, at }. בטלפון קופץ חלון.
 * חייבים לחיצה בטלפון, כי בלעדיה הוא לא נותן לקרוא את החיישנים.
 */
export const DANCE_REQUEST = 'danceRequest'; // הדמות הרוקדת
export const REPS_REQUEST = 'repsRequest'; // ספירת החזרות באימון

const MAX_AGE_MS = 5 * 60 * 1000; // השעונים של המכשירים לא תמיד זהים

export const sendRequest = (link, field) =>
  link.send(field, { id: Math.random().toString(36).slice(2), at: Date.now() });

export const clearRequest = (link, field) => link.send(field, {}).catch(() => {});

/** הטלפון: מחזיר [id של הבקשה שמחכה או null, סגירה שלה במכשיר הזה] */
export function usePhoneRequest(link, field, enabled) {
  const [request, setRequest] = useState(null);
  const [closedId, setClosedId] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setRequest(null);
      return undefined;
    }
    let timer;
    const stop = link.watch(field, (next) => {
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
