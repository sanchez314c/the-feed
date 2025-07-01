# TODO

## High Priority

### Settings Screen
`src/components/Settings/Settings.tsx` is a stub that shows "coming soon". Needs a real implementation:
- API key configuration (ZAI_API_KEY, NEWS_API_KEY, YOUTUBE_API_KEY)
- Refresh interval control (currently hardcoded to 2 hours in scheduler.ts)
- Source enable/disable toggles
- Per-source category/keyword configuration
- Database stats display

### Analytics Screen
`src/components/Analytics/Analytics.tsx` exists as a component. Implement:
- Items collected per day chart
- Source distribution pie/bar chart
- Top categories over time
- Reading stats (read vs unread ratio)
- Most bookmarked sources

### Collections Management
`src/components/Collections/Collections.tsx` is a placeholder. Implement:
- Create/rename/delete collections
- Add/remove items from collections
- View collection contents
- Export collection to JSON/Markdown

## Medium Priority

### Additional Data Sources

**Hacker News** (no API key required):
- Use Algolia HN API: `https://hn.algolia.com/api/v1/search`
- Filter by AI-related tags and keywords
- Map to existing `DatabaseContentItem` schema

**GitHub Trending** (requires `GH_TOKEN`):
- `GH_TOKEN` is already in `.env.example` and logged on startup in `main.ts`
- Fetch trending ML/AI repos
- `content_type: 'code'` maps to the GitHub tab in `Dashboard.tsx`

**Reddit** (AI subreddits):
- r/MachineLearning, r/artificial, r/deeplearning
- Use Reddit's public JSON API or official API
- `content_type: 'social'` maps to the Community tab

### Bookmark Export
Add IPC handler `data:exportBookmarks` returning JSON/CSV/Markdown.
Add export button in the Saved tab of Dashboard.

### Settings Persistence
`.env` is only for development. Production builds need API keys configurable through the UI and stored via `electron-store`.

## Low Priority

### Content Deduplication
Multiple sources often report the same paper/announcement. Add similarity check in `dataManager.ts` before inserting: URL-based first, then title fuzzy match.

### Desktop Notifications
Use `Notification` API in the renderer for items scoring 9-10. Add a toggle in Settings. Currently no notification system exists.

### Offline Mode Banner
Show a banner in the UI when network calls fail, indicating the app is serving cached content.

### Custom RSS Feed Support
Add a UI in Settings to add/remove custom RSS feeds beyond the hardcoded company blogs.

### Light Theme
`src/renderer/theme.ts` exports `lightTheme` and `darkTheme` but both point to `neoGlassTheme` (always dark). Implement a real light mode.

## Tech Debt

### `@anthropic-ai/sdk` Import
`package.json` lists `@anthropic-ai/sdk` as a dependency. `claudeProcessor.ts` uses Z.AI's API directly via axios. The SDK is not called anywhere. Either remove it or migrate to use it properly. The filename `claudeProcessor.ts` is also misleading.

### `dataHandlers.ts` Mock Handlers
`src/main/dataHandlers.ts` contains mock handlers that return empty data. The real handlers are in `realDataHandlers.ts`. The mock file is imported nowhere (commented out in `main.ts`) and should be removed or archived.

### `dataService.ts`
`src/services/dataService.ts` appears to be an older facade layer. Verify it's used vs the direct service calls in `realDataHandlers.ts`.

### `useAuth.ts` Hook
`src/hooks/useAuth.ts` exists and is used in `App.tsx`. The app has no actual auth. The hook returns a hardcoded user. This is fine for local-only use but should be documented or cleaned up.

### `useWebSocket.ts` Hook
`src/hooks/useWebSocket.ts` is imported and called in `App.tsx` but the WebSocket connection likely fails silently since there's no WebSocket server. Verify and either implement or remove.

### `encrypt key` in `electron-store`
`src/main/main.ts` initializes electron-store with `encryptionKey: 'aifeed-secure-key-change-in-production'`. This should be generated per-installation or removed.

### Test Coverage
`tests/` directory has only a `.gitkeep`. Unit tests are needed for:
- `dataCollector.ts`: mock axios calls, verify arXiv XML parsing
- `database.ts`: test CRUD operations with in-memory SQLite
- `claudeProcessor.ts`: test response parsing and validation
- `dataManager.ts`: test orchestration logic
