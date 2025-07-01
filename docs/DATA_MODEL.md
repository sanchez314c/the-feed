# Data Model

## Database

AIFEED uses SQLite via the `sqlite3` npm package. The database file (`aifeed.db`) is stored in Electron's `userData` directory:

- macOS: `~/Library/Application Support/AIFEED/aifeed.db`
- Windows: `%APPDATA%\AIFEED\aifeed.db`
- Linux: `~/.config/AIFEED/aifeed.db`

The database is initialized in `src/main/realDataHandlers.ts` at module load time. There is no migration system; the schema is created with `CREATE TABLE IF NOT EXISTS`.

## Schema

### items table

This is the only active table. Defined in `realDataHandlers.ts`:

```sql
CREATE TABLE IF NOT EXISTS items (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  url             TEXT NOT NULL,
  source          TEXT NOT NULL,
  content_type    TEXT NOT NULL,
  description     TEXT,
  summary         TEXT,
  authors         TEXT,
  published       TEXT NOT NULL,
  thumbnail       TEXT,
  categories      TEXT,           -- JSON array string
  keywords        TEXT,           -- JSON array string
  importance_score INTEGER DEFAULT 5,
  channel         TEXT,
  bookmarked      INTEGER DEFAULT 0,
  is_read         INTEGER DEFAULT 0,
  processed_at    TEXT,
  created_at      TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Indexes

```sql
CREATE INDEX IF NOT EXISTS idx_published ON items(published DESC);
CREATE INDEX IF NOT EXISTS idx_source ON items(source);
CREATE INDEX IF NOT EXISTS idx_content_type ON items(content_type);
CREATE INDEX IF NOT EXISTS idx_url ON items(url);
```

## Column Details

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| `id` | TEXT | No | Unique ID with source prefix (e.g., `arxiv-2401.12345`, `hn-39847261`) |
| `title` | TEXT | No | Content title |
| `url` | TEXT | No | Original content URL |
| `source` | TEXT | No | Source name (see Source Values below) |
| `content_type` | TEXT | No | One of: `paper`, `news`, `video`, `blog`, `code`, `social` |
| `description` | TEXT | Yes | Content excerpt or body text (max ~500 chars) |
| `summary` | TEXT | Yes | AI-generated or source-provided summary |
| `authors` | TEXT | Yes | Comma-separated author names |
| `published` | TEXT | No | ISO 8601 timestamp of original publication |
| `thumbnail` | TEXT | Yes | URL to thumbnail image |
| `categories` | TEXT | Yes | JSON array string, e.g., `["AI", "Research"]` |
| `keywords` | TEXT | Yes | JSON array string, e.g., `["arxiv", "paper"]` |
| `importance_score` | INTEGER | No | 1-10 scale. Default 5. AI ranking overrides to 1-10 |
| `channel` | TEXT | Yes | YouTube channel name (videos only) |
| `bookmarked` | INTEGER | No | 0 or 1. User bookmark flag |
| `is_read` | INTEGER | No | 0 or 1. User read flag |
| `processed_at` | TEXT | Yes | ISO timestamp of when item was saved |
| `created_at` | TEXT | No | Auto-set to insertion time |

## ID Generation

Each source uses a different ID scheme:

| Source | ID Format | Example |
|--------|-----------|---------|
| arXiv | `arxiv-{arxiv_id}` | `arxiv-2401.12345v1` |
| Hacker News | `hn-{story_id}` | `hn-39847261` |
| Reddit | `reddit-{post_id}` | `reddit-1b2c3d4` |
| YouTube | `youtube-{timestamp}-{index}-{random}` | `youtube-1711648000000-3-a1b2c3d4e` |
| News API | `news-{timestamp}-{index}-{random}` | `news-1711648000000-105-f6g7h8i9j` |
| Tech RSS | `tech-{feed-name}-{index}-{hash}` | `tech-techcrunch-ai-2-dGVjaGNy` |
| Product Hunt | `ph-{base64_url_prefix}` | `ph-aHR0cHM6Ly93d3cu` |
| X/Twitter | `xcom-{tweet_id}` | `xcom-1773456789012345678` |
| GitHub | `github-{owner}-{repo}` | `github-openai-whisper` |
| Blog RSS | `blog-{timestamp}-{index}-{random}` | `blog-1711648000000-23-k1l2m3n4o` |

## Source Values

The `source` column contains these values:

| Value | Content Type | API Key Required |
|-------|-------------|-----------------|
| `arXiv` | paper | No |
| `Hacker News` | news | No |
| `r/{subreddit}` | news | No |
| `YouTube` | video | Yes (`YOUTUBE_API_KEY`) |
| Various news org names | news | Yes (`NEWS_API_KEY`) |
| `TechCrunch AI`, `VentureBeat AI`, etc. | news | No (RSS) |
| `Product Hunt` | news | No (RSS) |
| `X.com` | social | Yes (`TWITTER_BEARER_TOKEN`) |
| `GitHub` | code | Optional (`GH_TOKEN`) |
| `OpenAI Blog`, `Anthropic Blog`, etc. | blog | No (RSS) |

## Content Types

| Type | Description | Sources |
|------|-------------|---------|
| `paper` | Research papers | arXiv |
| `news` | News articles and discussions | News API, HN, Reddit, Product Hunt, Tech RSS |
| `video` | Video content | YouTube |
| `blog` | Company/lab blog posts | OpenAI, Anthropic, Google AI, Meta AI, DeepMind, HuggingFace, NVIDIA |
| `code` | Source code repositories | GitHub |
| `social` | Social media posts | X/Twitter |

## JSON Fields

`categories` and `keywords` are stored as JSON array strings. They are parsed to JavaScript arrays when read from the database:

```typescript
// On read:
categories: row.categories ? JSON.parse(row.categories) : []
keywords: row.keywords ? JSON.parse(row.keywords) : []

// On write:
typeof item.categories === 'string' ? item.categories : JSON.stringify(item.categories || [])
```

## Boolean Fields

SQLite has no boolean type. `bookmarked` and `is_read` use INTEGER (0/1) and are converted to booleans on read:

```typescript
bookmarked: row.bookmarked === 1
is_read: row.is_read === 1
```

## AI Ranking

When `ZAI_API_KEY` is set, the `rankWithAI()` function in `realDataHandlers.ts` sends up to 50 recently collected items to Z.AI. The AI returns a top-10 ranking. Ranked items get:

- `importance_score`: 10 for #1, 9 for #2, down to 1 for #10
- `ai_ranked`: true (in-memory flag, not persisted)
- `ai_rank`: 1-10 position (in-memory flag, not persisted)

Items not in the top 10 keep their default importance scores (set per-source, typically 5-8).

## Deduplication

Before saving, items are deduplicated by normalized URL:
- YouTube: matched by video ID extracted from URL
- GitHub: matched by repo URL without query params
- arXiv: matched by arxiv ID
- All others: matched by full URL

Additionally, before inserting, each item's URL is checked against existing database rows. Duplicates are skipped.

## Data Flow

```
External APIs (10 sources, parallel)
       |
  collect*() functions in realDataHandlers.ts
       |
  deduplicateItems() - remove duplicates by URL
       |
  saveToDatabase() - INSERT with duplicate check
       |
  rankWithAI() - optional Z.AI importance scoring
       |
  SQLite items table
       |
  IPC handlers -> renderer via window.electronAPI
```

## TypeScript Types (src/services/)

The `src/services/database.ts` file defines a `DatabaseService` class with a more structured schema (includes `source_metadata` table, WAL mode, six indexes). This service layer is NOT the active backend. The active code in `realDataHandlers.ts` uses its own inline schema as documented above. The types in `src/types/index.ts` define ideal interfaces (`ContentItem`, `DatabaseContentItem`) that partially overlap with the actual database columns.
