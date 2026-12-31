import { defineConfig } from 'vite'

// Relative asset paths so the zipped dist/ runs from any Bloxity host path.
// es2022 for top-level await in main.js (Rapier's wasm init).
// Bloxity serves pages with window.BLOXITY_ENV already set; the dev server does the same here.
const localEnv = { name: 'bloxity-local-env', apply: 'serve', transformIndexHtml: () => [{ tag: 'script', children: `window.BLOXITY_ENV = ${JSON.stringify({ env: 'prod', apiUrl: 'https://api.bloxity.io', playUrl: 'https://play.bloxity.io', portalUrl: 'https://bloxity.io', staticUrl: 'https://static.bloxity.io' })}`, injectTo: 'head-prepend' }] }

export default defineConfig({
  plugins: [localEnv],
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 }, // rapier3d-compat inlines its wasm
  optimizeDeps: { esbuildOptions: { target: 'es2022' } },
})
