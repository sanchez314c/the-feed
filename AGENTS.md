# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**AIFEED v0.0.3** is the latest Electron desktop application for AI content aggregation and analysis. This version includes improved build configurations, additional distribution targets, and refined cross-platform support.

**Stack**: Electron 28 + React 18 + TypeScript 5.3 + Vite 5 + MUI + SQLite

## Development Commands

```bash
# Development (two-terminal method)
npm run dev:renderer              # Start Vite dev server (terminal 1)
npm run dev:main                  # Start Electron (terminal 2, after Vite ready)

# Development (single command)
npm run dev                       # Concurrent renderer + main

# Build
npm run build                     # Build renderer + main
npm run build:renderer            # Vite build only
npm run build:main                # TypeScript compile main process

# Distribution
npm run dist                      # Build for all platforms
npm run dist:mac                  # macOS (DMG, ZIP - x64 + arm64)
npm run dist:win                  # Windows (NSIS, MSI, ZIP - x64 + ia32)
npm run dist:win:msi              # Windows MSI only
npm run dist:linux                # Linux (AppImage - x64)
npm run dist:current              # Current platform only

# Testing & Quality
npm test                          # Run Jest tests
npm run test:watch                # Watch mode
npm run test:coverage             # With coverage report
npm run lint                      # ESLint with auto-fix
npm run type-check                # TypeScript validation
```

## Architecture

### Electron Process Model

```
┌─────────────────────────────────────────────────────────────────┐
│                      Main Process (Node.js)                      │
│  src/main/main.ts           - Window management, app lifecycle  │
│  src/main/preload.ts        - IPC bridge (contextBridge)        │
└───────────────────────┬─────────────────────────────────────────┘
                        │ IPC (contextBridge)
┌───────────────────────▼─────────────────────────────────────────┐
│                    Renderer Process (React)                      │
│  src/renderer/                - React app entry                 │
│  src/components/              - MUI-based UI components         │
│  src/store/                   - Zustand state management        │
│  src/hooks/                   - Custom React hooks              │
│  src/styles/                  - Global styles                   │
└─────────────────────────────────────────────────────────────────┘
```

### Services (`src/services/`)

| Service | Purpose |
|---------|---------|
| `dataCollector.ts` | Multi-source aggregation (arXiv, News, YouTube, RSS) |
| `claudeProcessor.ts` | Anthropic Claude API - analysis, categorization, summarization |
| `database.ts` | SQLite operations |
| `dataManager.ts` | Data persistence and query layer |
| `dataService.ts` | High-level data operations for renderer |
| `scheduler.ts` | node-cron background tasks for auto-refresh |

### Project Structure

```
the-feed_v0.0.3/
├── src/
│   ├── main/           # Electron main process
│   ├── renderer/       # React entry point
│   ├── components/     # UI components
│   ├── services/       # Backend services
│   ├── store/          # Zustand stores
│   ├── hooks/          # Custom hooks
│   ├── types/          # TypeScript definitions
│   ├── styles/         # Global styles
│   └── utils/          # Utilities
├── resources/          # Icons, entitlements
├── config/             # Configuration files
├── scripts/            # Build scripts
├── tests/              # Test files
├── dev/                # Development utilities
├── docs/               # Documentation
└── archive/            # Legacy/old versions
```

### Data Sources

| Source | API | Content |
|--------|-----|---------|
| **arXiv** | arxiv.org API | AI research papers (cs.AI, cs.CL, cs.CV, cs.LG, cs.NE) |
| **News** | News API | Breaking AI news |
| **YouTube** | YouTube Data API | AI channel videos |
| **RSS** | xml2js | Company blogs (OpenAI, Anthropic, Google AI, Meta AI) |

## Environment Variables

Create `.env` file:
```bash
ZAI_API_KEY=your_zai_api_key              # Optional (AI ranking)
NEWS_API_KEY=your_news_api_key            # Optional
YOUTUBE_API_KEY=your_youtube_api_key      # Optional
TWITTER_BEARER_TOKEN=your_twitter_token   # Optional
GH_TOKEN=your_github_token               # Optional
```

## Key Dependencies

### Main Process
- **electron** (28.x): Desktop framework
- **sqlite3**: Local database
- **@anthropic-ai/sdk**: Claude API
- **axios**: HTTP client
- **node-cron**: Background scheduling
- **electron-store**: Persistent config
- **electron-log**: Logging
- **electron-updater**: Auto-updates

### Renderer Process
- **react** (18.x): UI framework
- **@mui/material** (5.x): Component library
- **zustand** (4.x): State management
- **react-query**: Data fetching
- **react-router-dom**: Routing
- **date-fns**: Date utilities

## Build Configuration

### Distribution Targets

| Platform | Formats | Architectures |
|----------|---------|---------------|
| **macOS** | DMG, ZIP | x64, arm64 |
| **Windows** | NSIS, MSI, ZIP | x64, ia32 |
| **Linux** | AppImage | x64 |

### Build Tools
- **electron-builder**: Cross-platform packaging
- **Vite**: Frontend bundling with HMR
- **TypeScript**: Separate configs (tsconfig.json, tsconfig.main.json)
- **Jest**: Testing with jsdom

### Resources
- `resources/icon.icns` - macOS icon
- `resources/icon.ico` - Windows icon
- `resources/entitlements.mac.plist` - macOS entitlements
