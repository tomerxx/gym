import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [tabindex="0"]';
const DIRECTIONS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BACK_KEYS = ['Escape', 'GoBack', 'BrowserBack'];
const BACK_KEY_CODES = [10009, 461]; // Samsung Tizen, LG webOS
const EDGE_TOLERANCE = 4; // האלמנט הממוקד מוגדל מעט ב-CSS

// פריט שנגלל אל מחוץ לאזור גלילה פנימי אינו יעד חוקי, אלא אם כבר נמצאים באותו אזור
function isClipped(el, rect, current) {
  const scroller = el.closest('[data-scroll-area]');
  if (!scroller || scroller.contains(current)) return false;
  const area = scroller.getBoundingClientRect();
  return rect.bottom <= area.top || rect.top >= area.bottom;
}

function findNearest(root, current, direction) {
  const from = current.getBoundingClientRect();
  const horizontal = direction === 'left' || direction === 'right';
  let best = null;
  let bestScore = Infinity;

  for (const el of root.querySelectorAll(FOCUSABLE)) {
    if (el === current) continue;
    const to = el.getBoundingClientRect();
    if (isClipped(el, to, current)) continue;

    const distance = {
      up: from.top - to.bottom,
      down: to.top - from.bottom,
      left: from.left - to.right,
      right: to.left - from.right,
    }[direction];
    if (distance < -EDGE_TOLERANCE) continue;

    // סטייה מהציר: 0 כשיש חפיפה. מרחק המרכזים מכריע בין מועמדים שווים
    const misalignment = horizontal
      ? Math.max(0, to.top - from.bottom, from.top - to.bottom)
      : Math.max(0, to.left - from.right, from.left - to.right);
    const centerOffset = horizontal
      ? Math.abs(to.top + to.bottom - from.top - from.bottom) / 2
      : Math.abs(to.left + to.right - from.left - from.right) / 2;

    const score = distance + misalignment * 3 + centerOffset * 0.1;
    if (score < bestScore) {
      best = el;
      bestScore = score;
    }
  }
  return best;
}

function focusElement(el) {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

const focusDefault = (root) =>
  focusElement(root.querySelector('[data-autofocus]') || root.querySelector(FOCUSABLE));

/**
 * ניווט בשלט TV / מקלדת.
 * view   - בכל שינוי של הערך הפוקוס עובר לאלמנט עם data-autofocus.
 * depth  - כמה צעדי "חזרה" יש עד המסך הראשי; מסונכרן עם היסטוריית הדפדפן.
 */
export function useTvNavigation({ rootRef, view, depth, onBack }) {
  const latest = useRef({ depth, onBack });
  latest.current = { depth, onBack };

  useEffect(() => {
    if (rootRef.current) focusDefault(rootRef.current);
  }, [rootRef, view]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const root = rootRef.current;
      if (!root || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;

      if (BACK_KEYS.includes(e.key) || BACK_KEY_CODES.includes(e.keyCode)) {
        if (latest.current.depth > 0) {
          e.preventDefault();
          latest.current.onBack();
        }
        return;
      }

      // לחיצה ארוכה על אישור לא תפעיל כפתור שוב ושוב (למעט כפתורי המשקל)
      if (e.key === 'Enter' && e.repeat && active?.matches('button:not([data-repeatable])')) {
        e.preventDefault();
        return;
      }

      const direction = DIRECTIONS[e.key];
      if (!direction) return;

      // בתוך שדה טקסט, ימינה ושמאלה מזיזים את הסמן
      if (active?.matches('input') && (direction === 'left' || direction === 'right')) return;

      e.preventDefault();
      if (!active || !root.contains(active)) {
        focusDefault(root);
      } else {
        // חץ שמאלה בקצה רשימה ארוכה מדלג לכפתור שאחריה, בלי לעבור את כולה
        const exit =
          direction === 'left' &&
          active.closest('[data-scroll-area]') &&
          root.querySelector('[data-scroll-exit]');
        focusElement(findNearest(root, active, direction) || exit);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rootRef]);

  // כפתור "חזרה" של הדפדפן (למשל Android TV) יחזור מסך אחד במקום לצאת מהאתר
  const historyDepth = useRef(window.history.state?.tvDepth ?? 0);

  useEffect(() => {
    if (depth < historyDepth.current) {
      window.history.go(depth - historyDepth.current);
      historyDepth.current = depth;
    }
    while (historyDepth.current < depth) {
      historyDepth.current += 1;
      window.history.pushState({ tvDepth: historyDepth.current }, '');
    }
  }, [depth]);

  useEffect(() => {
    const handlePopState = (e) => {
      const target = e.state?.tvDepth ?? 0;
      const current = latest.current.depth;
      historyDepth.current = target;
      if (target < current) {
        latest.current.onBack();
      } else if (target > current) {
        // "קדימה" לא נתמך: חוזרים לעומק הנוכחי
        historyDepth.current = current;
        window.history.go(current - target);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
}
