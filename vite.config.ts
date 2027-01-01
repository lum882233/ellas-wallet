import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const BASE_PATH = '/ellas-wallet/';

function injectPrecacheAssets(): Plugin {
  return {
    name: 'inject-precache-assets',
    apply: 'build',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const swPath = join(distDir, 'sw.js');
      if (!existsSync(swPath)) return;

      const assetsDir = join(distDir, 'assets');
      const assets = existsSync(assetsDir)
        ? readdirSync(assetsDir)
            .filter((f) => !f.endsWith('.map'))
            .map((f) => `${BASE_PATH}assets/${f}`)
        : [];

      const version = `ellas-wallet-${Date.now().toString(36)}`;
      const template = readFileSync(swPath, 'utf-8');
      const output = template
        .replaceAll('__BASE_PATH__', BASE_PATH)
        .replace('__CACHE_VERSION__', version)
        .replace('__PRECACHE_ASSETS__', JSON.stringify(assets));

      writeFileSync(swPath, output, 'utf-8');
    },
  };
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [react(), injectPrecacheAssets()],
});
