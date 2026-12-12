import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        etsyWallArtSizes: resolve(__dirname, 'etsy-wall-art-sizes/index.html'),
        dpiChecker: resolve(__dirname, '300-dpi-print-size-checker/index.html'),
        isoASeries: resolve(__dirname, 'iso-a-series-print-ratios/index.html'),
        guide: resolve(__dirname, 'guide/index.html'),
        faq: resolve(__dirname, 'faq/index.html'),
        about: resolve(__dirname, 'about/index.html'),
        privacy: resolve(__dirname, 'privacy/index.html'),
        notFound: resolve(__dirname, '404.html'),
      },
    },
  },
});
