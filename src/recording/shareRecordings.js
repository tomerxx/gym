import { COLUMNS } from './recorder.js';

/** שולח את ההקלטות כקובץ אחד: בחלון השיתוף של הטלפון, או בהורדה כשאין כזה */
export async function shareRecordings(recordings) {
  const date = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
  const content = JSON.stringify({ format: 1, columns: COLUMNS, recordings });
  // אנדרואיד משתף רק סוגי קבצים מוכרים, ו-json לא ביניהם
  const file = new File([content], `gym-recordings-${date}.txt`, { type: 'text/plain' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      // השיתוף נחסם: מורידים במקום
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'downloaded';
}
