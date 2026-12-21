# Wire Audit Report - theFEED v0.0.3

Generated: 2026-03-28
Auditor: Master Control (Step 8 /repowireaudit)

## IPC Channel Map

### Renderer-to-Main (ipcMain.handle / ipcRenderer.invoke)

| Channel | Handler Location | Bridge (preload) | Consumer(s) | Status |
|---------|-----------------|-------------------|-------------|--------|
| `store:get` | main.ts L354-368 | `store.get()` | app.ts (initialize) | LIVE |
| `store:set` | main.ts L370-377 | `store.set()` | app.ts (setTheme, setSidebarOpen, setUser, initialize) | LIVE |
| `app:getVersion` | main.ts L380-382 | `app.getVersion()` | Layout.tsx (status bar) | LIVE |
| `window:minimize` | main.ts L385-387 | `window.minimize()` | Layout.tsx (title bar) | LIVE |
| `window:maximize` | main.ts L389-395 | `window.maximize()` | Layout.tsx (title bar) | LIVE |
| `window:close` | main.ts L397-399 | `window.close()` | Layout.tsx (title bar) | LIVE |
| `shell:openExternal` | main.ts L402-417 | `shell.openExternal()` | Dashboard.tsx, Search.tsx, Layout.tsx | LIVE |
| `log:info` | main.ts L420-422 | `log.info()` | App.tsx, app.ts (initialize) | LIVE |
| `log:error` | main.ts L424-426 | `log.error()` | App.tsx, main.tsx (error handlers), ErrorBoundary.tsx, app.ts | LIVE |
| `data:getItems` | realDataHandlers.ts | `data.getItems()` | Dashboard.tsx (loadData), Search.tsx (loadAllItems) | LIVE |
| `data:searchItems` | realDataHandlers.ts | `data.searchItems()` | Search.tsx (performSearch) | LIVE |
| `data:updateBookmark` | realDataHandlers.ts | `data.updateBookmark()` | Dashboard.tsx (toggleBookmark), Search.tsx (toggleBookmark) | LIVE |
| `data:getStats` | realDataHandlers.ts | `data.getStats()` | Dashboard.tsx (loadData), Layout.tsx (status bar count) | LIVE |
| `data:refreshData` | realDataHandlers.ts | `data.refreshData()` | Dashboard.tsx (handleRefresh) | LIVE |
| `data:loadMore` | realDataHandlers.ts | `data.loadMore()` | Dashboard.tsx (loadMore, infinite scroll) | LIVE |

### Main-to-Renderer Events (webContents.send)

| Channel | Sender Location | Preload Allowed | Consumer(s) | Status |
|---------|----------------|-----------------|-------------|--------|
| `data:updated` | realDataHandlers.ts (notifyDataUpdate) | Yes | Dashboard.tsx, Layout.tsx | LIVE |
| `updater:update-available` | main.ts (autoUpdater) | No (removed) | None | INFRASTRUCTURE (kept in main, no bridge) |
| `updater:update-downloaded` | main.ts (autoUpdater) | No (removed) | None | INFRASTRUCTURE (kept in main, no bridge) |

### Dead Wires Removed

| Channel | Was | Fix Applied |
|---------|-----|-------------|
| `store:delete` | Registered + Bridged, 0 consumers | Removed handler (main.ts) + bridge (preload.ts) |
| `app:getName` | Registered + Bridged, 0 consumers | Removed handler (main.ts) + bridge (preload.ts) |
| `data:getItemById` | Registered + Bridged, 0 consumers | Removed handler (realDataHandlers.ts) + bridge (preload.ts) |
| `data:getTopItems` | Registered + Bridged, 0 consumers | Removed handler (realDataHandlers.ts) + bridge (preload.ts) |
| `data:updateReadStatus` | Registered + Bridged, 0 consumers | Removed handler (realDataHandlers.ts) + bridge (preload.ts) |
| `data:isRefreshing` | Registered + Bridged, 0 consumers | Removed handler (realDataHandlers.ts) + bridge (preload.ts) |
| `menu:new-collection` | Sent by macOS menu, 0 listeners | Removed click handler, removed from ALLOWED_CHANNELS |
| `menu:import` | Sent by macOS menu, 0 listeners | Removed click handler, removed from ALLOWED_CHANNELS |
| `menu:export` | Sent by macOS menu, 0 listeners | Removed click handler, removed from ALLOWED_CHANNELS |
| `menu:refresh` | Sent by macOS menu, 0 listeners | Removed click handler, removed from ALLOWED_CHANNELS |
| `updater:update-available` | In ALLOWED_CHANNELS, 0 listeners | Removed from ALLOWED_CHANNELS (sender kept) |
| `updater:update-downloaded` | In ALLOWED_CHANNELS, 0 listeners | Removed from ALLOWED_CHANNELS (sender kept) |

### Dead Internal Code Removed

| Item | Location | Reason |
|------|----------|--------|
| `rankWithAI()` function | realDataHandlers.ts | Only caller was `getAITopItems`, now removed |
| `getAITopItems()` function | realDataHandlers.ts | Only caller was `data:getTopItems` handler, now removed |
| `_aiAccounts` array | realDataHandlers.ts (collectXPosts) | Declared but never used (search queries used instead) |

## Store State Map

### Zustand Store: `useAppStore` (src/store/app.ts)

| State/Action | Type | Consumer(s) | Status |
|-------------|------|-------------|--------|
| `user` | state | initialize (internal) | LIVE (internal) |
| `theme` | state | persist, setTheme | LIVE |
| `sidebarOpen` | state | persist, setSidebarOpen | LIVE |
| `loading` | state | App.tsx (render gate) | LIVE |
| `error` | state | App.tsx (error display) | LIVE |
| `notifications` | state | TopBar.tsx (badge), ToastProvider.tsx (render) | LIVE |
| `initialize` | action | App.tsx (useEffect) | LIVE |
| `setUser` | action | initialize (internal) | LIVE (internal) |
| `setTheme` | action | toggleTheme (internal) | LIVE (internal) |
| `toggleTheme` | action | useKeyboardShortcuts.ts | LIVE |
| `setSidebarOpen` | action | toggleSidebar (internal) | LIVE (internal) |
| `toggleSidebar` | action | useKeyboardShortcuts.ts | LIVE |
| `setLoading` | action | initialize (internal) | LIVE (internal) |
| `setError` | action | initialize (internal) | LIVE (internal) |
| `addNotification` | action | TopBar.tsx, useKeyboardShortcuts.ts, ToastProvider.tsx | LIVE |
| `removeNotification` | action | ToastProvider.tsx | LIVE |

### Dead Store Items Removed

| Item | Was | Fix |
|------|-----|-----|
| `clearNotifications` | Defined, never called | Removed from interface + implementation |
| `updateUserPreferences` | Defined, never called | Removed from interface + implementation |

## Data Flow Diagrams

### Primary Data Flow: Content Refresh

```
User clicks "Refresh"
    |
    v
Dashboard.tsx handleRefresh()
    |
    v  ipcRenderer.invoke('data:refreshData')
preload.ts bridge
    |
    v  ipcMain.handle('data:refreshData')
realDataHandlers.ts
    |
    v  Promise.allSettled([10 collectors])
collectArxivPapers()  --|
collectHackerNews()   --|
collectRedditPosts()  --|
collectYouTubeVideos()--|
collectNewsArticles() --|----> saveToDatabase() ----> notifyDataUpdate()
collectTechNews()     --|                                    |
collectBlogPosts()    --|                                    v
collectProductHunt()  --|                          webContents.send('data:updated')
collectXPosts()       --|                                    |
collectGitHubRepos()  --|                                    v
                                                  Dashboard.tsx on('data:updated')
                                                         |
                                                         v
                                                    loadData() -> getItems() -> re-render
```

### Store Initialization Flow

```
App.tsx mount
    |
    v
useAppStore.initialize()
    |
    v
store:get('theme') -------> Apply theme
store:get('sidebarOpen') -> Apply sidebar state
store:get('user') --------> Create default or use existing
store:set('user') --------> Persist default user
log:info() ---------------> Log success
```

### Window Controls Flow

```
Layout.tsx title bar buttons
    |
    +-- minimize -> preload -> ipcMain -> BrowserWindow.minimize()
    +-- maximize -> preload -> ipcMain -> BrowserWindow.maximize/unmaximize()
    +-- close ----> preload -> ipcMain -> BrowserWindow.close()
```

### Search Flow

```
Search.tsx
    |
    +-- loadAllItems() -> data:getItems({limit:1000}) -> setAllItems
    +-- performSearch() -> data:searchItems(query) -> setSearchResults
    +-- toggleBookmark() -> data:updateBookmark(id, bool) -> update local state
    +-- openLink() -> shell:openExternal(url)
```

## Verification

- TypeScript: `npx tsc --noEmit` PASSED (0 errors)
- ESLint: `npx eslint src --ext .ts,.tsx` PASSED (0 errors)
- Backup: `archive/20260328_132244-before-wire-audit.zip`

## Summary

| Metric | Count |
|--------|-------|
| **Live IPC wires** | 16 (invoke) + 1 (event) = 17 |
| **Dead IPC wires found** | 6 (invoke) + 6 (event channels) = 12 |
| **Dead IPC wires fixed** | 12 |
| **Dead store items found** | 2 |
| **Dead store items fixed** | 2 |
| **Dead internal functions removed** | 3 (rankWithAI, getAITopItems, _aiAccounts) |
| **Build status** | CLEAN (tsc + eslint) |
