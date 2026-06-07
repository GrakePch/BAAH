import { createTheme } from '@mui/material/styles';

export function createAppTheme(resolvedMode: 'light' | 'dark') {
  return createTheme({
    palette: {
      mode: resolvedMode,
      primary: { main: resolvedMode === 'dark' ? '#64b5f6' : '#1565c0' },
      secondary: { main: resolvedMode === 'dark' ? '#81c784' : '#2e7d32' },
      background:
        resolvedMode === 'dark'
          ? { default: '#101418', paper: '#171c22' }
          : { default: '#f5f7fb', paper: '#ffffff' },
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily: '"Segoe UI", "Noto Sans SC", Arial, sans-serif',
      button: { textTransform: 'none', letterSpacing: 0 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            colorScheme: resolvedMode,
            scrollbarColor: resolvedMode === 'dark' ? '#46515e #171c22' : '#b8c2cc #f5f7fb',
          },
          '*::-webkit-scrollbar': {
            width: 10,
            height: 10,
          },
          '*::-webkit-scrollbar-track': {
            backgroundColor: resolvedMode === 'dark' ? '#171c22' : '#f5f7fb',
          },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: resolvedMode === 'dark' ? '#46515e' : '#b8c2cc',
            borderRadius: 8,
            border: `2px solid ${resolvedMode === 'dark' ? '#171c22' : '#f5f7fb'}`,
          },
          '*::-webkit-scrollbar-thumb:hover': {
            backgroundColor: resolvedMode === 'dark' ? '#5b6876' : '#9aa7b4',
          },
        },
      },
    },
  });
}
