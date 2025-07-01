# Architecture

AIFEED is an Electron desktop application that runs two separate processes: a Node.js main process and a Chromium renderer process. They communicate exclusively through a typed IPC bridge defined in `src/main/preload.ts`.

## Process Model

```
Main Process (Node.js)
  src/main/main.ts          - App lifecycle, BrowserWindow, IPC handlers
  src/main/preload.ts       - contextBridge exposes window.electronAPI
  src/main/realDataHandlers.ts  - IPC handlers for all data operations
  src/main/dataHandlers.ts  - Legacy mock handlers (not used in production)

        IPC via contextBridge (window.electronAPI)

Renderer Process (Chromium + React)
  src/renderer/main.tsx     - React entry, ThemeProvider, Router
  src/renderer/App.tsx      - Route definitions, app initialization
  src/renderer/theme.ts     - Neo-Noir Glass MUI theme
  src/components/           - UI components
  src/store/app.ts          - Zustand global state
  src/hooks/                - Custom hooks
```

## Data Flow

The active data pipeline lives entirely in `src/main/realDataHandlers.ts`. The `src/services/` layer (dataCollector, claudeProcessor, database, dataManager, scheduler) exists in the tree but is NOT imported or used by the running application.

```
External APIs (10 sources, all fetched in parallel via Promise.allSettled)
        |
  src/main/realDataHandlers.ts
  - collectArxivPapers()      → arXiv Atom XML API (7 categories)
  - collectHackerNews()       → HN Firebase API (top 100, AI-filtered)
  - collectRedditPosts()      → Reddit JSON API (8 subreddits)
  - collectYouTubeVideos()    → YouTube Data API v3 (10 search queries)
  - collectNewsArticles()     → newsapi.org/v2/everything (quality-filtered)
  - collectTechNews()         → RSS from TechCrunch, VentureBeat, MIT, etc.
  - collectBlogPosts()        → RSS from OpenAI, Anthropic, Google AI, etc.
  - collectProductHunt()      → Product Hunt RSS feed
  - collectXPosts()           → Twitter API v2 search
  - collectGitHubRepos()      → GitHub Search API (15 queries)
        |
  deduplicateItems()          → URL-based dedup (source-aware normalization)
        |
  saveToDatabase()            → INSERT with duplicate check against existing rows
        |
  rankWithAI()                → Z.AI API ranks top 10 by importance
        |
  SQLite items table (single table, 4 indexes)
        |
  IPC handlers (data:getItems, data:refreshData, etc.)
        |
  src/components/Dashboard/Dashboard.tsx
  - window.electronAPI.data.getItems(filters)
  - window.electronAPI.data.refreshData()
  - Paginated, 50 items per page
```

## Key Modules

### src/main/main.ts

`AIfeedApplication` class manages the single BrowserWindow. Notable details:

- `frame: false, transparent: true, backgroundColor: '#00000000'` creates the borderless glass effect
- Linux gets a 600ms startup delay and xprop-based GNOME decoration removal via `xdotool`
- `electron-store` persists window bounds and user preferences under key `aifeed-config`
- `electron-updater` runs auto-update checks in production builds
- External URLs are redirected to `shell.openExternal()` rather than opening in-app

### src/main/preload.ts

Exposes `window.electronAPI` with these namespaces: `store`, `app`, `window`, `shell`, `log`, `data`, `on`, `off`. All calls are `ipcRenderer.invoke()` (async). Never uses `ipcRenderer.send()`.

### src/main/realDataHandlers.ts

Handles all `data:*` IPC channels. Uses Z.AI (`ZAI_API_KEY`, `ZAI_BASE_URL`, `ZAI_MODEL`) for content ranking, not the Anthropic SDK. The `rankWithAI()` function sends up to 50 items to Z.AI for importance ranking after collection.

### src/services/ (INACTIVE)

The following files exist but are NOT used by the active code path. `main.ts` does not import any of them:

- `dataCollector.ts` - Class-based collector with retry logic (4 sources)
- `claudeProcessor.ts` - AI categorization via Z.AI (despite the filename)
- `database.ts` - DatabaseService with WAL mode and 6 indexes
- `dataManager.ts` - Orchestrator for collection + processing + storage
- `dataService.ts` - High-level service facade
- `scheduler.ts` - node-cron auto-refresh wrapper

These represent an earlier architecture that was superseded by `realDataHandlers.ts`. They may be useful as reference or could be refactored back into use, but currently all data operations go through the monolith.

### src/store/app.ts

`useAppStore` (Zustand with devtools + persist middleware). Persists only `theme` and `sidebarOpen`. The Neo Glass theme is always dark; the theme toggle in `useKeyboardShortcuts` is wired up but the theme system always resolves to `neoGlassTheme`.

### src/renderer/theme.ts

`neoGlassTheme` uses these core colors:

- Background void: `#0a0b0e`
- Card background: `#141518` to `#18191c` gradient
- Primary accent: teal `#14b8a6`
- Secondary accent: cyan `#06b6d4`, purple `#8b5cf6`

All MUI components are overridden: Card, Paper, Button, Chip, TextField, Tabs, Alert, etc. Cards use layered 3-shadow system. Body padding 16px creates the floating panel effect.

## Routes

| Path | Component |
|------|-----------|
| `/` | Redirects to `/dashboard` |
| `/dashboard` | `Dashboard` - main feed |
| `/sources/:source` | `Dashboard` filtered by source |
| `/topics/:topic` | `Dashboard` (topic filter not yet implemented) |
| `/search` | `Search` |
| `/collections` | `Collections` |
| `/collections/:id` | `Collections` detail |
| `/analytics` | `Analytics` |
| `/settings` | `Settings` |

## IPC Channels

| Channel | Direction | Description |
|---------|-----------|-------------|
| `data:getItems` | renderer→main | Fetch items with filters |
| `data:getItemById` | renderer→main | Single item by ID |
| `data:searchItems` | renderer→main | Full-text search |
| `data:updateBookmark` | renderer→main | Toggle bookmark |
| `data:updateReadStatus` | renderer→main | Toggle read |
| `data:getStats` | renderer→main | Database statistics |
| `data:refreshData` | renderer→main | Trigger full data refresh |
| `data:isRefreshing` | renderer→main | Check refresh state |
| `data:loadMore` | renderer→main | Fetch additional items |
| `data:getTopItems` | renderer→main | Top N items by score |
| `store:get/set/delete` | renderer→main | electron-store CRUD |
| `window:minimize/maximize/close` | renderer→main | Custom window controls |
| `shell:openExternal` | renderer→main | Open URL in browser |
| `data:updated` | main→renderer | Push update notification |
| `menu:*` | main→renderer | Native menu actions |
| `updater:*` | main→renderer | Auto-update events |

## Build System

Two separate TypeScript compilations:

- `tsconfig.json` compiles the renderer (target: `esnext`, module: `esnext`)
- `tsconfig.main.json` compiles the main process (target: `es2020`, module: `commonjs`)

Vite handles the renderer bundle with root at `src/renderer/`, output to `build/renderer/`. The main process TypeScript compiles to `build/main/`. `electron-builder` packages both into platform-specific distributions.

## Platform Specifics

**Linux**: `enable-transparent-visuals` and `disable-gpu-compositing` flags set before `app.ready`. 600ms delay before window creation. xprop-based GNOME decoration removal after window show. `--no-sandbox` required.

**macOS**: `titleBarStyle: 'hiddenInset'`. Standard behavior, no special flags needed.

**Windows**: No special flags. Custom window controls (minimize/maximize/close) implemented in renderer since `frame: false`.
