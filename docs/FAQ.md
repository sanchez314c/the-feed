# FAQ

## General

**What is AIFEED?**
A desktop app that aggregates AI-related content from arXiv, News API, YouTube, and company RSS blogs into a single feed. Content gets automatically ranked and categorized using AI. It runs locally on your machine with no data sent to any server except the external APIs you configure.

**Is this a web app?**
No. It's an Electron desktop app that runs on macOS, Windows, and Linux. There's no server component.

**Do I need API keys to use it?**
No. arXiv and five company RSS feeds (OpenAI, Anthropic, Google AI, Meta AI, DeepMind) work without keys. You get better content with `NEWS_API_KEY` (news articles), `YOUTUBE_API_KEY` (AI channel videos), and `ZAI_API_KEY` (for AI-powered content ranking).

**Where is my data stored?**
Locally in a SQLite database at:
- macOS: `~/Library/Application Support/AIFEED/aifeed.db`
- Windows: `%APPDATA%\AIFEED\aifeed.db`
- Linux: `~/.config/AIFEED/aifeed.db`

Nothing leaves your machine except outbound API calls to the sources you configured.

## Setup

**The app opens with an empty feed. What do I do?**
Click the **Refresh** button in the top right corner of the Dashboard. The first refresh fetches from all configured sources and may take 30-90 seconds.

**How do I add my API keys after installing?**
Currently there's no settings UI for API keys. Clone the repo, add keys to `.env`, and run from source. A settings screen is planned.

**The app won't launch on Linux.**
Try running the sandbox fix:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```
Or launch from source using `./run-source-linux.sh` which handles this automatically.

## Usage

**How often does the feed refresh?**
Automatically every 2 hours. You can also trigger a manual refresh anytime with the Refresh button or `Cmd/Ctrl+Shift+R`.

**What do the importance scores mean?**
Items are scored 1-10 by the Z.AI model based on novelty, potential impact, and relevance to AI developments. 8-10 is high importance (major announcements, significant papers), 5-7 is moderate, 1-4 is lower priority.

**Can I filter by category?**
Use the tabs at the top of the Dashboard to filter by content type: All, Papers, News, Videos, GitHub, X.com, Community, Saved.

For source-specific filtering, use the sidebar navigation.

**How do I search?**
Press `/` or `Cmd/Ctrl+K` to focus the search bar. This searches title, description, summary, and authors across all cached items.

**How do I save items?**
Click the bookmark icon on any card. Bookmarked items appear in the **Saved** tab. Bookmarks persist in the local database.

## Technical

**Why is the window transparent/floating?**
The Neo-Noir Glass Monitor design system. The Electron window uses `frame: false, transparent: true` so the app appears as a floating dark glass panel over your desktop.

**Why does the app look wrong on GNOME Linux?**
GNOME sometimes ignores Electron's frameless window settings. The app uses `xprop` and `xdotool` to force-remove window decorations. Make sure `xdotool` is installed: `sudo apt install xdotool`.

**The GNOME double title bar fix**
Earlier versions had `ELECTRON_FORCE_WINDOW_MENU_BAR=1` set, which caused a double title bar. This was removed in v0.0.3. If you're still seeing it, make sure you're on the latest version.

**Why is it called ClaudeProcessor but uses Z.AI?**
The service was originally built for the Anthropic Claude API. It was later updated to use Z.AI while keeping the class name. The `@anthropic-ai/sdk` package is still in `package.json` as a dependency but is not currently called.

**Can I build it myself?**
Yes. See `docs/BUILD_COMPILE.md`. You need Node.js 18+, `npm install`, then `npm run dist:current` for a local platform build.

## Data

**How many items does the app fetch?**
Per refresh cycle: up to 50 arXiv papers, 30 news articles, 20 YouTube videos, and ~25 blog posts (5 per feed). Total varies by what's available.

**Can I export my data?**
Not yet. It's on the roadmap. The SQLite database at the userData path is directly accessible if you need to query or export it manually.

**How do I reset the database?**
Close the app and delete `aifeed.db` from the userData directory. On next launch the database is recreated empty.

**Does the app track my usage?**
No. There's no analytics, telemetry, or tracking of any kind.
