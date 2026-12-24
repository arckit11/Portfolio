import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://arckit11.github.io',
  base: '/Portfolio/',
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
