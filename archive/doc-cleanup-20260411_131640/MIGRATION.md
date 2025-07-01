# Migration History

## Version Timeline

| Version | Date | Stack | Status |
|---------|------|-------|--------|
| v0.0.1 | 2024-05 | Python + Flask | Archived in `legacy/the-feed_v0.0.1/` |
| v0.0.2 | 2025-01 | Electron + React (early) | Archived in `legacy/the-feed_v0.0.2/` |
| v0.0.3 | 2025-03 | Electron + React + Z.AI (current) | Active development |

## v0.0.1: Python Flask (2024-05)

The original prototype was a Python web app:

- **Backend**: Flask (`app.py`) with Jinja2 templates
- **Data collection**: `data_collector.py` for arXiv, News API, YouTube
- **AI processing**: `claude_processor.py` using the Anthropic Python SDK directly
- **Scheduling**: `scheduler.py` with APScheduler
- **Storage**: Local JSON/SQLite via `data_manager.py`
- **Config**: `config.yaml`
- **Tests**: `tests/` directory with Python tests
- **Launch**: `start.sh` or `python run.py`

Key files: `app.py`, `data_collector.py`, `claude_processor.py`, `data_manager.py`, `config.yaml`, `requirements.txt`

### Why it was replaced

The Flask version worked as a proof of concept but had limitations:
- Required a running Python server to view the dashboard
- No offline capability
- Browser-based UI felt disconnected from a desktop workflow
- Package management via pip/requirements.txt was fragile across systems

## v0.0.2: Early Electron (2025-01)

Rewrote to a desktop app:

- **Framework**: Electron + React + TypeScript + Vite
- **Structure**: Separate `the.Feed_Electron/` subdirectory with its own `package.json`
- **Data collection**: Ported from Python to TypeScript in `src/services/dataCollector.ts`
- **AI processing**: `src/services/claudeProcessor.ts` (still using Anthropic SDK)
- **Database**: `src/services/database.ts` with SQLite via `sqlite3` npm package
- **Build**: Early `compile-build-dist.sh` script, `run-macos.sh`, `run-macos-source.sh`

Key changes from v0.0.1:
- Full desktop app instead of web server
- React SPA with MUI components
- IPC bridge via `contextBridge`
- Local SQLite with structured schema
- Cross-platform build pipeline via electron-builder

### What carried over

The core data collection logic (arXiv, News API, YouTube, RSS scraping) was ported from Python to TypeScript. The Claude processing concept stayed the same but the implementation changed from the Python SDK to direct HTTP calls.

### What was dropped

- Flask server and Jinja2 templates
- APScheduler (replaced with node-cron)
- YAML config (replaced with .env + electron-store)

## v0.0.3: Current Version (2025-03)

Major changes from v0.0.2:

### Architecture Shift

The `src/services/` layer (`dataCollector.ts`, `claudeProcessor.ts`, `database.ts`, `dataManager.ts`, `dataService.ts`, `scheduler.ts`) was effectively bypassed. All active data handling was consolidated into a single file: `src/main/realDataHandlers.ts`.

This file owns:
- Database initialization and schema
- All 10 data source collectors
- Deduplication logic
- Database CRUD operations
- IPC handler registration
- Z.AI integration for content ranking

The `src/services/` files still exist in the tree but are not imported by the active code path. `main.ts` imports `setupRealDataHandlers` from `realDataHandlers.ts` directly.

### API Change: Anthropic to Z.AI

The Anthropic SDK (`@anthropic-ai/sdk`) is still listed in `package.json` dependencies but is not used by the active code. AI integration now goes through Z.AI:

| Before (v0.0.2) | After (v0.0.3) |
|-----------------|-----------------|
| `ANTHROPIC_API_KEY` | `ZAI_API_KEY` |
| Anthropic SDK | Direct HTTP via axios |
| Claude model | `ZAI_MODEL` (default: `zai-coding-plan/glm-4.6`) |
| Anthropic API endpoint | `ZAI_BASE_URL` (default: `https://api.z.ai/api/coding/paas/v4`) |

### Expanded Data Sources

v0.0.2 had 4 sources. v0.0.3 has 10:

| Source | v0.0.2 | v0.0.3 |
|--------|--------|--------|
| arXiv | Yes | Yes (expanded to 7 categories) |
| News API | Yes | Yes (quality source filtering) |
| YouTube | Yes | Yes (search-based, not channel-based) |
| RSS Blogs | Yes | Yes (expanded to 7 blogs) |
| Hacker News | No | Yes |
| Reddit | No | Yes (8 AI subreddits) |
| Product Hunt | No | Yes |
| X/Twitter | No | Yes |
| GitHub | No | Yes (15 search queries) |
| Tech RSS | No | Yes (6 tech site feeds) |

### UI Changes

- Neo-Noir Glass Monitor theme replaced the earlier blue/light design
- Custom `frame: false` + `transparent: true` window with custom title bar controls
- Linux GNOME decoration workaround via xprop
- Three stub pages added: Collections, Analytics, Settings

### Security Hardening

- `electron-store` key allowlist in main process
- URL protocol validation before `shell.openExternal()`
- `will-navigate` event prevention for non-app origins
- `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`

## Migration Notes

### Migrating from v0.0.1

No automated migration. The Python version used a completely different storage format. Start fresh.

### Migrating from v0.0.2

No database migration is needed. The SQLite schema in v0.0.3 is a superset of v0.0.2. Old databases will work but won't have the newer columns (they'll use defaults).

To migrate environment variables:
1. Replace `ANTHROPIC_API_KEY` with `ZAI_API_KEY`
2. Add `ZAI_BASE_URL` and `ZAI_MODEL` if using a custom Z.AI endpoint
3. Add `TWITTER_BEARER_TOKEN`, `GH_TOKEN` for the new sources

### Data Continuity

Each version starts with a clean database. The `legacy/` directory preserves the old codebases for reference. No data is migrated between versions automatically.
