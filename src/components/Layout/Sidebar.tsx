import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Dashboard as DashboardIcon,
  Search as SearchIcon,
  Folder as FolderIcon,
  Article as ArticleIcon,
  VideoLibrary as VideoIcon,
  Web as WebIcon,
  Code as CodeIcon,
  Twitter as TwitterIcon,
  Analytics as AnalyticsIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';

interface NavItemData {
  id: string;
  title: string;
  icon: React.ReactElement;
  path?: string;
}

const mainNav: NavItemData[] = [
  { id: 'dashboard', title: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
  { id: 'search', title: 'Search', icon: <SearchIcon />, path: '/search' },
  { id: 'collections', title: 'Collections', icon: <FolderIcon />, path: '/collections' },
];

const sourceNav: NavItemData[] = [
  { id: 'arxiv', title: 'arXiv Papers', icon: <ArticleIcon />, path: '/sources/arxiv' },
  { id: 'news', title: 'News', icon: <ArticleIcon />, path: '/sources/news' },
  { id: 'videos', title: 'Videos', icon: <VideoIcon />, path: '/sources/videos' },
  { id: 'blogs', title: 'Blogs', icon: <WebIcon />, path: '/sources/blogs' },
  { id: 'github', title: 'GitHub', icon: <CodeIcon />, path: '/sources/github' },
  { id: 'xcom', title: 'X.com', icon: <TwitterIcon />, path: '/sources/xcom' },
];

const bottomNav: NavItemData[] = [
  { id: 'analytics', title: 'Analytics', icon: <AnalyticsIcon />, path: '/analytics' },
  { id: 'settings', title: 'Settings', icon: <SettingsIcon />, path: '/settings' },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path?: string) => {
    if (!path) return false;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const handleClick = (path?: string) => {
    if (path) navigate(path);
  };

  const renderNavItem = (item: NavItemData) => (
    <button
      key={item.id}
      className={`nav-item${isActive(item.path) ? ' active' : ''}`}
      onClick={() => handleClick(item.path)}
    >
      <span className="nav-icon">{item.icon}</span>
      <span>{item.title}</span>
    </button>
  );

  return (
    <div className="neo-sidebar">
      {/* NO logo section — nav items start directly at top per spec */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', marginTop: 4 }}>
        {/* Main nav items — no section label needed at very top */}
        {mainNav.map(renderNavItem)}

        {/* Sources Section */}
        <div className="nav-section-label">Sources</div>
        {sourceNav.map(renderNavItem)}
      </div>

      {/* Bottom Navigation */}
      <div>
        <div style={{ height: 1, background: 'var(--border-subtle)', margin: '8px 0' }} />
        {bottomNav.map(renderNavItem)}
        <div style={{ height: 8 }} />
      </div>
    </div>
  );
};
