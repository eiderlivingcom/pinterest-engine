import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { writeFileSync, readFileSync } from 'fs';

function fixPopupPaths() {
  return {
    name: 'fix-popup-paths',
    closeBundle() {
      const htmlPath = resolve(__dirname, 'dist/src/popup/index.html');
      try {
        let html = readFileSync(htmlPath, 'utf-8');
        html = html.replace(/src="\/popup\.js"/g, 'src="../../popup.js"');
        html = html.replace(/href="\/assets\//g, 'href="../../assets/');
        writeFileSync(htmlPath, html);
      } catch {}
    },
  };
}

export default defineConfig({
  plugins: [react(), fixPopupPaths()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
      },
      output: {
        entryFileNames: 'popup.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
