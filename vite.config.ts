import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves project sites from /<repo-name>/.
// CI sets BASE_PATH (e.g. "/beyz-routine-care/"); local dev uses "/".
const base = process.env.BASE_PATH ?? '/'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// ARCHITECTURE §17. Inline styles are needed for Motion's style attributes; no inline scripts anywhere.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ')

/**
 * Adds the CSP meta tag to production builds only (the dev server needs inline HMR scripts).
 * Placed right after <meta charset> so it precedes every script.
 */
function contentSecurityPolicy(): Plugin {
  const CHARSET = '<meta charset="UTF-8" />'
  return {
    name: 'beyz:csp',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(CHARSET)) throw new Error('index.html: <meta charset="UTF-8" /> not found for CSP')
      return html.replace(CHARSET, `${CHARSET}
    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    // The real budget is gzip size of the first-page JS (≤ 250 KB, ARCHITECTURE §19), not raw size.
    chunkSizeWarningLimit: 800,
  },
  plugins: [
    react(),
    tailwindcss(),
    contentSecurityPolicy(),
    VitePWA({
      // ADR-08: never reload on its own while the user is entering data; the app shows "Yeni sürüm hazır".
      registerType: 'prompt',
      injectRegister: false,
      // Icons + apple-touch-icon are generated from public/favicon.svg (see pwa-assets.config.ts)
      // theme-color metas are in index.html (per scheme) and kept in sync by public/theme-init.js
      pwaAssets: { config: true, overrideManifestIcons: true, injectThemeColor: false },
      manifest: {
        id: base,
        name: 'Beyz Routine&Care',
        short_name: 'Beyz Care',
        description: 'Günlük rutin, sağlık ve planlama — veriler yalnızca cihazında.',
        lang: 'tr',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#FFF6F8',
        background_color: '#FFF6F8',
        start_url: base,
        scope: base,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
})
