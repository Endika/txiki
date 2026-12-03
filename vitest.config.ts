import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'

export default defineConfig({
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  test: {
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts'],
      reporter: ['text'],
      thresholds: {
        autoUpdate: (value: number) => Math.floor(value),
        lines: 95,
        branches: 89,
        functions: 95,
        statements: 94,
      },
    },
    environment: 'jsdom',
    globals: true,
  },
})
