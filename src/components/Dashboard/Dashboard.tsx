import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  Button,
  Tabs,
  Tab,
  Avatar,
  Divider,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  BookmarkBorder as BookmarkIcon,
  Bookmark as BookmarkFilledIcon,
  OpenInNew as OpenIcon,
  TrendingUp as TrendingIcon,
  Article as ArticleIcon,
  VideoLibrary as VideoIcon,
  Web as WebIcon,
  Refresh as RefreshIcon,
  Code as CodeIcon,
  Forum as ForumIcon,
} from '@mui/icons-material';
import { DatabaseContentItem, DatabaseStats } from '@/types';

export const Dashboard: React.FC = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(0);
  const [items, setItems] = useState<DatabaseContentItem[]>([]);
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [currentFilter, setCurrentFilter] = useState<Record<string, unknown>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const ITEMS_PER_PAGE = 50;

  const loadData = useCallback(
    async (filter?: Record<string, unknown>, append: boolean = false) => {
      try {
        if (!append) {
          setLoading(true);
          setItems([]);
        } else {
          setLoadingMore(true);
        }
        setError(null);

        const offset = append ? items.length : 0;
        const newFilter = { limit: ITEMS_PER_PAGE, offset, ...filter };
        setCurrentFilter(filter || {});

        const [itemsData, statsData] = await Promise.all([
          window.electronAPI?.data.getItems(newFilter) || [],
          append ? Promise.resolve(stats) : window.electronAPI?.data.getStats() || null,
        ]);

        if (append) {
          setItems((prev) => [...prev, ...itemsData]);
        } else {
          setItems(itemsData);
          setStats(statsData);
        }

        setHasMore(itemsData.length === ITEMS_PER_PAGE);
      } catch (err) {
        console.error('Error loading data:', err);
        setError('Failed to load data. Please try refreshing.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [items.length, stats]
  );

  const loadMore = useCallback(async () => {
    if (!loadingMore && !loading) {
      if (hasMore) {
        loadData(currentFilter, true);
      } else {
        setLoadingMore(true);
        try {
          const result = await window.electronAPI?.data.loadMore();
          if (result?.success && result.count > 0) {
            setHasMore(true);
            loadData(currentFilter, true);
          }
        } catch (err) {
          console.error('Error loading more from APIs:', err);
        } finally {
          setLoadingMore(false);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingMore, hasMore, loading, currentFilter, items.length]);

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.target as HTMLDivElement;
      const scrollBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
      if (scrollBottom < 200 && hasMore && !loadingMore && !loading) {
        loadMore();
      }
    },
    [loadMore, hasMore, loadingMore, loading]
  );

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      const result = await window.electronAPI?.data.refreshData();
      if (result?.success) {
        await loadData();
      } else {
        setError(result?.message || 'Failed to refresh data');
      }
    } catch (err) {
      console.error('Error refreshing data:', err);
      setError('Failed to refresh data');
    } finally {
      setRefreshing(false);
    }
  };

  const toggleBookmark = async (itemId: string) => {
    try {
      const item = items.find((i) => i.id === itemId);
      if (!item) return;
      const newBookmarked = !item.bookmarked;
      const success = await window.electronAPI?.data.updateBookmark(itemId, newBookmarked);
      if (success) {
        setItems((prev) =>
          prev.map((i) => (i.id === itemId ? { ...i, bookmarked: newBookmarked } : i))
        );
        if (stats) {
          setStats((prev) =>
            prev
              ? {
                  ...prev,
                  bookmarkedCount: prev.bookmarkedCount + (newBookmarked ? 1 : -1),
                }
              : null
          );
        }
      }
    } catch (err) {
      console.error('Error updating bookmark:', err);
    }
  };

  const openLink = useCallback((url: string) => {
    if (window.electronAPI) {
      window.electronAPI.shell.openExternal(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  useEffect(() => {
    const handleDataUpdate = () => {
      loadData();
    };
    if (window.electronAPI) {
      window.electronAPI.on('data:updated', handleDataUpdate);
    }
    return () => {
      if (window.electronAPI) {
        window.electronAPI.off('data:updated', handleDataUpdate);
      }
    };
    // loadData is stable via useCallback; include it to satisfy exhaustive-deps
  }, [loadData]);

  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/sources/')) {
      const source = path.split('/sources/')[1];
      if (source === 'arxiv') {
        setSourceFilter('arXiv');
        loadData({ source: 'arXiv' });
      } else if (source === 'news') {
        setSourceFilter(null);
        loadData({ content_type: 'news' });
      } else if (source === 'youtube' || source === 'videos') {
        setSourceFilter('YouTube');
        loadData({ content_type: 'video' });
      } else if (source === 'blogs') {
        setSourceFilter(null);
        loadData({ content_type: 'blog' });
      } else if (source === 'xcom') {
        setSourceFilter('X.com');
        loadData({ source: 'X.com' });
      } else if (source === 'github') {
        setSourceFilter('GitHub');
        loadData({ source: 'GitHub' });
      }
    } else if (path.includes('/topics/')) {
      setSourceFilter(null);
      loadData();
    } else {
      setSourceFilter(null);
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'paper':
        return <ArticleIcon sx={{ fontSize: 16 }} />;
      case 'video':
        return <VideoIcon sx={{ fontSize: 16 }} />;
      case 'code':
        return <CodeIcon sx={{ fontSize: 16 }} />;
      case 'social':
        return <ForumIcon sx={{ fontSize: 16 }} />;
      case 'news':
      case 'blog':
        return <WebIcon sx={{ fontSize: 16 }} />;
      default:
        return <ArticleIcon sx={{ fontSize: 16 }} />;
    }
  };

  const getImportanceColor = (importance: number): 'error' | 'warning' | 'info' | 'default' => {
    if (importance >= 8) return 'error';
    if (importance >= 6) return 'warning';
    if (importance >= 4) return 'info';
    return 'default';
  };

  const displayItems = items.filter((item) => {
    if (sourceFilter && item.source !== sourceFilter) return false;
    switch (activeTab) {
      case 0:
        return true;
      case 1:
        return item.content_type === 'paper';
      case 2:
        return (
          (item.content_type === 'news' || item.content_type === 'blog') &&
          item.source !== 'GitHub' &&
          item.source !== 'X.com' &&
          item.source !== 'Hacker News' &&
          !item.source.startsWith('r/')
        );
      case 3:
        return item.content_type === 'video';
      case 4:
        return item.content_type === 'code' || item.source === 'GitHub';
      case 5:
        return item.content_type === 'social' || item.source === 'X.com';
      case 6:
        return item.source.startsWith('r/') || item.source === 'Hacker News';
      case 7:
        return item.bookmarked;
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <CircularProgress size={48} />
        <Typography variant="h6" sx={{ color: 'var(--text-heading)' }}>
          Loading AI content...
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
          Collecting data from arXiv, news sources, and more
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => loadData()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ px: 3, pt: 2, pb: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="h4" fontWeight={600} sx={{ color: 'var(--text-heading)', mb: 0 }}>
            AI Intelligence Dashboard
          </Typography>
          <Button
            variant="outlined"
            onClick={handleRefresh}
            disabled={refreshing}
            startIcon={refreshing ? <CircularProgress size={16} /> : <RefreshIcon />}
            sx={{ minWidth: 120 }}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </Box>
        <Typography variant="body1" sx={{ color: 'var(--text-secondary)' }}>
          Stay updated with the latest AI research, news, and developments
        </Typography>
      </Box>

      {/* Quick Stats — Hero cards with ambient gradient mesh */}
      <Box sx={{ px: 3, py: 2 }}>
        <Grid container spacing={2}>
          {[
            {
              icon: <TrendingIcon />,
              value: stats?.totalItems || 0,
              label: 'Total Items',
              color: '#00d4ff',
            },
            {
              icon: <BookmarkIcon />,
              value: stats?.bookmarkedCount || 0,
              label: 'Bookmarked',
              color: '#ffb800',
            },
            {
              icon: <ArticleIcon />,
              value: stats?.byType?.paper || 0,
              label: 'Papers',
              color: '#00ff88',
            },
            { icon: <WebIcon />, value: stats?.byType?.news || 0, label: 'News', color: '#ff3366' },
          ].map((stat, i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Box
                className="hero-card"
                sx={{
                  p: 2.5,
                  textAlign: 'center',
                  cursor: 'default',
                }}
              >
                <Box sx={{ color: stat.color, mb: 1, display: 'flex', justifyContent: 'center' }}>
                  {React.cloneElement(stat.icon, { sx: { fontSize: 28 } })}
                </Box>
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 700,
                    color: 'var(--text-heading)',
                    mb: 0.5,
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {stat.value}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                  {stat.label}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Content Tabs */}
      <Box sx={{ px: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="All" />
          <Tab label="Papers" />
          <Tab label="News" />
          <Tab label="Videos" />
          <Tab label="GitHub" />
          <Tab label="X.com" />
          <Tab label="Community" />
          <Tab label="Saved" />
        </Tabs>
      </Box>

      {/* Content Grid with Infinite Scroll */}
      <Box
        ref={scrollContainerRef}
        onScroll={handleScroll}
        sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}
      >
        <Grid container spacing={2}>
          {displayItems.map((item) => (
            <Grid item xs={12} md={6} lg={4} key={item.id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button') === null) {
                    openLink(item.url);
                  }
                }}
              >
                {/* Thumbnail */}
                {item.thumbnail && (
                  <Box
                    component="img"
                    sx={{
                      height: 140,
                      width: '100%',
                      objectFit: 'cover',
                      borderBottom: '1px solid var(--glass-border)',
                    }}
                    src={item.thumbnail}
                    alt={item.title}
                  />
                )}

                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Source and Type */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Avatar sx={{ width: 22, height: 22, mr: 1 }}>
                      {getSourceIcon(item.content_type)}
                    </Avatar>
                    <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                      {item.source}
                    </Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Chip
                      size="small"
                      label={item.importance_score}
                      color={getImportanceColor(item.importance_score)}
                      variant="outlined"
                    />
                  </Box>

                  {/* Title */}
                  <Typography
                    variant="h6"
                    sx={{
                      fontSize: '0.95rem',
                      lineHeight: 1.3,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      color: 'var(--text-heading)',
                      mb: 0.5,
                      cursor: 'pointer',
                      '&:hover': {
                        color: 'var(--accent-cyan)',
                      },
                    }}
                    onClick={() => openLink(item.url)}
                  >
                    {item.title}
                  </Typography>

                  {/* Authors */}
                  {item.authors && (
                    <Typography
                      variant="caption"
                      sx={{ color: 'var(--text-muted)', mb: 0.5, display: 'block' }}
                    >
                      By {item.authors}
                    </Typography>
                  )}

                  {/* Description/Summary */}
                  <Typography
                    variant="body2"
                    sx={{
                      flexGrow: 1,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      mb: 1.5,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {item.summary || item.description}
                  </Typography>

                  {/* Categories */}
                  <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5, flexWrap: 'wrap' }}>
                    {item.categories.slice(0, 3).map((category) => (
                      <Chip
                        key={category}
                        size="small"
                        label={category}
                        variant="outlined"
                        sx={{ fontSize: '0.65rem', height: 20 }}
                      />
                    ))}
                  </Box>

                  <Divider sx={{ mb: 1.5 }} />

                  {/* Actions */}
                  <Box
                    sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Typography variant="caption" sx={{ color: 'var(--text-dim)' }}>
                      {new Date(item.published).toLocaleDateString()}
                    </Typography>
                    <Box>
                      <IconButton
                        size="small"
                        onClick={() => toggleBookmark(item.id)}
                        sx={{
                          color: item.bookmarked ? 'var(--warning)' : 'var(--text-dim)',
                          '&:hover': { color: 'var(--warning)' },
                        }}
                      >
                        {item.bookmarked ? (
                          <BookmarkFilledIcon sx={{ fontSize: 18 }} />
                        ) : (
                          <BookmarkIcon sx={{ fontSize: 18 }} />
                        )}
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => openLink(item.url)}
                        sx={{ color: 'var(--accent-cyan)' }}
                      >
                        <OpenIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {displayItems.length === 0 && !loading && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" sx={{ color: 'var(--text-secondary)', mb: 1 }}>
              No content found
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
              {items.length === 0
                ? "Click 'Refresh' to start collecting AI content from various sources"
                : 'Try adjusting your filters or check a different tab'}
            </Typography>
            {items.length === 0 && (
              <Button
                variant="contained"
                sx={{ mt: 2 }}
                onClick={handleRefresh}
                disabled={refreshing}
                startIcon={refreshing ? <CircularProgress size={16} /> : <RefreshIcon />}
              >
                {refreshing ? 'Starting Collection...' : 'Start Collecting'}
              </Button>
            )}
          </Box>
        )}

        {loadingMore && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={28} />
            <Typography
              variant="body2"
              sx={{ ml: 2, alignSelf: 'center', color: 'var(--text-muted)' }}
            >
              Loading more...
            </Typography>
          </Box>
        )}

        {!loadingMore && hasMore && displayItems.length > 0 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <Button variant="outlined" onClick={loadMore} disabled={loadingMore}>
              Load More
            </Button>
          </Box>
        )}

        {!hasMore && displayItems.length > 0 && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" sx={{ color: 'var(--text-dim)' }}>
              You&apos;ve reached the end ({displayItems.length} items)
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};
