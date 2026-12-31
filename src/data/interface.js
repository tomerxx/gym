/*
 * הניסוי "שינוי ממשק": הממשק הרגיל, או ממשק פשוט עם תפריט קצר ומסך ראשי. הבחירה נשמרת במכשיר.
 * כל המסכים משותפים, ורק התפריט, הכניסה אליהם והמסך הראשי שונים.
 */
const STORAGE_KEY = 'home_gym_new_interface';

/** הקוד כפי שהיה לפני הניסוי. לקומיט הזה חוזרים כדי לבטל את כולו */
export const BEFORE_EXPERIMENT = { version: 'V1.45', commit: 'f9b0e82' };

export function loadNewInterface() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveNewInterface(on) {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // האחסון חסום: הבחירה תקפה עד שסוגרים את האפליקציה
  }
}

/** התפריט בממשק החדש */
export const NEW_TABS = [
  { id: 'home', name: 'אימון' },
  { id: 'programs', name: 'תוכניות' },
  { id: 'body', name: 'מפת הגוף' },
  { id: 'aerobic', name: 'אירובי' },
  { id: 'more', name: 'עוד' },
];

/** מה שנמצא בתוך "עוד" */
export const MORE_ITEMS = [
  { id: 'exercises', name: 'תרגילים', hint: 'כל התרגילים, ואימון מהיר' },
  { id: 'trainees', name: 'מתאמנים', hint: 'מי מתאמן בבית' },
  { id: 'music', name: 'מוזיקה', hint: 'תחנות רדיו' },
  { id: 'account', name: 'חשבון', hint: 'סנכרון בין הטלוויזיה לטלפון' },
  { id: 'settings', name: 'הגדרות', hint: 'שינוי הממשק' },
  { id: 'sensors', name: 'חיישנים', hint: 'ניסויים עם הטלפון' },
];

const inMore = (screen) => MORE_ITEMS.some(({ id }) => id === screen);

/** הלשונית שמסומנת בתפריט החדש, או undefined במסכים שאינם חלק ממנו */
export function activeTab(screen) {
  if (inMore(screen)) return 'more';
  if (screen === 'create') return 'programs';
  return NEW_TABS.find(({ id }) => id === screen)?.id;
}

/** המסך שאליו חוזרים ממסך של התפריט */
export function parentOf(screen, newInterface) {
  if (!newInterface) return 'programs';
  if (inMore(screen)) return 'more';
  return screen === 'create' ? 'programs' : 'home';
}

const ONLY_NEW = ['home', 'more', 'create'];

/** טלפון בממשק החדש יכול לשדר לטלוויזיה בממשק הרגיל, שאין בה את המסכים האלה */
export const knownScreen = (screen, newInterface) =>
  !newInterface && ONLY_NEW.includes(screen) ? 'programs' : screen;
