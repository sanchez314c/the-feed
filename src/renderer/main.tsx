import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from 'react-query';
// ReactQueryDevtools removed — not needed in Electron app
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';

import App from './App';
import { neoGlassTheme } from './theme';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/Toast';
import { ResizeHandles } from '@/components/ResizeHandles';
import '@/styles/global.css';

// Compositor chrome (Hyprland, see shared/windowChrome.ts): the window IS the panel —
// drop the transparent margin and the app-drawn CSS shadow (global.css / index.html).
if (window.electronAPI?.windowChrome === 'compositor') {
  document.documentElement.classList.add('compositor-chrome');
}

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Initialize logging
const isDev = window.location.hostname === 'localhost';

if (isDev && window.electronAPI) {
  window.electronAPI.log.info('AIFEED starting in development mode');
}

// Global error handler
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  if (window.electronAPI) {
    window.electronAPI.log.error('Renderer error', {
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error?.stack,
    });
  }
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  if (window.electronAPI) {
    window.electronAPI.log.error('Unhandled promise rejection', {
      reason: event.reason,
    });
  }
});

// Neo Glass theme is always dark — no toggling
function NeoGlassWrapper({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  return (
    <ThemeProvider theme={neoGlassTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

// Dismiss loading screen once React has mounted
function HideLoadingScreen({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    if (
      typeof (window as { __hideLoadingScreen?: () => void }).__hideLoadingScreen === 'function'
    ) {
      (window as { __hideLoadingScreen?: () => void }).__hideLoadingScreen!();
    }
  }, []);
  return <>{children}</>;
}

// React root
const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <NeoGlassWrapper>
            <ToastProvider>
              <HideLoadingScreen>
                <App />
              </HideLoadingScreen>
              <ResizeHandles />
            </ToastProvider>
          </NeoGlassWrapper>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
