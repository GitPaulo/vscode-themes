import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { themeFiles } from './server/plugin.ts';

export default defineConfig({
  plugins: [react(), themeFiles()],
});
