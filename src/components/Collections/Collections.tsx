import React from 'react';
import { Box, Typography, Grid } from '@mui/material';
import {
  Folder as FolderIcon,
  FolderSpecial as FolderSpecialIcon,
  CreateNewFolder as CreateFolderIcon,
  Share as ShareIcon,
} from '@mui/icons-material';

const placeholderCards = [
  {
    icon: <CreateFolderIcon sx={{ fontSize: 32 }} />,
    title: 'Create Collections',
    description: 'Organize saved content into named collections for quick access.',
  },
  {
    icon: <FolderSpecialIcon sx={{ fontSize: 32 }} />,
    title: 'Smart Filters',
    description: 'Auto-populate collections based on keywords, sources, or importance.',
  },
  {
    icon: <FolderIcon sx={{ fontSize: 32 }} />,
    title: 'Nested Organization',
    description: 'Group related collections together with tags and categories.',
  },
  {
    icon: <ShareIcon sx={{ fontSize: 32 }} />,
    title: 'Export & Share',
    description: 'Export collections as reading lists or share them with your team.',
  },
];

export const Collections: React.FC = () => {
  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      <Typography variant="h4" sx={{ color: 'var(--text-heading)', mb: 1, fontWeight: 600 }}>
        Collections
      </Typography>
      <Typography variant="body1" sx={{ color: 'var(--text-secondary)', mb: 3 }}>
        Content collection management is planned for a future release.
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
