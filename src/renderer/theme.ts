import { createTheme, ThemeOptions } from '@mui/material/styles';

// ══════════════════════════════════════════════════════════════
// AIFEED — Neo-Noir Glass Monitor MUI Theme
// Primary: #00d4ff (cyan)  |  Secondary: #7b61ff (purple)
// ══════════════════════════════════════════════════════════════

const neoGlassColors = {
  bg: {
    void: '#0a0a0f',
    surface: '#12121a',
    card: '#14141e',
    cardHover: '#1a1a26',
    sidebar: '#0c0c14',
    tertiary: '#181822',
    input: '#181822',
  },
  text: {
    primary: '#e0e0e0',
    secondary: '#808090',
    muted: '#585868',
    dim: '#404050',
    heading: '#f0f0f5',
    accent: '#00d4ff',
    inverse: '#0a0a0f',
  },
  accent: {
    cyan: '#00d4ff',
    cyanHover: '#00b8e0',
    cyanDim: 'rgba(0, 212, 255, 0.12)',
    purple: '#7b61ff',
    purpleDim: 'rgba(123, 97, 255, 0.12)',
  },
  status: {
    success: '#00ff88',
    warning: '#ffb800',
    error: '#ff3366',
    info: '#00d4ff',
  },
  border: {
    subtle: 'rgba(255, 255, 255, 0.06)',
    light: 'rgba(255, 255, 255, 0.10)',
  },
};

// Layered shadow system with cyan glow
const shadows = {
  card: '0 2px 4px rgba(0,0,0,0.2), 0 4px 12px rgba(0,0,0,0.25), 0 8px 24px rgba(0,0,0,0.2)',
  cardHover:
    '0 4px 8px rgba(0,0,0,0.25), 0 8px 24px rgba(0,0,0,0.3), 0 0 20px rgba(0, 212, 255, 0.15)',
  sm: '0 1px 2px rgba(0,0,0,0.25), 0 2px 4px rgba(0,0,0,0.2)',
  md: '0 2px 4px rgba(0,0,0,0.25), 0 4px 8px rgba(0,0,0,0.25), 0 8px 16px rgba(0,0,0,0.2)',
  lg: '0 4px 8px rgba(0,0,0,0.25), 0 8px 16px rgba(0,0,0,0.25), 0 16px 32px rgba(0,0,0,0.25)',
  glow: '0 0 16px rgba(0, 212, 255, 0.15)',
  glowStrong: '0 0 24px rgba(0, 212, 255, 0.25)',
};

const commonThemeOptions: ThemeOptions = {
  typography: {
    fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 700,
      lineHeight: 1.2,
      color: neoGlassColors.text.heading,
    },
    h2: { fontSize: '2rem', fontWeight: 600, lineHeight: 1.3, color: neoGlassColors.text.heading },
    h3: {
      fontSize: '1.5rem',
      fontWeight: 600,
      lineHeight: 1.4,
      color: neoGlassColors.text.heading,
    },
    h4: {
      fontSize: '1.25rem',
      fontWeight: 600,
      lineHeight: 1.4,
      color: neoGlassColors.text.heading,
    },
    h5: {
      fontSize: '1.125rem',
      fontWeight: 600,
      lineHeight: 1.5,
      color: neoGlassColors.text.heading,
    },
    h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.5, color: neoGlassColors.text.heading },
    body1: { fontSize: '0.875rem', lineHeight: 1.6, color: neoGlassColors.text.primary },
    body2: { fontSize: '0.75rem', lineHeight: 1.5, color: neoGlassColors.text.secondary },
    caption: { color: neoGlassColors.text.muted },
    button: { textTransform: 'none', fontWeight: 500 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: 'transparent',
          color: neoGlassColors.text.primary,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '8px 20px',
          fontWeight: 500,
          textTransform: 'none' as const,
          transition: 'all 0.2s ease',
        },
        contained: {
          background: `linear-gradient(135deg, ${neoGlassColors.accent.cyan}, ${neoGlassColors.accent.purple})`,
          color: '#ffffff',
          boxShadow: 'none',
          '&:hover': {
            background: `linear-gradient(135deg, ${neoGlassColors.accent.cyanHover}, ${neoGlassColors.accent.purple})`,
            transform: 'translateY(-1px)',
            boxShadow: shadows.glowStrong,
          },
        },
        outlined: {
          borderColor: neoGlassColors.border.light,
          color: neoGlassColors.text.secondary,
          background: 'rgba(255, 255, 255, 0.04)',
          backdropFilter: 'blur(10px)',
          '&:hover': {
            borderColor: neoGlassColors.accent.cyan,
            background: 'rgba(0, 212, 255, 0.06)',
            color: neoGlassColors.text.primary,
          },
        },
        text: {
          color: neoGlassColors.text.muted,
          '&:hover': {
            color: neoGlassColors.text.primary,
            background: 'rgba(255, 255, 255, 0.03)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.04)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${neoGlassColors.border.subtle}`,
          borderRadius: 12,
          boxShadow: shadows.card,
          position: 'relative' as const,
          overflow: 'hidden' as const,
          transition: 'all 0.2s ease',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
            pointerEvents: 'none',
            zIndex: 1,
          },
          '&:hover': {
            borderColor: neoGlassColors.border.light,
            transform: 'translateY(-2px)',
            boxShadow: shadows.cardHover,
          },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: 20,
          '&:last-child': { paddingBottom: 20 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.04)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${neoGlassColors.border.subtle}`,
          borderRadius: 12,
          boxShadow: shadows.card,
          color: neoGlassColors.text.primary,
          position: 'relative' as const,
          overflow: 'hidden' as const,
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '1px',
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
            pointerEvents: 'none',
            zIndex: 1,
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: 'transparent',
          boxShadow: 'none',
          borderBottom: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: neoGlassColors.bg.sidebar,
          borderRight: `1px solid ${neoGlassColors.border.subtle}`,
          borderRadius: 0,
          color: neoGlassColors.text.secondary,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          color: neoGlassColors.text.secondary,
          borderLeft: '3px solid transparent',
          transition: 'all 0.2s ease',
          '&:hover': {
            background: 'rgba(255, 255, 255, 0.03)',
            color: neoGlassColors.text.primary,
          },
          '&.Mui-selected': {
            color: neoGlassColors.accent.cyan,
            background: neoGlassColors.accent.cyanDim,
            borderLeftColor: neoGlassColors.accent.cyan,
            '&:hover': {
              background: neoGlassColors.accent.cyanDim,
            },
          },
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: {
          color: 'inherit',
          minWidth: 36,
        },
      },
    },
    MuiListItemText: {
      styleOverrides: {
        primary: {
          fontSize: '0.875rem',
          color: 'inherit',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
          fontSize: '0.75rem',
          height: 24,
          border: `1px solid ${neoGlassColors.border.subtle}`,
          background: 'rgba(255, 255, 255, 0.03)',
          color: neoGlassColors.text.secondary,
        },
        outlined: {
          borderColor: neoGlassColors.border.light,
          background: 'transparent',
        },
        colorError: {
          background: 'rgba(255, 51, 102, 0.12)',
          color: neoGlassColors.status.error,
          borderColor: 'rgba(255, 51, 102, 0.2)',
        },
        colorWarning: {
          background: 'rgba(255, 184, 0, 0.12)',
          color: neoGlassColors.status.warning,
          borderColor: 'rgba(255, 184, 0, 0.2)',
        },
        colorInfo: {
          background: 'rgba(0, 212, 255, 0.12)',
          color: neoGlassColors.status.info,
          borderColor: 'rgba(0, 212, 255, 0.2)',
        },
        colorSuccess: {
          background: 'rgba(0, 255, 136, 0.12)',
          color: neoGlassColors.status.success,
          borderColor: 'rgba(0, 255, 136, 0.2)',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            background: 'rgba(255, 255, 255, 0.03)',
            backdropFilter: 'blur(10px)',
            borderRadius: 10,
            color: neoGlassColors.text.primary,
            '& fieldset': {
              borderColor: neoGlassColors.border.subtle,
            },
            '&:hover fieldset': {
              borderColor: neoGlassColors.border.light,
            },
            '&.Mui-focused fieldset': {
              borderColor: neoGlassColors.accent.cyan,
              boxShadow: shadows.glow,
            },
          },
          '& .MuiInputLabel-root': {
            color: neoGlassColors.text.muted,
            '&.Mui-focused': {
              color: neoGlassColors.accent.cyan,
            },
          },
          '& .MuiInputBase-input::placeholder': {
            color: neoGlassColors.text.dim,
            opacity: 1,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.03)',
          borderRadius: 10,
          color: neoGlassColors.text.primary,
          '& fieldset': {
            borderColor: neoGlassColors.border.subtle,
          },
          '&:hover fieldset': {
            borderColor: neoGlassColors.border.light,
          },
          '&.Mui-focused fieldset': {
            borderColor: neoGlassColors.accent.cyan,
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.03)',
          color: neoGlassColors.text.primary,
        },
        icon: {
          color: neoGlassColors.text.muted,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          background: 'rgba(18, 18, 26, 0.95)',
          backdropFilter: 'blur(20px)',
          border: `1px solid ${neoGlassColors.border.subtle}`,
          borderRadius: 10,
          boxShadow: shadows.lg,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          color: neoGlassColors.text.secondary,
          '&:hover': {
            background: 'rgba(255, 255, 255, 0.03)',
            color: neoGlassColors.text.primary,
          },
          '&.Mui-selected': {
            background: neoGlassColors.accent.cyanDim,
            color: neoGlassColors.accent.cyan,
            '&:hover': {
              background: neoGlassColors.accent.cyanDim,
            },
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: 40,
        },
        indicator: {
          background: `linear-gradient(90deg, ${neoGlassColors.accent.cyan}, ${neoGlassColors.accent.purple})`,
          height: 2,
          borderRadius: 1,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          color: neoGlassColors.text.muted,
          textTransform: 'none' as const,
          fontWeight: 500,
          fontSize: '0.875rem',
          minHeight: 40,
          padding: '8px 16px',
          transition: 'color 0.2s ease',
          '&:hover': {
            color: neoGlassColors.text.primary,
          },
          '&.Mui-selected': {
            color: neoGlassColors.accent.cyan,
          },
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: neoGlassColors.border.subtle,
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          background: 'rgba(0, 212, 255, 0.12)',
          color: neoGlassColors.accent.cyan,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: neoGlassColors.text.muted,
          transition: 'all 0.2s ease',
          '&:hover': {
            color: neoGlassColors.accent.cyan,
            background: 'rgba(0, 212, 255, 0.08)',
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          border: '1px solid',
          backdropFilter: 'blur(10px)',
        },
        standardError: {
          background: 'rgba(255, 51, 102, 0.1)',
          borderColor: 'rgba(255, 51, 102, 0.2)',
          color: neoGlassColors.status.error,
        },
        standardWarning: {
          background: 'rgba(255, 184, 0, 0.1)',
          borderColor: 'rgba(255, 184, 0, 0.2)',
          color: neoGlassColors.status.warning,
        },
        standardInfo: {
          background: 'rgba(0, 212, 255, 0.1)',
          borderColor: 'rgba(0, 212, 255, 0.2)',
          color: neoGlassColors.status.info,
        },
        standardSuccess: {
          background: 'rgba(0, 255, 136, 0.1)',
          borderColor: 'rgba(0, 255, 136, 0.2)',
          color: neoGlassColors.status.success,
        },
        filledError: {
          background: 'linear-gradient(135deg, rgba(255,51,102,0.9), rgba(220,38,38,0.9))',
          border: '1px solid rgba(255,51,102,0.5)',
        },
        filledWarning: {
          background: 'linear-gradient(135deg, rgba(255,184,0,0.9), rgba(217,119,6,0.9))',
          border: '1px solid rgba(255,184,0,0.5)',
        },
        filledInfo: {
          background: `linear-gradient(135deg, rgba(0,212,255,0.9), rgba(123,97,255,0.9))`,
          border: '1px solid rgba(0,212,255,0.5)',
        },
        filledSuccess: {
          background: 'linear-gradient(135deg, rgba(0,255,136,0.9), rgba(0,212,255,0.9))',
          border: '1px solid rgba(0,255,136,0.5)',
        },
      },
    },
    MuiBadge: {
      styleOverrides: {
        colorError: {
          background: neoGlassColors.status.error,
        },
      },
    },
    MuiCircularProgress: {
      styleOverrides: {
        root: {
          color: neoGlassColors.accent.cyan,
        },
      },
    },
    MuiSnackbar: {
      styleOverrides: {
        root: {
          '& .MuiPaper-root': {
            borderRadius: 12,
            boxShadow: shadows.lg,
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          background: 'rgba(18, 18, 26, 0.95)',
          backdropFilter: 'blur(10px)',
          color: neoGlassColors.text.primary,
          fontSize: '0.75rem',
          borderRadius: 6,
          border: `1px solid ${neoGlassColors.border.subtle}`,
          boxShadow: shadows.md,
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: neoGlassColors.text.dim,
          '&.Mui-checked': {
            color: neoGlassColors.accent.cyan,
          },
        },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        label: {
          color: neoGlassColors.text.secondary,
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: neoGlassColors.text.muted,
          '&.Mui-focused': {
            color: neoGlassColors.accent.cyan,
          },
        },
      },
    },
    MuiPopper: {
      styleOverrides: {
        root: {
          '& .MuiPaper-root': {
            background: 'rgba(18, 18, 26, 0.95)',
            backdropFilter: 'blur(20px)',
            border: `1px solid ${neoGlassColors.border.subtle}`,
          },
        },
      },
    },
    MuiCollapse: {
      styleOverrides: {
        root: {
          background: 'transparent',
        },
      },
    },
  },
};

// The Neo-Noir Glass Monitor theme
export const neoGlassTheme = createTheme({
  ...commonThemeOptions,
  palette: {
    mode: 'dark',
    primary: {
      main: neoGlassColors.accent.cyan,
      light: '#33ddff',
      dark: neoGlassColors.accent.cyanHover,
      contrastText: '#ffffff',
    },
    secondary: {
      main: neoGlassColors.accent.purple,
      light: '#9580ff',
      dark: '#6344e0',
    },
    error: {
      main: neoGlassColors.status.error,
      light: '#ff6688',
      dark: '#cc2255',
    },
    warning: {
      main: neoGlassColors.status.warning,
      light: '#ffc933',
      dark: '#cc9400',
    },
    success: {
      main: neoGlassColors.status.success,
      light: '#33ffaa',
      dark: '#00cc66',
    },
    info: {
      main: neoGlassColors.status.info,
      light: '#33ddff',
      dark: '#00a8cc',
    },
    background: {
      default: 'transparent',
      paper: neoGlassColors.bg.card,
    },
    text: {
      primary: neoGlassColors.text.primary,
      secondary: neoGlassColors.text.secondary,
      disabled: neoGlassColors.text.dim,
    },
    divider: neoGlassColors.border.subtle,
    action: {
      active: neoGlassColors.text.secondary,
      hover: 'rgba(255, 255, 255, 0.03)',
      selected: neoGlassColors.accent.cyanDim,
      disabled: neoGlassColors.text.dim,
      disabledBackground: 'rgba(255, 255, 255, 0.03)',
    },
  },
});
