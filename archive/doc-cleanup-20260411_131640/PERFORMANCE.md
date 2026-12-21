# Performance

## Electron App Considerations

### Window Startup

The main window uses `frame: false` and `transparent: true` for the Neo-Noir Glass look. On Linux, this requires:
- `enable-transparent-visuals` and `disable-gpu-compositing` Chromium flags set before `app.ready`
- A 600ms delay before creating the BrowserWindow
- Post-show xprop hack to remove GNOME window decorations

This means cold startup on Linux is roughly 1 second slower than macOS/Windows. The window is created with `show: false` and only shown on `ready-to-show` to avoid the white flash.

### Memory

Electron bundles a full Chromium renderer. Expect 150-300 MB baseline memory usage. SQLite runs in the main process and adds minimal overhead. The `sqlite3` native module loads at startup.

### Context Isolation

`contextIsolation: true` and `nodeIntegration: false` are set. All IPC goes through `contextBridge.exposeInMainWorld()`. This adds serialization overhead to every IPC call but is the correct security posture. Avoid sending large objects through IPC; prefer pagination.

## Data Collection

### Parallel Fetching

`data:refreshData` runs all 10 data collectors in parallel using `Promise.allSettled()`:

```
arXiv, HN, Reddit, YouTube, News, Tech RSS, Blogs, Product Hunt, X/Twitter, GitHub
```

Each collector has its own timeout (5-15 seconds per request). A full refresh typically takes 15-60 seconds depending on network conditions and how many sources have API keys configured.

If any single collector fails, the others still succeed. Failures are logged but don't block the refresh.

### Rate Limiting

Each collector implements its own rate limiting between requests:
- arXiv: 300ms between category queries
- Hacker News: 50ms between story fetches
- Reddit: 500ms between subreddit fetches
- YouTube: 200ms between search queries
- News API: 200ms between query fetches
- Tech RSS: 300ms between feed fetches
- X/Twitter: 1000ms between search queries (strict rate limits)
- GitHub: 300ms between search queries
- Blog RSS: implicit (sequential feed fetching)

### Item Limits Per Source

| Source | Items Per Refresh |
|--------|------------------|
| arXiv | ~350 (50 per category, 7 categories) |
| Hacker News | Up to 25 (filtered from top 100) |
| Reddit | Up to 80 (10 per subreddit, 8 subreddits) |
| YouTube | Up to 50 (5 per query, 10 queries) |
| News API | Up to 100 (20 per query, 5 queries, quality-filtered) |
| Tech RSS | Up to 48 (8 per feed, 6 feeds, AI-filtered) |
| Product Hunt | Up to 15 |
| X/Twitter | Up to 80 (20 per query, 4 queries) |
| GitHub | Up to 300 (20 per query, 15 queries, deduplicated) |
| Blog RSS | Up to 35 (5 per blog, 7 blogs) |

Total potential per refresh: ~1,000+ items before deduplication. After dedup and database duplicate checks, typically 50-200 new items per refresh.

## SQLite Performance

### Current Setup

The database has four indexes on `published`, `source`, `content_type`, and `url`. Queries are straightforward SELECT with WHERE/ORDER BY/LIMIT.

### Potential Bottlenecks

1. **Sequential insert loop**: `saveToDatabase()` inserts items one at a time using a callback-based serial loop. For 500+ items, this is slow. A `BEGIN TRANSACTION` / `COMMIT` wrapper or batch inserts would help.

2. **No WAL mode**: The active `realDataHandlers.ts` does not enable WAL mode (the unused `database.ts` service does). WAL mode would improve concurrent read/write performance.

3. **Full table scan on search**: `searchItems()` uses `LIKE %query%` which can't use indexes. For large databases (10,000+ items), consider adding FTS5 (full-text search).

4. **No index on `bookmarked` or `is_read`**: If users filter by these columns frequently, adding indexes would help.

5. **JSON parsing on every read**: `categories` and `keywords` are parsed from JSON on every row read. With large result sets this adds overhead. Consider caching or only parsing when needed.

### Database Size

Each item is roughly 500-1000 bytes. At 200 new items per refresh and 12 refreshes per day, expect ~2,400 items/day or ~70,000 items/month. SQLite handles millions of rows fine, so storage is not a concern. The database file will be a few hundred MB after months of use.

## React Rendering

### Component Architecture

The Dashboard is the heaviest component. It renders a grid of content cards, each with title, description, source badge, action buttons. With 50+ items visible, this is the primary rendering bottleneck.

### Current Optimizations

- Pagination: Items are fetched 50 at a time via `limit`/`offset`
- `loadMore()` IPC endpoint for infinite scroll
- Zustand with `persist` middleware only persists `theme` and `sidebarOpen` (not the full item list)

### Potential Improvements

1. **Virtualized lists**: Use `react-window` or `react-virtuoso` for the feed list. Only render visible items, not the full 50.
2. **Memoization**: Wrap card components with `React.memo()` and use stable key props.
3. **Image lazy loading**: Thumbnails should use `loading="lazy"` or Intersection Observer.
4. **Debounced search**: The search bar should debounce input to avoid firing IPC calls on every keystroke.

## AI Ranking Performance

The `rankWithAI()` function sends a batch of up to 50 item summaries to Z.AI and waits for a response. This adds 2-10 seconds to each refresh. The function has a 30-second timeout.

AI ranking is done once after collection, not on every read. Ranked scores are persisted to the database, so subsequent reads are fast.

## Build Performance

### Development

Vite provides fast HMR for the renderer. Main process changes require a restart (no hot reload for Electron main).

### Production Build

- Renderer: Vite bundles to `build/renderer/` (fast, typically under 10 seconds)
- Main: TypeScript compiles to `build/main/` via `tsc` (a few seconds)
- Distribution: `electron-builder` packages everything (30-120 seconds depending on targets)
