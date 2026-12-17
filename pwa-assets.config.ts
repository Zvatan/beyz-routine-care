import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates pwa-64/192/512, maskable-icon-512 and apple-touch-icon-180 from the source SVG.
// Replace public/favicon.svg with the real logo before release.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: minimal2023Preset,
  images: ['public/favicon.svg'],
})
