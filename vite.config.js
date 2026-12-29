import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { version } from './package.json';

export default defineConfig({
  // מספר הגרסה שמוצג באפליקציה. מעלים אותו ב-package.json בכל פרסום: 1.1.0 מוצג כ-V1.1
  define: { __APP_VERSION__: JSON.stringify(`V${version.replace(/\.0$/, '')}`) },
  plugins: [react()],
  base: '/gym/',
});
