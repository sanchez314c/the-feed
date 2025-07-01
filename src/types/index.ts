// Core data types for AIFEED application

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  preferences: UserPreferences;
  teams: string[];
  role: UserRole;
  createdAt: Date;
  lastActive: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  notifications: NotificationSettings;
  dashboard: DashboardSettings;
  sources: Record<string, boolean>;
  categories: string[];
}

export interface NotificationSettings {
  email: boolean;
  desktop: boolean;
  mobile: boolean;
  frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
  keywords: string[];
}

export interface DashboardSettings {
  layout: 'grid' | 'list' | 'timeline';
  density: 'comfortable' | 'compact';
  itemsPerPage: number;
  autoRefresh: boolean;
  refreshInterval: number; // in seconds
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  userId: string;
  items: string[]; // ContentItem IDs
  tags: string[];
  isPublic: boolean;
  collaborators: string[]; // User IDs
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'user' | 'admin' | 'moderator';

// UI State types
export interface AppState {
  user: User | null;
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  loading: boolean;
  error: string | null;
  notifications: Notification[];
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  actions?: NotificationAction[];
  duration?: number;
  persistent?: boolean;
  createdAt: Date;
}

export interface NotificationAction {
  label: string;
  action: () => void;
  variant?: 'text' | 'contained' | 'outlined';
}

// Database types — used by the active backend (realDataHandlers.ts)
export interface DatabaseContentItem {
  id: string;
  title: string;
  url: string;
  source: string;
  content_type: 'paper' | 'news' | 'blog' | 'video' | 'code' | 'social';
  description?: string;
  summary?: string;
  authors?: string;
  published: string;
  thumbnail?: string;
  categories: string[];
  keywords: string[];
  importance_score: number;
  channel?: string;
  bookmarked: boolean;
  is_read: boolean;
  processed_at: string;
}

export interface DatabaseStats {
  totalItems: number;
  byType: Record<string, number>;
  bySource: Record<string, number>;
  bookmarkedCount: number;
  readCount: number;
  lastUpdated: string;
}
