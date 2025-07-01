import React from 'react';
import { Box, Typography } from '@mui/material';

export const LoadingScreen: React.FC = () => {
  return (
    <div
      className="app-container"
      style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}
    >
      {/* Ambient gradient mesh — cyan + purple */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `
            radial-gradient(ellipse at 70% 70%, rgba(0, 212, 255, 0.08) 0%, transparent 50%),
            radial-gradient(ellipse at 30% 30%, rgba(123, 97, 255, 0.06) 0%, transparent 50%),
            radial-gradient(ellipse at 50% 50%, rgba(0, 212, 255, 0.03) 0%, transparent 60%)
          `,
          pointerEvents: 'none',
          borderRadius: 'var(--radius-xl)',
        }}
      />

      {/* Scan line overlay */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            rgba(0, 212, 255, 0.008) 2px,
            rgba(0, 212, 255, 0.008) 4px
          )`,
          pointerEvents: 'none',
          borderRadius: 'var(--radius-xl)',
          zIndex: 1,
        }}
      />

      <Typography
        variant="h3"
        sx={{
          fontWeight: 700,
          letterSpacing: '4px',
          mb: 1,
          background: 'linear-gradient(135deg, #00d4ff, #7b61ff)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          position: 'relative',
          zIndex: 2,
        }}
      >
        AIFEED
      </Typography>

      <Typography
        sx={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.7rem',
          color: 'rgba(128, 128, 144, 0.6)',
          letterSpacing: '6px',
          textTransform: 'uppercase',
          mb: 4,
          position: 'relative',
          zIndex: 2,
        }}
      >
        Intelligence Dashboard
      </Typography>

      <Box
        sx={{
          width: 40,
          height: 40,
          border: '2px solid var(--glass-border)',
          borderTopColor: '#00d4ff',
          borderRightColor: '#7b61ff',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          mb: 2,
          position: 'relative',
          zIndex: 2,
          boxShadow: '0 0 20px rgba(0, 212, 255, 0.15)',
        }}
      />

      <Typography
        variant="body1"
        sx={{
          fontFamily: 'var(--font-mono)',
          fontSize: '0.75rem',
          letterSpacing: '1px',
          color: 'var(--text-muted)',
          textAlign: 'center',
          maxWidth: 300,
          position: 'relative',
          zIndex: 2,
        }}
      >
        Initializing systems...
      </Typography>
    </div>
  );
};
