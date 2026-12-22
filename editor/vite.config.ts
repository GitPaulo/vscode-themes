import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { themeFiles } from './server/plugin.ts';

export default defineConfig({
  // Relative, so that the published site works in any folder.
  base: './',
  plugins: [react(), themeFiles()],
});
