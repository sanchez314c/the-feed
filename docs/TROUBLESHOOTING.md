# Troubleshooting

## App Won't Launch

**Blank white window or "Failed to load"**

Make sure the Vite dev server is running first:
```bash
npm run dev:renderer
# Wait for "VITE ready" message, then
npm run dev:main
```

Or check that port 53733 isn't in use:
```bash
lsof -i :53733
```

Kill any process using that port, then retry.

**"Electron requires Node.js" or version error**

Check: `node -v` must be 18 or higher. If you're on an older version, update Node.js.

**Linux: "sandbox" or "credentials" errors**

```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

The `run-source-linux.sh` script does this automatically.

**Linux: App crashes on launch with SUID sandbox error**

The `--no-sandbox` flag is set in both `package.json` scripts and programmatically via `app.commandLine.appendSwitch('no-sandbox')` in `main.ts`. If you're still seeing this, check that you're running from the project root.

## Display Issues

**Window has no transparency / solid black background (Linux)**

The `enable-transparent-visuals` and `disable-gpu-compositing` flags must be set before `app.ready`. They're set at the top of `src/main/main.ts`. If you're getting a solid background, check that `NODE_ENV` is set correctly and the flags are not being stripped.

Also check: does your desktop compositor support transparency? Some minimal WMs don't.

**GNOME desktop shows window decorations / double title bar**

The xprop-based decoration removal requires `xdotool`:
```bash
sudo apt install xdotool
```

If xdotool is installed and it still shows decorations, check the logs for `"Linux: Could not remove window decorations"`.

Make sure you don't have `ELECTRON_FORCE_WINDOW_MENU_BAR=1` set in your shell environment.

**Window controls (minimize/maximize/close) don't work**

These are custom buttons in the renderer that call `window.electronAPI.window.minimize()` etc. If they're not responding, check the browser console for IPC errors. Never set `experimentalFeatures: true` in `webPreferences` as it breaks `contextBridge` on Linux.

## Data Collection

**Feed stays empty after clicking Refresh**

1. Check the Electron log for errors. Log files are at:
   - macOS: `~/Library/Logs/AIFEED/`
   - Windows: `%USERPROFILE%\AppData\Roaming\AIFEED\logs\`
   - Linux: `~/.config/AIFEED/logs/`

2. arXiv and RSS feeds require no API keys and should work. If those fail, check internet connectivity.

3. Check `.env` exists in the project root and has the right format.

**News articles not appearing**

`NEWS_API_KEY` is required. The collector skips news entirely if the key is missing or set to `disabled`. Verify:
```bash
grep NEWS_API_KEY .env
```

**YouTube videos not appearing**

`YOUTUBE_API_KEY` is required. Also verify the key has YouTube Data API v3 enabled in Google Cloud Console.

**arXiv collecting but no AI scores**

AI scoring requires `ZAI_API_KEY`. Without it, all items get a default score of 5. The collection still works.

**"No new data collected from any sources"**

This usually means all API calls failed. Check your network connection and verify the APIs are up. arXiv occasionally has downtime.

## Database

**Database locked error**

The app uses WAL mode which reduces locking, but if you have another process reading the SQLite file it can cause issues. Close any SQLite browser tools pointing at the database.

**Content disappearing between sessions**

The database should persist. Check that the `userData` directory is writable and not being cleared by another process. Check the app version - rebuilding or reinstalling should not clear the database, but a fresh clone and first run will start with an empty database.

**Reset the database**

Close the app, then delete `aifeed.db`:
- macOS: `rm ~/Library/Application\ Support/AIFEED/aifeed.db`
- Windows: `del %APPDATA%\AIFEED\aifeed.db`
- Linux: `rm ~/.config/AIFEED/aifeed.db`

## Build Issues

**"Cannot find module" errors during build**

```bash
rm -rf node_modules
npm install
```

**TypeScript errors during build**

Run `npm run type-check` for a detailed report. Common issues:
- Missing type definitions for a new package: add `@types/<package>` to devDependencies
- Import path issues: check that `@/` alias is used correctly (not relative paths from `src/`)

**electron-builder fails**

Make sure you have the required native build tools for your platform. On Linux: `build-essential`, `rpm`, `dpkg`. On Windows: Visual C++ Build Tools.

For macOS builds on non-Mac hardware, you'll need Wine installed.

**"Cannot resolve icon" during dist build**

The `.icns` (macOS) and `.ico` (Windows) icon files are not in the repository. Generate them from `resources/icons/icon.png` as described in `docs/BUILD_COMPILE.md`.

## Performance

**App is slow to start**

The 600ms startup delay exists only on Linux for transparency initialization. On macOS and Windows, startup should be fast. If it's slow everywhere, check for heavy operations in `initialize()` in `src/store/app.ts`.

**Refresh takes very long**

The refresh collects from multiple external APIs in parallel, then processes items through Z.AI in batches of 5. With `ZAI_API_KEY`, processing 100+ items can take 2-3 minutes due to API rate limiting. Without the key, processing is instant (fallback scoring).

**High memory usage**

The renderer keeps all fetched items in React state. Items are loaded in pages of 50 via infinite scroll. If you have thousands of items accumulated in the database, the initial `getStats()` and stats display remain efficient, but opening the full feed may load a lot into memory.
