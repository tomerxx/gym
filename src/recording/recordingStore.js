/*
 * ההקלטות נשמרות ב-IndexedDB ולא ב-localStorage: הן גדולות, ושם הן היו תופסות את המקום
 * של התוכניות והמשקלים. הן נשארות בטלפון עד ששולחים אותן.
 */
const STORE = 'recordings';

const asPromise = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function open() {
  const request = indexedDB.open('home_gym_recordings', 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
  return asPromise(request);
}

async function run(mode, action) {
  const db = await open();
  try {
    return await asPromise(action(db.transaction(STORE, mode).objectStore(STORE)));
  } finally {
    db.close();
  }
}

/** מהחדשה לישנה */
export const loadRecordings = async () =>
  (await run('readonly', (store) => store.getAll())).sort((a, b) => b.id - a.id);
export const saveRecording = (recording) => run('readwrite', (store) => store.put(recording));
export const deleteRecording = (id) => run('readwrite', (store) => store.delete(id));
