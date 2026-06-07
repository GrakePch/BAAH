import { Alert, CssBaseline, Snackbar, useMediaQuery } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { api } from './api/client';
import AppShell from './components/AppShell';
import ConfigPanelPage from './pages/ConfigPanelPage';

type ThemeMode = 'light' | 'dark' | 'system';

function normalizeThemeMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}

export default function App() {
  const [mode, setMode] = useState<ThemeMode>('system');
  const [notice, setNotice] = useState<string>('');
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolvedMode: 'light' | 'dark' = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    let active = true;
    api
      .getSoftwareConfig()
      .then((payload) => {
        if (active) setMode(normalizeThemeMode(payload.softwareConfig.DARK_MODE));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const theme = useMemo(
    () =>
      createTheme({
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
      }),
    [resolvedMode],
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppShell>
        <Routes>
          <Route path="/" element={<ConfigPanelPage defaultView="profile" setMode={setMode} notify={setNotice} />} />
          <Route path="/profile/:name" element={<ConfigPanelPage defaultView="profile" setMode={setMode} notify={setNotice} />} />
          <Route path="/daily/:name" element={<ConfigPanelPage defaultView="daily" setMode={setMode} notify={setNotice} />} />
          <Route path="/quick/:name" element={<ConfigPanelPage defaultView="quick" setMode={setMode} notify={setNotice} />} />
          <Route path="/panel/:name" element={<LegacyPanelRedirect />} />
        </Routes>
      </AppShell>
      <Snackbar open={Boolean(notice)} autoHideDuration={3200} onClose={() => setNotice('')}>
        <Alert severity="info" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}

function LegacyPanelRedirect() {
  const params = useParams();
  const location = useLocation();
  const name = params.name ?? '';
  return <Navigate to={{ pathname: `/daily/${encodeURIComponent(name)}`, search: location.search }} replace />;
}
