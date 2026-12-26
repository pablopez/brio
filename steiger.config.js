import { defineConfig } from 'steiger'
import fsd from '@feature-sliced/steiger-plugin'

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // The RFC explicitly separates the session stage, library, and use cases.
    files: ['./src/widgets/**', './src/features/**'],
    rules: { 'fsd/insignificant-slice': 'off' },
  },
  {
    // CSS is consumed directly by the app's Tailwind entry point.
    files: ['./src/shared/styles/**'],
    rules: { 'fsd/public-api': 'off' },
  },
])
