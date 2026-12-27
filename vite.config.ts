import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// GitHub Pages serves the page from the repository's path.
export const PAGE_BASE = '/matagot/';

export default defineConfig({
    base: PAGE_BASE,
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
