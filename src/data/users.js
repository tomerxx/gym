import { EXERCISES } from './exercises.js';

/*
 * המתאמנים, והמשקלים של כל אחד מהם.
 * המתאמן הראשי הוא מי שהשתמש באפליקציה לפני שהיו מתאמנים: המשקלים שלו נשארים ב-storage.js,
 * והשאר נשמרים כאן במפתח נפרד. כך גרסה ישנה של האתר לא מוחקת אותם, וממשיכה לעבוד כרגיל.
 */
const STORAGE_KEY = 'home_gym_tv_users_v1';

export const MAIN_USER_ID = 'me';
export const MAX_NAME_LENGTH = 16;

const startingWeights = Object.fromEntries(EXERCISES.map((ex) => [ex.id, ex.defaultWeight]));

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

const isValidUser = (user) =>
  typeof user?.id === 'string' && typeof user.name === 'string' && user.name.trim() !== '';

/** mainWeights - המשקלים של המתאמן הראשי */
export function loadUsers(mainWeights) {
  const saved = readSaved();
  const savedUsers = Array.isArray(saved.users) ? saved.users.filter(isValidUser) : [];
  const main = savedUsers.find(({ id }) => id === MAIN_USER_ID) ?? { id: MAIN_USER_ID, name: 'אני' };
  const users = [main, ...savedUsers.filter(({ id }) => id !== MAIN_USER_ID)];
  const allIds = users.map(({ id }) => id);
  const savedListed = Array.isArray(saved.listedIds)
    ? allIds.filter((id) => saved.listedIds.includes(id))
    : [];
  // בנתונים מגרסה קודמת אין סימון, ולכן כולם מופיעים
  const listedIds = savedListed.length > 0 ? savedListed : allIds;
  const activeIds = listedIds.filter(
    (id) => Array.isArray(saved.activeIds) && saved.activeIds.includes(id)
  );
  return {
    users,
    listedIds,
    activeIds: activeIds.length > 0 ? activeIds : listedIds,
    weights: Object.fromEntries(
      users.map(({ id }) => [
        id,
        id === MAIN_USER_ID ? mainWeights : { ...startingWeights, ...saved.weights?.[id] },
      ])
    ),
  };
}

export function saveUsers({ users, listedIds, activeIds, weights }) {
  const { [MAIN_USER_ID]: _main, ...others } = weights;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ users, listedIds, activeIds, weights: others }));
  } catch {
    // האחסון חסום או מלא: ממשיכים לעבוד בלי שמירה
  }
}

export const createUser = (name) => ({
  user: { id: `user-${Date.now()}`, name },
  weights: { ...startingWeights },
});

/** המשקל בתרגיל. כשיש כמה מתאמנים, עם השם של כל אחד. */
export function formatWeights(users, weights, exerciseId) {
  const texts = users.map(({ id, name }) => {
    const weight = `${weights[id][exerciseId]}\u00a0ק״ג`;
    // התווים הנסתרים שומרים על הסדר גם כשהשם באנגלית
    return users.length === 1 ? weight : `\u2068${name}\u2069 ${weight}`;
  });
  return texts.join(' • ');
}
