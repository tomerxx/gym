import { useEffect, useLayoutEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [tabindex="0"]';
const DIRECTIONS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BACK_KEYS = ['Escape', 'GoBack', 'BrowserBack'];
const BACK_KEY_CODES = [10009, 461]; // Samsung Tizen, LG webOS
const EDGE_TOLERANCE = 4; // האלמנט הממוקד מוגדל מעט ב-CSS

// סרגל הפעולות צף מעל התוכן, ולכן המיקום שלו לא אומר דבר על הסדר במסך.
// נכנסים אליו רק דרך barTarget
const isFloating = (el, current) => {
  const bar = el.closest('[data-action-bar]');
  return bar && !bar.contains(current);
};

// מקצה הרשימה, שמאלה או למטה, עוברים לסרגל הפעולות
function barTarget(root, current, direction) {
  const leaving =
    direction === 'down' || (direction === 'left' && current.closest('[data-bar-area]'));
  const target = leaving && root.querySelector('[data-bar-focus]');
  return target && isFloating(target, current) ? target : null;
}

function findNearest(root, current, direction) {
  const from = current.getBoundingClientRect();
  const horizontal = direction === 'left' || direction === 'right';
  let best = null;
  let bestScore = Infinity;

  for (const el of root.querySelectorAll(FOCUSABLE)) {
    if (el === current) continue;
    if (isFloating(el, current)) continue;
    // כפתור צדדי בכותרת: מגיעים אליו רק מתוכה, בחץ שמאלה אחרי הכפתור האחרון
    const sideButton = el.matches('[data-header-only]');
    if (sideButton && !(direction === 'left' && current.closest('header'))) continue;
    // לתפריט העליון מגיעים רק בחץ למעלה. בלי זה, חץ לצד שאין בו כלום קופץ אליו
    if (horizontal && el.closest('header') !== current.closest('header')) continue;
    // למעלה ולמטה נשארים באותה עמודה. בין עמודות עוברים רק לצדדים
    const column = !horizontal && current.closest('[data-column]') && el.closest('[data-column]');
    if (column && column !== current.closest('[data-column]')) continue;
    const to = el.getBoundingClientRect();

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

// חוזרים לרשימה מהצד: לפריט שנבחר בה, ולא לזה שבמקרה באותו גובה
function listTarget(target, current, direction) {
  const list = (direction === 'left' || direction === 'right') && target?.closest('[data-list]');
  if (!list || list.contains(current)) return target;
  return list.querySelector('[data-list-current]') || target;
}

function focusElement(el) {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

const focusDefault = (root) =>
  focusElement(
    root.querySelector('[data-autofocus]') ||
      root.querySelector('[data-active-tab]') ||
      root.querySelector(FOCUSABLE)
  );

/**
 * ניווט בשלט TV / מקלדת.
 * view   - בכל שינוי של הערך הפוקוס עובר לאלמנט עם data-autofocus.
 * "חזרה" מתוך מסך ראשי עוברת קודם ללשונית שלו בתפריט, עם data-active-tab.
 * mobile - בטלפון אין פוקוס של שלט. במקומו כל מסך חוזר למקום שבו גללו בו.
 * remoteCount - כמה פעמים הטלפון שינה את המסך. אחרי כל שינוי הפוקוס עובר למה שנבחר בו.
 * depth  - כמה צעדי "חזרה" יש עד המסך הראשי; מסונכרן עם היסטוריית הדפדפן.
 */
export function useTvNavigation({ rootRef, view, depth, onBack, mobile, remoteCount }) {
  const latest = useRef({ depth, onBack });
  latest.current = { depth, onBack };

  useEffect(() => {
    if (rootRef.current && !mobile) focusDefault(rootRef.current);
  }, [rootRef, view, mobile]);

  useEffect(() => {
    if (remoteCount > 0) focusElement(rootRef.current?.querySelector('[data-autofocus]'));
  }, [rootRef, remoteCount]);

  const scrollPositions = useRef({});
  const shown = useRef({ view, depth });

  useLayoutEffect(() => {
    if (!mobile) return undefined;
    window.history.scrollRestoration = 'manual'; // אנחנו מחזירים את הגלילה, לא הדפדפן
    // חזרה אחורה מחזירה למקום הקודם, ומסך חדש נפתח מלמעלה
    const goingBack = depth < shown.current.depth;
    if (view !== shown.current.view) {
      window.scrollTo(0, goingBack ? (scrollPositions.current[view] ?? 0) : 0);
    }
    shown.current = { view, depth };
    const savePosition = () => {
      scrollPositions.current[view] = window.scrollY;
    };
    window.addEventListener('scroll', savePosition, { passive: true });
    return () => window.removeEventListener('scroll', savePosition);
  }, [view, depth, mobile]);

  useEffect(() => {
    // מחזיר false כשאין לאן לחזור, ואז אפליקציית האנדרואיד שואלת אם לצאת
    const handleBack = () => {
      const tab = rootRef.current?.querySelector('[data-active-tab]');
      if (tab && !tab.closest('header').contains(document.activeElement)) {
        focusElement(tab);
        return true;
      }
      if (latest.current.depth === 0) return false;
      latest.current.onBack();
      return true;
    };

    const handleKeyDown = (e) => {
      const root = rootRef.current;
      if (!root || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;

      if (BACK_KEYS.includes(e.key) || BACK_KEY_CODES.includes(e.keyCode)) {
        if (handleBack()) e.preventDefault();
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
        const target = findNearest(root, active, direction) || barTarget(root, active, direction);
        focusElement(listTarget(target, active, direction));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.gymTvBack = handleBack; // אפליקציית האנדרואיד קוראת לזה בלחיצה על "חזרה"
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      delete window.gymTvBack;
    };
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
