import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import {
  Tune as TuneIcon,
  Palette as PaletteIcon,
  NotificationsActive as NotifIcon,
  Key as KeyIcon,
} from '@mui/icons-material';

const placeholderCards = [
  {
    icon: <TuneIcon sx={{ fontSize: 32 }} />,
    title: 'Source Configuration',
    description: 'Enable or disable individual data sources and set refresh intervals.',
  },
  {
    icon: <KeyIcon sx={{ fontSize: 32 }} />,
    title: 'API Keys',
    description: 'Manage API keys for YouTube, News API, Twitter, and other providers.',
  },
  {
    icon: <PaletteIcon sx={{ fontSize: 32 }} />,
    title: 'Appearance',
    description: 'Customize layout density, font size, and dashboard preferences.',
  },
  {
    icon: <NotifIcon sx={{ fontSize: 32 }} />,
    title: 'Notifications',
    description: 'Configure desktop notifications for new high-importance content.',
  },
];

export const Settings: React.FC = () => {
  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      <Typography variant="h4" sx={{ color: 'var(--text-heading)', mb: 1, fontWeight: 600 }}>
        Settings
      </Typography>
      <Typography variant="body1" sx={{ color: 'var(--text-secondary)', mb: 3 }}>
        Application settings and preferences are planned for a future release.
      </Typography>

      <Grid container spacing={2}>
        {placeholderCards.map((card) => (
          <Grid item xs={12} sm={6} key={card.title}>
            <Box
              className="hero-card"
              sx={{
                p: 3,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
                opacity: 0.6,
              }}
            >
              <Box sx={{ color: 'var(--accent-cyan)', mt: 0.5 }}>{card.icon}</Box>
              <Box>
                <Typography
                  variant="h6"
                  sx={{ color: 'var(--text-heading)', fontSize: '0.95rem', mb: 0.5 }}
                >
                  {card.title}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                  {card.description}
                </Typography>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};
