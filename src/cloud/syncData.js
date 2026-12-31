import { EXERCISES } from '../data/exercises.js';
import { STARTER_PROGRAMS, STARTER_WEIGHTS } from '../data/starterPrograms.js';
import { MAIN_USER_ID } from '../data/users.js';
import { cleanWorkouts } from '../data/workoutLog.js';

/*
 * הנתונים שמסתנכרנים, כרשימה שטוחה: { 'programs/<id>': תוכנית, 'weights/<מתאמן>/<תרגיל>': משקל, ... }
 * כך משווים ומעדכנים כל פריט בנפרד, ושינוי בטלפון לא דורס שינוי אחר שנעשה בטלוויזיה.
 * מי מתאמן כרגע לא מסתנכרן, כי זה עניין של כל מכשיר.
 */
const equipmentWeights = Object.fromEntries(EXERCISES.map((ex) => [ex.id, ex.defaultWeight]));
const mainWeights = { ...equipmentWeights, ...STARTER_WEIGHTS };
const defaultWeights = (userId) => (userId === MAIN_USER_ID ? mainWeights : equipmentWeights);

const DEFAULT_MAIN_NAME = 'אני';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// סדר השדות קבוע, כדי שאפשר יהיה להשוות
const cleanProgram = ({ name, exerciseIds }) => ({ name, exerciseIds });

export function flatten({ programs, favoriteIds, hidden, users, listedIds, weights, workoutLog }) {
  const flat = {
    'order/programs': programs.map(({ id }) => id),
    'order/users': users.map(({ id }) => id),
  };
  programs.forEach((program) => (flat[`programs/${program.id}`] = cleanProgram(program)));
  favoriteIds.forEach((id) => (flat[`favorites/${id}`] = true));
  hidden.equipment.forEach((id) => (flat[`hiddenEquipment/${id}`] = true));
  hidden.exercises.forEach((id) => (flat[`hiddenExercises/${id}`] = true));
  users.forEach(({ id, name }) => (flat[`users/${id}`] = name));
  listedIds.forEach((id) => (flat[`listed/${id}`] = true));
  users.forEach(({ id: userId }) => {
    const defaults = defaultWeights(userId);
    Object.entries(weights[userId]).forEach(([id, weight]) => {
      // משקל שלא שונה לא נשמר
      if (weight !== defaults[id]) flat[`weights/${userId}/${id}`] = weight;
    });
  });
  workoutLog.forEach((workout) => (flat[`workouts/${workout.date}`] = workout));
  return flat;
}

const childrenOf = (flat, kind) =>
  Object.entries(flat)
    .filter(([key]) => key.startsWith(`${kind}/`))
    .map(([key, value]) => [key.slice(kind.length + 1), value]);

// לפי הסדר השמור. פריט שעוד לא נמצא בו: תוכנית חדשה בהתחלה, מתאמן חדש בסוף
function inOrder(items, order, newFirst) {
  const known = order
    .map((id) => items.find((item) => item.id === id))
    .filter((item, index, all) => item && all.indexOf(item) === index);
  const added = items.filter(({ id }) => !order.includes(id));
  added.sort((a, b) => (a.id < b.id ? -1 : 1) * (newFirst ? -1 : 1));
  return newFirst ? [...added, ...known] : [...known, ...added];
}

const isProgram = (value) => typeof value?.name === 'string' && Array.isArray(value.exerciseIds);
const listOf = (value) => (Array.isArray(value) ? value : []);

export function unflatten(flat) {
  const programs = childrenOf(flat, 'programs')
    .filter(([, value]) => isProgram(value))
    .map(([id, value]) => ({ id, ...cleanProgram(value) }));

  const others = childrenOf(flat, 'users')
    .filter(([id, name]) => id !== MAIN_USER_ID && typeof name === 'string' && name.trim())
    .map(([id, name]) => ({ id, name }));
  const users = [
    { id: MAIN_USER_ID, name: flat[`users/${MAIN_USER_ID}`] || DEFAULT_MAIN_NAME },
    ...inOrder(others, listOf(flat['order/users']), false),
  ];
  const listedIds = users.map(({ id }) => id).filter((id) => flat[`listed/${id}`]);

  const ids = (kind) => childrenOf(flat, kind).map(([id]) => id);
  return {
    programs: inOrder(programs, listOf(flat['order/programs']), true),
    favoriteIds: ids('favorites').filter((id) => programs.some((program) => program.id === id)),
    hidden: { equipment: ids('hiddenEquipment'), exercises: ids('hiddenExercises') },
    users,
    listedIds: listedIds.length > 0 ? listedIds : users.map(({ id }) => id),
    weights: Object.fromEntries(
      users.map(({ id }) => [
        id,
        {
          ...defaultWeights(id),
          ...Object.fromEntries(
            childrenOf(flat, `weights/${id}`).filter(([, weight]) => Number.isFinite(weight))
          ),
        },
      ])
    ),
    workoutLog: cleanWorkouts(childrenOf(flat, 'workouts').map(([, workout]) => workout)),
  };
}

/** מה השתנה מ-before ל-after: { [key]: ערך חדש, או undefined כשהפריט נמחק } */
export function getChanges(before, after) {
  const changes = {};
  Object.keys(after).forEach((key) => {
    if (!same(before[key], after[key])) changes[key] = after[key];
  });
  Object.keys(before).forEach((key) => {
    if (!(key in after)) changes[key] = undefined;
  });
  return changes;
}

export const applyChanges = (flat, changes) =>
  Object.fromEntries(
    Object.entries({ ...flat, ...changes }).filter(([, value]) => value !== undefined)
  );

/** המבנה ב-Firestore: כל "/" הוא רמה נוספת במסמך */
export function toDocument(changes, removed) {
  const data = {};
  Object.entries(changes).forEach(([key, value]) => {
    const path = key.split('/');
    const last = path.pop();
    const parent = path.reduce((node, part) => (node[part] ??= {}), data);
    parent[last] = value === undefined ? removed : value;
  });
  return data;
}

export function fromDocument(data) {
  const flat = {};
  const { weights = {}, ...rest } = data;
  Object.entries(rest).forEach(([kind, items]) =>
    Object.entries(items).forEach(([id, value]) => (flat[`${kind}/${id}`] = value))
  );
  Object.entries(weights).forEach(([userId, items]) =>
    Object.entries(items).forEach(([id, value]) => (flat[`weights/${userId}/${id}`] = value))
  );
  // דרך unflatten, כדי שערך לא תקין לא ייחשב אחר כך לשינוי שנעשה במכשיר
  return flatten(unflatten(flat));
}

const starterKey = (key) => STARTER_PROGRAMS.find(({ id }) => key === `programs/${id}`);
const isUntouchedStarter = (key, program) => {
  const starter = starterKey(key);
  return Boolean(starter) && same(cleanProgram(starter), program);
};

/**
 * חיבור ראשון של מכשיר לחשבון שכבר יש בו נתונים: מאחדים בלי למחוק.
 * כשאותו פריט שונה בשני הצדדים נשמר מה שבחשבון. תוכנית כזו נשמרת גם כעותק נפרד.
 */
export function mergeFirstTime(remote, local) {
  // אותו מתאמן נוסף בכל מכשיר עם מזהה אחר. מזהים אותו לפי השם
  const sameUser = {};
  childrenOf(local, 'users').forEach(([id, name]) => {
    const match = childrenOf(remote, 'users').find(([, remoteName]) => remoteName === name);
    if (match && id !== MAIN_USER_ID && match[0] !== MAIN_USER_ID) sameUser[id] = match[0];
  });
  const rename = (key) => {
    const [kind, id, ...rest] = key.split('/');
    return ['users', 'listed', 'weights'].includes(kind) && sameUser[id]
      ? [kind, sameUser[id], ...rest].join('/')
      : key;
  };

  const merged = { ...remote };
  const remotePrograms = childrenOf(remote, 'programs').map(([, program]) => program);
  const mainKey = `users/${MAIN_USER_ID}`;
  let copyId = Date.now();

  Object.entries(local).forEach(([localKey, value]) => {
    const key = rename(localKey);
    if (key.startsWith('order/')) return;
    if (key.startsWith('programs/')) {
      // תוכנית מוכנה שלא נערכה, או תוכנית זהה: אין מה להוסיף. אם היא נמחקה בחשבון, היא לא חוזרת
      if (isUntouchedStarter(key, value)) return;
      if (remotePrograms.some((program) => same(program, value))) return;
      if (!(key in remote) || isUntouchedStarter(key, remote[key])) merged[key] = value;
      else merged[`programs/prog-${copyId++}`] = { ...value, name: `${value.name} (2)` };
    } else if (key === mainKey) {
      if (remote[key] === DEFAULT_MAIN_NAME) merged[key] = value;
    } else if (key.startsWith('listed/')) {
      // במתאמן שכבר קיים בחשבון, הסימון שלו שם קובע
      if (!(`users/${key.slice('listed/'.length)}` in remote)) merged[key] = value;
    } else if (key.startsWith('workouts/')) {
      if (!(key in remote)) {
        merged[key] = { ...value, userIds: value.userIds.map((id) => sameUser[id] ?? id) };
      }
    } else if (!(key in remote)) {
      merged[key] = value;
    }
  });
  return flatten(unflatten(merged));
}
