# Configuration

## Environment Variables

All environment variables are loaded in `src/main/main.ts` via `dotenv.config()` at startup. They are available on `process.env` in main process files only. The renderer never has direct access to environment variables.

### Required

| Variable | Description | Where to get it |
|----------|-------------|-----------------|
| `ZAI_API_KEY` | Z.AI API key for AI-powered content ranking | https://z.ai |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `ZAI_BASE_URL` | `https://api.z.ai/api/coding/paas/v4` | Z.AI API endpoint |
| `ZAI_MODEL` | `zai-coding-plan/glm-4.6` | Z.AI model for ranking |
| `NEWS_API_KEY` | none | News API key for article collection |
| `YOUTUBE_API_KEY` | none | YouTube Data API v3 key |
| `TWITTER_BEARER_TOKEN` | none | Twitter/X API v2 bearer token |
| `GH_TOKEN` | none | GitHub personal access token (raises rate limits) |
| `HF_TOKEN` | none | Hugging Face token (reserved, not currently used) |
| `NODE_ENV` | `production` | Set to `development` for dev mode |
| `STORE_ENCRYPTION_KEY` | `aifeed-secure-key-change-in-production` | Encryption key for electron-store |

### What Works Without Keys

These sources need zero API keys:
- arXiv papers (all AI categories)
- Hacker News (Firebase public API)
- Reddit (public JSON endpoints)
- Product Hunt (RSS feed)
- Tech news RSS feeds (TechCrunch AI, VentureBeat AI, MIT Tech Review, The Verge, Ars Technica, Wired)
- Company blog RSS feeds (OpenAI, Anthropic, Google AI, Meta AI, DeepMind, Hugging Face, NVIDIA)

These sources require API keys:
- News API articles (`NEWS_API_KEY`)
- YouTube videos (`YOUTUBE_API_KEY`)
- X/Twitter posts (`TWITTER_BEARER_TOKEN`)
- GitHub repos work without `GH_TOKEN` but hit rate limits quickly

### .env.example

The `.env.example` file has been updated to list all active variables. See it for inline documentation.

## electron-store Settings

`electron-store` persists user preferences in an encrypted JSON file. Instance name: `aifeed-config`.

Platform paths:
- macOS: `~/Library/Application Support/AIFEED/aifeed-config.json`
- Windows: `%APPDATA%\AIFEED\aifeed-config.json`
- Linux: `~/.config/AIFEED/aifeed-config.json`

### Allowed Store Keys

The main process enforces an allowlist. Only these keys can be read/written from the renderer:

| Key | Type | Description |
|-----|------|-------------|
| `windowBounds` | `{ width, height, x?, y? }` | Window position and size |
| `theme` | `'light' \| 'dark'` | Theme preference |
| `sidebarOpen` | `boolean` | Sidebar collapsed state |
| `user` | `User` object | Local user profile and preferences |
| `preferences` | `UserPreferences` | Dashboard layout, source toggles |
| `lastRefresh` | `string` | Timestamp of last data refresh |

Any `store:get` or `store:set` call with a key not in this list is silently blocked and logged.

## Zustand Store

`src/store/app.ts` uses Zustand with `devtools` and `persist` middleware. Only `theme` and `sidebarOpen` are persisted to localStorage (key: `aifeed-app-store`).

Default user preferences (created on first launch):

```typescript
{
  theme: 'light',           // Note: Neo Glass theme is always dark regardless
  language: 'en',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  notifications: {
    email: true,
    desktop: true,
    mobile: true,
    frequency: 'realtime',
    keywords: [],
  },
  dashboard: {
    layout: 'grid',
    density: 'comfortable',
    itemsPerPage: 20,
    autoRefresh: true,
    refreshInterval: 300,   // seconds
  },
  sources: {
    arxiv: true,
    news: true,
    youtube: true,
    blogs: true,
    github: true,
    twitter: true,
  },
  categories: [
    'Research', 'Applications', 'Business', 'Ethics',
    'Tools', 'Tutorials', 'Hardware', 'Theory', 'Community'
  ],
}
```

## Build Configuration

### TypeScript

Two separate configs:

**`tsconfig.json`** (renderer):
- Target: `esnext`
- Module: `esnext`
- JSX: `react-jsx`
- Path alias: `@/*` maps to `src/*`

**`tsconfig.main.json`** (main process):
- Target: `es2020`
- Module: `commonjs`
- No JSX

### Vite

`vite.config.ts`:
- Root: `src/renderer`
- Output: `build/renderer`
- Dev server port: `53733` (strict)
- Path aliases match `tsconfig.json`

### electron-builder

Build config lives in `package.json` under the `build` key:
- App ID: `com.aifeed.app`
- Product name: `AIFEED`
- Output directory: `dist/`
- Targets: DMG + ZIP (macOS), NSIS + MSI + ZIP (Windows), AppImage (Linux)

## ESLint

`.eslintrc.json` extends:
- `eslint:recommended`
- `plugin:react/recommended`
- `plugin:react-hooks/recommended`
- `plugin:@typescript-eslint/recommended`
- `plugin:prettier/recommended`

Key rules:
- `no-console`: warn (allows `warn` and `error`)
- `@typescript-eslint/no-explicit-any`: warn
- `@typescript-eslint/no-unused-vars`: warn (ignores `_` prefix)
- `react/react-in-jsx-scope`: off (React 18 auto-import)

Ignored paths: `build/`, `dist/`, `node_modules/`, `*.config.js`, `*.config.ts`

## Prettier

`.prettierrc.json`:

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "bracketSpacing": true,
  "jsxSingleQuote": false,
  "jsxBracketSameLine": false
}
```

## Ports

| Port | Service | Config Location |
|------|---------|-----------------|
| `53733` | Vite dev server | `vite.config.ts` |
| `54960` | Electron debug | `run-source-linux.sh` |
| `63366` | Electron inspect | `run-source-linux.sh` |

All are random high ports chosen to avoid conflicts with common services.
