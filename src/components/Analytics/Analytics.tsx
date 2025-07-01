import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import {
  TrendingUp as TrendingIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Timeline as TimelineIcon,
} from '@mui/icons-material';

const placeholderCards = [
  {
    icon: <TrendingIcon sx={{ fontSize: 32 }} />,
    title: 'Trending Topics',
    description: 'Track which AI topics are gaining momentum across your feed.',
  },
  {
    icon: <BarChartIcon sx={{ fontSize: 32 }} />,
    title: 'Source Breakdown',
    description: 'See how content is distributed across arXiv, news, GitHub, and more.',
  },
  {
    icon: <PieChartIcon sx={{ fontSize: 32 }} />,
    title: 'Reading Stats',
    description: 'Monitor your reading habits, bookmarks, and coverage.',
  },
  {
    icon: <TimelineIcon sx={{ fontSize: 32 }} />,
    title: 'Activity Timeline',
    description: 'Visualize content flow and collection frequency over time.',
  },
];

export const Analytics: React.FC = () => {
  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      <Typography variant="h4" sx={{ color: 'var(--text-heading)', mb: 1, fontWeight: 600 }}>
        Analytics & Insights
      </Typography>
      <Typography variant="body1" sx={{ color: 'var(--text-secondary)', mb: 3 }}>
        Content analytics and AI trend insights are planned for a future release.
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
