import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { wikiConfig } from './wiki.config';
import { localEditorPlugin } from './scripts/local-editor-plugin';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? wikiConfig.basePath : '/',
  plugins: [react(), localEditorPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
}));
