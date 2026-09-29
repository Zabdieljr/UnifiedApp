import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Baseline (2026-09-29): ~2k findings from months of fast iteration. Style and React
    // Compiler advisories are warnings so they stay visible without blocking PRs. Rules that
    // catch real crashes (e.g. react-hooks/rules-of-hooks) stay errors. Tighten over time.
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-require-imports': 'warn',
      'react/no-unescaped-entities': 'warn',
      'react/display-name': 'warn',
      'prefer-const': 'warn',
      '@next/next/no-assign-module-variable': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/use-memo': 'warn',
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Project:
    'docs/**',
    'public/**',
    '*.bak',
    'e2e/report/**',
    'test-results/**',
    'playwright-report/**',
  ]),
])

export default eslintConfig
