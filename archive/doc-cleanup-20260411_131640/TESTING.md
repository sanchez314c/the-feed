# Testing

## Overview

AIFEED uses Jest with jsdom for unit and component testing, plus `@testing-library/react` for React component interactions. Test configuration lives in `package.json` under the `jest` key (no separate `jest.config.*` file).

## Running Tests

```bash
# Run all tests
npm test

# Watch mode (re-runs on file changes)
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Configuration

Jest config from `package.json`:

```json
{
  "preset": "ts-jest",
  "testEnvironment": "jsdom",
  "setupFilesAfterSetup": ["<rootDir>/src/setupTests.ts"],
  "moduleNameMapper": {
    "^@/(.*)$": "<rootDir>/src/$1"
  },
  "collectCoverageFrom": [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/main.ts"
  ]
}
```

Key points:
- `ts-jest` handles TypeScript compilation
- `jsdom` environment simulates a browser DOM
- Path alias `@/` resolves to `src/` (matches `tsconfig.json`)
- Coverage excludes `.d.ts` declaration files and the Electron entry point

## Setup File

`src/setupTests.ts` runs before each test suite. This is where you configure `@testing-library/jest-dom` matchers:

```typescript
import '@testing-library/jest-dom';
```

**Note:** This file does not currently exist in the repo. It needs to be created for the test setup to work.

## Test File Locations

Tests can live in two places:
- `tests/` directory at the project root (for integration/E2E)
- `__tests__/` subdirectories alongside source files (for unit tests)

Jest discovers files matching these patterns by default:
- `**/__tests__/**/*.{ts,tsx}`
- `**/*.{test,spec}.{ts,tsx}`

## Testing Stack

| Package | Version | Purpose |
|---------|---------|---------|
| `jest` | ^29.7.0 | Test runner |
| `ts-jest` | ^29.1.1 | TypeScript preprocessor for Jest |
| `jest-environment-jsdom` | ^30.3.0 | DOM simulation |
| `@testing-library/react` | ^13.4.0 | React component testing utilities |
| `@testing-library/jest-dom` | ^6.1.5 | Custom DOM matchers |
| `@testing-library/user-event` | ^14.5.1 | User interaction simulation |

## Writing Tests

### Component Test Example

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock the Electron API since tests run in jsdom, not Electron
const mockElectronAPI = {
  data: {
    getItems: jest.fn().mockResolvedValue([]),
    getStats: jest.fn().mockResolvedValue({ totalItems: 0, byType: {}, bySource: {} }),
    refreshData: jest.fn().mockResolvedValue({ success: true }),
  },
  store: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(true),
  },
};

beforeAll(() => {
  (window as any).electronAPI = mockElectronAPI;
});
```

### Mocking IPC

Since the renderer communicates with the main process through `window.electronAPI`, every test that touches data needs to mock this global. Create a shared mock in `tests/mocks/electronAPI.ts`:

```typescript
export const createMockElectronAPI = () => ({
  store: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(true),
    delete: jest.fn().mockResolvedValue(true),
  },
  app: {
    getVersion: jest.fn().mockResolvedValue('0.0.3'),
    getName: jest.fn().mockResolvedValue('AIFEED'),
  },
  window: {
    minimize: jest.fn(),
    maximize: jest.fn(),
    close: jest.fn(),
  },
  shell: {
    openExternal: jest.fn(),
  },
  log: {
    info: jest.fn(),
    error: jest.fn(),
  },
  data: {
    getItems: jest.fn().mockResolvedValue([]),
    getItemById: jest.fn().mockResolvedValue(null),
    searchItems: jest.fn().mockResolvedValue([]),
    updateBookmark: jest.fn().mockResolvedValue(true),
    updateReadStatus: jest.fn().mockResolvedValue(true),
    getStats: jest.fn().mockResolvedValue({
      totalItems: 0,
      byType: {},
      bySource: {},
      bookmarkedCount: 0,
      readCount: 0,
      lastUpdated: 'Never',
    }),
    refreshData: jest.fn().mockResolvedValue({ success: true, message: 'OK' }),
    isRefreshing: jest.fn().mockResolvedValue(false),
    loadMore: jest.fn().mockResolvedValue({ success: true, count: 0 }),
    getTopItems: jest.fn().mockResolvedValue([]),
  },
  on: jest.fn(),
  off: jest.fn(),
});
```

### Testing Zustand Store

```typescript
import { useAppStore } from '@/store/app';

// Reset Zustand between tests
beforeEach(() => {
  useAppStore.setState({
    user: null,
    theme: 'dark',
    sidebarOpen: true,
    loading: false,
    error: null,
    notifications: [],
  });
});
```

## Coverage Goals

Target: 80% coverage on `src/components/` and `src/store/`.

Main process code (`src/main/`) is harder to test in jsdom and is lower priority. The `realDataHandlers.ts` monolith makes heavy use of `sqlite3`, `axios`, and Electron IPC, which all need mocking.

## Current State

The test infrastructure is installed and configured but there are no test files in the repo yet. The `tests/` directory is a placeholder. Writing tests is a TODO.

## Pre-commit Hook

Husky runs `lint-staged` on commit, which applies ESLint and Prettier to staged `.ts` and `.tsx` files. Tests are not part of the pre-commit hook. Run `npm test` manually before pushing.
