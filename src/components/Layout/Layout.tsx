import React, { useEffect, useState, useCallback } from 'react';
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import iconTitlebarUrl from '../../icon-titlebar.png';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [appVersion, setAppVersion] = useState('0.0.3');
  const [itemCount, setItemCount] = useState(0);

  // Fetch version from Electron
  useEffect(() => {
    if (window.electronAPI?.app?.getVersion) {
      window.electronAPI.app.getVersion().then((v) => setAppVersion(v));
    }
  }, []);

  // Poll item count from data API for status bar
  useEffect(() => {
    const fetchCount = async () => {
      try {
        if (window.electronAPI?.data?.getStats) {
          const stats = await window.electronAPI.data.getStats();
          if (stats?.totalItems !== undefined) {
            setItemCount(stats.totalItems);
          }
        }
      } catch {
        // Silent fail — status bar count is non-critical
      }
    };
    fetchCount();
    // Refresh count when data updates
    const handler = () => fetchCount();
    if (window.electronAPI) window.electronAPI.on('data:updated', handler);
    return () => {
      if (window.electronAPI) window.electronAPI.off('data:updated', handler);
    };
  }, []);

  // Close modal on Escape
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setAboutOpen(false);
  }, []);

  useEffect(() => {
    if (aboutOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [aboutOpen, handleKeyDown]);

  const openExternal = (url: string) => {
    try {
      const parsed = new URL(url);
      if (['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
        if (window.electronAPI?.shell?.openExternal) {
          window.electronAPI.shell.openExternal(url);
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    } catch {
      // Invalid URL — silently ignore
    }
  };

  return (
    <div className="app-container">
      {/* Drag Handle — z-index: 50, sits above content, below controls */}
      <div className="drag-handle" />

      {/* ── Canonical Title Bar ── */}
      <div className="title-bar">
        <img
          src={iconTitlebarUrl}
          className="title-bar-app-icon"
          alt=""
          draggable={false}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
        <span className="title-bar-app-name">AIFEED</span>
        <span className="title-bar-tagline">AI Intelligence Dashboard</span>
        <div className="title-bar-spacer" />

        {/* Controls group — flat action icons + circular window controls */}
        <div className="title-bar-controls">
          {/* FLAT action icons */}
          <div className="title-bar-actions">
            <button
              className="title-bar-action"
              id="about-btn"
              title="About"
              onClick={() => setAboutOpen(true)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </button>
            <button
              className="title-bar-action"
              title="Settings"
              onClick={() => navigate('/settings')}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>

          {/* CIRCULAR window controls */}
          <div className="title-bar-window-controls">
            <button
              className="window-ctrl-btn"
              title="Minimize"
              onClick={() => window.electronAPI?.window?.minimize?.()}
            >
              &#x2500;
            </button>
            <button
              className="window-ctrl-btn"
              title="Maximize"
              onClick={() => window.electronAPI?.window?.maximize?.()}
            >
              &#x25A1;
            </button>
            <button
              className="window-ctrl-btn window-close-btn"
              title="Close"
              onClick={() => {
                if (window.electronAPI?.window?.close) {
                  window.electronAPI.window.close();
                } else {
                  window.close();
                }
              }}
            >
              &#x2715;
            </button>
          </div>
        </div>
      </div>

      {/* ── App Body: Sidebar + Main ── */}
      <div className="app-body">
        <Sidebar />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <TopBar />
          <Box
            sx={{
              flexGrow: 1,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {children}
          </Box>
        </Box>
      </div>

      {/* ── Status Bar ── */}
      <div className="status-bar">
        <div className="status-left">
          <div className="status-indicator online" />
          <span>Status: Ready</span>
          <span className="status-pipe">|</span>
          <span id="statusBarItems">{itemCount} items</span>
        </div>
        <div className="status-right">
          <span className="app-version">v{appVersion}</span>
        </div>
      </div>

      {/* ── About Modal ── */}
      {aboutOpen && (
        <div
          className="about-overlay"
          id="aboutOverlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAboutOpen(false);
          }}
        >
          <div className="about-modal fade-in">
            <button className="about-close-btn" onClick={() => setAboutOpen(false)}>
              &#x2715;
            </button>
            <img
              src={iconTitlebarUrl}
              className="about-app-icon"
              alt=""
              draggable={false}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            <h2 className="about-title">AIFEED</h2>
            <span className="about-version">v{appVersion}</span>
            <p className="about-desc">AI Intelligence Dashboard - Desktop Application</p>
            <p className="about-license">MIT License | Jason Paul Michaels</p>
            <button
              className="about-github-badge"
              onClick={() => openExternal('https://github.com/sanchez314c/the-feed')}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              GitHub
            </button>
            <a
              className="about-email"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                openExternal('mailto:software@jasonpaulmichaels.co');
              }}
            >
              software@jasonpaulmichaels.co
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
