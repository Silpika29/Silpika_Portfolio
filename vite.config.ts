import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const hasResumePdf = fs.existsSync(path.resolve(__dirname, 'public/resume.pdf'));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __HAS_RESUME_PDF__: JSON.stringify(hasResumePdf),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-scroll': ['gsap', 'lenis'],
          'vendor-three': ['three', '@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
});
