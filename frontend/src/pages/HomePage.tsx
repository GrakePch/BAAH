import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LanguageIcon from '@mui/icons-material/Language';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { api } from '../api/client';
import type { HealthPayload, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';

interface Props {
  setMode: (mode: 'light' | 'dark' | 'system') => void;
  notify: (message: string) => void;
}

export default function HomePage({ setMode, notify }: Props) {
  const location = useLocation();
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [configs, setConfigs] = useState<string[]>([]);
  const [softwareConfig, setSoftwareConfig] = useState<Record<string, JsonValue>>({});
  const [texts, setTexts] = useState<I18nTexts>({});
  const [newName, setNewName] = useState('');
  const [copySource, setCopySource] = useState('');
  const [copyTarget, setCopyTarget] = useState('');
  const [versionMessage, setVersionMessage] = useState('');

  const load = async () => {
    const [healthPayload, configPayload, softwarePayload] = await Promise.all([api.health(), api.listConfigs(), api.getSoftwareConfig()]);
    setHealth(healthPayload);
    setConfigs(configPayload.configs);
    setSoftwareConfig(softwarePayload.softwareConfig);
    setTexts(softwarePayload.texts);
    setMode((softwarePayload.softwareConfig.DARK_MODE as 'light' | 'dark' | 'system') || 'system');
  };

  useEffect(() => {
    load().catch((error: Error) => notify(error.message));
  }, []);

  const saveSoftware = async (patch: Record<string, JsonValue>) => {
    const nextConfig = { ...softwareConfig, ...patch };
    setSoftwareConfig(nextConfig);
    await api.saveSoftwareConfig(nextConfig);
  };

  const createConfig = async () => {
    const result = await api.createConfig(newName);
    setNewName('');
    notify(t(texts, 'notice_success', `${result.name} created`));
    await load();
  };

  const copyConfig = async () => {
    const result = await api.copyConfig(copySource, copyTarget);
    setCopySource('');
    setCopyTarget('');
    notify(t(texts, 'notice_success', `${result.copiedFrom} copied to ${result.name}`));
    await load();
  };

  const checkVersion = async () => {
    const result = await api.checkVersion();
    setVersionMessage(result.message || result.version || t(texts, 'notice_no_new_version', 'No version information'));
  };

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(360px, 480px) 1fr' }, gap: 0, minHeight: 'calc(100vh - 53px)', bgcolor: 'background.default' }}>
      <Box sx={{ p: 3, borderRight: { lg: '1px solid' }, borderBottom: { xs: '1px solid', lg: 0 }, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Typography variant="h4" sx={{ fontSize: 28, fontWeight: 750, mb: 0.5 }}>
          BAAH {health?.version}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {health?.edition}
        </Typography>

        <Box sx={{ display: 'grid', gap: 2, maxWidth: 520 }}>
          <FormControl size="small">
            <InputLabel>{t(texts, 'text_language', 'Language')}</InputLabel>
            <Select
              label={t(texts, 'text_language', 'Language')}
              value={String(softwareConfig.LANGUAGE ?? 'zh_CN')}
              startAdornment={<LanguageIcon fontSize="small" sx={{ mr: 1 }} />}
              onChange={(event) => saveSoftware({ LANGUAGE: event.target.value }).catch((error: Error) => notify(error.message))}
            >
              <MenuItem value="zh_CN">中文</MenuItem>
              <MenuItem value="en_US">English</MenuItem>
              <MenuItem value="jp_JP">日本語</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small">
            <InputLabel>{t(texts, 'text_theme', 'Theme')}</InputLabel>
            <Select
              label={t(texts, 'text_theme', 'Theme')}
              value={String(softwareConfig.DARK_MODE ?? 'system')}
              startAdornment={<DarkModeIcon fontSize="small" sx={{ mr: 1 }} />}
              onChange={(event) => {
                const mode = event.target.value as 'light' | 'dark' | 'system';
                setMode(mode);
                saveSoftware({ DARK_MODE: mode }).catch((error: Error) => notify(error.message));
              }}
            >
              <MenuItem value="light">{t(texts, 'text_light', 'Light')}</MenuItem>
              <MenuItem value="dark">{t(texts, 'text_dark', 'Dark')}</MenuItem>
              <MenuItem value="system">{t(texts, 'text_system', 'System')}</MenuItem>
            </Select>
          </FormControl>

          <ButtonGroup variant="outlined">
            <Button href="https://github.com/sanmusen214/BAAH" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />}>
              GitHub
            </Button>
            <Button href="https://baah.sanmusen.top/" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />}>
              QA
            </Button>
            <Button onClick={checkVersion} startIcon={<RefreshIcon />}>
              {t(texts, 'button_check_version', 'Version')}
            </Button>
          </ButtonGroup>
          {versionMessage && <Typography color="text.secondary">{versionMessage}</Typography>}
        </Box>
      </Box>

      <Box sx={{ p: 3, display: 'grid', gap: 2, alignContent: 'start', bgcolor: 'background.default' }}>
        <Typography variant="h5" sx={{ fontWeight: 720 }}>
          {t(texts, 'config_file', 'Config files')}
        </Typography>
        <Box sx={{ display: 'grid', gap: 1 }}>
          {configs.map((config) => (
            <Box
              key={config}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                p: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
              }}
            >
              <Typography sx={{ fontWeight: 650 }}>{config}</Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button component={RouterLink} to={{ pathname: `/profile/${encodeURIComponent(config)}`, search: location.search }} variant="contained" size="small">
                  {t(texts, 'button_show', 'Open')}
                </Button>
                <Button size="small" startIcon={<ContentCopyIcon />} onClick={() => setCopySource(config)}>
                  {t(texts, 'button_copy', 'Copy')}
                </Button>
              </Box>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: 'flex', gap: 1, maxWidth: 520 }}>
          <TextField fullWidth size="small" label={t(texts, 'config_file', 'New config name')} value={newName} onChange={(event) => setNewName(event.target.value)} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => createConfig().catch((error: Error) => notify(error.message))}>
            {t(texts, 'button_add', 'Add')}
          </Button>
        </Box>
      </Box>

      <Dialog open={Boolean(copySource)} onClose={() => setCopySource('')} fullWidth maxWidth="xs">
        <DialogTitle>{t(texts, 'button_copy', 'Copy')} {copySource}</DialogTitle>
        <DialogContent>
          <TextField fullWidth sx={{ mt: 1 }} label={t(texts, 'config_file', 'New config name')} value={copyTarget} onChange={(event) => setCopyTarget(event.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCopySource('')}>{t(texts, 'button_hide', 'Cancel')}</Button>
          <Button variant="contained" onClick={() => copyConfig().catch((error: Error) => notify(error.message))}>
            {t(texts, 'button_save', 'Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
