# Product Requirements Document (PRD) -- theFEED / AIFEED Platform

**Document Version**: 2.0
**Generated**: 2026-03-28
**Source Scan**: Full codebase forensic analysis (40+ source files)
**Package Version**: 0.0.3 (`the-feed`)
**App Version per VERSION_MAP**: 0.0.3

---

## 1. Product Overview

### What It Does

AIFEED is a cross-platform Electron desktop application that aggregates, analyzes, and presents AI-focused content from multiple sources. It pulls research papers from arXiv, news from News API, videos from YouTube, blog posts from major AI company RSS feeds, discussions from Hacker News and Reddit, trending repositories from GitHub, tweets from X.com (Twitter), and product launches from Product Hunt. Content is optionally ranked and categorized by an AI model (Z.AI/GLM) before being stored in a local SQLite database and presented through a dark-themed "Neo-Noir Glass Monitor" dashboard.

### Target Audience

- AI researchers and practitioners who need to stay current with the field
- Developers tracking open-source AI projects and tooling
- Technology professionals monitoring AI industry news and trends
- Anyone who wants a single desktop application to consolidate AI content streams

### Value Proposition

Instead of checking 10+ websites and feeds manually, AIFEED provides a single unified dashboard with search, filtering, bookmarking, and AI-powered importance ranking. It runs locally with no cloud account required, stores data in a local SQLite database, and refreshes on a cron schedule.

### Non-Goals

- Multi-user or collaboration features
- Cloud sync
- Mobile apps
- Browser extension
- Paid tiers or accounts

---

## 2. Technical Stack

| Layer | Technology | Version | Role |
|-------|-----------|---------|------|
| **Desktop Framework** | Electron | ^41.0.2 | Main/renderer process model, IPC, native window management |
| **UI Framework** | React | ^18.2.0 | Component-based renderer UI |
| **Type System** | TypeScript | ^5.3.2 | Static typing across both processes |
| **Bundler (renderer)** | Vite | ^8.0.0 | HMR dev server, production bundling |
| **Component Library** | MUI (Material UI) | ^5.14.20 | UI components, theming |
| **State Management** | Zustand | ^4.4.7 | Global app state store with persistence |
| **Data Fetching** | React Query | ^3.39.3 | Query caching, retry logic |
| **Routing** | React Router DOM | ^6.20.1 | Client-side routing in renderer |
| **Database** | SQLite3 | ^6.0.1 | Local persistent storage (main process) |
| **HTTP Client** | Axios | ^1.6.2 | API calls to all data sources |
| **XML Parsing** | xml2js | ^0.6.2 | RSS/Atom/arXiv API response parsing |
| **HTML Parsing** | Cheerio | ^1.1.2 | Full-text article extraction, thumbnail scraping |
| **Scheduling** | node-cron | ^4.2.1 | Background auto-refresh every 2 hours |
| **Config Store** | electron-store | ^8.1.0 | Encrypted persistent app settings |
| **Logging** | electron-log | ^5.0.0 | File + console logging |
| **Auto Updater** | electron-updater | ^6.1.7 | In-app update mechanism |
| **Date Utils** | date-fns | ^3.6.0 | Date formatting and manipulation |
| **Utilities** | Lodash | ^4.17.21 | Debounce (SearchBar), general utils |
| **AI Processing** | Z.AI API (OpenAI-compatible) | -- | Content ranking, categorization, summarization |
| **Build** | electron-builder | ^26.0.12 | Cross-platform packaging (DMG, NSIS, MSI, AppImage) |
| **Testing** | Jest + ts-jest | ^29.7.0 | Unit testing with jsdom |
| **Linting** | ESLint + Prettier | ^8.54.0 / ^3.1.0 | Code style enforcement |
| **Git Hooks** | Husky + lint-staged | ^8.0.3 / ^15.1.0 | Pre-commit linting |

### Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `ZAI_API_KEY` | No | Z.AI API key for AI ranking/categorization |
| `ZAI_BASE_URL` | No | Z.AI endpoint (default: `https://api.z.ai/api/coding/paas/v4`) |
| `ZAI_MODEL` | No | Model ID (default: `zai-coding-plan/glm-4.6`) |
| `NEWS_API_KEY` | No | News API key for news articles |
| `YOUTUBE_API_KEY` | No | YouTube Data API key |
| `GH_TOKEN` | No | GitHub personal access token (higher rate limits) |
| `TWITTER_BEARER_TOKEN` | No | Twitter/X.com API v2 bearer token |
| `HF_TOKEN` | No | Hugging Face token (referenced but not consumed) |
| `ANTHROPIC_API_KEY` | No | Referenced in `.env.example` but app uses Z.AI, not Anthropic directly |
| `STORE_ENCRYPTION_KEY` | No | Encryption key for electron-store (has hardcoded fallback) |
| `NODE_ENV` | No | `development` or `production` |

---

## 3. Architecture

### Electron Process Model

```
+---------------------------------------------------------------+
|                    MAIN PROCESS (Node.js)                      |
|                                                                |
|  main.ts                                                       |
|    - AIfeedApplication class                                   |
|    - BrowserWindow creation (frameless, transparent)           |
|    - IPC handler registration                                  |
|    - Native menu (macOS only)                                  |
|    - Auto-updater                                              |
|    - electron-store management                                 |
|    - Linux GNOME decoration workaround (xprop/xdotool)        |
|                                                                |
|  realDataHandlers.ts                                           |
|    - SQLite database (inline, module-level)                    |
|    - All 10+ data source collectors                            |
|    - Z.AI ranking integration                                  |
|    - IPC data:* handlers                                       |
|                                                                |
+----------------------------+----------------------------------+
                             |
                    contextBridge (preload.ts)
                    IPC invoke/handle pattern
                             |
+----------------------------v----------------------------------+
|                  RENDERER PROCESS (Chromium)                   |
|                                                                |
|  React 18 + MUI 5 + Zustand + React Router                   |
|                                                                |
|  Entry: src/renderer/main.tsx                                  |
|    -> ErrorBoundary -> QueryClientProvider -> BrowserRouter    |
|    -> ThemeProvider (Neo Glass) -> ToastProvider -> App        |
|                                                                |
|  Routes:                                                       |
|    /dashboard       -> Dashboard                               |
|    /sources/:source -> Dashboard (filtered)                    |
|    /topics/:topic   -> Dashboard                               |
|    /search          -> Search                                  |
|    /collections     -> Collections (stub)                      |
|    /collections/:id -> Collections (stub)                      |
|    /analytics       -> Analytics (stub)                        |
|    /settings        -> Settings (stub)                         |
|                                                                |
+---------------------------------------------------------------+
```

### Data Flow

```
External APIs (arXiv, News API, YouTube, RSS, HN, Reddit, GitHub, X.com, Product Hunt)
    |
    v
realDataHandlers.ts collectors (Axios + xml2js + cheerio)
    |
    v
deduplicateItems() -- URL normalization, de-dupe by source type
    |
    v
Z.AI rankWithAI() -- optional AI importance ranking (top 10)
    |
    v
SQLite database (items table) -- INSERT via prepared statements
    |
    v
notifyDataUpdate() -- BrowserWindow.webContents.send('data:updated')
    |
    v
Renderer IPC listeners -> loadData() -> React state -> UI render
```

### Dual Service Layer (Architecture Duplication)

The codebase contains **two parallel service implementations**:

1. **`src/main/realDataHandlers.ts`** (ACTIVE) -- Inline SQLite database, all source collectors, IPC handlers. This is what `main.ts` actually calls via `setupRealDataHandlers()`.

2. **`src/services/` directory** (INACTIVE) -- `dataCollector.ts`, `claudeProcessor.ts`, `database.ts`, `dataManager.ts`, `dataService.ts`, `scheduler.ts`. A more structured class-based architecture that is NOT wired into the running application. `main.ts` has the imports commented out.

The `dataHandlers.ts` file is explicitly marked as a "LEGACY STUB" and returns mock data.

---

## 4. Features Inventory

| Feature | Status | Location | Notes |
|---------|--------|----------|-------|
| **Dashboard with content cards** | Working | `Dashboard.tsx` | Grid layout, thumbnails, importance chips, source icons |
| **Multi-source data aggregation** | Working | `realDataHandlers.ts` | 10+ sources (arXiv, News, YouTube, HN, Reddit, GitHub, X.com, RSS blogs, Product Hunt, tech RSS) |
| **Content tab filtering** | Working | `Dashboard.tsx` | All, Papers, News, Videos, GitHub, X.com, Community, Saved |
| **Source-based route filtering** | Working | `Dashboard.tsx` + `Sidebar.tsx` | `/sources/arxiv`, `/sources/news`, `/sources/videos`, etc. |
| **Bookmarking** | Working | `Dashboard.tsx`, `Search.tsx` | Toggle via IPC, persisted in SQLite |
| **Manual data refresh** | Working | `Dashboard.tsx` | Button triggers full collection cycle |
| **Infinite scroll / load more** | Working | `Dashboard.tsx` | Scroll-based pagination with 50 items per page |
| **Full search with filters** | Working | `Search.tsx` | Text search, type/source/importance/bookmark filters |
| **Search bar (top bar)** | Partial | `SearchBar.tsx` | Suggestions are hardcoded mock data, recent searches hardcoded |
| **AI-powered content ranking** | Working | `realDataHandlers.ts` | Z.AI ranks top 10 items by importance |
| **Keyboard shortcuts** | Working | `useKeyboardShortcuts.ts` | Cmd/Ctrl+K (search), B (sidebar), H (home), F (search), N (new collection), Shift+D (theme), Shift+R (refresh), / (focus search), ? (help), 1-5 (nav) |
| **Toast notifications** | Working | `ToastProvider.tsx` | Snackbar-based with auto-dismiss |
| **About modal** | Working | `Layout.tsx` | Version, license, GitHub link, email |
| **Custom window controls** | Working | `Layout.tsx` | Minimize, maximize, close (circular buttons) |
| **Frameless transparent window** | Working | `main.ts` | With Linux GNOME decoration workaround |
| **Status bar** | Working | `Layout.tsx` | Online indicator, item count, version |
| **Drag handle** | Working | `Layout.tsx` | Title bar drag region |
| **Error boundary** | Working | `ErrorBoundary.tsx` | Catches React errors, logs to electron-log |
| **Loading screen** | Working | `index.html` + `LoadingScreen.tsx` | HTML pre-React + React component |
| **Window bounds persistence** | Working | `main.ts` | Saves/restores via electron-store |
| **External link handling** | Working | `main.ts` | Protocol validation (http/https/mailto only) |
| **Auto-updater** | Working | `main.ts` | electron-updater, checks in production |
| **Collections management** | Stub | `Collections.tsx` | "Coming soon..." placeholder |
| **Analytics and Insights** | Stub | `Analytics.tsx` | "Coming soon..." placeholder |
| **Settings panel** | Stub | `Settings.tsx` | "Coming soon..." placeholder |
| **WebSocket real-time** | Disabled | `useWebSocket.ts` | Hook exists but connection disabled (uses IPC instead) |
| **Auth system** | Stub | `useAuth.ts` | Creates local user, no actual authentication |
| **Theme toggle** | Vestigial | `store/app.ts` | Store supports it but Neo Glass is always dark |
| **Scheduled auto-refresh** | Not wired | `scheduler.ts` | Class exists in services/ but is not instantiated by main process |
| **AI categorization/summarization** | Not wired | `claudeProcessor.ts` | Full implementation exists but services/ layer is inactive |
| **Read status tracking** | Partial | IPC exists | Handler registered but no UI to mark items as read |

---

## 5. Data Sources

| Source | API/Method | Content Type | Rate Limiting | Auth Required |
|--------|-----------|-------------|---------------|---------------|
| **arXiv** | `export.arxiv.org/api/query` | Papers | 300ms between categories | No |
| **News API** | `newsapi.org/v2/everything` | News articles | 200ms between queries | Yes (`NEWS_API_KEY`) |
| **YouTube** | `googleapis.com/youtube/v3/search` | Videos | 200ms between queries | Yes (`YOUTUBE_API_KEY`) |
| **Hacker News** | `hacker-news.firebaseio.com/v0/` | News/Discussion | 50ms between items | No |
| **Reddit** | `reddit.com/r/{sub}/hot.json` | News/Discussion | 500ms between subreddits | No (public JSON) |
| **Product Hunt** | RSS feed | News/Launches | None | No |
| **Tech News RSS** | 6 feeds (TechCrunch, VentureBeat, MIT Tech Review, The Verge, Ars Technica, Wired) | News | 300ms between feeds | No |
| **X.com / Twitter** | Twitter API v2 search | Social | 1000ms between queries | Yes (`TWITTER_BEARER_TOKEN`) |
| **AI Company Blogs** | 7 RSS feeds (OpenAI, Anthropic, Google AI, Meta AI, DeepMind, Hugging Face, NVIDIA) | Blog posts | None | No |
| **GitHub** | `api.github.com/search/repositories` | Code/Repos | 300ms between queries | Optional (`GH_TOKEN`) |

### arXiv Categories Tracked

`cs.AI`, `cs.LG`, `cs.CL`, `cs.CV`, `cs.NE`, `cs.RO`, `stat.ML`

### Reddit Subreddits Tracked

`r/MachineLearning`, `r/artificial`, `r/LocalLLaMA`, `r/ChatGPT`, `r/StableDiffusion`, `r/singularity`, `r/ClaudeAI`, `r/OpenAI`

### Content Types

`paper`, `news`, `blog`, `video`, `code`, `social`

---

## 6. UI Components

### Layout Components

| Component | File | Purpose |
|-----------|------|---------|
| `Layout` | `src/components/Layout/Layout.tsx` | Root layout: title bar, sidebar, main area, status bar, about modal |
| `Sidebar` | `src/components/Layout/Sidebar.tsx` | Navigation: Dashboard, Search, Collections, source filters, Analytics, Settings |
| `TopBar` | `src/components/Layout/TopBar.tsx` | Gradient title, search bar, refresh button, notification badge |

### Page Components

| Component | File | Purpose | State |
|-----------|------|---------|-------|
| `Dashboard` | `src/components/Dashboard/Dashboard.tsx` | Main content view: stats cards, content tabs, card grid, infinite scroll | Working |
| `Search` | `src/components/Search/Search.tsx` | Full-page search with text input, type/source/importance/bookmark filters | Working |
| `Collections` | `src/components/Collections/Collections.tsx` | Placeholder | Stub |
| `Analytics` | `src/components/Analytics/Analytics.tsx` | Placeholder | Stub |
| `Settings` | `src/components/Settings/Settings.tsx` | Placeholder | Stub |

### Utility Components

| Component | File | Purpose |
|-----------|------|---------|
| `SearchBar` | `src/components/SearchBar/SearchBar.tsx` | Top bar search input with debounced suggestions dropdown |
| `ErrorBoundary` | `src/components/ErrorBoundary/ErrorBoundary.tsx` | React error boundary with reload/retry |
| `LoadingScreen` | `src/components/LoadingScreen/LoadingScreen.tsx` | React loading screen with gradient animation |
| `ToastProvider` | `src/components/Toast/ToastProvider.tsx` | Notification toast system using MUI Snackbar |

---

## 7. Services Layer

### Active Services (in `src/main/realDataHandlers.ts`)

This single 1000+ line file contains the entire active backend:

- **SQLite database initialization** -- Schema creation, index setup
- **10+ data collectors** -- `collectArxivPapers()`, `collectNewsArticles()`, `collectYouTubeVideos()`, `collectHackerNews()`, `collectRedditPosts()`, `collectProductHunt()`, `collectTechNews()`, `collectXPosts()`, `collectBlogPosts()`, `collectGitHubRepos()`
- **AI ranking** -- `rankWithAI()`, `getAITopItems()`
- **Database operations** -- `saveToDatabase()`, `getItemsFromDb()`, `deduplicateItems()`
- **IPC handlers** -- `data:getItems`, `data:getItemById`, `data:searchItems`, `data:updateBookmark`, `data:updateReadStatus`, `data:getStats`, `data:refreshData`, `data:isRefreshing`, `data:loadMore`, `data:getTopItems`

### Inactive Services (in `src/services/`)

| Service | File | Purpose | Wired |
|---------|------|---------|-------|
| `DatabaseService` | `database.ts` | Class-based SQLite with WAL mode, transactions, source_metadata table | No |
| `DataCollector` | `dataCollector.ts` | Class with HTTP retry interceptor, arXiv/News/YouTube/Blog collection | No |
| `ClaudeProcessor` | `claudeProcessor.ts` | Z.AI integration for summarization, categorization, batch processing | No |
| `DataManager` | `dataManager.ts` | Orchestrates collector -> processor -> database pipeline | No |
| `DataService` | `dataService.ts` | IPC handler setup, scheduler integration, health check | No |
| `DataScheduler` | `scheduler.ts` | node-cron based auto-refresh, one-time scheduling, status reporting | No |

---

## 8. State Management

### Zustand Store (`src/store/app.ts`)

```typescript
interface AppStore {
  // State
  user: User | null;
  theme: 'light' | 'dark';          // Always 'dark' (Neo Glass)
  sidebarOpen: boolean;
  loading: boolean;
  error: string | null;
  notifications: Notification[];

  // Actions
  initialize(): Promise<void>;       // Loads theme, sidebar, user from electron-store
  setUser(user: User | null): void;
  setTheme(theme): void;
  toggleTheme(): void;
  setSidebarOpen(open): void;
  toggleSidebar(): void;
  setLoading(loading): void;
  setError(error): void;
  addNotification(notification): void;
  removeNotification(id): void;
  clearNotifications(): void;
  updateUserPreferences(prefs): void;
}
```

**Persistence**: Zustand `persist` middleware stores `theme` and `sidebarOpen` to localStorage under key `aifeed-app-store`. User and preferences are separately persisted via `electron-store` IPC.

### Data Flow

1. App mounts -> `useAppStore().initialize()` loads settings from electron-store
2. Dashboard mounts -> `loadData()` calls `window.electronAPI.data.getItems()`
3. IPC invoke -> `realDataHandlers.ts` queries SQLite -> returns items
4. Items stored in component-local state (`useState`)
5. Refresh -> IPC `data:refreshData` -> collectors run -> SQLite updated -> `data:updated` event -> renderer re-fetches

Dashboard and Search manage their own content state locally. Only app-level state (theme, sidebar, user, notifications) is in Zustand.

---

## 9. IPC Contract

### Preload Bridge (`window.electronAPI`)

#### Store Operations

| Channel | Direction | Payload | Response | Notes |
|---------|-----------|---------|----------|-------|
| `store:get` | Renderer -> Main | `key: string` | `any` | Allowlisted keys only |
| `store:set` | Renderer -> Main | `key: string, value: any` | `boolean` | Allowlisted keys only |
| `store:delete` | Renderer -> Main | `key: string` | `boolean` | Allowlisted keys only |

**Allowed keys**: `windowBounds`, `theme`, `sidebarOpen`, `user`, `preferences`, `lastRefresh`

#### App Info

| Channel | Direction | Response |
|---------|-----------|----------|
| `app:getVersion` | Renderer -> Main | `string` |
| `app:getName` | Renderer -> Main | `string` |

#### Window Management

| Channel | Direction |
|---------|-----------|
| `window:minimize` | Renderer -> Main |
| `window:maximize` | Renderer -> Main |
| `window:close` | Renderer -> Main |

#### External Links

| Channel | Direction | Payload | Notes |
|---------|-----------|---------|-------|
| `shell:openExternal` | Renderer -> Main | `url: string` | Protocol-validated (http/https/mailto only) |

#### Logging

| Channel | Direction | Payload |
|---------|-----------|---------|
| `log:info` | Renderer -> Main | `message: string, meta?: any` |
| `log:error` | Renderer -> Main | `message: string, error?: any` |

#### Data Operations (registered by `realDataHandlers.ts`)

| Channel | Direction | Payload | Response |
|---------|-----------|---------|----------|
| `data:getItems` | Renderer -> Main | `filters?: { content_type?, source?, search?, bookmarked?, limit?, offset? }` | `any[]` |
| `data:getItemById` | Renderer -> Main | `id: string` | `any \| null` |
| `data:searchItems` | Renderer -> Main | `query: string` | `any[]` |
| `data:updateBookmark` | Renderer -> Main | `id: string, bookmarked: boolean` | `boolean` |
| `data:updateReadStatus` | Renderer -> Main | `id: string, isRead: boolean` | `boolean` |
| `data:getStats` | Renderer -> Main | -- | `{ totalItems, byType, bySource, bookmarkedCount, readCount, lastUpdated }` |
| `data:refreshData` | Renderer -> Main | -- | `{ success, message, stats? }` |
| `data:isRefreshing` | Renderer -> Main | -- | `boolean` |
| `data:loadMore` | Renderer -> Main | `source?: string` | `{ success, count }` |
| `data:getTopItems` | Renderer -> Main | `limit?: number` | `any[]` (AI-ranked) |

#### Events (Main -> Renderer)

| Channel | Direction | When |
|---------|-----------|------|
| `data:updated` | Main -> Renderer | After data refresh saves new items |
| `menu:new-collection` | Main -> Renderer | macOS menu: Cmd+N |
| `menu:import` | Main -> Renderer | macOS menu: Cmd+I |
| `menu:export` | Main -> Renderer | macOS menu: Cmd+E |
| `menu:refresh` | Main -> Renderer | macOS menu: Cmd+R |
| `updater:update-available` | Main -> Renderer | Auto-updater detected update |
| `updater:update-downloaded` | Main -> Renderer | Auto-updater finished download |

---

## 10. Database Schema

### Active Schema (`realDataHandlers.ts`)

**Table: `items`**

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | TEXT | PRIMARY KEY | Format: `{source}-{timestamp}-{index}-{random}` |
| `title` | TEXT | NOT NULL | |
| `url` | TEXT | NOT NULL | Indexed |
| `source` | TEXT | NOT NULL | Indexed (arXiv, YouTube, GitHub, etc.) |
| `content_type` | TEXT | NOT NULL | Indexed (paper, news, blog, video, code, social) |
| `description` | TEXT | | |
| `summary` | TEXT | | |
| `authors` | TEXT | | |
| `published` | TEXT | NOT NULL | ISO 8601, indexed DESC |
| `thumbnail` | TEXT | | URL to image |
| `categories` | TEXT | | JSON array |
| `keywords` | TEXT | | JSON array |
| `importance_score` | INTEGER | DEFAULT 5 | 1-10 scale |
| `channel` | TEXT | | YouTube channel name |
| `bookmarked` | INTEGER | DEFAULT 0 | Boolean (0/1) |
| `is_read` | INTEGER | DEFAULT 0 | Boolean (0/1) |
| `processed_at` | TEXT | | |
| `created_at` | TEXT | DEFAULT CURRENT_TIMESTAMP | |

**Indexes**: `idx_published`, `idx_source`, `idx_content_type`, `idx_url`

**Location**: `{userData}/aifeed.db` (Electron's app data directory)

### Inactive Schema (`src/services/database.ts`)

Adds additional table and columns not present in active schema:

**Table: `source_metadata`**

| Column | Type |
|--------|------|
| `source_id` | TEXT PRIMARY KEY |
| `last_fetch_time` | TEXT NOT NULL |
| `last_item_id` | TEXT |
| `status` | TEXT DEFAULT 'active' |
| `error_count` | INTEGER DEFAULT 0 |
| `last_error` | TEXT |
| `created_at` | TEXT |
| `updated_at` | TEXT |

Additional `items` columns in inactive schema: `source_type`, `last_fetched_at`, `raw_data`. Uses `UNIQUE` constraint on `url`. Enables WAL mode. Has additional indexes on `bookmarked`, `is_read`, `importance_score`.

---

## 11. Configuration

### electron-store Settings

- **Name**: `aifeed-config`
- **Encryption**: `process.env.STORE_ENCRYPTION_KEY` with fallback `'aifeed-secure-key-change-in-production'`
- **Persisted keys**: `windowBounds`, `theme`, `sidebarOpen`, `user`, `preferences`, `lastRefresh`

### Vite Configuration

- **Root**: `src/renderer`
- **Dev server**: `localhost:53733` (strict port)
- **Build output**: `build/renderer`
- **Path aliases**: `@/`, `@/components/`, `@/services/`, `@/types/`, `@/utils/`, `@/hooks/`, `@/store/`

### TypeScript Configuration

- **Base** (`tsconfig.json`): ES2020 target, strict mode, ESNext modules, React JSX, path aliases
- **Main process** (`tsconfig.main.json`): Extends base, CommonJS output, includes `src/main`, `src/services`, `src/utils`, `src/types`

### ESLint Configuration

- **Parser**: `@typescript-eslint/parser` with project reference
- **Extends**: eslint recommended, react, react-hooks, typescript-eslint, prettier
- **Custom rules**: `react-in-jsx-scope` off, `no-explicit-any` warn, `no-unused-vars` warn with underscore ignore, `no-console` warn (allow warn/error)

### Linux-Specific Configuration

- Chromium flags: `enable-transparent-visuals`, `disable-gpu-compositing`, `no-sandbox`
- 600ms delay on app ready for transparency to take effect
- Post-show xprop/xdotool call to remove GNOME window decorations
- `kernel.unprivileged_userns_clone=1` for Electron sandbox

---

## 12. Build and Distribution

### Development Scripts

| Command | What It Does |
|---------|-------------|
| `npm run dev` | Concurrent: Vite dev server + Electron (waits for Vite) |
| `npm run dev:renderer` | Vite HMR server on port 53733 |
| `npm run dev:main` | Electron with NODE_ENV=development, --no-sandbox |
| `./run-source-linux.sh` | Cleanup, verify deps, fix sandbox, compile TS, launch |

### Build Scripts

| Command | What It Does |
|---------|-------------|
| `npm run build` | Vite build + TypeScript compile main process |
| `npm run build:renderer` | Vite production build to `build/renderer/` |
| `npm run build:main` | `tsc -p tsconfig.main.json` to `build/` |

### Distribution Targets

| Platform | Formats | Architectures |
|----------|---------|---------------|
| macOS | DMG, ZIP | x64, arm64 |
| Windows | NSIS, MSI, ZIP | x64, ia32 |
| Linux | AppImage | x64 |

### Build Output

- Renderer: `build/renderer/` (Vite)
- Main process: `build/main/` (TypeScript)
- Distribution: `dist/` (electron-builder)

### App Identity

- **App ID**: `com.aifeed.app`
- **Product Name**: AIFEED
- **License**: MIT
- **Author**: J. Michaels

---

## 13. Testing

### Current State

- **Framework**: Jest 29 with ts-jest and jsdom environment
- **Setup**: `src/setupTests.ts` imports `@testing-library/jest-dom`
- **Test directory**: `tests/` -- Contains only `.gitkeep` (EMPTY)
- **Test configuration**: Correct `moduleNameMapper` for path aliases
- **Coverage collection**: `src/**/*.{ts,tsx}` excluding `.d.ts` and `main.ts`

### Test Infrastructure Available But Unused

- `@testing-library/react` (^13.4.0) installed
- `@testing-library/user-event` (^14.5.1) installed
- `@testing-library/jest-dom` (^6.1.5) installed

### Test Gaps

- **Zero test files exist.** The entire `tests/` directory is empty.
- No unit tests for any component, service, hook, or utility
- No integration tests for IPC data flow
- No E2E tests for Electron window lifecycle

---

## 14. Known Issues

### Architectural Issues

1. **Dual service layer**: `realDataHandlers.ts` (active, monolithic 1000+ lines) and `src/services/` (inactive, well-structured). The inactive services have better patterns (WAL mode, source_metadata tracking, class-based architecture, batch AI processing) but are completely disconnected.

2. **realDataHandlers.ts is a god file**: Contains database initialization, all 10+ collectors, AI ranking, deduplication, database operations, and IPC handlers in a single file.

3. **Type mismatches**: Dashboard and Search define their own `DatabaseContentItem` interfaces locally instead of importing from `src/types/index.ts`. The types have minor differences (e.g., `content_type` includes `'code' | 'social'` in Dashboard but not in Search or types/index.ts).

### Functional Issues

4. **SearchBar suggestions are mocked**: `SearchBar.tsx` returns hardcoded suggestion patterns. Recent searches are hardcoded to `['machine learning', 'GPT', 'neural networks', 'computer vision']`.

5. **Three stub pages**: Collections, Analytics, and Settings show "coming soon" placeholders with zero functionality.

6. **Auth is fake**: `useAuth.ts` creates a local user object with no actual authentication. The `User` type includes teams, roles, and preferences that are never used.

7. **Read status has no UI**: The IPC handler `data:updateReadStatus` exists and works, but no component ever calls it or displays read/unread state.

8. **Theme toggle exists but is pointless**: The store has `toggleTheme()` and `setTheme()`, but the Neo Glass design system is hardcoded dark.

9. **WebSocket hook is dead code**: `useWebSocket.ts` has message handlers but the connection is disabled.

10. **Scheduled auto-refresh not active**: The `DataScheduler` class exists in `src/services/scheduler.ts` but `main.ts` does not instantiate the inactive `DataService` that would start it.

### Security Issues (Previously Fixed per Audit)

11. **Store encryption key fallback**: `STORE_ENCRYPTION_KEY` falls back to a hardcoded string.

12. **Google Fonts external dependency**: `index.html` loads Inter and Material Icons from `fonts.googleapis.com`. TODO in source to self-host.

### Build/Config Issues

13. **Version mismatch**: `package.json` says 1.0.0, `AGENTS.md` says v0.0.3, `VERSION_MAP.md` says 1.2.0.

14. **`.env.example` references `ANTHROPIC_API_KEY`**: But the actual code uses `ZAI_API_KEY`. The env example is outdated.

15. **Electron Forge config unused**: `devDependencies` includes `@electron-forge/*` packages but the project uses `electron-builder`.

---

## 15. Dependencies Audit

### Production Dependencies (23)

| Package | Version | Notes |
|---------|---------|-------|
| `@anthropic-ai/sdk` | ^0.59.0 | **UNUSED** -- No import found in active code. App uses Z.AI via axios. |
| `@emotion/react` | ^11.11.1 | MUI dependency |
| `@emotion/styled` | ^11.11.0 | MUI dependency |
| `@mui/icons-material` | ^5.14.19 | Material icons |
| `@mui/material` | ^5.14.20 | Core UI library |
| `@mui/x-date-pickers` | ^6.20.2 | **UNUSED** -- No date picker component exists |
| `axios` | ^1.6.2 | HTTP client for all API calls |
| `cheerio` | ^1.1.2 | HTML parsing in dataCollector (inactive services) |
| `date-fns` | ^3.6.0 | **UNUSED in active code** -- Only referenced in inactive dataCollector |
| `electron-log` | ^5.0.0 | Logging |
| `electron-store` | ^8.1.0 | Config persistence |
| `electron-updater` | ^6.1.7 | Auto-updates |
| `lodash` | ^4.17.21 | `debounce` in SearchBar |
| `node-cron` | ^4.2.1 | **NOT WIRED** -- scheduler.ts exists but not instantiated |
| `react` | ^18.2.0 | UI framework |
| `react-dom` | ^18.2.0 | React DOM |
| `react-query` | ^3.39.3 | Data caching (QueryClientProvider wraps app) |
| `react-router-dom` | ^6.20.1 | Routing |
| `sqlite3` | ^6.0.1 | Database |
| `xml2js` | ^0.6.2 | RSS/Atom/arXiv XML parsing |
| `zustand` | ^4.4.7 | State management |

### Dev Dependencies with Notes

| Package | Version | Notes |
|---------|---------|-------|
| `@electron-forge/*` (6 packages) | ^7.2.0 | **UNUSED** -- Project uses electron-builder, not Forge |
| `@electron/fuses` | ^1.7.0 | **UNUSED** -- No fuse configuration found |
| `electron` | ^41.0.2 | Core framework |
| `electron-builder` | ^26.0.12 | Actually used for packaging |
| `dotenv` | ^17.2.1 | .env loading in main.ts |
| `vite` | ^8.0.0 | Bundler |

### Security Notes

- 39 remaining vulnerabilities all in dev-only build toolchain per audit report
- `sqlite3` upgraded to ^6.0.1 (patched)
- `electron` upgraded to ^41.0.2 (patched)
- `vite` upgraded to ^8.0.0 (patched)

---

## 16. Recommendations

### High Priority

1. **Decompose `realDataHandlers.ts`**: Extract collectors, database operations, and IPC handlers into separate modules. Consider migrating to the inactive `src/services/` architecture which has better patterns.

2. **Resolve the dual service layer**: Either wire up `src/services/` or delete it. Having two complete implementations of the same thing is confusing and error-prone.

3. **Fix version numbers**: Align `package.json`, `VERSION_MAP.md`, and `AGENTS.md` to a single source of truth.

4. **Update `.env.example`**: Replace `ANTHROPIC_API_KEY` with `ZAI_API_KEY` and add all actually-used env vars (`ZAI_BASE_URL`, `ZAI_MODEL`, `GH_TOKEN`, `TWITTER_BEARER_TOKEN`, `STORE_ENCRYPTION_KEY`).

5. **Remove unused production dependencies**: `@anthropic-ai/sdk`, `@mui/x-date-pickers`, `cheerio` (if services/ not being used), `date-fns` (if services/ not being used), `node-cron` (if scheduler not wired).

6. **Remove unused dev dependencies**: All `@electron-forge/*` packages and `@electron/fuses`.

### Medium Priority

7. **Implement the three stub pages**: Collections, Analytics, and Settings. Collections needs a data model (already defined in types as `Collection` interface). Settings should expose the source enable/disable toggles, refresh interval, API key configuration.

8. **Wire up auto-refresh**: Either instantiate `DataScheduler` or build a simpler `setInterval`-based refresh in the active code path.

9. **Add tests**: Zero test files exist. Priority targets: utility functions (`helpers.ts`), database operations (query building, deduplication), IPC handler responses, React component rendering.

10. **Self-host fonts**: Replace Google Fonts CDN with local Inter/Material Icons bundles for offline operation.

11. **Implement real SearchBar suggestions**: Replace mock suggestions with database-backed search (call `data:searchItems` via IPC with debounce).

12. **Add read status UI**: Wire `data:updateReadStatus` to a UI interaction (e.g., mark as read when clicking to open, visual distinction for read items).

### Low Priority

13. **Remove vestigial theme toggle**: If Neo Glass is always dark, remove `toggleTheme()`, the keyboard shortcut, and the store persistence for theme.

14. **Clean up type definitions**: Consolidate `DatabaseContentItem` into a single shared definition imported everywhere. Add `'code' | 'social'` to the canonical `content_type` union.

15. **Implement Collections data model**: The `Collection` interface in types already defines the structure. Needs SQLite table, CRUD operations, and UI.

16. **Add pagination to Search**: Currently loads up to 1000 items into memory. Should use server-side pagination like Dashboard.

17. **Remove dead `useAuth` hook**: Or implement actual auth if multi-user is planned.

18. **Add `data:updated` listener to Search page**: Search does not re-fetch when background refresh completes.
