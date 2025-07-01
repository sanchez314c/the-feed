# API Reference

AIFEED uses Electron's IPC system for all communication between the renderer and main processes. The renderer accesses everything through `window.electronAPI`, which is defined in `src/main/preload.ts` and exposed via `contextBridge`.

## window.electronAPI

TypeScript interface:

```typescript
interface ElectronAPI {
  store: {
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<boolean>;
    delete: (key: string) => Promise<boolean>;
  };
  app: {
    getVersion: () => Promise<string>;
    getName: () => Promise<string>;
  };
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
  };
  shell: {
    openExternal: (url: string) => Promise<void>;
  };
  log: {
    info: (message: string, meta?: any) => Promise<void>;
    error: (message: string, error?: any) => Promise<void>;
  };
  data: {
    getItems: (filters?: ItemFilters) => Promise<ContentItem[]>;
    getItemById: (id: string) => Promise<ContentItem | null>;
    searchItems: (query: string) => Promise<ContentItem[]>;
    updateBookmark: (id: string, bookmarked: boolean) => Promise<boolean>;
    updateReadStatus: (id: string, isRead: boolean) => Promise<boolean>;
    getStats: () => Promise<DatabaseStats>;
    refreshData: () => Promise<RefreshResult>;
    isRefreshing: () => Promise<boolean>;
    loadMore: (source?: string) => Promise<LoadMoreResult>;
    getTopItems: (limit?: number) => Promise<ContentItem[]>;
  };
  on: (channel: string, callback: (data: any) => void) => void;
  off: (channel: string, callback: (data: any) => void) => void;
}
```

## Data Methods

### getItems(filters?)

Fetch paginated content items from the local SQLite database.

**Filters:**
```typescript
interface ItemFilters {
  type?: 'paper' | 'news' | 'blog' | 'video';
  source?: string;        // e.g. 'arXiv', 'YouTube'
  bookmarked?: boolean;
  isRead?: boolean;
  limit?: number;         // default: no limit
  offset?: number;
  search?: string;        // LIKE search on title/description/summary
}
```

**Returns:** Array of `ContentItem` objects ordered by `published DESC`.

**Example:**
```typescript
const papers = await window.electronAPI.data.getItems({
  type: 'paper',
  limit: 50,
  offset: 0
});
```

### getItemById(id)

Fetch a single item by its ID.

**Returns:** `ContentItem` or `null` if not found.

### searchItems(query)

LIKE search across title and description fields.

**Returns:** Array of `ContentItem` ordered by `published DESC`. Limit: 100.

### updateBookmark(id, bookmarked)

Toggle bookmark status for an item.

**Returns:** `true` if the update affected a row, `false` otherwise.

### updateReadStatus(id, isRead)

Toggle read status for an item.

**Returns:** `true` if the update affected a row, `false` otherwise.

### getStats()

Get aggregate statistics about the database.

**Returns:**
```typescript
interface DatabaseStats {
  totalItems: number;
  byType: Record<string, number>;   // e.g. { paper: 45, news: 30, video: 12, blog: 8 }
  bySource: Record<string, number>; // e.g. { arXiv: 45, YouTube: 12 }
  bookmarkedCount: number;
  readCount: number;
  lastUpdated: string;              // ISO timestamp of most recent processed_at
}
```

### refreshData()

Trigger a full data collection cycle: fetch from all sources, run AI analysis, save to database.

**Returns:**
```typescript
interface RefreshResult {
  success: boolean;
  message: string;
  stats?: {
    papers: number;
    news: number;
    videos: number;
    blogs: number;
  };
}
```

This operation is async and can take 30-120 seconds depending on API response times and number of items to process.

### isRefreshing()

Check if a refresh operation is currently in progress.

**Returns:** `boolean`

### loadMore(source?)

Fetch additional items from external APIs (not just the local DB). Used for infinite scroll when the local cache is exhausted.

**Returns:**
```typescript
interface LoadMoreResult {
  success: boolean;
  count: number;  // number of new items fetched
}
```

### getTopItems(limit?)

Get AI-curated top items. Fetches the 100 most recent items, sends them to Z.AI for ranking, and returns the top N by AI rank. Falls back to `importance_score` ordering if AI ranking fails.

**Parameters:** `limit` defaults to 10.

**Returns:** Array of `ContentItem` ordered by AI rank (or `importance_score DESC` as fallback).

## Event Channels

Subscribe to events from the main process using `window.electronAPI.on()`:

| Channel | Payload | Description |
|---------|---------|-------------|
| `data:updated` | none | Main process finished a refresh cycle |
| `menu:new-collection` | none | User clicked File > New Collection (macOS) |
| `menu:import` | none | User clicked File > Import |
| `menu:export` | none | User clicked File > Export |
| `menu:refresh` | none | User clicked View > Refresh |
| `updater:update-available` | none | New app version available |
| `updater:update-downloaded` | none | Update downloaded, ready to install |

**Example:**
```typescript
useEffect(() => {
  const handler = () => loadData();
  window.electronAPI.on('data:updated', handler);
  return () => window.electronAPI.off('data:updated', handler);
}, []);
```

## ContentItem Schema

As returned by the IPC layer (after JSON parsing and boolean conversion):

```typescript
interface ContentItem {
  id: string;               // e.g. 'arxiv-2401.12345', 'hn-39847261', 'github-openai-whisper'
  title: string;
  url: string;
  source: string;           // e.g. 'arXiv', 'YouTube', 'Hacker News', 'r/MachineLearning'
  content_type: string;     // 'paper' | 'news' | 'video' | 'blog' | 'code' | 'social'
  description?: string;
  summary?: string;
  authors?: string;         // comma-separated
  published: string;        // ISO timestamp
  thumbnail?: string;       // URL
  categories: string[];     // parsed from JSON column
  keywords: string[];       // parsed from JSON column
  importance_score: number; // 1-10, default 5, AI ranking overrides for top 10
  channel?: string;         // YouTube channel name
  bookmarked: boolean;      // converted from INTEGER 0/1
  is_read: boolean;         // converted from INTEGER 0/1
  processed_at: string;
  created_at: string;
}
```

## Store API

The `store` namespace wraps `electron-store` (encrypted JSON file). Keys used by the app:

| Key | Type | Description |
|-----|------|-------------|
| `windowBounds` | `{ width, height, x?, y? }` | Window position and size |
| `theme` | `'light' \| 'dark'` | Theme preference |
| `sidebarOpen` | `boolean` | Sidebar open/closed state |
| `user` | `User` | Local user profile and preferences |
| `aifeed-config` | internal | electron-store instance name |

## External API Details

All data collection is implemented in `src/main/realDataHandlers.ts`.

### arXiv (no key required)

- Endpoint: `http://export.arxiv.org/api/query`
- Categories: `cs.AI`, `cs.CL`, `cs.CV`, `cs.LG`, `cs.NE`, `cs.RO`, `stat.ML`
- 50 papers per category, sorted by submission date
- Returns Atom XML, parsed by `xml2js`

### Hacker News (no key required)

- Endpoint: `https://hacker-news.firebaseio.com/v0/`
- Fetches top 100 stories, filters for AI-related keywords
- Collects up to 25 matching stories

### Reddit (no key required)

- Endpoint: `https://www.reddit.com/r/{subreddit}/hot.json`
- Subreddits: MachineLearning, artificial, LocalLLaMA, ChatGPT, StableDiffusion, singularity, ClaudeAI, OpenAI
- 10 posts per subreddit

### News API (requires `NEWS_API_KEY`)

- Endpoint: `https://newsapi.org/v2/everything`
- 5 AI-focused search queries
- Quality source filter: only articles from ~20 trusted outlets (TechCrunch, Reuters, Wired, etc.)

### YouTube Data API (requires `YOUTUBE_API_KEY`)

- Endpoint: `https://www.googleapis.com/youtube/v3/search`
- 10 AI-related search queries, 5 results each
- Search-based discovery (not channel subscriptions)

### X/Twitter (requires `TWITTER_BEARER_TOKEN`)

- Endpoint: `https://api.twitter.com/2/tweets/search/recent`
- 4 search queries for AI content
- Includes public metrics and author expansion

### GitHub (optional `GH_TOKEN` for higher rate limits)

- Endpoint: `https://api.github.com/search/repositories`
- 15 queries covering LLMs, agents, transformers, etc.
- Deduplicates by repo full name

### Tech News RSS (no key required)

- TechCrunch AI, VentureBeat AI, MIT Tech Review, The Verge AI, Ars Technica, Wired AI
- Standard RSS/Atom feeds parsed by `xml2js`
- AI keyword filtering on titles

### Company Blog RSS (no key required)

- OpenAI: `https://openai.com/blog/rss.xml`
- Anthropic: `https://www.anthropic.com/news/rss.xml`
- Google AI: `https://blog.google/technology/ai/rss/`
- Meta AI: `https://ai.meta.com/blog/rss/`
- DeepMind: `https://deepmind.google/blog/rss.xml`
- Hugging Face: `https://huggingface.co/blog/feed.xml`
- NVIDIA: `https://blogs.nvidia.com/feed/`

### Product Hunt (no key required)

- RSS feed: `https://www.producthunt.com/feed?category=artificial-intelligence`
- Up to 15 items per refresh

### Z.AI (content ranking)

- Endpoint: `ZAI_BASE_URL` (default: `https://api.z.ai/api/coding/paas/v4/chat/completions`)
- Model: `ZAI_MODEL` (default: `zai-coding-plan/glm-4.6`)
- Used for: post-collection importance ranking of top 10 items
- Sends up to 50 item summaries, returns ranked top 10 with reasoning
- 30-second timeout, graceful fallback if unavailable
