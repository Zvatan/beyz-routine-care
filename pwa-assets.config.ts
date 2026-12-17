import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates pwa-64/192/512, maskable-icon-512 and apple-touch-icon-180 from the source SVG.
// The source is a full-bleed square in brand lavender, so maskable/apple icons need no padding;
// the glyph stays inside the maskable safe zone (inner 80% circle).
const brand = '#5B4BA0'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { sizes: [512], padding: 0, resizeOptions: { background: brand } },
    apple: { sizes: [180], padding: 0, resizeOptions: { background: brand } },
  },
  images: ['public/favicon.svg'],
})
