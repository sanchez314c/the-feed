# Quick Start

Get from clone to running app in under 10 steps.

## Prerequisites

- Node.js 18+ (`node -v`)
- npm 8+ (`npm -v`)

## Steps

**1. Clone the repo**
```bash
git clone https://github.com/sanchez314c/the-feed.git
cd the-feed
```

**2. Install dependencies**
```bash
npm install
```

**3. Set up environment**
```bash
cp .env.example .env
```

**4. Add at least one API key**

Open `.env` and add your Z.AI API key for content analysis (or leave blank to run with unranked content from the free sources):
```env
ZAI_API_KEY=your_key_here
```

arXiv and the five company RSS blogs work without any API key.

**5. Run the app**

Linux:
```bash
./run-source-linux.sh
```

macOS:
```bash
./run-source-mac.sh
```

Windows:
```bat
run-source-windows.bat
```

**6. Click Refresh**

The dashboard opens empty. Click the **Refresh** button in the top right to start pulling content from configured sources. First load takes 30-60 seconds.

**7. Browse content**

Use the tabs (All, Papers, News, Videos, etc.) to filter by content type. Click any card to open the original source in your browser.

**8. Bookmark items**

Click the bookmark icon on any card to save it. View saved items in the **Saved** tab.

**9. Search**

Press `/` or `Cmd/Ctrl+K` to focus the search bar, or navigate to the Search page.

## That's it

The app auto-refreshes every 2 hours in the background. You can change this or trigger manual refreshes at any time with the Refresh button.

## What Works Without API Keys

- arXiv papers (7 AI categories: cs.AI, cs.CL, cs.CV, cs.LG, cs.NE, cs.RO, stat.ML)
- Hacker News AI stories (filtered from top stories)
- Reddit AI communities (8 subreddits)
- Product Hunt AI launches (RSS)
- Tech news RSS (TechCrunch AI, VentureBeat AI, MIT Tech Review, The Verge, Ars Technica, Wired)
- Company blogs (OpenAI, Anthropic, Google AI, Meta AI, DeepMind, Hugging Face, NVIDIA)

Content from these sources will have default importance scores (5-8/10) since AI ranking requires `ZAI_API_KEY`.

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `/` | Focus search |
| `Cmd/Ctrl+K` | Focus search |
| `Cmd/Ctrl+B` | Toggle sidebar |
| `Cmd/Ctrl+H` | Go to dashboard |
| `Cmd/Ctrl+F` | Go to search page |
| `1-5` | Navigate to sections |
| `?` | Show shortcuts help |
