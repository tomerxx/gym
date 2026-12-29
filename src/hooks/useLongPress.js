import { useEffect, useRef } from 'react';

const HOLD_MS = 550;
const MOVE_TOLERANCE = 10; // פיקסלים. תזוזה גדולה יותר היא גלילה

const isOkKey = (e) => e.key === 'Enter' || e.keyCode === 13 || e.keyCode === 23;

/**
 * לחיצה קצרה ולחיצה ארוכה על אותו כפתור, באצבע, בעכבר ובכפתור האישור של השלט.
 * דפדפן מפעיל כפתור כבר בתחילת הלחיצה על אישור, ולכן כאן הלחיצה הקצרה מחכה לשחרור.
 */
export function useLongPress({ onPress, onLongPress }) {
  const timer = useRef(null);
  const start = useRef(null);
  const fired = useRef(false);

  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => cancel, []);

  const begin = (id) => {
    cancel();
    fired.current = false;
    timer.current = setTimeout(() => {
      timer.current = null;
      fired.current = true;
      onLongPress(id);
    }, HOLD_MS);
  };

  return (id) => ({
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      start.current = [e.clientX, e.clientY];
      begin(id);
    },
    onPointerMove: (e) => {
      if (!timer.current || !start.current) return;
      const [x, y] = start.current;
      if (Math.hypot(e.clientX - x, e.clientY - y) > MOVE_TOLERANCE) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    // בטלפון לחיצה ארוכה פותחת תפריט של הדפדפן
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => {
      if (!isOkKey(e)) return;
      e.preventDefault();
      if (!e.repeat) begin(id);
    },
    onKeyUp: (e) => {
      if (!isOkKey(e) || !timer.current) return;
      cancel();
      onPress(id);
    },
    onBlur: cancel,
    onClick: () => {
      // השחרור אחרי לחיצה ארוכה הוא לא לחיצה
      if (fired.current) fired.current = false;
      else onPress(id);
    },
  });
}
