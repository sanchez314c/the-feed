# WIRE AUDIT REPORT — AIFEED

**Date**: 2026-04-17
**Stack**: Electron 41 + React 18 + TypeScript 5.3 + Vite 8 + MUI 5 + SQLite

---

## 1. IPC CHANNEL INVENTORY

### Preload Bridge (`src/main/preload.ts`)

| Channel | Direction | Method |
|---------|-----------|--------|
| `store:get` | Renderer → Main | invoke |
| `store:set` | Renderer → Main | invoke |
| `app:getVersion` | Renderer → Main | invoke |
| `window:minimize` | Renderer → Main | invoke |
| `window:maximize` | Renderer → Main | invoke |
| `window:close` | Renderer → Main | invoke |
| `shell:openExternal` | Renderer → Main | invoke |
| `log:info` | Renderer → Main | invoke |
| `log:error` | Renderer → Main | invoke |
| `data:getItems` | Renderer → Main | invoke |
| `data:searchItems` | Renderer → Main | invoke |
| `data:updateBookmark` | Renderer → Main | invoke |
| `data:getStats` | Renderer → Main | invoke |
| `data:refreshData` | Renderer → Main | invoke |
| `data:loadMore` | Renderer → Main | invoke |
| `data:updated` | Main → Renderer | on/off (allowlist) |

### Main Handlers (`src/main/main.ts` + `src/main/realDataHandlers.ts`)

| Channel | File | Handler |
|---------|------|---------|
| `store:get` | main.ts:369 | ipcMain.handle |
| `store:set` | main.ts:377 | ipcMain.handle |
| `app:getVersion` | main.ts:387 | ipcMain.handle |
| `window:minimize` | main.ts:392 | ipcMain.handle |
| `window:maximize` | main.ts:396 | ipcMain.handle |
| `window:close` | main.ts:404 | ipcMain.handle |
| `shell:openExternal` | main.ts:409 | ipcMain.handle |
| `log:info` | main.ts:427 | ipcMain.handle |
| `log:error` | main.ts:431 | ipcMain.handle |
| `data:getItems` | realDataHandlers.ts:1130 | ipcMain.handle |
| `data:searchItems` | realDataHandlers.ts:1138 | ipcMain.handle |
| `data:getStats` | realDataHandlers.ts:1178 | ipcMain.handle |
| `data:updateBookmark` | realDataHandlers.ts:1182 | ipcMain.handle |
| `data:refreshData` | realDataHandlers.ts:1193 | ipcMain.handle |
| `data:loadMore` | realDataHandlers.ts:1298 | ipcMain.handle |

### Main → Renderer Sends (unidirectional)

| Channel | File | Trigger |
|---------|------|---------|
| `data:updated` | realDataHandlers.ts:27 | After saveToDatabase |
| `updater:update-available` | main.ts:442 | autoUpdater event |
| `updater:update-downloaded` | main.ts:447 | autoUpdater event |

---

## 2. RENDERER USAGE MAP

### `window.electronAPI` calls by component

| Component | Channels Used |
|-----------|--------------|
| `store/app.ts` | `store:get`, `store:set`, `log:info`, `log:error` |
| `Dashboard.tsx` | `data:getItems`, `data:getStats`, `data:loadMore`, `data:refreshData`, `data:updateBookmark`, `shell:openExternal`, `log:error`, `on('data:updated')`, `off('data:updated')` |
| `Search.tsx` | `data:getItems`, `data:searchItems`, `data:updateBookmark`, `shell:openExternal`, `log:error` |
| `Layout.tsx` | `app:getVersion`, `data:getStats`, `shell:openExternal`, `window:minimize`, `window:maximize`, `window:close`, `on('data:updated')`, `off('data:updated')` |
| `ErrorBoundary.tsx` | `log:error` |
| `App.tsx` | `log:info`, `log:error` |
| `main.tsx` | `log:info`, `log:error` |

---

## 3. WIRE TRACE RESULTS

### Active Wires (15 handle channels + 1 event channel = 16 total)

| # | Wire | Status |
|---|------|--------|
| 1 | `store:get` | ACTIVE — preload:54, main:369, renderer: store/app.ts:77,84 |
| 2 | `store:set` | ACTIVE — preload:56, main:377, renderer: store/app.ts:97,122,131,144 |
| 3 | `app:getVersion` | ACTIVE — preload:60, main:387, renderer: Layout.tsx:20 |
| 4 | `window:minimize` | ACTIVE — preload:64, main:392, renderer: Layout.tsx:145 |
| 5 | `window:maximize` | ACTIVE — preload:65, main:396, renderer: Layout.tsx:152 |
| 6 | `window:close` | ACTIVE — preload:66, main:404, renderer: Layout.tsx:161 |
| 7 | `shell:openExternal` | ACTIVE — preload:70, main:409, renderer: Dashboard:173, Search:156, Layout:64 |
| 8 | `log:info` | ACTIVE — preload:75, main:427, renderer: store:106, App.tsx:24, main.tsx:33 |
| 9 | `log:error` | ACTIVE — preload:77, main:431, renderer: Dashboard:78,104,136,167, Search:73,96,150, Layout(none direct), ErrorBoundary:32, App.tsx:32, main.tsx:42,57 |
| 10 | `data:getItems` | ACTIVE — preload:82, main(realDataHandlers):1130, renderer: Dashboard:64, Search:62 |
| 11 | `data:searchItems` | ACTIVE — preload:83, main(realDataHandlers):1138, renderer: Search:92 |
| 12 | `data:updateBookmark` | ACTIVE — preload:84, main(realDataHandlers):1182, renderer: Dashboard:149, Search:138 |
| 13 | `data:getStats` | ACTIVE — preload:86, main(realDataHandlers):1178, renderer: Dashboard:65, Layout:29 |
| 14 | `data:refreshData` | ACTIVE — preload:87, main(realDataHandlers):1193, renderer: Dashboard:128 |
| 15 | `data:loadMore` | ACTIVE — preload:88, main(realDataHandlers):1298, renderer: Dashboard:97 |
| 16 | `data:updated` (event) | ACTIVE — preload allowlist:96, main send:27, renderer: Dashboard:185, Layout:41 |

---

## 4. FINDINGS

### DEAD WIRES (0 handle channels)

All 15 invoke channels + 1 event channel are connected end-to-end. No dead handle wires.

### BLOCKED EVENT WIRES (2)

| Channel | Issue |
|---------|-------|
| `updater:update-available` | Main sends (main.ts:442), but preload `on()` allowlist only contains `data:updated`. Renderer cannot subscribe. Message dropped. |
| `updater:update-downloaded` | Main sends (main.ts:447), same issue. Message dropped. |

**Fix**: Add `updater:update-available` and `updater:update-downloaded` to the preload `on()`/`off()` allowlist, OR remove the `sendToRenderer` calls in `setupAutoUpdater()` since there's no UI for update notifications.

### DISCONNECTED UI — TopBar Refresh

`TopBar.tsx:11-18` — `handleRefresh` only fires a notification. Does NOT call `window.electronAPI.data.refreshData()`. The refresh button in the TopBar is cosmetic only — it shows a toast but doesn't actually refresh data.

### ORPHANED TYPES (low severity)

| Type | Status |
|------|--------|
| `UserRole` | Defined at types:41, never imported outside types |
| `NotificationAction` | Defined at types:66, never imported outside types |
| `NotificationSettings` | Defined at types:25, used only as part of `UserPreferences` shape — no direct import |
| `DashboardSettings` | Defined at types:33, used only as part of `UserPreferences` shape — no direct import |

These are part of the `UserPreferences` interface and `User` type which ARE consumed. Not truly orphaned — they define sub-shapes. **No action needed.**

### ORPHANED CODE — Services Directory

`src/services/` does not exist — already archived per comment in `realDataHandlers.ts:4-8`. **No action needed.**

### CONTRACT VERIFICATION

All preload → main parameter signatures match. No type mismatches detected between:
- Preload invoke args and main handler params
- Main return types and preload interface declarations

---

## 5. AUTO-FIX PLAN

1. **Add updater channels to preload allowlist** — `updater:update-available`, `updater:update-downloaded`
2. **Fix TopBar refresh** — wire `handleRefresh` to `window.electronAPI.data.refreshData()`
3. **No type orphan fixes needed** — sub-types are structural, consumed via parent interfaces

---

## 6. FILES TO MODIFY

| File | Change |
|------|--------|
| `src/main/preload.ts` | Add `updater:update-available`, `updater:update-downloaded` to on/off allowlist |
| `src/components/Layout/TopBar.tsx` | Wire refresh button to `data.refreshData()` |

END OF LINE.
