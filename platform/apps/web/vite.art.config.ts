import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Isolated static decision surface. No app bootstrap, backend or sign-in required.
// Do not replace the normal app build or publish this proposal as a lesson.
export default defineConfig({
  plugins: [react()],
  build: { target: 'es2022', outDir: 'dist-art', rollupOptions: { input: 'lantern-art.html' } },
  preview: { host: '127.0.0.1', port: 5192, strictPort: true },
});
