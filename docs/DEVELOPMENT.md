# Development Guide

## Quick Start

The fastest way to get a dev environment running:

```bash
npm install
cp .env.example .env   # add your API keys
./run-source-linux.sh  # or run-source-mac.sh / run-source-windows.bat
```

The `run-source-linux.sh` script handles port cleanup, Linux sandbox fixes, TypeScript compilation, and launches both Vite and Electron together.

## Manual Dev Launch

Two-terminal method gives more control:

```bash
# Terminal 1: Vite dev server (listens on port 53733)
npm run dev:renderer

# Terminal 2: Electron (waits for Vite, then loads http://localhost:53733)
npm run dev:main
```

Or with the combined npm script:
```bash
npm run dev
```

The `concurrently` package runs both and `wait-on` holds Electron until Vite is ready.

## Project Structure

```
the-feed/
├── src/
│   ├── main/
│   │   ├── main.ts              # Electron main process, BrowserWindow
│   │   ├── preload.ts           # contextBridge IPC bridge
│   │   ├── realDataHandlers.ts  # IPC handlers (active)
│   │   └── dataHandlers.ts      # Mock handlers (not used)
│   ├── renderer/
│   │   ├── App.tsx              # Routes
│   │   ├── main.tsx             # React entry point
│   │   ├── index.html           # HTML template
│   │   └── theme.ts             # Neo-Noir Glass MUI theme
│   ├── components/
│   │   ├── Analytics/           # Analytics view
│   │   ├── Collections/         # Collections management
│   │   ├── Dashboard/           # Main feed (Dashboard.tsx)
│   │   ├── ErrorBoundary/       # React error boundary
│   │   ├── Layout/              # Layout, Sidebar, TopBar
│   │   ├── LoadingScreen/       # Startup loading screen
│   │   ├── SearchBar/           # Inline search bar
│   │   ├── Search/              # Search page
│   │   ├── Settings/            # Settings page (stub)
│   │   └── Toast/               # Toast notifications
│   ├── services/
│   │   ├── dataCollector.ts     # Collects from arXiv, NewsAPI, YouTube, RSS
│   │   ├── claudeProcessor.ts   # AI categorization/summarization via Z.AI
│   │   ├── database.ts          # SQLite service
│   │   ├── dataManager.ts       # Orchestrates collection + processing + storage
│   │   ├── dataService.ts       # High-level service facade
│   │   └── scheduler.ts         # node-cron auto-refresh
│   ├── hooks/
│   │   ├── useAuth.ts           # Auth state hook
│   │   ├── useKeyboardShortcuts.ts  # Global keyboard shortcuts
│   │   └── useWebSocket.ts      # WebSocket hook (future)
│   ├── store/
│   │   └── app.ts               # Zustand store (theme, sidebar, user, notifications)
│   ├── styles/
│   │   └── global.css           # CSS custom properties, glass card system
│   ├── types/
│   │   └── index.ts             # All TypeScript type definitions
│   └── utils/
│       ├── helpers.ts           # generateId, truncateText, cleanHtml, delay
│       └── logger.ts            # Logging utility
├── scripts/
│   ├── compile-build-dist.sh    # Multi-platform build script
│   ├── run-linux-source.sh      # Linux dev launcher
│   ├── run-macos-source.sh      # macOS dev launcher
│   └── run-windows-source.bat   # Windows dev launcher
├── resources/
│   └── icons/                   # App icons
├── tsconfig.json                # Renderer TypeScript config
├── tsconfig.main.json           # Main process TypeScript config
├── vite.config.ts               # Vite config (root: src/renderer, port: 53733)
└── package.json                 # Dependencies and build config
```

## TypeScript

Two separate TypeScript configs:

**tsconfig.json** (renderer): target `esnext`, module `esnext`, JSX. Paths aliased with `@/` mapping to `src/`.

**tsconfig.main.json** (main process): target `es2020`, module `commonjs`, no JSX.

Type check without building:
```bash
npm run type-check
```

## Linting and Formatting

```bash
npm run lint          # ESLint with auto-fix
```

Pre-commit hooks via husky run ESLint + Prettier on staged `.ts` and `.tsx` files automatically.

Config files: `.eslintrc.json`, `.prettierrc.json`, `.editorconfig`

## Testing

```bash
npm test              # Run all Jest tests
npm run test:watch    # Watch mode
npm run test:coverage # With coverage report
```

Tests live in `tests/` (currently placeholder) and use Jest with jsdom environment and `@testing-library/react`. Setup file: `src/setupTests.ts`.

## Adding a New Data Source

All data collection lives in `src/main/realDataHandlers.ts` (the `src/services/` layer is inactive).

1. Add a new `async function collect*(): Promise<any[]>` in `realDataHandlers.ts`, following the pattern of `collectHackerNews()` or `collectRedditPosts()`.
2. Each item must include: `id`, `title`, `url`, `source`, `content_type`, `description`, `published`, `categories` (JSON string), `keywords` (JSON string), `importance_score`.
3. Add the new collector to the `Promise.allSettled()` array inside the `data:refreshData` IPC handler.
4. Add the source name to the `names` array (same index position) for logging.
5. If the source needs a new env var, add it to `.env.example` and the startup log in `main.ts`.

## Adding a New Component

Components live in `src/components/<ComponentName>/`. Each directory has:
- `ComponentName.tsx` - the component
- `index.ts` - re-export: `export { ComponentName } from './ComponentName';`

Import using the path alias: `import { ComponentName } from '@/components/ComponentName';`

## Environment Variables in Main Process

Environment variables are loaded in `src/main/main.ts` at startup via `dotenv.config()` before any other imports. Variables are available on `process.env` in all main process files. The renderer does not have direct access to `process.env` by design.

Key variables:
- `ZAI_API_KEY`, `ZAI_BASE_URL`, `ZAI_MODEL` - AI analysis
- `NEWS_API_KEY`, `YOUTUBE_API_KEY` - optional data sources
- `NODE_ENV` - controls dev vs production loading path

## Ports

- Vite dev server: `53733` (set in `vite.config.ts` and `src/main/main.ts`)
- Electron debug: `54960`
- Electron inspect: `63366`

These are random high ports chosen to avoid conflicts. Change all three if needed.

## Dev Tools

To open Electron DevTools during development:
```bash
npm run dev:main -- --dev
```

Or through the View menu in development builds.

## Common Issues

**Blank window / failed to load**: Make sure `npm run dev:renderer` is running and Vite is ready before starting Electron. Check that port 53733 isn't in use.

**IPC not working**: Never set `experimentalFeatures: true` in `webPreferences`. This breaks `contextBridge` on Linux.

**Transparent window not working on Linux**: The `enable-transparent-visuals` flag must be set before `app.ready`. It's set in `main.ts` at module load time. The 600ms startup delay exists for this reason.

**GNOME decorations appearing**: The `xprop` hack in `main.ts` handles this, but requires `xdotool` to be installed.
