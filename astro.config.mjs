// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Static output. Vercel serves `dist/` and keeps running the existing
// `api/consultations.js` function from the repository root.
export default defineConfig({
  site: 'https://www.automationworks.ca',
  output: 'static',
  outDir: 'dist',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
