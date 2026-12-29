import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// מספר הגרסה שמוצג באפליקציה הוא מספר הפרסום ב-GitHub Actions, ועולה לבד בכל פרסום.
// בהרצה מקומית אין מספר כזה
const publishNumber = process.env.GITHUB_RUN_NUMBER;
const publishTime = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
}).format(new Date());

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(
      publishNumber ? `גרסה ${publishNumber} • ${publishTime}` : 'גרסת פיתוח'
    ),
  },
  plugins: [react()],
  base: '/gym/',
});
