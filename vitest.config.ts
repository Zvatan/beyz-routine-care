import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Domain logic is tested in the user's time zone (ARCHITECTURE §21). Set before workers spawn so they inherit it.
process.env.TZ = 'Europe/Istanbul'

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify('0.0.0-test') },
  test: {
    env: { TZ: 'Europe/Istanbul' },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
          setupFiles: ['src/test/setup-node.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          setupFiles: ['src/test/setup-dom.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.ts', 'src/modules/*/domain/**/*.ts', 'src/design/dial/geometry.ts', 'src/design/dial/petals.ts', 'src/design/shapes.ts', 'src/design/charts/theme.ts', 'src/design/sortable/reorder.ts', 'src/features/calendar/planner.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts'],
      // CLAUDE.md: domain folders ≥ 90 %
      thresholds: { lines: 90, statements: 90, functions: 90 },
    },
  },
})
