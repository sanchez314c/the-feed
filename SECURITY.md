# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 0.0.3 | Yes |
| < 0.0.3 | No |

## Reporting a Vulnerability

Report security vulnerabilities via GitHub Security Advisories at https://github.com/sanchez314c/the-feed/security/advisories/new

Do not open a public GitHub issue for security vulnerabilities.

Include:
- Type of issue (e.g., XSS, SQL injection, API key exposure, path traversal)
- File paths of affected source code
- Steps to reproduce
- Proof-of-concept if available
- Potential impact

**Response timeline:**
- Acknowledgment within 48 hours
- Assessment within 7 days
- Fix released as soon as possible

## Security Considerations

### API Key Storage

API keys are loaded from `.env` via `dotenv` in the main process at startup. They live in `process.env` (main process only) and are never passed to the renderer. The renderer has no access to `process.env`.

`electron-store` uses an encryption key (`aifeed-secure-key-change-in-production`) that should be rotated per installation in production builds.

### IPC Security

The app uses `contextBridge` with `contextIsolation: true` and `nodeIntegration: false`. The preload script (`src/main/preload.ts`) exposes only specific, typed methods through `window.electronAPI`. The renderer cannot access the Node.js runtime directly.

`webSecurity: true` is set in `webPreferences`. The `sandbox: false` setting is required for the preload script to access Electron's `ipcRenderer`.

External URLs opened from the renderer are routed through `shell.openExternal()` - they never load inside the app window. The `setWindowOpenHandler` in `main.ts` denies all window open requests for non-localhost URLs.

### SQLite

All database queries use parameterized statements. No dynamic SQL construction. The `insertOrUpdateItems` method and all query methods in `src/services/database.ts` use prepared statements with `?` placeholders.

### Network Requests

The `DataCollector` HTTP client sends a `User-Agent` header identifying the app (`AIFEED-Desktop/0.0.3`). All external API calls use HTTPS. The axios retry interceptor only retries on 5xx errors and connection resets, not on 4xx (auth failures, rate limits).

### Data Privacy

All collected content is stored locally in the Electron userData directory. No data is transmitted to any server except outbound API calls to configured services (arXiv, News API, YouTube, Z.AI, etc.). There is no telemetry, analytics, or usage tracking.

### Known Security Notes

- The `electron-store` encryption key in `src/main/main.ts` is a hardcoded placeholder. Production deployments should use a per-device key derived from system entropy.
- The `.env` file contains API keys. It is in `.gitignore` but developers should ensure it's never accidentally committed.
- `hardenedRuntime: false` in the macOS build config means the macOS binary is not notarized. Users must bypass Gatekeeper for unsigned builds.

## Safe Harbor

Security researchers who report vulnerabilities in good faith, avoid exploiting them beyond proof of concept, and disclose responsibly are protected under safe harbor. We won't take legal action against good-faith security research.
