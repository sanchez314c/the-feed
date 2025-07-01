####################################################################################
#                                                                                  #
#   ██████╗ ███████╗████████╗    ███████╗██╗    ██╗██╗███████╗████████╗██╗   ██╗    #
#  ██╔════╝ ██╔════╝╚══██╔══╝    ██╔════╝██║    ██║██║██╔════╝╚══██╔══╝╚██╗ ██╔╝    #
#  ██║  ███╗█████╗     ██║       ███████╗██║ █╗ ██║██║█████╗     ██║     ╚████╔╝     #
#  ██║   ██║██╔══╝     ██║       ╚════██║██║███╗██║██║██╔══╝     ██║      ╚██╔╝      #
#  ╚██████╔╝███████╗   ██║       ███████║╚███╔███╔╝██║██╗         ██║       ██║       #
#   ╚═════╝ ╚══════╝   ╚═╝       ╚══════╝ ╚══╝╚══╝ ╚═╝╚═╝         ╚═╝       ╚═╝       #
#                                                                                  #
####################################################################################
#
# Project Name: theFEED (AIFEED Platform)
#
# Author: @sanchez314c
#
# Date Created: 2024-05-01
#
# Last Modified: 2025-03-28
#
# Version: 0.0.3
#
# Description: AI Intelligence Dashboard - Aggregates and ranks AI content from 10+ sources
#
# Language/Framework: Electron + TypeScript + Vite + React 18 + MUI
#
# Usage: npm run dev (development) or npm start (production)
#
# Dependencies: Electron, TypeScript, Vite, React, MUI, SQLite, Zustand (see package.json)
#
# GitHub: https://github.com/sanchez314c/the-feed
#
# Notes: Cross-platform desktop app with Neo-Noir Glass design, Z.AI-powered content ranking
#
####################################################################################

# AIFEED - AI Intelligence Dashboard

Desktop app that aggregates AI news, research, code, and social content from 10+ sources into a single feed. Uses Z.AI for intelligent content ranking.

## Quick Start

```bash
git clone https://github.com/sanchez314c/the-feed.git
cd the-feed
npm install
cp .env.example .env    # add API keys (optional, many sources work without them)
```

Run the app:

```bash
# Linux
./run-source-linux.sh

# macOS
./run-source-mac.sh

# Windows
run-source-windows.bat

# Or manually
npm run dev
```

Click **Refresh** to start pulling content. First load takes 30-60 seconds.

## What It Does

- Pulls content from arXiv, Hacker News, Reddit, YouTube, News API, GitHub, X/Twitter, Product Hunt, tech RSS feeds, and company AI blogs
- Stores everything in a local SQLite database
- Optionally ranks content using Z.AI for importance scoring
- Filters by content type (papers, news, videos, blogs, code, social)
- Bookmark and track read status
- Search across all collected content
- Neo-Noir Glass theme with frameless transparent window

## Data Sources

**No API key required:**
- arXiv (7 AI categories, ~350 papers per refresh)
- Hacker News (AI-filtered top stories)
- Reddit (8 AI subreddits)
- Product Hunt AI launches
- Tech RSS (TechCrunch, VentureBeat, MIT Tech Review, The Verge, Ars Technica, Wired)
- Company blogs (OpenAI, Anthropic, Google AI, Meta AI, DeepMind, Hugging Face, NVIDIA)

**API key required:**
- News API articles (`NEWS_API_KEY`)
- YouTube videos (`YOUTUBE_API_KEY`)
- X/Twitter posts (`TWITTER_BEARER_TOKEN`)
- GitHub repos (works without `GH_TOKEN` but with lower rate limits)

**AI ranking:**
- Z.AI (`ZAI_API_KEY`) ranks top items by importance. Without it, items use default scores.

## Environment Variables

```env
ZAI_API_KEY=your_zai_key           # AI ranking (optional)
NEWS_API_KEY=your_news_key         # News API (optional)
YOUTUBE_API_KEY=your_youtube_key   # YouTube (optional)
TWITTER_BEARER_TOKEN=your_token    # X/Twitter (optional)
GH_TOKEN=your_github_token         # GitHub rate limits (optional)
```

## Project Structure

```
the-feed/
├── src/
│   ├── main/
│   │   ├── main.ts                # Electron main process, BrowserWindow
│   │   ├── preload.ts             # contextBridge IPC bridge
│   │   └── realDataHandlers.ts    # All data collection, DB, IPC (active backend)
│   ├── renderer/
│   │   ├── App.tsx                # Routes
│   │   ├── main.tsx               # React entry point
│   │   └── theme.ts              # Neo-Noir Glass MUI theme
│   ├── components/                # React components (Dashboard, Search, Layout, etc.)
│   ├── store/app.ts               # Zustand state management
│   ├── services/                  # Service layer (exists but inactive, see ARCHITECTURE.md)
│   ├── hooks/                     # Custom React hooks
│   ├── types/                     # TypeScript type definitions
│   └── styles/                    # Global CSS
├── scripts/                       # Build and dev launcher scripts
├── resources/                     # App icons
├── legacy/                        # v0.0.1 (Python) and v0.0.2 (early Electron)
├── docs/                          # Full documentation
└── archive/                       # Backups
```

## Development

```bash
npm run dev              # Combined Vite + Electron
npm test                 # Run Jest tests
npm run lint             # ESLint with auto-fix
npm run type-check       # TypeScript check without build
npm run build            # Build renderer + main
npm run dist:current     # Package for current platform
```

## Documentation

Full docs in `docs/`. See [docs/DOCUMENTATION_INDEX.md](docs/DOCUMENTATION_INDEX.md) for the complete index.

Key docs:
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) - System design and data flow
- [DEVELOPMENT.md](docs/DEVELOPMENT.md) - Dev environment setup
- [CONFIGURATION.md](docs/CONFIGURATION.md) - All env vars and settings
- [DATA_MODEL.md](docs/DATA_MODEL.md) - SQLite schema and data types
- [API.md](docs/API.md) - IPC API reference

## Tech Stack

Electron 41 | React 18 | TypeScript 5.3 | Vite 8 | MUI 5 | SQLite 3 | Zustand 4

## Version

0.0.3 (active development). See [CHANGELOG.md](CHANGELOG.md) for history.

## License

MIT - See [LICENSE](LICENSE) for details.
