import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['src/engine/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/engine/ không được phụ thuộc React.' },
            { name: 'react-dom', message: 'src/engine/ không được phụ thuộc React DOM.' },
            { name: 'zustand', message: 'src/engine/ không được phụ thuộc Zustand.' },
          ],
          patterns: [
            {
              group: [
                '**/components/**',
                '**/store/**',
                '**/application/**',
                '**/hooks/**',
                '**/workers/**',
                '**/persistence/**',
              ],
              message: 'src/engine/ phải độc lập với UI, store, application và trình duyệt.',
            },
          ],
        },
      ],
    },
  },
])
