import { Alert, CssBaseline, Snackbar, useMediaQuery } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { api } from '../api/client';
import type { ThemeMode } from '../config/configTypes';
import { normalizeThemeMode } from '../config/configUtils';
import MainLayout from '../layout/MainLayout';
import DailyPage from '../pages/DailyPage';
import ProfilePage from '../pages/ProfilePage';
import QuickPage from '../pages/QuickPage';
import AppShell from './AppShell';
import { createAppTheme } from './theme';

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
  const theme = useMemo(() => createAppTheme(resolvedMode), [resolvedMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppShell>
        <Routes>
          <Route element={<MainLayout setMode={setMode} notify={setNotice} />}>
            <Route path="/" element={<ProfilePage />} />
            <Route path="/profile/:name" element={<ProfilePage />} />
            <Route path="/daily/:name" element={<DailyPage />} />
            <Route path="/quick/:name" element={<QuickPage />} />
          </Route>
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
