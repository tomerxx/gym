import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { version } from './package.json';

// מספר הגרסה שמוצג באפליקציה ובעמוד ההורדה. מעלים אותו ב-package.json בכל פרסום: 1.1.0 מוצג כ-V1.1
const appVersion = JSON.stringify(`V${version.replace(/\.0$/, '')}`);

export default defineConfig({
  define: {
    __APP_VERSION__: appVersion,
    'import.meta.env.APP_VERSION': appVersion, // ב-HTML כותבים %APP_VERSION%
  },
  build: { rollupOptions: { input: ['index.html', 'download/index.html'] } },
  plugins: [react()],
  base: '/gym/',
});
