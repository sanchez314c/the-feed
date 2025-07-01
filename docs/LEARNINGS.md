# Development Learnings

Hard-won knowledge from building AIFEED. Read this before making changes to anything related to Electron, Linux transparency, or the IPC bridge.

## Electron + Linux Transparency

**The order matters.** Chromium flags for transparency (`enable-transparent-visuals`, `disable-gpu-compositing`) must be appended via `app.commandLine.appendSwitch()` before `app.whenReady()` fires, which means they must run at module load time before any `async` calls. Moving them after `app.whenReady()` breaks transparency silently.

**The 600ms delay is not optional on Linux.** Without it, `enable-transparent-visuals` hasn't fully propagated before the window is created. The window appears but with a solid background. This only applies to Linux.

**GNOME ignores `frame: false`.** GNOME's compositor applies its own server-side decorations on top of what Electron sets. The workaround is using `xprop` after the window is shown to force-remove `_MOTIF_WM_HINTS`. This requires `xdotool` to find the window ID. The `xprop` call is in `main.ts` inside `ready-to-show`.

**`ELECTRON_FORCE_WINDOW_MENU_BAR=1` causes a double title bar.** This env variable was used in an earlier version to prevent GNOME from hiding the menu bar. It creates a second title bar strip. Don't set it.

## Electron IPC and contextBridge

**Never set `experimentalFeatures: true` in `webPreferences`.** It breaks `contextBridge.exposeInMainWorld()` on Linux. The API becomes undefined in the renderer. There is no warning - it just silently fails.

**`ipcRenderer.invoke()` is the right approach.** All `window.electronAPI` methods use `invoke()` (request/response). Never use `ipcRenderer.send()` + `ipcMain.on()` for operations that need a return value.

**`sandbox: false` is required when using `preload` scripts with Node.js access.** The preload script imports from Electron (`ipcRenderer`, `contextBridge`) which requires Node.js context.

## TypeScript and Two-Config Setup

**You need two separate `tsconfig` files for Electron apps.** The renderer targets `esnext`/`esnext` with JSX and Vite handles it. The main process targets `es2020`/`commonjs` and compiles with `tsc`. Mixing them causes confusing errors about `require` vs `import`.

**The path alias `@/` must be configured in both Vite and TypeScript.** If it's only in `tsconfig.json`, TypeScript is happy but Vite's dev server can't resolve it. Both need the alias.

## Data Collection

**arXiv category queries use `OR` not spaces.** The correct format is `cat:cs.AI OR cat:cs.CL`. Spaces between terms in arXiv queries mean `AND`, which can return zero results if a paper isn't in all listed categories.

**RSS/Atom feed formats are not consistent.** Different feeds use `rss.channel.item`, `feed.entry`, or `rdf:RDF.item`. The `collectCompanyBlogs()` method handles all three. When adding new RSS feeds, test the raw XML to check which format they use.

**Cheerio for full article text is unreliable but better than nothing.** The `fetchFullArticleText()` method tries common selectors (`article`, `.post-content`, `.entry-content`, `main`) before falling back to `body`. Some pages with heavy JS rendering return empty content. This is expected.

**Batch AI processing with rate limit awareness.** Z.AI has rate limits. The `batchProcess()` method staggers requests by 1 second within each batch and waits 2 seconds between batches of 5. Increasing batch size or removing delays can cause 429 errors that cascade across the entire refresh cycle.

## SQLite and electron-store

**WAL mode is critical.** The default journal mode causes the database to lock during writes, which blocks reads. `PRAGMA journal_mode = WAL` allows concurrent reads during writes. Set this early in `initializeDatabase()`.

**`INSERT OR REPLACE` for upserts.** Items are identified by URL (unique constraint). Re-fetching the same item from arXiv updates `last_fetched_at` but preserves user data (`bookmarked`, `is_read`) because the full row is replaced with the same values unless they were changed.

**`electron-store` key: `aifeed-config`.** The store uses a hardcoded encryption key in `main.ts` (`aifeed-secure-key-change-in-production`). This should be rotated per installation in production builds.

## Build System

**`hardenedRuntime: false` for unsigned macOS builds.** Setting it to `true` without an Apple Developer certificate causes the build to fail during notarization. Local/unsigned builds need `false`.

**Icons must exist before running `electron-builder`.** Missing `.icns` or `.ico` files cause the build to silently produce an app with a generic icon or fail entirely. Generate them from `resources/icons/icon.png` before running `dist`.

**Cross-platform builds from Linux require Wine for Windows.** The build script detects Wine. On a fresh Linux box, expect Windows `.exe`/`.msi` builds to fail without Wine installed.

## Design System

**The floating glass panel effect comes from body padding.** The `16px` padding on `body` (in `global.css`) combined with `transparent: true` on the BrowserWindow creates the appearance of a floating panel with desktop visible around it. Removing the padding collapses it to a standard full-window app.

**MUI components must all be overridden.** The default MUI light theme bleeds through if any component is missed. A complete theme override in `theme.ts` ensures consistency. The `MuiCssBaseline` override sets `backgroundColor: 'transparent'` which is critical.

**Layered shadows, not single shadows.** Cards use 3-layer shadow stacks. This is what creates the perception of depth in a flat dark UI. Single-shadow cards look flat and cheap.

## Migration History

**v0.0.1 was Python/Flask.** The original app ran as a local web server with Jinja2 templates. It had SQLite storage but required a running Python server.

**v0.0.2 was the first Electron port.** Basic TypeScript conversion with a services layer (dataCollector, claudeProcessor, database, scheduler). Used the Anthropic SDK directly.

**v0.0.3 is the current version.** Consolidated all data handling into `realDataHandlers.ts` monolith, switched from Anthropic SDK to Z.AI, expanded from 4 to 10 data sources, added Neo-Noir Glass design system, fixed Linux GNOME issues (decoration bug, transparent visuals init order).
