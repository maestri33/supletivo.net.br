import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Fixed at build time so SSR and hydration render the same footer year.
const buildYear = new Date().getUTCFullYear();

export default defineConfig({
  site: 'https://supletivo.net.br',
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    define: {
      __BUILD_YEAR__: JSON.stringify(buildYear),
    },
    ssr: {
      noExternal: ['lucide-react'],
    },
  },
  build: {
    assets: '_astro',
  },
});
