/* eslint-disable @typescript-eslint/no-explicit-any */
// ============================================================================
// ARCHITECTURE NOTE — ACTIVE MONOLITH
// ============================================================================
// This is the sole data handler for the application. It registers all IPC
// handlers and manages the SQLite database directly. The former class-based
// service layer (src/services/) was removed as dead code (archived to
// archive/dead-code-20260328/).
//
// This file interfaces with untyped external APIs (YouTube, Reddit, HN,
// Twitter, ProductHunt, RSS feeds, sqlite3 callbacks). Full typing requires
// per-provider response interfaces and is deferred to a future refactor.
// ============================================================================
import { ipcMain, app, BrowserWindow } from 'electron';
import log from 'electron-log';
import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import * as fs from 'fs';
import * as path from 'path';
import * as sqlite3 from 'sqlite3';

// Helper to notify renderer of data updates
function notifyDataUpdate() {
  const windows = BrowserWindow.getAllWindows();
  for (const win of windows) {
    if (!win.isDestroyed()) {
      win.webContents.send('data:updated');
    }
  }
}

// Initialize database - use app data directory for packaged app
const getDbPath = () => {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'aifeed.db');
};

const dbPath = getDbPath();
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath);
log.info(`Database initialized at: ${dbPath}`);

// Initialize database schema
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      source TEXT NOT NULL,
      content_type TEXT NOT NULL,
      description TEXT,
      summary TEXT,
      authors TEXT,
      published TEXT NOT NULL,
      thumbnail TEXT,
      categories TEXT,
      keywords TEXT,
      importance_score INTEGER DEFAULT 5,
      channel TEXT,
      bookmarked INTEGER DEFAULT 0,
      is_read INTEGER DEFAULT 0,
      processed_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Remove UNIQUE constraint on URL - use ID as primary key instead
  db.run(`CREATE INDEX IF NOT EXISTS idx_published ON items(published DESC)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_source ON items(source)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_content_type ON items(content_type)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_url ON items(url)`);
});

// Generate unique ID with timestamp
function generateUniqueId(prefix: string, index: number = 0): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 11)}`;
}

// ============================================================================
// YOUTUBE VIDEO COLLECTION - Using YouTube Data API
// ============================================================================
async function collectYouTubeVideos(): Promise<any[]> {
  const videos: any[] = [];
  const youtubeApiKey = process.env.YOUTUBE_API_KEY;

  // AI-focused search queries for discovering videos
  const searchQueries = [
    'artificial intelligence news',
    'machine learning tutorial',
    'deep learning research',
    'GPT AI explained',
    'neural network breakthrough',
    'AI safety alignment',
    'large language model',
    'computer vision AI',
    'reinforcement learning',
    'AI robotics',
  ];

  if (youtubeApiKey) {
    try {
      log.info('📺 Using YouTube Data API...');

      for (let qi = 0; qi < searchQueries.length; qi++) {
        const query = searchQueries[qi];
        try {
          const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&order=date&maxResults=5&key=${youtubeApiKey}`;

          const response = await axios.get(searchUrl, { timeout: 10000 });

          if (response.data?.items) {
            for (let i = 0; i < response.data.items.length; i++) {
              const item = response.data.items[i];
              const videoId = item.id.videoId;

              videos.push({
                id: generateUniqueId('youtube', qi * 10 + i),
                title: item.snippet.title,
                description: item.snippet.description || '',
                url: `https://www.youtube.com/watch?v=${videoId}`,
                published: new Date(item.snippet.publishedAt).toISOString(),
                source: 'YouTube',
                content_type: 'video',
                channel: item.snippet.channelTitle,
                thumbnail:
                  item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
                categories: JSON.stringify(['AI', 'Technology', 'Video']),
                keywords: JSON.stringify([query, 'youtube', 'video']),
                importance_score: 7,
              });
            }
          }

          // Rate limit
          await new Promise((r) => setTimeout(r, 200));
        } catch (err) {
          log.warn(`YouTube search failed for "${query}":`, (err as Error).message);
        }
      }

      log.info(`📺 Collected ${videos.length} YouTube videos via API`);
    } catch (error) {
      log.error('YouTube API error:', error);
    }
  }

  // No fallback - if API fails, return empty
  if (videos.length === 0) {
    log.warn(
      '📺 YouTube API failed - no videos available. Enable YouTube Data API in Google Cloud Console.'
    );
  }

  return videos;
}

// ============================================================================
// NEWS ARTICLE COLLECTION - Filtered for quality AI sources only
// ============================================================================
async function collectNewsArticles(): Promise<any[]> {
  const articles: any[] = [];
  const newsApiKey = process.env.NEWS_API_KEY;

  // Quality AI news sources - reject everything else
  const qualitySources = [
    'techcrunch',
    'the verge',
    'wired',
    'ars technica',
    'mit technology review',
    'venturebeat',
    'reuters',
    'bloomberg',
    'bbc',
    'the guardian',
    'nytimes',
    'wsj',
    'forbes',
    'cnbc',
    'financial times',
    'engadget',
    'zdnet',
    'the information',
    'protocol',
    'semafor',
    'axios',
  ];

  if (newsApiKey && newsApiKey !== 'your_news_api_key_here') {
    try {
      log.info('📰 Fetching quality AI news...');

      // Focused queries for breaking AI news
      const queries = [
        'OpenAI OR Anthropic OR "Google AI" OR DeepMind',
        'GPT-5 OR Claude OR Gemini OR "AI model"',
        '"artificial intelligence" breakthrough',
        'LLM OR "large language model"',
        '"AI safety" OR "AI regulation"',
      ];

      for (let qi = 0; qi < queries.length; qi++) {
        try {
          const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(queries[qi])}&sortBy=publishedAt&language=en&pageSize=20&apiKey=${newsApiKey}`;
          const response = await axios.get(url, { timeout: 10000 });

          if (response.data?.articles) {
            for (let i = 0; i < response.data.articles.length; i++) {
              const article = response.data.articles[i];
              if (!article.title || article.title === '[Removed]') continue;

              // Filter for quality sources only
              const sourceName = (article.source?.name || '').toLowerCase();
              const isQualitySource = qualitySources.some((qs) => sourceName.includes(qs));

              if (!isQualitySource) continue;

              articles.push({
                id: generateUniqueId('news', qi * 100 + i),
                title: article.title,
                description: article.description || article.content || '',
                url: article.url,
                published: new Date(article.publishedAt).toISOString(),
                source: article.source?.name || 'News',
                content_type: 'news',
                authors: article.author || '',
                thumbnail: article.urlToImage || null,
                categories: JSON.stringify(['News', 'AI']),
                keywords: JSON.stringify(['breaking', 'ai', 'news']),
                importance_score: 8,
              });
            }
          }

          await new Promise((r) => setTimeout(r, 200));
        } catch (err) {
          log.warn(`News API failed for query ${qi}:`, (err as Error).message);
        }
      }

      log.info(`📰 Collected ${articles.length} quality news articles`);
    } catch (error) {
      log.error('News API error:', error);
    }
  }

  return articles;
}

// ============================================================================
// HACKER NEWS AI CONTENT - Real-time tech news scraping
// ============================================================================
async function collectHackerNews(): Promise<any[]> {
  const items: any[] = [];

  try {
    log.info('🔶 Scraping Hacker News for AI content...');

    // Get top stories
    const topStoriesUrl = 'https://hacker-news.firebaseio.com/v0/topstories.json';
    const topStoriesResp = await axios.get(topStoriesUrl, { timeout: 10000 });
    const storyIds = topStoriesResp.data?.slice(0, 100) || [];

    // AI-related keywords to filter
    const aiKeywords = [
      'ai',
      'artificial intelligence',
      'machine learning',
      'ml',
      'deep learning',
      'gpt',
      'llm',
      'chatgpt',
      'claude',
      'openai',
      'anthropic',
      'google ai',
      'neural',
      'transformer',
      'diffusion',
      'stable diffusion',
      'midjourney',
      'langchain',
      'vector',
      'embedding',
      'rag',
      'agent',
      'copilot',
      'hugging face',
      'llama',
      'mistral',
      'gemini',
      'bard',
    ];

    let collected = 0;
    for (const storyId of storyIds) {
      if (collected >= 25) break;

      try {
        const storyUrl = `https://hacker-news.firebaseio.com/v0/item/${storyId}.json`;
        const storyResp = await axios.get(storyUrl, { timeout: 5000 });
        const story = storyResp.data;

        if (!story || !story.title || !story.url) continue;

        const titleLower = story.title.toLowerCase();
        const isAiRelated = aiKeywords.some((kw) => titleLower.includes(kw));

        if (isAiRelated) {
          items.push({
            id: `hn-${story.id}`,
            title: story.title,
            description:
              `Hacker News discussion with ${story.score || 0} points and ${story.descendants || 0} comments. ${story.text || ''}`.substring(
                0,
                500
              ),
            url: story.url,
            published: new Date(story.time * 1000).toISOString(),
            source: 'Hacker News',
            content_type: 'news',
            authors: story.by || 'anonymous',
            thumbnail: null,
            categories: JSON.stringify(['Tech', 'AI', 'Community']),
            keywords: JSON.stringify(['hacker news', 'tech', 'ai', 'discussion']),
            importance_score: Math.min(10, Math.floor((story.score || 0) / 50) + 5),
          });
          collected++;
        }

        await new Promise((r) => setTimeout(r, 50));
      } catch (err) {
        // Individual story fetch failure is expected (rate limits, 404s) — skip silently
        log.debug(`HN story ${storyId} fetch failed: ${(err as Error).message}`);
      }
    }

    log.info(`🔶 Collected ${items.length} AI stories from Hacker News`);
  } catch (error) {
    log.error('Hacker News error:', error);
  }

  return items;
}

// ============================================================================
// REDDIT AI COMMUNITIES - Real AI discussions
// ============================================================================
async function collectRedditPosts(): Promise<any[]> {
  const posts: any[] = [];

  const subreddits = [
    { name: 'MachineLearning', topic: 'ML Research' },
    { name: 'artificial', topic: 'AI News' },
    { name: 'LocalLLaMA', topic: 'Local LLMs' },
    { name: 'ChatGPT', topic: 'ChatGPT' },
    { name: 'StableDiffusion', topic: 'Image AI' },
    { name: 'singularity', topic: 'AGI' },
    { name: 'ClaudeAI', topic: 'Claude' },
    { name: 'OpenAI', topic: 'OpenAI' },
  ];

  for (const sub of subreddits) {
    try {
      const url = `https://www.reddit.com/r/${sub.name}/hot.json?limit=10`;
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'AIFEED-Platform/1.0',
        },
      });

      if (response.data?.data?.children) {
        for (const child of response.data.data.children) {
          const post = child.data;
          if (!post.title || post.stickied) continue;

          posts.push({
            id: `reddit-${post.id}`,
            title: post.title,
            description: (post.selftext || post.title).substring(0, 500),
            url: `https://reddit.com${post.permalink}`,
            published: new Date(post.created_utc * 1000).toISOString(),
            source: `r/${sub.name}`,
            content_type: 'news',
            authors: post.author,
            thumbnail: post.thumbnail && post.thumbnail.startsWith('http') ? post.thumbnail : null,
            categories: JSON.stringify(['Reddit', 'AI', sub.topic]),
            keywords: JSON.stringify([sub.name.toLowerCase(), 'reddit', 'ai', 'community']),
            importance_score: Math.min(10, Math.floor(Math.log10(post.score + 1) * 2) + 3),
          });
        }
      }

      await new Promise((r) => setTimeout(r, 500));
    } catch (err) {
      log.warn(`Reddit r/${sub.name} failed:`, (err as Error).message);
    }
  }

  log.info(`📱 Collected ${posts.length} Reddit posts`);
  return posts;
}

// ============================================================================
// PRODUCT HUNT AI LAUNCHES - New AI products
// ============================================================================
async function collectProductHunt(): Promise<any[]> {
  const items: any[] = [];

  try {
    log.info('🚀 Checking Product Hunt for AI launches...');

    // Product Hunt RSS feed for AI topic
    const rssUrl = 'https://www.producthunt.com/feed?category=artificial-intelligence';

    try {
      const response = await axios.get(rssUrl, {
        timeout: 10000,
        headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      });

      const result = await parseStringPromise(response.data);
      const entries = result.rss?.channel?.[0]?.item || [];

      for (let i = 0; i < Math.min(entries.length, 15); i++) {
        const entry = entries[i];
        const title = entry.title?.[0] || '';
        const description = entry.description?.[0] || '';
        const link = entry.link?.[0] || '';
        const pubDate = entry.pubDate?.[0] || new Date().toISOString();

        if (title && link) {
          items.push({
            id: `ph-${Buffer.from(link).toString('base64').substring(0, 20)}`,
            title: title.replace(/\s+/g, ' ').trim(),
            description: description.replace(/<[^>]*>/g, '').substring(0, 500),
            url: link,
            published: new Date(pubDate).toISOString(),
            source: 'Product Hunt',
            content_type: 'news',
            thumbnail: null,
            categories: JSON.stringify(['Product', 'AI', 'Startup']),
            keywords: JSON.stringify(['product hunt', 'launch', 'ai', 'startup']),
            importance_score: 7,
          });
        }
      }

      log.info(`🚀 Collected ${items.length} Product Hunt AI launches`);
    } catch (err) {
      log.warn('Product Hunt RSS failed:', (err as Error).message);
    }
  } catch (error) {
    log.error('Product Hunt error:', error);
  }

  return items;
}

// ============================================================================
// TECH NEWS SITES - Scraping AI-specific sections
// ============================================================================
async function collectTechNews(): Promise<any[]> {
  const items: any[] = [];

  // RSS feeds from major tech sites' AI sections
  const techFeeds = [
    {
      name: 'TechCrunch AI',
      url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
      category: 'News',
    },
    { name: 'VentureBeat AI', url: 'https://venturebeat.com/category/ai/feed/', category: 'News' },
    {
      name: 'MIT Tech Review AI',
      url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed',
      category: 'Research',
    },
    {
      name: 'The Verge AI',
      url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
      category: 'News',
    },
    {
      name: 'Ars Technica AI',
      url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
      category: 'News',
    },
    { name: 'Wired AI', url: 'https://www.wired.com/feed/tag/ai/latest/rss', category: 'News' },
  ];

  for (const feed of techFeeds) {
    try {
      const response = await axios.get(feed.url, {
        timeout: 10000,
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml',
          'User-Agent': 'AIFEED-Platform/1.0',
        },
      });

      const result = await parseStringPromise(response.data);
      let entries = result.rss?.channel?.[0]?.item || result.feed?.entry || [];

      entries = entries.slice(0, 8);

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];

        const title = entry.title?.[0]?._ || entry.title?.[0] || entry.title || '';
        const description =
          entry.description?.[0] || entry.summary?.[0]?._ || entry.summary?.[0] || '';
        const entryUrl = entry.link?.[0]?.$
          ? entry.link[0].$.href
          : entry.link?.[0] || entry.guid?.[0]?._ || entry.guid?.[0] || '';
        const published = entry.pubDate?.[0] || entry.published?.[0] || new Date().toISOString();

        if (title && entryUrl) {
          // Filter for AI-related content
          const titleLower = title.toLowerCase();
          const isAiRelated = [
            'ai',
            'artificial',
            'machine learning',
            'gpt',
            'llm',
            'neural',
            'robot',
            'automation',
          ].some((kw) => titleLower.includes(kw));

          if (isAiRelated || feed.name.includes('AI')) {
            items.push({
              id: `tech-${feed.name.toLowerCase().replace(/\s+/g, '-')}-${i}-${Buffer.from(entryUrl).toString('base64').substring(0, 10)}`,
              title: title.replace(/\s+/g, ' ').trim(),
              description: description.replace(/<[^>]*>/g, '').substring(0, 500),
              url: entryUrl,
              published: new Date(published).toISOString(),
              source: feed.name,
              content_type: 'news',
              thumbnail: null,
              categories: JSON.stringify([feed.category, 'AI', 'Tech']),
              keywords: JSON.stringify([feed.name.toLowerCase(), 'tech', 'ai', 'news']),
              importance_score: 8,
            });
          }
        }
      }

      log.info(`📡 Collected ${entries.length} items from ${feed.name}`);
      await new Promise((r) => setTimeout(r, 300));
    } catch (err) {
      log.warn(`${feed.name} feed failed:`, (err as Error).message);
    }
  }

  log.info(`📡 Total tech news collected: ${items.length}`);
  return items;
}

// ============================================================================
// X.COM (TWITTER) POSTS COLLECTION - Using Twitter API v2
// ============================================================================
async function collectXPosts(): Promise<any[]> {
  const posts: any[] = [];
  const bearerToken = process.env.TWITTER_BEARER_TOKEN;

  if (bearerToken) {
    log.info('🐦 Fetching REAL tweets via Twitter API...');

    // Search for recent AI tweets
    const searchQueries = [
      'OpenAI GPT -is:retweet lang:en',
      'Claude Anthropic -is:retweet lang:en',
      'LLM breakthrough -is:retweet lang:en',
      'AI model release -is:retweet lang:en',
    ];

    for (const query of searchQueries) {
      try {
        const url = `https://api.twitter.com/2/tweets/search/recent?query=${encodeURIComponent(query)}&max_results=20&tweet.fields=created_at,author_id,public_metrics&expansions=author_id&user.fields=name,username`;

        const response = await axios.get(url, {
          headers: {
            Authorization: `Bearer ${bearerToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        });

        if (response.data?.data) {
          const users = response.data.includes?.users || [];
          const userMap = new Map(users.map((u: any) => [u.id, u]));

          for (const tweet of response.data.data) {
            const author = userMap.get(tweet.author_id) as any;
            const authorName = author?.name || 'Unknown';
            const authorUsername = author?.username || 'unknown';

            posts.push({
              id: `xcom-${tweet.id}`,
              title: `@${authorUsername}: ${tweet.text.substring(0, 80)}...`,
              description: tweet.text,
              url: `https://x.com/${authorUsername}/status/${tweet.id}`,
              published: new Date(tweet.created_at).toISOString(),
              source: 'X.com',
              content_type: 'social',
              authors: authorName,
              thumbnail: null,
              categories: JSON.stringify(['Social', 'AI', 'Twitter']),
              keywords: JSON.stringify(['twitter', 'ai', authorUsername]),
              importance_score: Math.min(
                10,
                5 + Math.floor(Math.log10((tweet.public_metrics?.like_count || 0) + 1))
              ),
            });
          }
        }

        await new Promise((r) => setTimeout(r, 1000)); // Rate limit
      } catch (err: any) {
        log.warn(`Twitter search failed:`, err.response?.status || err.message);
      }
    }

    log.info(`🐦 Collected ${posts.length} real tweets`);
  }

  // No fallback - if API fails, return empty
  if (posts.length === 0) {
    log.warn('🐦 X.com/Twitter API failed - no posts available');
  }

  return posts;
}

// ============================================================================
// BLOG POSTS COLLECTION - RSS Feeds
// ============================================================================
async function collectBlogPosts(): Promise<any[]> {
  const posts: any[] = [];

  const blogs = [
    {
      name: 'OpenAI Blog',
      url: 'https://openai.com/blog/rss.xml',
      fallbackUrl: 'https://openai.com/blog',
    },
    {
      name: 'Anthropic Blog',
      url: 'https://www.anthropic.com/news/rss.xml',
      fallbackUrl: 'https://www.anthropic.com/news',
    },
    {
      name: 'Google AI Blog',
      url: 'https://blog.google/technology/ai/rss/',
      fallbackUrl: 'https://blog.google/technology/ai/',
    },
    {
      name: 'Meta AI Blog',
      url: 'https://ai.meta.com/blog/rss/',
      fallbackUrl: 'https://ai.meta.com/blog/',
    },
    {
      name: 'DeepMind Blog',
      url: 'https://deepmind.google/blog/rss.xml',
      fallbackUrl: 'https://deepmind.google/blog/',
    },
    {
      name: 'Hugging Face Blog',
      url: 'https://huggingface.co/blog/feed.xml',
      fallbackUrl: 'https://huggingface.co/blog',
    },
    {
      name: 'NVIDIA AI Blog',
      url: 'https://blogs.nvidia.com/feed/',
      fallbackUrl: 'https://blogs.nvidia.com/blog/category/deep-learning/',
    },
  ];

  for (let bi = 0; bi < blogs.length; bi++) {
    const blog = blogs[bi];

    try {
      const response = await axios.get(blog.url, {
        timeout: 10000,
        headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      });

      const result = await parseStringPromise(response.data);

      // Handle different RSS formats
      let entries =
        result.rss?.channel?.[0]?.item || result.feed?.entry || result['rdf:RDF']?.item || [];

      entries = entries.slice(0, 5);

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];

        const title = entry.title?.[0]?._ || entry.title?.[0] || entry.title || '';
        const description =
          entry.description?.[0] || entry.summary?.[0]?._ || entry.summary?.[0] || '';
        const entryUrl = entry.link?.[0]?.$
          ? entry.link[0].$.href
          : entry.link?.[0] || entry.guid?.[0]?._ || entry.guid?.[0] || '';
        const published =
          entry.pubDate?.[0] ||
          entry.published?.[0] ||
          entry['dc:date']?.[0] ||
          new Date().toISOString();

        if (title && entryUrl) {
          posts.push({
            id: generateUniqueId('blog', bi * 10 + i),
            title: title.replace(/\s+/g, ' ').trim(),
            description: description.replace(/<[^>]*>/g, '').substring(0, 500),
            url: entryUrl,
            published: new Date(published).toISOString(),
            source: blog.name,
            content_type: 'blog',
            thumbnail: null,
            categories: JSON.stringify(['Blog', 'Research', 'AI']),
            keywords: JSON.stringify([blog.name.toLowerCase(), 'blog', 'ai']),
            importance_score: 8,
          });
        }
      }

      log.info(`📝 Collected ${entries.length} posts from ${blog.name}`);
    } catch (error) {
      log.warn(`Failed to fetch ${blog.name} RSS:`, (error as Error).message);
      // No fallback - if RSS fails, skip this source
    }
  }

  return posts;
}

// ============================================================================
// GITHUB REPOSITORIES COLLECTION - Trending AI repos
// ============================================================================
async function collectGitHubRepos(): Promise<any[]> {
  const repos: any[] = [];
  const seenRepos = new Set<string>();

  try {
    log.info('💻 Fetching trending AI repositories...');

    // Comprehensive AI-related queries
    const queries = [
      'LLM created:>2024-01-01 stars:>100',
      'GPT language:python pushed:>2025-01-01',
      'transformer language:python stars:>500',
      'langchain OR llamaindex stars:>100',
      'stable-diffusion OR diffusion pushed:>2025-01-01',
      'AI agent stars:>200',
      'RAG retrieval stars:>100',
      'fine-tuning LLM stars:>50',
      'ollama OR llama.cpp pushed:>2025-01-01',
      'whisper OR speech-to-text stars:>100',
      'computer-vision deep-learning stars:>500',
      'reinforcement-learning stars:>200',
      'neural-network pytorch stars:>300',
      'huggingface transformers pushed:>2025-01-01',
      'chatbot AI stars:>100',
    ];

    for (let qi = 0; qi < queries.length; qi++) {
      try {
        const searchUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(queries[qi])}&sort=updated&order=desc&per_page=20`;

        const ghToken = process.env.GH_TOKEN;
        const response = await axios.get(searchUrl, {
          headers: {
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'AIFEED-Platform',
            ...(ghToken && { Authorization: `Bearer ${ghToken}` }),
          },
          timeout: 10000,
        });

        if (response.data?.items) {
          for (let i = 0; i < response.data.items.length; i++) {
            const repo = response.data.items[i];

            // Skip duplicates
            if (seenRepos.has(repo.full_name)) continue;
            seenRepos.add(repo.full_name);

            repos.push({
              id: `github-${repo.full_name.replace('/', '-')}`,
              title: `${repo.full_name} ⭐ ${repo.stargazers_count.toLocaleString()}`,
              description: repo.description || 'No description available',
              url: repo.html_url,
              published: new Date(repo.pushed_at || repo.updated_at).toISOString(),
              source: 'GitHub',
              content_type: 'code',
              authors: repo.owner.login,
              thumbnail: repo.owner.avatar_url,
              categories: JSON.stringify(['Code', 'Open Source', repo.language || 'Code']),
              keywords: JSON.stringify(['github', repo.language?.toLowerCase() || 'code', 'ai']),
              importance_score: Math.min(10, Math.floor(Math.log10(repo.stargazers_count + 1) * 2)),
            });
          }
        }

        await new Promise((r) => setTimeout(r, 300));
      } catch (err) {
        log.warn(`GitHub search failed for "${queries[qi]}":`, (err as Error).message);
      }
    }

    log.info(`💻 Collected ${repos.length} GitHub repos`);
  } catch (error) {
    log.error('GitHub API error:', error);
  }

  // No fallback - if API fails, return empty
  if (repos.length === 0) {
    log.warn('💻 GitHub API failed - no repos available');
  }

  return repos;
}

// ============================================================================
// ARXIV PAPERS COLLECTION - Latest AI research
// ============================================================================
async function collectArxivPapers(): Promise<any[]> {
  const papers: any[] = [];
  const categories = ['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV', 'cs.NE', 'cs.RO', 'stat.ML'];
  const seenIds = new Set<string>();

  for (const category of categories) {
    try {
      // Get 50 papers per category for comprehensive coverage
      const url = `http://export.arxiv.org/api/query?search_query=cat:${category}&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending`;
      const response = await axios.get(url, { timeout: 15000 });
      const result = await parseStringPromise(response.data);

      if (result.feed?.entry) {
        for (const entry of result.feed.entry) {
          const arxivId = entry.id[0].split('/abs/')[1];

          // Skip duplicates (papers can be in multiple categories)
          if (seenIds.has(arxivId)) continue;
          seenIds.add(arxivId);

          const authors = entry.author ? entry.author.map((a: any) => a.name[0]).join(', ') : '';

          papers.push({
            id: `arxiv-${arxivId}`,
            title: entry.title[0].replace(/\s+/g, ' ').trim(),
            authors: authors,
            description: entry.summary?.[0]?.replace(/\s+/g, ' ').trim() || '',
            url: entry.id[0],
            published: new Date(entry.published?.[0] || Date.now()).toISOString(),
            source: 'arXiv',
            content_type: 'paper',
            categories: JSON.stringify([category]),
            keywords: JSON.stringify(['research', 'paper', category]),
            importance_score: 7,
            thumbnail: null,
          });
        }
      }

      await new Promise((r) => setTimeout(r, 300));
    } catch (error) {
      log.error(`Error fetching arXiv ${category}:`, error);
    }
  }

  log.info(`📄 Collected ${papers.length} unique arXiv papers`);
  return papers;
}

// ============================================================================
// DATABASE OPERATIONS
// ============================================================================

// Deduplicate items by URL before saving
function deduplicateItems(items: any[]): any[] {
  const seen = new Map<string, any>();

  for (const item of items) {
    // Normalize URL for comparison (remove trailing slashes, query params for some sources)
    let normalizedUrl = item.url;

    // For YouTube, use just the video ID
    if (item.source === 'YouTube' && item.url.includes('youtube.com/watch')) {
      const match = item.url.match(/[?&]v=([^&]+)/);
      if (match) normalizedUrl = `youtube:${match[1]}`;
    }

    // For GitHub, use repo URL without timestamps
    if (item.source === 'GitHub') {
      normalizedUrl = item.url.split('?')[0];
    }

    // For arXiv, already deduplicated by arxiv ID
    if (item.source === 'arXiv') {
      normalizedUrl = item.id;
    }

    if (!seen.has(normalizedUrl)) {
      seen.set(normalizedUrl, item);
    }
  }

  return Array.from(seen.values());
}

function saveToDatabase(items: any[]): Promise<number> {
  return new Promise((resolve) => {
    // First deduplicate the incoming items
    const uniqueItems = deduplicateItems(items);
    log.info(`📊 Deduped ${items.length} items to ${uniqueItems.length} unique items`);

    let count = 0;
    let errors = 0;
    let skipped = 0;

    // Check by URL to prevent duplicates in database
    const checkStmt = db.prepare('SELECT id FROM items WHERE url = ?');
    const insertStmt = db.prepare(`
      INSERT INTO items (
        id, title, url, source, content_type, description, summary,
        authors, published, thumbnail, categories, keywords,
        importance_score, channel, processed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);

    const processItem = (index: number) => {
      if (index >= uniqueItems.length) {
        checkStmt.finalize();
        insertStmt.finalize(() => {
          log.info(`✅ Saved ${count} new items (${skipped} duplicates, ${errors} errors)`);
          if (count > 0) notifyDataUpdate();
          resolve(count);
        });
        return;
      }

      const item = uniqueItems[index];

      // Check if URL already exists in database
      checkStmt.get(item.url, (err: any, row: any) => {
        if (row) {
          skipped++;
          processItem(index + 1);
        } else {
          insertStmt.run(
            item.id,
            item.title,
            item.url,
            item.source,
            item.content_type,
            item.description || '',
            item.summary || item.description?.substring(0, 200) || '',
            item.authors || '',
            item.published,
            item.thumbnail || null,
            typeof item.categories === 'string'
              ? item.categories
              : JSON.stringify(item.categories || []),
            typeof item.keywords === 'string' ? item.keywords : JSON.stringify(item.keywords || []),
            item.importance_score || 5,
            item.channel || null,
            (err: any) => {
              if (err) {
                errors++;
              } else {
                count++;
              }
              processItem(index + 1);
            }
          );
        }
      });
    };

    processItem(0);
  });
}

function getItemsFromDb(filters: any = {}): Promise<any[]> {
  return new Promise((resolve) => {
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    let query = `SELECT * FROM items`;
    const params: any[] = [];
    const conditions: string[] = [];

    if (filters.content_type) {
      conditions.push(`content_type = ?`);
      params.push(filters.content_type);
    }

    if (filters.source) {
      conditions.push(`source = ?`);
      params.push(filters.source);
    }

    if (filters.search) {
      // Escape LIKE metacharacters to prevent search manipulation
      const escaped = String(filters.search).replace(/[%_\\]/g, '\\$&');
      conditions.push(`(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')`);
      params.push(`%${escaped}%`, `%${escaped}%`);
    }

    if (filters.bookmarked !== undefined) {
      conditions.push(`bookmarked = ?`);
      params.push(filters.bookmarked ? 1 : 0);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY published DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    db.all(query, params, (err, rows) => {
      if (err) {
        log.error('Database error:', err);
        resolve([]);
      } else {
        const items = (rows || []).map((row: any) => {
          try {
            return {
              ...row,
              categories: row.categories ? JSON.parse(row.categories) : [],
              keywords: row.keywords ? JSON.parse(row.keywords) : [],
              bookmarked: row.bookmarked === 1,
              is_read: row.is_read === 1,
            };
          } catch (parseError) {
            log.warn(`Failed to parse item ${row.id}:`, parseError);
            return {
              ...row,
              categories: [],
              keywords: [],
              bookmarked: row.bookmarked === 1,
              is_read: row.is_read === 1,
            };
          }
        });
        resolve(items);
      }
    });
  });
}

function getStatsFromDb(): Promise<any> {
  return new Promise((resolve) => {
    db.get(
      `
      SELECT
        COUNT(*) as totalItems,
        SUM(CASE WHEN content_type = 'paper' THEN 1 ELSE 0 END) as papers,
        SUM(CASE WHEN content_type = 'news' THEN 1 ELSE 0 END) as news,
        SUM(CASE WHEN content_type = 'video' THEN 1 ELSE 0 END) as videos,
        SUM(CASE WHEN content_type = 'blog' THEN 1 ELSE 0 END) as blogs,
        SUM(CASE WHEN bookmarked = 1 THEN 1 ELSE 0 END) as bookmarkedCount,
        SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as readCount,
        MAX(processed_at) as lastUpdated
      FROM items
    `,
      (err, row: any) => {
        if (err) {
          log.error('Stats error:', err);
          resolve({
            totalItems: 0,
            byType: {},
            bySource: {},
            bookmarkedCount: 0,
            readCount: 0,
            lastUpdated: 'Never',
          });
        } else {
          // Get source breakdown
          db.all(
            `SELECT source, COUNT(*) as count FROM items GROUP BY source`,
            (err2, sources: any[]) => {
              const bySource: Record<string, number> = {};
              if (sources) {
                for (const s of sources) {
                  bySource[s.source] = s.count;
                }
              }

              resolve({
                totalItems: row?.totalItems || 0,
                byType: {
                  paper: row?.papers || 0,
                  news: row?.news || 0,
                  video: row?.videos || 0,
                  blog: row?.blogs || 0,
                },
                bySource,
                bookmarkedCount: row?.bookmarkedCount || 0,
                readCount: row?.readCount || 0,
                lastUpdated: row?.lastUpdated || 'Never',
              });
            }
          );
        }
      }
    );
  });
}

// ============================================================================
// IPC HANDLERS
// ============================================================================
let isRefreshing = false;

export function setupRealDataHandlers(): void {
  ipcMain.handle('data:getItems', async (_, filters: any) => {
    log.info('Getting items with filters:', filters);
    return await getItemsFromDb(filters);
  });

  ipcMain.handle('data:searchItems', async (_, query: string) => {
    return new Promise((resolve) => {
      // Escape LIKE metacharacters to prevent search manipulation
      const escaped = query.replace(/[%_\\]/g, '\\$&');
      const searchQuery = `%${escaped}%`;
      db.all(
        "SELECT * FROM items WHERE title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' ORDER BY published DESC LIMIT 100",
        [searchQuery, searchQuery],
        (err, rows) => {
          if (err) {
            resolve([]);
          } else {
            const items = (rows || []).map((row: any) => {
              try {
                return {
                  ...row,
                  categories: row.categories ? JSON.parse(row.categories) : [],
                  keywords: row.keywords ? JSON.parse(row.keywords) : [],
                  bookmarked: row.bookmarked === 1,
                  is_read: row.is_read === 1,
                };
              } catch (parseError) {
                log.warn(`Failed to parse item ${row.id}:`, parseError);
                return {
                  ...row,
                  categories: [],
                  keywords: [],
                  bookmarked: row.bookmarked === 1,
                  is_read: row.is_read === 1,
                };
              }
            });
            resolve(items);
          }
        }
      );
    });
  });

  ipcMain.handle('data:getStats', async () => {
    return await getStatsFromDb();
  });

  ipcMain.handle('data:updateBookmark', async (_, id: string, bookmarked: boolean) => {
    return new Promise((resolve) => {
      db.run('UPDATE items SET bookmarked = ? WHERE id = ?', [bookmarked ? 1 : 0, id], (err) => {
        resolve(!err);
      });
    });
  });

  // Refresh data - APPENDS new items, doesn't delete old ones
  // Uses parallel collection for speed
  ipcMain.handle('data:refreshData', async () => {
    if (isRefreshing) {
      return { success: false, message: 'Refresh already in progress' };
    }

    isRefreshing = true;
    log.info('🚀 Starting BLEEDING EDGE AI news collection (parallel)...');

    try {
      // Run all collectors in parallel with individual error handling
      const results = await Promise.allSettled([
        collectArxivPapers().then((r) => {
          log.info(`📄 arXiv: ${r.length}`);
          return r;
        }),
        collectHackerNews().then((r) => {
          log.info(`🔶 HN: ${r.length}`);
          return r;
        }),
        collectRedditPosts().then((r) => {
          log.info(`📱 Reddit: ${r.length}`);
          return r;
        }),
        collectYouTubeVideos().then((r) => {
          log.info(`📺 YouTube: ${r.length}`);
          return r;
        }),
        collectNewsArticles().then((r) => {
          log.info(`📰 News: ${r.length}`);
          return r;
        }),
        collectTechNews().then((r) => {
          log.info(`📡 Tech: ${r.length}`);
          return r;
        }),
        collectBlogPosts().then((r) => {
          log.info(`📝 Blogs: ${r.length}`);
          return r;
        }),
        collectProductHunt().then((r) => {
          log.info(`🚀 PH: ${r.length}`);
          return r;
        }),
        collectXPosts().then((r) => {
          log.info(`🐦 X: ${r.length}`);
          return r;
        }),
        collectGitHubRepos().then((r) => {
          log.info(`💻 GitHub: ${r.length}`);
          return r;
        }),
      ]);

      // Extract successful results
      const allItems: any[] = [];
      const counts: Record<string, number> = {};
      const names = [
        'papers',
        'hn',
        'reddit',
        'videos',
        'news',
        'tech',
        'blogs',
        'ph',
        'xcom',
        'github',
      ];

      results.forEach((result, i) => {
        if (result.status === 'fulfilled') {
          allItems.push(...result.value);
          counts[names[i]] = result.value.length;
        } else {
          log.error(`Collection ${names[i]} failed:`, result.reason);
          counts[names[i]] = 0;
        }
      });

      log.info(`📊 Total collected: ${allItems.length} items`);

      if (allItems.length > 0) {
        const saved = await saveToDatabase(allItems);
        log.info(`💾 Saved ${saved} new items to timeline`);
      }

      const stats = await getStatsFromDb();

      return {
        success: true,
        message: `Collected ${allItems.length} items`,
        stats,
      };
    } catch (error) {
      log.error('Refresh error:', error);
      return { success: false, message: 'Error during refresh' };
    } finally {
      isRefreshing = false;
    }
  });

  // Load more from a specific source (for infinite scroll)
  // This fetches the NEXT page of results from APIs
  const loadMoreOffsets: Record<string, number> = {};

  ipcMain.handle('data:loadMore', async (_, source?: string) => {
    log.info(`📥 Loading more content${source ? ` from ${source}` : ''}...`);

    try {
      const newItems: any[] = [];

      if (!source || source === 'arXiv') {
        // Load more arXiv papers (next page)
        const arxivOffset = loadMoreOffsets['arxiv'] || 50;
        const categories = ['cs.AI', 'cs.LG', 'cs.CL'];
        for (const cat of categories) {
          try {
            const url = `http://export.arxiv.org/api/query?search_query=cat:${cat}&start=${arxivOffset}&max_results=20&sortBy=submittedDate&sortOrder=descending`;
            const response = await axios.get(url, { timeout: 15000 });
            const result = await parseStringPromise(response.data);
            if (result.feed?.entry) {
              for (const entry of result.feed.entry) {
                const arxivId = entry.id[0].split('/abs/')[1];
                const authors = entry.author
                  ? entry.author.map((a: any) => a.name[0]).join(', ')
                  : '';
                newItems.push({
                  id: `arxiv-${arxivId}`,
                  title: entry.title[0].replace(/\s+/g, ' ').trim(),
                  authors,
                  description: entry.summary?.[0]?.replace(/\s+/g, ' ').trim() || '',
                  url: entry.id[0],
                  published: new Date(entry.published?.[0] || Date.now()).toISOString(),
                  source: 'arXiv',
                  content_type: 'paper',
                  categories: JSON.stringify([cat]),
                  keywords: JSON.stringify(['research', 'paper', cat]),
                  importance_score: 7,
                  thumbnail: null,
                });
              }
            }
          } catch (err) {
            log.warn(`arXiv load more failed for ${cat}`);
          }
        }
        loadMoreOffsets['arxiv'] = arxivOffset + 20;
      }

      if (!source || source === 'GitHub') {
        // Load more GitHub repos (next page)
        const ghPage = (loadMoreOffsets['github'] || 1) + 1;
        const queries = ['LLM stars:>50', 'AI agent stars:>50', 'transformer stars:>100'];
        for (const query of queries) {
          try {
            const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=updated&order=desc&per_page=15&page=${ghPage}`;
            const response = await axios.get(url, {
              headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'AIFEED' },
              timeout: 10000,
            });
            if (response.data?.items) {
              for (const repo of response.data.items) {
                newItems.push({
                  id: `github-${repo.full_name.replace('/', '-')}`,
                  title: `${repo.full_name} ⭐ ${repo.stargazers_count.toLocaleString()}`,
                  description: repo.description || '',
                  url: repo.html_url,
                  published: new Date(repo.pushed_at).toISOString(),
                  source: 'GitHub',
                  content_type: 'code',
                  authors: repo.owner.login,
                  thumbnail: repo.owner.avatar_url,
                  categories: JSON.stringify(['Code', repo.language || 'Code']),
                  keywords: JSON.stringify(['github', 'ai']),
                  importance_score: Math.min(
                    10,
                    Math.floor(Math.log10(repo.stargazers_count + 1) * 2)
                  ),
                });
              }
            }
          } catch (err) {
            log.warn(`GitHub load more failed`);
          }
        }
        loadMoreOffsets['github'] = ghPage;
      }

      if (newItems.length > 0) {
        const saved = await saveToDatabase(newItems);
        log.info(`📥 Loaded ${saved} more items`);
      }

      return { success: true, count: newItems.length };
    } catch (error) {
      log.error('Load more error:', error);
      return { success: false, count: 0 };
    }
  });

  log.info('✅ Real data handlers registered');

  // Initial data collection on startup
  setTimeout(async () => {
    try {
      const existingCount = await new Promise<number>((resolve) => {
        db.get('SELECT COUNT(*) as count FROM items', (err, row: any) => {
          resolve(row?.count || 0);
        });
      });

      log.info(`📊 Existing items in database: ${existingCount}`);

      if (existingCount < 50) {
        log.info('🚀 Starting initial BLEEDING EDGE data collection...');

        const allItems: any[] = [];

        // Collect from all sources in parallel for speed
        const [
          papers,
          hnPosts,
          redditPosts,
          videos,
          news,
          techNews,
          blogs,
          phItems,
          xPosts,
          githubRepos,
        ] = await Promise.all([
          collectArxivPapers(),
          collectHackerNews(),
          collectRedditPosts(),
          collectYouTubeVideos(),
          collectNewsArticles(),
          collectTechNews(),
          collectBlogPosts(),
          collectProductHunt(),
          collectXPosts(),
          collectGitHubRepos(),
        ]);

        allItems.push(
          ...papers,
          ...hnPosts,
          ...redditPosts,
          ...videos,
          ...news,
          ...techNews,
          ...blogs,
          ...phItems,
          ...xPosts,
          ...githubRepos
        );

        if (allItems.length > 0) {
          await saveToDatabase(allItems);
          log.info(`✅ Initial BLEEDING EDGE collection: ${allItems.length} items`);
          log.info(`   📄 ${papers.length} arXiv papers`);
          log.info(`   🔶 ${hnPosts.length} Hacker News`);
          log.info(`   📱 ${redditPosts.length} Reddit posts`);
          log.info(`   📺 ${videos.length} YouTube videos`);
          log.info(`   📰 ${news.length} news articles`);
          log.info(`   📡 ${techNews.length} tech news`);
          log.info(`   📝 ${blogs.length} blog posts`);
          log.info(`   🚀 ${phItems.length} Product Hunt`);
          log.info(`   🐦 ${xPosts.length} X.com posts`);
          log.info(`   💻 ${githubRepos.length} GitHub repos`);
        }
      } else {
        log.info('📊 Sufficient data exists, skipping initial collection');
        notifyDataUpdate();
      }
    } catch (error) {
      log.error('Initial collection error:', error);
    }
  }, 2000);
}
