import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['packages/domain/src/**/*.ts'],
      exclude: ['packages/domain/src/index.ts', 'packages/domain/src/types/**'],
      reporter: ['text', 'lcov'],
      thresholds: {
        lines: 85,
        branches: 85,
        functions: 85,
        statements: 85,
      },
    },
    projects: [
      {
        test: {
          name: 'domain',
          root: './packages/domain',
          include: ['tests/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'backend-unit',
          root: './apps/backend',
          include: ['tests/unit/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'backend-integration',
          root: './apps/backend',
          include: ['tests/integration/**/*.test.ts'],
          environment: 'node',
          testTimeout: 15000,
        },
      },
      {
        test: {
          name: 'frontend-viewmodels',
          root: './apps/frontend',
          include: ['tests/viewmodels/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
  },
});
