import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function precacheSwPlugin() {
  return {
    name: 'formula-en-precache-sw',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(distDir, 'assets');
      const hashedAssets = fs.existsSync(assetsDir)
        ? fs
            .readdirSync(assetsDir)
            .filter((f) => !f.endsWith('.map'))
            .sort()
            .map((f) => `./assets/${f}`)
        : [];

      const coreAssets = [
        './',
        './index.html',
        './manifest.webmanifest',
        './icon-192.png',
        './icon-512.png',
        './apple-touch-icon.png',
        './favicon.svg',
        ...hashedAssets,
      ];

      const hash = crypto
        .createHash('sha256')
        .update(coreAssets.join('|'))
        .digest('hex')
        .slice(0, 8);

      const swSource = fs.readFileSync(swPath, 'utf8');
      const updated = swSource
        .replace(/const CACHE_NAME = ['"][^'"]+['"];/, `const CACHE_NAME = 'formula-en-${hash}';`)
        .replace(
          /const CORE_ASSETS = \[[\s\S]*?\];/,
          `const CORE_ASSETS = ${JSON.stringify(coreAssets, null, 2)};`
        );

      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), precacheSwPlugin()],
});
