import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();

// Chaque games/<slug>/index.html devient une page du build.
const games = existsSync('games')
  ? readdirSync('games', { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(`games/${d.name}/index.html`))
      .map((d) => d.name)
  : [];

export default defineConfig({
  base: './',
  resolve: { alias: { '@kit': resolve(root, 'kit') } },
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 1000, // three.js pèse ~750 ko (190 ko compressé) : normal
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        'galerie-loulous': resolve(root, 'loulous/index.html'),
        'galerie-pipoute': resolve(root, 'pipoute/index.html'),
        ...Object.fromEntries(games.map((g) => [g, resolve(root, 'games', g, 'index.html')])),
      },
    },
  },
});
