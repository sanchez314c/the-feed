// Load environment variables FIRST
import * as dotenv from 'dotenv';
import { join } from 'path';

// Load .env from project root
dotenv.config({ path: join(__dirname, '../../.env') });

import { app, BrowserWindow, Menu, shell, ipcMain } from 'electron';
import log from 'electron-log';
import { autoUpdater } from 'electron-updater';
import Store from 'electron-store';
import { execSync } from 'child_process';
import { setupRealDataHandlers } from './realDataHandlers';
import { HyprlandWindowControls, execFilePort } from './HyprlandWindowControls';
import {
  detectWindowChrome,
  needsX11ForAppResize,
  usesAppDrawnResize,
} from '../shared/windowChrome';
import { sanitizeBounds } from '../shared/windowResize';

// Log loaded environment variables (without sensitive data)
log.info('Environment loaded:', {
  ZAI_API_KEY: process.env.ZAI_API_KEY ? '✓ Set' : '✗ Missing',
  ZAI_MODEL: process.env.ZAI_MODEL || 'Not set',
  GH_TOKEN: process.env.GH_TOKEN ? '✓ Set' : '✗ Missing',
  TWITTER_BEARER_TOKEN: process.env.TWITTER_BEARER_TOKEN ? '✓ Set' : '✗ Missing',
  HF_TOKEN: process.env.HF_TOKEN ? '✓ Set' : '✗ Missing',
  NEWS_API_KEY: process.env.NEWS_API_KEY ? '✓ Set' : '✗ Missing',
  YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY ? '✓ Set' : '✗ Missing',
});

// ── Platform-specific Chromium flags ──
// Must be set BEFORE app.ready — works in source AND packaged builds.
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('enable-transparent-visuals');
  app.commandLine.appendSwitch('no-sandbox');
}

// Native Wayland cannot move a window, so left/top app-drawn resize would fail.
// Desktops that need app-drawn resize (GNOME, KDE...) run through XWayland instead.
// Must run before app ready.
if (needsX11ForAppResize(process.platform, process.env)) {
  app.commandLine.appendSwitch('ozone-platform', 'x11');
}

// Who draws the frameless window edge. Hyprland (compositor) keeps the window as the
// panel itself; everywhere else the renderer draws the shadow (app chrome).
const windowChrome = detectWindowChrome(process.platform, process.env);

// Desktop-specific minimize/maximize on Hyprland (Electron's own calls are no-ops there).
const compositorWindowControls =
  windowChrome === 'compositor'
    ? new HyprlandWindowControls(execFilePort, process.pid)
    : undefined;

/** Matches minWidth/minHeight in the BrowserWindow options below. */
const MIN_WINDOW_SIZE = { width: 1000, height: 600 } as const;

const isDev = process.env.NODE_ENV === 'development';

// Initialize logging
log.transports.file.level = 'info';
log.info('Application starting...');

// Initialize secure store — encryption key sourced from env
// SECURITY: No hardcoded fallback. If STORE_ENCRYPTION_KEY is not set, electron-store
// falls back to unencrypted storage, which is acceptable for a local desktop app.
const store = new Store({
  name: 'aifeed-config',
  ...(process.env.STORE_ENCRYPTION_KEY ? { encryptionKey: process.env.STORE_ENCRYPTION_KEY } : {}),
});

class AIfeedApplication {
  private mainWindow: BrowserWindow | null = null;
  private isQuitting = false;

  constructor() {
    this.setupEventHandlers();
    this.setupAutoUpdater();
  }

  private setupEventHandlers(): void {
    app.whenReady().then(() => {
      const initApp = () => {
        this.createWindow();
        this.setupMenu();
        this.setupIPC();
        setupRealDataHandlers();
      };

      // Linux requires a delay for enable-transparent-visuals to take effect
      if (process.platform === 'linux') {
        setTimeout(initApp, 600);
      } else {
        initApp();
      }

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          this.createWindow();
        }
      });
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        this.isQuitting = true;
        app.quit();
      }
    });

    app.on('before-quit', () => {
      this.isQuitting = true;
    });

    // Security: Prevent navigation to external URLs in new windows
    app.on('web-contents-created', (_, contents) => {
      contents.setWindowOpenHandler(({ url }) => {
        try {
          const parsedUrl = new URL(url);
          const devOrigin = `http://localhost:${isDev ? '53733' : ''}`;
          const isAllowed = parsedUrl.origin === devOrigin || parsedUrl.protocol === 'file:';
          if (!isAllowed) {
            // Validate URL before opening externally (prevent arbitrary protocol handlers)
            if (
              parsedUrl.protocol === 'https:' ||
              parsedUrl.protocol === 'http:' ||
              parsedUrl.protocol === 'mailto:'
            ) {
              shell.openExternal(url);
            }
          }
        } catch {
          // Invalid URL — deny silently
        }
        return { action: 'deny' };
      });

      // Prevent navigation away from app origin
      contents.on('will-navigate', (event, navigationUrl) => {
        try {
          const parsedUrl = new URL(navigationUrl);
          const isDevServer =
            isDev && parsedUrl.hostname === 'localhost' && parsedUrl.port === '53733';
          const isFileProtocol = parsedUrl.protocol === 'file:';
          if (!isDevServer && !isFileProtocol) {
            event.preventDefault();
          }
        } catch {
          event.preventDefault();
        }
      });
    });
  }

  private createWindow(): void {
    // Get stored window bounds or use defaults
    const windowBounds = store.get('windowBounds', {
      width: 1400,
      height: 900,
      x: undefined,
      y: undefined,
    }) as { width: number; height: number; x?: number; y?: number };

    const isMac = process.platform === 'darwin';

    this.mainWindow = new BrowserWindow({
      width: windowBounds.width,
      height: windowBounds.height,
      x: windowBounds.x,
      y: windowBounds.y,
      minWidth: 1000,
      minHeight: 600,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      // App-drawn chrome: the system border sits in the transparent margin, so the
      // renderer's own grab strips on the visible edge do the resizing instead.
      resizable: !usesAppDrawnResize(process.platform, windowChrome),
      roundedCorners: true,
      ...(isMac ? { titleBarStyle: 'hiddenInset' } : {}),
      show: false,
      autoHideMenuBar: true,
      icon: join(__dirname, '../../resources/icons/icon.png'),
      webPreferences: {
        preload: join(__dirname, 'preload.js'),
        sandbox: false,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
        // NEVER set experimentalFeatures: true — breaks contextBridge IPC on Linux
      },
    });

    // Event handlers for the main window
    this.mainWindow.on('ready-to-show', () => {
      if (this.mainWindow) {
        this.mainWindow.show();

        // Linux GNOME fix: DISABLED — xprop decoration removal suspected of
        // causing window to disappear under some compositors. Test without it.
        if (false && process.platform === 'linux') {
          setTimeout(() => {
            try {
              const title = this.mainWindow?.getTitle();
              if (title) {
                // SECURITY: Sanitize for shell injection — allow only strict alphanumeric + space/dash/underscore
                // Also limit length to prevent command overflow
                const safeTitle = title.replace(/[^a-zA-Z0-9 _-]/g, '').substring(0, 100);
                if (!safeTitle || safeTitle.length === 0) {
                  log.warn(
                    'Linux: Window title empty after sanitization, skipping decoration removal'
                  );
                  return;
                }
                const result = execSync(`xdotool search --name "${safeTitle}" 2>/dev/null`, {
                  encoding: 'utf8',
                  timeout: 3000,
                }).trim();
                const wids = result.split('\n').filter(Boolean);
                // Validate window IDs are numeric
                const validWids = wids.filter((wid) => /^\d+$/.test(wid));
                for (const wid of validWids) {
                  try {
                    execSync(
                      `xprop -id ${wid} -f _MOTIF_WM_HINTS 32c -set _MOTIF_WM_HINTS "0x2, 0x0, 0x0, 0x0, 0x0"`,
                      { timeout: 2000 }
                    );
                  } catch {
                    /* Some WIDs may be sub-windows */
                  }
                }
                log.info('Linux: Removed GNOME window decorations via xprop');
              }
            } catch (err) {
              log.warn('Linux: Could not remove window decorations:', err);
            }
          }, 500);
        }

        if (process.argv.includes('--dev')) {
          this.mainWindow.webContents.openDevTools();
        }

        log.info('Main window loaded successfully');
      }
    });

    this.mainWindow.on('close', (event) => {
      if (!this.isQuitting && process.platform === 'darwin') {
        event.preventDefault();
        this.mainWindow?.hide();
      } else {
        // Save window bounds
        if (this.mainWindow) {
          store.set('windowBounds', this.mainWindow.getBounds());
        }
      }
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });

    // NOTE: Window open handler is already set globally in web-contents-created
    // with URL protocol validation. Do NOT override it here without validation.

    // Load the correct URL based on environment
    if (isDev) {
      // Use Vite's development server
      const devUrl = 'http://localhost:53733';
      log.info(`Loading development server: ${devUrl}`);
      this.mainWindow.loadURL(devUrl);
    } else {
      // Load the built production app
      // The renderer is built to build/renderer, not build/main/renderer
      const prodPath = join(__dirname, '../renderer/index.html');
      log.info(`Loading production build: ${prodPath}`);
      log.info(`Current __dirname: ${__dirname}`);
      this.mainWindow.loadFile(prodPath);
    }

    // Add error logging
    this.mainWindow.webContents.on(
      'did-fail-load',
      (event, errorCode, errorDescription, validatedURL) => {
        log.error(`FAILED TO LOAD: ${validatedURL} - ${errorDescription} (${errorCode})`);
      }
    );

    this.mainWindow.webContents.on('did-finish-load', () => {
      log.info(`SUCCESS: Loaded window`);
    });

    // Log any resource load failures (404s, etc.) — useful for missing icon diagnosis
    this.mainWindow.webContents.session.webRequest.onErrorOccurred((details) => {
      if (details.url.startsWith('file://') || details.url.startsWith('devtools://')) return;
    });
    this.mainWindow.webContents.session.webRequest.onBeforeRequest((details, cb) => {
      if (details.url.includes('icon-titlebar') || details.url.includes('favicon')) {
        log.info(`[asset-req] ${details.url}`);
      }
      cb({});
    });
    this.mainWindow.webContents.session.webRequest.onCompleted((details) => {
      if (details.url.includes('icon-titlebar') || details.url.includes('favicon')) {
        log.info(`[asset-done] ${details.statusCode} ${details.url}`);
      }
    });
  }

  private setupMenu(): void {
    if (process.platform === 'darwin') {
      const template = [
        {
          label: 'AIFEED',
          submenu: [
            { role: 'about' },
            { type: 'separator' },
            { role: 'services' },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideothers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' },
          ],
        },
        {
          label: 'File',
          submenu: [
            {
              label: 'New Collection',
              accelerator: 'Cmd+N',
              // TODO: Wire to renderer when Collections feature is implemented
            },
            { type: 'separator' },
            {
              label: 'Import',
              accelerator: 'Cmd+I',
              // TODO: Wire to renderer when Import feature is implemented
            },
            {
              label: 'Export',
              accelerator: 'Cmd+E',
              // TODO: Wire to renderer when Export feature is implemented
            },
          ],
        },
        {
          label: 'Edit',
          submenu: [
            { role: 'undo' },
            { role: 'redo' },
            { type: 'separator' },
            { role: 'cut' },
            { role: 'copy' },
            { role: 'paste' },
            { role: 'selectall' },
          ],
        },
        {
          label: 'View',
          submenu: [
            {
              label: 'Refresh',
              accelerator: 'Cmd+R',
              // TODO: Wire to renderer when menu-driven refresh is implemented
            },
            { type: 'separator' },
            { role: 'reload' },
            { role: 'forceReload' },
            { role: 'toggleDevTools' },
            { type: 'separator' },
            { role: 'resetZoom' },
            { role: 'zoomIn' },
            { role: 'zoomOut' },
            { type: 'separator' },
            { role: 'togglefullscreen' },
          ],
        },
        {
          label: 'Window',
          submenu: [{ role: 'minimize' }, { role: 'close' }],
        },
      ];

      Menu.setApplicationMenu(
        Menu.buildFromTemplate(template as Electron.MenuItemConstructorOptions[])
      );
    } else {
      Menu.setApplicationMenu(null);
    }
  }

  private setupIPC(): void {
    // Store management
    // Store operations — allowlist keys to prevent renderer from overwriting arbitrary paths
    const ALLOWED_STORE_KEYS = new Set([
      'windowBounds',
      'theme',
      'sidebarOpen',
      'user',
      'preferences',
      'lastRefresh',
    ]);

    ipcMain.handle('store:get', (_, key: string) => {
      if (typeof key !== 'string' || !ALLOWED_STORE_KEYS.has(key)) {
        log.warn(`store:get blocked for key: ${key}`);
        return undefined;
      }
      return store.get(key);
    });

    ipcMain.handle('store:set', (_, key: string, value: unknown) => {
      if (typeof key !== 'string' || !ALLOWED_STORE_KEYS.has(key)) {
        log.warn(`store:set blocked for key: ${key}`);
        return false;
      }
      store.set(key, value);
      return true;
    });

    // App info
    ipcMain.handle('app:getVersion', () => {
      return app.getVersion();
    });

    // Window management
    ipcMain.handle('window:minimize', async () => {
      // On Hyprland Electron's minimize() is a no-op; use the desktop's own command
      // addressed to this window, and fall back to Electron elsewhere / on failure.
      if (compositorWindowControls) {
        try {
          if (await compositorWindowControls.minimize()) return;
        } catch (err) {
          log.warn('Hyprland minimize failed, falling back to Electron:', err);
        }
      }
      this.mainWindow?.minimize();
    });

    ipcMain.handle('window:maximize', async () => {
      if (compositorWindowControls) {
        try {
          if (await compositorWindowControls.toggleMaximize()) return;
        } catch (err) {
          log.warn('Hyprland maximize failed, falling back to Electron:', err);
        }
      }
      if (this.mainWindow?.isMaximized()) {
        this.mainWindow.unmaximize();
      } else {
        this.mainWindow?.maximize();
      }
    });

    ipcMain.handle('window:close', () => {
      this.mainWindow?.close();
    });

    // Bounds for the renderer's app-drawn resize grab strips (validated, min size enforced)
    ipcMain.handle('window:get-bounds', () => {
      return this.mainWindow?.getBounds() ?? null;
    });

    ipcMain.handle('window:set-bounds', (_, value: unknown) => {
      const bounds = sanitizeBounds(value, MIN_WINDOW_SIZE);
      if (bounds) this.mainWindow?.setBounds(bounds);
    });

    // External links — validate protocol before opening
    ipcMain.handle('shell:openExternal', (_, url: string) => {
      try {
        const parsed = new URL(url);
        if (
          parsed.protocol === 'https:' ||
          parsed.protocol === 'http:' ||
          parsed.protocol === 'mailto:'
        ) {
          shell.openExternal(url);
        } else {
          log.warn(`shell:openExternal blocked unsafe protocol: ${parsed.protocol}`);
        }
      } catch {
        log.warn(`shell:openExternal blocked invalid URL: ${url}`);
      }
    });

    // Logging
    ipcMain.handle('log:info', (_, message: string, meta?: unknown) => {
      log.info(message, meta);
    });

    ipcMain.handle('log:error', (_, message: string, error?: unknown) => {
      log.error(message, error);
    });
  }

  private setupAutoUpdater(): void {
    if (!isDev) {
      autoUpdater.checkForUpdatesAndNotify();

      autoUpdater.on('update-available', () => {
        log.info('Update available');
        this.sendToRenderer('updater:update-available');
      });

      autoUpdater.on('update-downloaded', () => {
        log.info('Update downloaded');
        this.sendToRenderer('updater:update-downloaded');
      });
    }
  }

  private sendToRenderer(channel: string, data?: unknown): void {
    if (this.mainWindow?.webContents) {
      this.mainWindow.webContents.send(channel, data);
    }
  }
}

// Set app user model ID before ready event fires
app.setAppUserModelId('com.aifeed.app');

// Initialize the application
new AIfeedApplication();
