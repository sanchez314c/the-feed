# Installation

## Prerequisites

- Node.js 18.0.0 or higher
- npm 8.0.0 or higher
- Git

Check your versions:
```bash
node -v
npm -v
```

## Clone and Install

```bash
git clone https://github.com/sanchez314c/the-feed.git
cd the-feed
npm install
```

## Environment Setup

Copy the example env file and add your API keys:
```bash
cp .env.example .env
```

Open `.env` and fill in your keys:

```env
# Required for AI content analysis
ZAI_API_KEY=your_zai_api_key_here

# Optional - only needed for those data sources
NEWS_API_KEY=your_news_api_key_here
YOUTUBE_API_KEY=your_youtube_api_key_here
TWITTER_BEARER_TOKEN=your_twitter_bearer_token_here
HF_TOKEN=your_huggingface_token_here
GH_TOKEN=your_github_token_here
```

The app works without all optional keys. arXiv and RSS blog feeds (OpenAI, Anthropic, Google AI, Meta AI, DeepMind) don't require API keys and work out of the box.

### Getting API Keys

**Z.AI** (primary AI ranking/analysis): Sign up at https://z.ai

**News API** (AI news articles): Register at https://newsapi.org/register

**YouTube Data API** (AI channel videos): Create credentials at https://console.cloud.google.com/apis/credentials

The `.env.example` file lists all available variables with descriptions. See [CONFIGURATION.md](CONFIGURATION.md) for a full reference.

## Linux: Sandbox Fix

On some Linux systems Electron requires unprivileged user namespaces:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

The `run-source-linux.sh` script handles this automatically.

## Run in Development

The simplest way on Linux:
```bash
./run-source-linux.sh
```

On macOS:
```bash
./run-source-mac.sh
```

On Windows:
```bat
run-source-windows.bat
```

Or manually (two terminals):
```bash
# Terminal 1
npm run dev:renderer

# Terminal 2 - after Vite shows "ready" on port 53733
npm run dev:main
```

Or with the combined command:
```bash
npm run dev
```

## Production Build

Build the app from source:
```bash
npm run build
```

Then run in production mode:
```bash
npm start
```

## Install from Binary

Pre-built installers are available in `dist/` after running `npm run dist`. See `docs/BUILD_COMPILE.md` for build instructions.

**macOS**: Open the `.dmg` and drag AIFEED to Applications.

**Windows**: Run the `.exe` NSIS installer or the `.msi` installer.

**Linux**: Make the `.AppImage` executable and run it, or install the `.deb`/`.rpm` package.

## Verify Installation

On first launch the app displays the dashboard. Click **Refresh** to start collecting content from configured sources. You should see items populating within 30-60 seconds depending on which API keys are configured.

## Database Location

The SQLite database (`aifeed.db`) is stored in Electron's userData directory:
- macOS: `~/Library/Application Support/AIFEED/`
- Windows: `%APPDATA%\AIFEED\`
- Linux: `~/.config/AIFEED/`

To reset the database, close the app and delete `aifeed.db` from that directory.
