# CHANGELOG

All notable changes to this project will be documented in this file.

## [Unreleased]

### Changed — window chrome fix (ported from the verified Meta Mover implementation)
- Window edge/shadow is now picked by desktop: Hyprland (compositor chrome) = no transparent margin, no CSS shadow, the window IS the panel; everything else (GNOME, KDE, Windows, macOS) = app-drawn shadow inside a 40px transparent margin with corner radius 20px (= --radius-xl, the panel corner), so the halo never clips square
- App chrome on Linux/Windows: system resize border off, app-drawn resize grab strips on all 4 edges + corners at the visible panel edge (src/components/ResizeHandles), min size 1000x600 enforced via validated window:get-bounds / window:set-bounds IPC; non-Hyprland Linux now starts through XWayland (ozone-platform x11)
- Minimize/maximize on Hyprland now work via hyprctl/Omarchy commands addressed to the app's own window (matched by main-process pid), falling back to Electron minimize()/maximize() elsewhere or on failure
- Electron upgraded 41 → 45 (Chromium 156: upstream fix for windows shrinking on monitors scaled below 1.0); no scale workarounds added

### Added
- src/shared/windowChrome.ts, src/shared/windowResize.ts (pure logic, unit-tested)
- src/main/HyprlandWindowControls.ts
- src/components/ResizeHandles/ with app-drawn resize grab strips
- Unit tests: windowChrome, windowResize, HyprlandWindowControls (15 tests, jest)

## [0.0.3] - 2026-04-11 (Neo-Noir Glass Monitor Design System Compliance)

### Changed
- Verified and corrected Neo-Noir Glass Monitor design system compliance
- Removed backdrop-filter: blur() from cards (Rule 2 violation) — now uses gradient backgrounds only
- Replaced border-subtle with glass-border on UI elements (Rule 6 violation) — 4 fixes across components
- Enhanced hero-card with proper ambient gradient mesh (Rule 4) — radial-gradient overlays with cyan/purple
- Updated all card components to use gradient backgrounds instead of backdrop-filter
- Maintained Cyan (#00d4ff) as primary accent (AIFEED brand identity)
- backdrop-filter retained only on modal overlays (correct usage per spec)

### Files Modified
- src/styles/global.css — Removed backdrop-filter from 5 card-related classes, added ambient gradients to hero-card
- src/components/Layout/TopBar.tsx — Fixed border to use glass-border
- src/components/ErrorBoundary/ErrorBoundary.tsx — Fixed backdrop-filter and border on error panel
- src/components/LoadingScreen/LoadingScreen.tsx — Fixed spinner border to use glass-border
- src/components/Dashboard/Dashboard.tsx — Fixed thumbnail border to use glass-border

### Design System Compliance
- 100% compliant with Neo-Noir Glass Monitor specification (Cyan variant)
- All violations from automated audit resolved
- Validated against 50-point checklist: frameless window, layered shadows, glass borders, ambient gradients, inner highlights

## [Unreleased]

## [0.0.3] - 2026-04-11 (REPO PIPELINE — Documentation Standardization)

### Changed
- Generated comprehensive PRD.md via /repoprdgen (14 sections, 450+ lines)
- Consolidated documentation: archived 11 redundant files to archive/doc-cleanup-20260411_131450/
- Removed dev/ directory (contents archived)
- Archived .version-analysis/ directory
- All 27 standard documentation files verified present

### Archived Files
- AUDIT_REPORT.md, WIRE_AUDIT.md (pipeline reports)
- dev/build-compile-dist.md, dev/tech-stack.md, dev/theFEED_Electron-PRD.md, dev/CHANGELOG.md (redundant docs)
- docs/README-IMPLEMENTATION.md, docs/MIGRATION.md, docs/PERFORMANCE.md, docs/TESTING.md, docs/CONFIGURATION.md (non-standard)
- .version-analysis/ (version tracking files)

## [Unreleased]

## [0.0.3] - 2026-03-28 (REPO PIPELINE — Dead Code Removal)

### Removed
- Archived 11 dead files to archive/dead-code-20260328/:
  - src/services/ (6 files): database.ts, dataCollector.ts, claudeProcessor.ts, dataManager.ts, dataService.ts, scheduler.ts (entire disconnected service layer)
  - src/main/dataHandlers.ts (legacy stub, never called)
  - src/hooks/useAuth.ts (no-op fake auth hook)
  - src/hooks/useWebSocket.ts (disabled WebSocket hook)
  - src/utils/helpers.ts (only used by dead services)
  - src/utils/logger.ts (only used by dead services)
- Removed 26 unused type definitions from src/types/index.ts (ArxivPaper, NewsArticle, YouTubeVideo, BlogPost, DataCollectionResult, ContentItem, DataSource, Annotation, TextSelection, SearchQuery, SearchFilters, DateRange, SortOptions, PaginationOptions, SearchResults, SearchFacets, FacetCount, ContentType, SourceType, ApiResponse, PaginatedResponse, WebSocketMessage, SubscriptionParams, AnalyticsEvent, TrendData, ReadingStats)
- Removed commented-out DataService/dataHandlers imports and initializeDataService method from main.ts
- Removed useAuth and useWebSocket imports and usage from App.tsx

### Changed
- Updated architecture note in realDataHandlers.ts to reflect service layer removal
- types/index.ts trimmed from 354 lines to 99 lines (kept only live types)

## [0.0.3] - 2026-03-28 (REPO PIPELINE — Forensic Audit & Remediation)

### Security
- Removed hardcoded fallback encryption key from electron-store initialization
- Hardened xdotool shell command sanitization to prevent command injection
- Removed duplicate unvalidated setWindowOpenHandler that bypassed protocol checks
- Added IPC channel allowlist in preload.ts to prevent arbitrary channel subscription
- Added noopener/noreferrer to Search component window.open fallback

### Changed
- Dashboard and Search components now import types from canonical src/types/index.ts
- DatabaseContentItem type extended with 'code' and 'social' content_type values
- Analytics, Collections, Settings pages replaced from "coming soon" stubs to feature preview UIs
- Architecture documentation added to realDataHandlers.ts header comment
- All 6 unused service files marked with @deprecated JSDoc headers
- Empty catch block in HN collector replaced with debug logging

### Removed
- 13 unused dependencies: @anthropic-ai/sdk, @mui/x-date-pickers, date-fns, node-cron, 7x @electron-forge/*, @electron/fuses, @types/node-cron

## [0.0.3-pre.3] - 2026-03-28 (REPO PIPELINE — Structural Compliance)

### Changed
- Package name changed from `aifeed-platform` to `the-feed`
- Version aligned to `0.0.3` across package.json, package-lock.json, CLAUDE.md, VERSION_MAP.md
- Package engines updated to `>=20.0.0` (required by Electron 41)
- `.gitignore` updated with missing patterns (archive contents, data dir, config dir)
- SECURITY.md version table corrected
- Backup files moved from src/ to archive/
- GitHub CI workflow added
- Documentation version references corrected

## [0.0.3-pre.1] - 2026-03-14 (FORENSIC AUDIT — Full Remediation)

### Security
- **CRITICAL**: Removed hardcoded electron-store encryption key; now reads from `STORE_ENCRYPTION_KEY` env var
- **CRITICAL**: Added IPC store allowlist — renderer can only access permitted keys (`windowBounds`, `theme`, `sidebarOpen`, `user`, `preferences`, `lastRefresh`)
- **HIGH**: Added URL protocol validation to `shell:openExternal` IPC handler — only `https:`, `http:`, `mailto:` allowed
- **HIGH**: Added `will-navigate` event guard to prevent renderer from navigating away from app origin
- **HIGH**: Added `noopener,noreferrer` to all `window.open()` fallback calls (reverse tabnapping prevention)
- **HIGH**: Wrapped `openExternal` in `Layout.tsx` with `try/catch` (invalid URL throw was uncaught)

### Fixed
- **HIGH**: Database `insertOrUpdateItems` transaction race condition — COMMIT now runs inside `stmt.finalize()` callback, ensuring all rows are flushed before commit; rolls back on error
- **HIGH**: Database `getStats()` race condition — rewrote to use nested sequential callbacks instead of parallel `serialize()` calls with shared mutable object
- **HIGH**: IPC `on`/`off` listener memory leak in `preload.ts` — `off()` was a no-op; fixed by storing wrapper reference on callback object
- **HIGH**: `useWebSocket` infinite reconnect loop after unmount — added `isMountedRef` + `reconnectTimerRef` with proper cleanup on unmount
- **MEDIUM**: Duplicate `window-all-closed` handler in `main.ts` causing double `app.quit()` calls
- **MEDIUM**: `app.setAppUserModelId()` moved before app init (was in `app.on('ready')` which may never fire after `whenReady()`)
- **MEDIUM**: `package.json` Jest config typo — `moduleNameMapping` → `moduleNameMapper` (broke all Jest path alias resolution)
- **MEDIUM**: `updateUserPreferences` in Zustand store was `async` — converted to sync with fire-and-forget `store.set()` call
- **MEDIUM**: `loadData` in `Dashboard.tsx` not wrapped in `useCallback`, causing stale closure in `data:updated` IPC listener
- **MEDIUM**: `navigator.platform` deprecated API in `useKeyboardShortcuts.ts` — uses `userAgentData.platform` when available
- **LOW**: `claudeProcessor.ts` sent `Authorization: Bearer undefined` when no API key configured
- **LOW**: `switch/case` declarations without block scoping in `claudeProcessor.ts`
- **LOW**: Loading screen now dismissed by React on first mount (`HideLoadingScreen` wrapper + `window.__hideLoadingScreen()`); 8-second hard timeout failsafe

### Dependencies
- `npm audit fix --force` applied: 19 vulnerabilities patched
- `electron` upgraded to ^41.0.2, `sqlite3` to ^6.0.1, `vite` to ^8.0.0, `jest-environment-jsdom` to ^30.3.0
- 39 remaining vulnerabilities are dev-only toolchain (`electron-builder`/`yauzl`) with no upstream fix available

### Docs
- Added `AUDIT_REPORT.md` with complete findings and remediation detail

## [1.2.0] - 2026-02-13 01:30 EST (REPO SHIP - Phase 3)
### Fixed
- Removed GNOME Server-Side Decorations (xprop _MOTIF_WM_HINTS fix in main.ts)
- Removed `ELECTRON_FORCE_WINDOW_MENU_BAR=1` that caused double title bar on Linux
- Converted icon.png from disguised WebP to real PNG format (Electron requires actual PNG)
- Fixed icon path from nonexistent `assets/icon.png` to `resources/icons/icon.png`
- Removed React Query DevTools (atom flower icon) from renderer
- Fixed TopBar action buttons overlapping window controls (mr: 180px)

### Added
- App icon in sidebar header next to AIFEED title (via Vite public dir)
- About (i) button in window controls with glass modal overlay
- About modal: app icon, version, description, MIT License, GitHub badge, email link
- Linux GNOME decoration auto-removal via xprop after window creation
- 600ms Linux delay for transparent visuals initialization
- BUILD PHASE in all launch scripts (tsc compile before launch)

### Changed
- New random ports: Vite dev server 53733, Debug 54960, Inspect 63366
- Updated vite.config.ts, package.json, main.ts with new port 53733
- Regenerated all platform launch scripts (Linux, macOS, Windows)
- All scripts include TypeScript build phase before launch
- `NODE_ENV=development` set in all launch modes for Vite HMR

## [1.1.1] - 2026-02-13 (REPO PREP AUDIT - Phase 1)
### Added - Repository Standardization
- Created `.gitignore` with comprehensive Electron/TypeScript/Node patterns
- Created `.env.example` with all required API key templates and app settings
- Created `.eslintrc.json` with TypeScript/React rules and Prettier integration
- Created `.prettierrc.json` with standard code formatting rules
- Created `.editorconfig` for cross-editor consistency
- Documentation: Repository audit completed, dependency matrix analyzed
- All essential development configuration files now in place

## [1.1.0] - 2026-02-08 14:24 EST
### Changed - Dark Neo Glass Theme Restyle
- Complete UI restyle to Neo-Noir Glass Monitor design system
- Electron window: frame:false, transparent:true, hasShadow:false, backgroundColor:#00000000
- Added custom window controls (minimize/maximize/close) with IPC via contextBridge
- Added drag handle (z-index:50) with window controls above (z-index:200)
- Body padding 16px creates floating glass panel effect with desktop visible behind
- Complete CSS design token system: 100+ custom properties for backgrounds, borders, shadows, accents
- MUI theme overridden: all components (Card, Paper, Button, Tabs, Chip, TextField, Alert, etc.) use dark glass styling
- Sidebar replaced: custom neo-sidebar with gradient background, teal accent active states, nav section labels
- TopBar replaced: transparent header strip with gradient teal title and themed search bar
- Dashboard: hero stat cards with ambient radial-gradient mesh (teal/purple/cyan orbs)
- All cards use: gradient background, layered shadows (3-5 layers), ::before inner highlight, hover escalation (translateY + deeper shadow)
- Glass card system: gradient-card background, border-subtle borders, shadow-card layered shadows
- Input fields: dark bg-input, border-input borders, teal focus glow
- Scrollbars: 6px width, dark thumb on transparent track
- Loading screen: Neo Glass themed with ambient gradient mesh and teal spinner
- ErrorBoundary: hero-card treatment with gradient mesh
- Toast/notifications: gradient backgrounds per severity type
- All hardcoded colors replaced with theme variables
- Theme toggle removed (always dark Neo Glass)
- Removed MUI AppBar, Drawer in favor of custom glass components
- Linux launch flags: enable-transparent-visuals, disable-gpu-compositing (NOT disable-gpu), no-sandbox
- NEVER experimentalFeatures:true in webPreferences (breaks IPC on Linux)

## [1.0.1] - 2026-02-08
### Changed
- Assigned random high ports: Vite dev server 52547, Electron debug 52995, Electron inspect 60876
- Updated vite.config.ts, package.json, src/main/main.ts with new ports
- Added --no-sandbox to package.json electron scripts
- Injected platform-specific Chromium flags in src/main/main.ts (transparency, GPU compositing, sandbox fix)
- Regenerated all platform launch scripts with port management and cleanup

## [1.0.0] - 2025-09-01
### Added
- Complete Electron desktop application
- Multi-source AI content aggregation
- Claude API integration for content analysis
- SQLite local database
- React frontend with modern UI
- Cross-platform builds (macOS, Windows, Linux)
- Background scheduler for automated updates
- Bookmarking and read tracking features

### Changed
- Migrated from Python/Streamlit to Electron/TypeScript
- Reorganized project structure to follow standards
- Improved performance with parallel data collection

## [0.9.0] - 2024-08-01
### Added
- Beta release with core features
- Basic data aggregation from arXiv, News API, YouTube
- Initial Claude integration
- Simple filtering and search

## [0.5.0] - 2024-06-01
### Added
- Alpha version with Python/Streamlit
- Basic arXiv paper collection
- Simple web interface

## [0.1.0] - 2024-05-01
### Added
- Initial project setup
- Basic project structure