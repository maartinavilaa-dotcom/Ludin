import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite servir la app desde cualquier subruta (p. ej. GitHub Pages /reset/).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as never);
