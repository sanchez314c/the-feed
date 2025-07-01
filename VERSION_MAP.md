# Version Map

## Active Version

**0.0.3** - Current development version

Located at project root (`/`). Package name: `the-feed`. App ID: `com.aifeed.app`.

## Version History

| Version | Directory | Status | Description |
|---------|-----------|--------|-------------|
| 0.0.3 | project root | Active | Repo pipeline, documentation overhaul, structural compliance |
| 0.0.2 | `legacy/the-feed_v0.0.2/` | Legacy | First Electron port, basic TypeScript conversion |
| 0.0.1 | `legacy/the-feed_v0.0.1/` | Legacy | Original Python/Streamlit version |

## Legacy Versions

### v0.0.1 (`legacy/the-feed_v0.0.1/`)
Python + Streamlit web app. Ran as a local web server. Used `data_collector.py`, `claude_processor.py`, `data_manager.py`, `scheduler.py`. SQLite storage in `data/aifeed.db`. No persistent UI state between sessions.

### v0.0.2 (`legacy/the-feed_v0.0.2/`)
First Electron port. Basic TypeScript conversion with the same service architecture ported to Node.js. Included `src/` directory with React components but before the Neo-Noir Glass design system.

## Archive

Timestamped zip backups in `archive/`:
- `20260207_194555.zip`
- `20260208_131342.zip`
- `20260208_141602.zip`
- `20260213_004614.zip`
- `20260314_161526.tar.gz`
- `20260328_122034-before-pipeline.zip`

Pipeline reports also archived in `archive/`:
- `STANDARDIZATION_REPORT.md`
