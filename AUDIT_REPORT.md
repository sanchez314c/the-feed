# /repoaudit audit — Report
**Date**: 2026-04-17
**Target**: the-feed v0.0.3
**Stack**: Electron 41 + React 18 + TypeScript 5.3 + Vite 8 + MUI 5 + SQLite

## Executive Summary

Audit completed. 4 categories of fixes applied. 0 blocking findings remaining. Build clean, type-check clean.

**Sub-agent runs (claude-x GLM-5.1)**: 2 attempts, both 429-rate-limited on Z.AI (request_id 20260418110904). First attempt applied partial fixes to disk before 429. Remainder completed in main-context per deviation Tier 3 (infrastructure blocker).

## Severity Breakdown

| Severity | Findings | Fixed |
|----------|----------|-------|
| Critical | 0 | 0 |
| High     | 1 | 1 |
| Medium   | 3 | 3 |
| Low      | 5 | 0 (accepted) |

## Findings & Fixes

### HIGH — Insecure transport on arXiv API
**File**: `src/main/realDataHandlers.ts:846,1305`
**Issue**: `http://export.arxiv.org/...` — plaintext for paper fetch. MitM can inject content before ranking.
**Fix**: Changed to `https://export.arxiv.org/...` (2 locations).

### MEDIUM — Missing IPC input validation
**File**: `src/main/realDataHandlers.ts:1131,1139,1183,1293,1299`
**Issue**: IPC handlers (`data:getItems`, `data:searchItems`, `data:updateBookmark`, pagination source param) accepted untyped input from renderer. Renderer compromise → backend abuse.
**Fix**: Added type guards:
- `filters !== undefined && typeof filters !== 'object'` → coerce `{}`
- `typeof query !== 'string'` → return `[]`
- `typeof id !== 'string' || typeof bookmarked !== 'boolean'` → return `false`
- `typeof source !== 'string'` → `undefined`

### MEDIUM — Magic number for dev server port
**File**: `src/main/main.ts`
**Issue**: `53733` hardcoded in 3 locations (origin check, URL build, CORS) — drift risk.
**Fix**: Extracted to `const DEV_SERVER_PORT = 53733` at module scope.

### MEDIUM — Silent IPC channel rejections
**File**: `src/main/preload.ts:97,110`
**Issue**: `on()`/`off()` silently dropped unrecognized channels — no observability for renderer bugs or probing.
**Fix**: Added `console.warn` with channel name on block.

### LOW — Accepted TODOs
**Files**:
- `src/main/main.ts:294,300,305,327` — menu items (Collections/Import/Export/Refresh) stubbed pending feature builds
- `src/components/SearchBar/SearchBar.tsx:111` — recent searches feature not built
- `src/renderer/index.html:17` — self-host fonts note

**Decision**: Left as-is. Placeholders for unbuilt features, not deferred bugs.

## Clean Checks (No Findings)

| Category | Result |
|----------|--------|
| Hardcoded secrets / API keys | None in `src/` |
| `eval()` / `new Function()` | None |
| `innerHTML=` / `dangerouslySetInnerHTML` | None |
| `nodeIntegration: true` | Off (safe) |
| `contextIsolation: false` | On (safe) |
| `webSecurity: false` | On (safe) |
| `console.log` / `console.debug` | 0 in `src/` |
| `JSON.parse` without try/catch | All 4 wrapped |
| SQL injection via LIKE | Metacharacters escaped (`realDataHandlers.ts:1142`) |

## Files Modified

- `src/main/main.ts` (backup: `main.ts.backup.20260417_224719`, `.backup.20260417_225838`)
- `src/main/preload.ts` (backup: `preload.ts.backup.20260417_224719`)
- `src/main/realDataHandlers.ts` (backup: `realDataHandlers.ts.backup.20260417_224719`, `.backup.20260417_225838`)

## Post-Fix Verification

- `npm run type-check` → PASS (0 errors)
- `npm run build` → PASS (renderer 604 kB JS + 17 kB CSS, main compiled)
- Vite chunk-size warning (>500 kB) — informational only, matches prior run

## Status

**DONE** — repo audit-clean. Zero blockers.
