import React from 'react';
import { Box, IconButton, Tooltip, Badge, Typography } from '@mui/material';
import { Notifications as NotificationsIcon, Refresh as RefreshIcon } from '@mui/icons-material';

import { useAppStore } from '@/store/app';
import { SearchBar } from '@/components/SearchBar';

export const TopBar: React.FC = () => {
  const { notifications, addNotification } = useAppStore();

  const handleRefresh = () => {
    addNotification({
      type: 'info',
      title: 'Refreshing Data',
      message: 'Fetching latest AI content...',
      duration: 3000,
    });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        px: 3,
        py: 1.5,
        minHeight: 56,
        borderBottom: '1px solid var(--glass-border)',
        background: 'var(--gradient-header)',
      }}
    >
      {/* Title — gradient cyan-to-purple */}
      <Typography
        variant="h6"
        sx={{
          fontWeight: 700,
          fontSize: '1rem',
          background: 'linear-gradient(135deg, #00d4ff, #7b61ff)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          minWidth: 'fit-content',
        }}
      >
        AI Intelligence
      </Typography>

      {/* Search Bar */}
      <Box sx={{ flexGrow: 1, maxWidth: 500 }}>
        <SearchBar />
      </Box>

      {/* Spacer pushes actions to the right but leaves room for window controls */}
      <Box sx={{ flexGrow: 1 }} />

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Tooltip title="Refresh Content">
          <IconButton onClick={handleRefresh} size="small">
            <RefreshIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Notifications">
          <IconButton size="small">
            <Badge badgeContent={notifications.length} color="error" max={99}>
              <NotificationsIcon sx={{ fontSize: 20 }} />
            </Badge>
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
};
