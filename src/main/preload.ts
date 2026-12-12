import { contextBridge, ipcRenderer } from 'electron';
import { detectWindowChrome } from '../shared/windowChrome';

// Define the API interface
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- IPC boundary: data is unvalidated across process boundary
export interface ElectronAPI {
  // Who draws the window edge/shadow and the host platform (see shared/windowChrome.ts)
  windowChrome: 'compositor' | 'app';
  platform: string;

  // Store management
  store: {
    get: (key: string) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    set: (key: string, value: any) => Promise<boolean>; // eslint-disable-line @typescript-eslint/no-explicit-any
  };

  // App info
  app: {
    getVersion: () => Promise<string>;
  };

  // Window management
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
  };

  // Bounds for the app-drawn resize grab strips (see components/ResizeHandles)
  windowGetBounds: () => Promise<{ x: number; y: number; width: number; height: number } | null>;
  windowSetBounds: (bounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => Promise<void>;

  // External links
  shell: {
    openExternal: (url: string) => Promise<void>;
  };

  // Logging
  log: {
    info: (message: string, meta?: any) => Promise<void>; // eslint-disable-line @typescript-eslint/no-explicit-any
    error: (message: string, error?: any) => Promise<void>; // eslint-disable-line @typescript-eslint/no-explicit-any
  };

  // Data API
  data: {
    getItems: (filters?: any) => Promise<any[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
    searchItems: (query: string) => Promise<any[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
    updateBookmark: (id: string, bookmarked: boolean) => Promise<boolean>;
    getStats: () => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    refreshData: () => Promise<{ success: boolean; message: string; stats?: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
    loadMore: (source?: string) => Promise<{ success: boolean; count: number }>;
  };

  // Event listeners
  on: (channel: string, callback: (data: any) => void) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  off: (channel: string, callback: (data: any) => void) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
}

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
const electronAPI: ElectronAPI = {
  // Computed in the preload itself: this file is compiled by tsc (not bundled), so
  // process.env survives — no need to pass it through main via additionalArguments.
  windowChrome: detectWindowChrome(process.platform, process.env),
  platform: process.platform,

  store: {
    get: (key: string) => ipcRenderer.invoke('store:get', key),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    set: (key: string, value: any) => ipcRenderer.invoke('store:set', key, value),
  },

  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
  },

  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },

  windowGetBounds: () => ipcRenderer.invoke('window:get-bounds'),
  windowSetBounds: (bounds) => ipcRenderer.invoke('window:set-bounds', bounds),

  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  },

  log: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    info: (message: string, meta?: any) => ipcRenderer.invoke('log:info', message, meta),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    error: (message: string, error?: any) => ipcRenderer.invoke('log:error', message, error),
  },

  data: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getItems: (filters?: any) => ipcRenderer.invoke('data:getItems', filters),
    searchItems: (query: string) => ipcRenderer.invoke('data:searchItems', query),
    updateBookmark: (id: string, bookmarked: boolean) =>
      ipcRenderer.invoke('data:updateBookmark', id, bookmarked),
    getStats: () => ipcRenderer.invoke('data:getStats'),
    refreshData: () => ipcRenderer.invoke('data:refreshData'),
    loadMore: (source?: string) => ipcRenderer.invoke('data:loadMore', source),
  },

  // Listener registry so `off` can correctly remove the ipcRenderer wrapper.
  // SECURITY: Only allow subscribing to known main→renderer channels to prevent
  // the renderer from eavesdropping on arbitrary IPC traffic.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on: (channel: string, callback: (data: any) => void) => {
    const ALLOWED_CHANNELS = new Set(['data:updated']);
    if (!ALLOWED_CHANNELS.has(channel)) {
      console.warn(`[preload] on() blocked for unrecognized channel: ${channel}`);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const wrapper = (_: Electron.IpcRendererEvent, data: any) => callback(data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (callback as any).__ipcWrapper = wrapper;
    ipcRenderer.on(channel, wrapper);
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off: (channel: string, callback: (data: any) => void) => {
    const ALLOWED_CHANNELS = new Set(['data:updated']);
    if (!ALLOWED_CHANNELS.has(channel)) {
      console.warn(`[preload] off() blocked for unrecognized channel: ${channel}`);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const wrapper = (callback as any).__ipcWrapper;
    if (wrapper) {
      ipcRenderer.removeListener(channel, wrapper);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (callback as any).__ipcWrapper;
    }
  },
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Types for TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
