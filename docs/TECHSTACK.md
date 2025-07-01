# Tech Stack

## Core Framework

| Technology | Version | Role |
|------------|---------|------|
| Electron | 28.x | Desktop app shell, main process, window management |
| Node.js | 18+ | Runtime for main process and services |
| TypeScript | 5.3.x | Language for all source files |

## Frontend

| Technology | Version | Role |
|------------|---------|------|
| React | 18.2.x | UI framework |
| React Router DOM | 6.20.x | Client-side routing (`/dashboard`, `/search`, `/collections`, etc.) |
| MUI (Material-UI) | 5.14.x | Component library, fully overridden with Neo-Noir Glass theme |
| @mui/icons-material | 5.14.x | Icon set |
| @emotion/react + styled | 11.11.x | CSS-in-JS for MUI |
| Zustand | 4.4.x | Global state management (`src/store/app.ts`) |
| React Query | 3.39.x | Async data fetching (imported, not heavily used yet) |
| Vite | 5.0.x | Dev server (port 53733) and renderer bundler |
| date-fns | 3.6.x | Date formatting in the UI |

## Main Process / Services

| Technology | Version | Role |
|------------|---------|------|
| sqlite3 | 5.1.x | Local database, WAL mode, 6 indexes |
| axios | 1.6.x | HTTP client with retry interceptor |
| xml2js | 0.6.x | arXiv Atom XML and RSS feed parsing |
| cheerio | 1.1.x | HTML parsing for full article text extraction |
| node-cron | 4.2.x | Background scheduler (every 2 hours by default) |
| electron-store | 8.1.x | Persistent encrypted config storage |
| electron-log | 5.0.x | File and console logging |
| electron-updater | 6.1.x | Auto-update system |
| dotenv | 17.2.x | Loads `.env` into `process.env` at startup |
| lodash | 4.17.x | Utility functions |

## AI Integration

| Service | Used For |
|---------|----------|
| Z.AI API (`ZAI_API_KEY`) | Content importance ranking, categorization, keyword extraction, summarization |
| Anthropic SDK (`@anthropic-ai/sdk` 0.59.x) | Imported as dependency, not actively called; Z.AI is the active provider |

The `ClaudeProcessor` class uses Z.AI's OpenAI-compatible API endpoint (`/chat/completions`) despite the class name. Model defaults to `zai-coding-plan/glm-4.6`.

## Data Sources

| Source | API | Key Required |
|--------|-----|-------------|
| arXiv | arxiv.org Atom API | No |
| OpenAI Blog | RSS `openai.com/blog/rss.xml` | No |
| Anthropic Blog | RSS `anthropic.com/news/rss.xml` | No |
| Google AI Blog | Atom `ai.googleblog.com` | No |
| Meta AI Blog | RSS `ai.meta.com/blog/rss/` | No |
| DeepMind Blog | RSS `deepmind.google/discover/blog/rss.xml` | No |
| News API | `newsapi.org/v2/everything` | Yes (`NEWS_API_KEY`) |
| YouTube Data API v3 | `googleapis.com/youtube/v3` | Yes (`YOUTUBE_API_KEY`) |
| X/Twitter | (planned) | Yes (`TWITTER_BEARER_TOKEN`) |
| GitHub | (planned) | Yes (`GH_TOKEN`) |
| Hugging Face | (planned) | Yes (`HF_TOKEN`) |

## Build and Tooling

| Tool | Version | Role |
|------|---------|------|
| electron-builder | 26.0.x | Cross-platform packaging (.dmg, .exe, .msi, .AppImage) |
| concurrently | 8.2.x | Run Vite + Electron simultaneously during dev |
| wait-on | 8.0.x | Wait for Vite server before starting Electron |
| cross-env | 7.0.x | Cross-platform environment variable setting |
| husky | 8.0.x | Git pre-commit hooks |
| lint-staged | 15.1.x | Run ESLint + Prettier on staged files |
| ESLint | 8.54.x | TypeScript/React linting |
| Prettier | 3.1.x | Code formatting |
| Jest | 29.7.x | Test runner |
| ts-jest | 29.1.x | TypeScript support in Jest |
| @testing-library/react | 13.4.x | React component testing |

## TypeScript Compilation

Two separate configs:

- `tsconfig.json`: renderer, target ES Next, module ES Next, JSX `react-jsx`
- `tsconfig.main.json`: main process, target ES2020, module CommonJS, no JSX

## Platform Support

| Platform | Architectures | Formats |
|----------|---------------|---------|
| macOS | x64, arm64 | DMG, ZIP |
| Windows | x64, ia32 | NSIS installer, MSI, ZIP |
| Linux | x64 | AppImage |

## Design System

The Neo-Noir Glass Monitor design system is implemented in `src/renderer/theme.ts` and `src/styles/global.css`:

- Background: near-black `#0a0b0e` void with `#141518`-`#18191c` gradient cards
- Primary accent: teal `#14b8a6`
- Secondary accents: cyan `#06b6d4`, purple `#8b5cf6`
- Typography: Inter, -apple-system fallback
- Cards: layered 3-shadow system, `::before` inner highlight, hover `translateY(-2px)`
- Body padding `16px` creates floating glass panel effect with desktop visible
- `frame: false, transparent: true` at the Electron window level
