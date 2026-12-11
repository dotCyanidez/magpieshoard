import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'specs/**',
      '.specify/**',
      '.agents/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
  {
    files: ['apps/frontend/src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Constitution Principle IV: Strict 3-Layer MVVM Boundary Enforcement
    // Views (Layer 1) MUST NEVER import Models (Layer 3) or perform direct fetch() calls.
    files: ['apps/frontend/src/views/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/models/*',
                '**/models',
                '../models/*',
                '../../models/*',
                '../../../models/*',
              ],
              message:
                'MVVM violation: Views must not import Models directly. Route data & commands through a ViewModel.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message:
            'MVVM violation: Views must not call fetch() directly. Delegate network access to Models via ViewModels.',
        },
      ],
    },
  },
  {
    // Constitution Principle IV: Backend 3-Layer Boundary Enforcement
    // Controllers (Layer 1) MUST NOT import Repositories (Layer 3) or raw DB modules directly.
    files: ['apps/backend/src/controllers/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/repositories/*', '**/db/*'],
              message:
                '3-Layer violation: Controllers must call Services, never Repositories or DB modules directly.',
            },
          ],
        },
      ],
    },
  },
);
