import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { useConfig } from '../config/ConfigContext';
import { stripConfigExtension } from '../config/configUtils';
import { t } from '../i18n';

export default function ProfilePage() {
  const { health, configs, selectedName, texts, versionMessage, selectConfig, openCreateConfig, copyProfile, checkVersion } = useConfig();

  return (
    <Box sx={{ minHeight: '100%', display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '360px minmax(0, 1fr)' }, bgcolor: 'background.default' }}>
      <Box sx={{ p: 2.5, borderRight: { lg: '1px solid' }, borderBottom: { xs: '1px solid', lg: 0 }, borderColor: 'divider', bgcolor: 'background.paper', display: 'grid', gap: 2, alignContent: 'start' }}>
        <Box>
          <Typography variant="h4" sx={{ fontSize: 28, fontWeight: 760 }}>
            BAAH {health?.version}
          </Typography>
          <Typography color="text.secondary">{health?.edition}</Typography>
        </Box>
        <Box sx={{ display: 'grid', gap: 1 }}>
          <Button fullWidth variant="outlined" href="https://github.com/sanmusen214/BAAH" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />} sx={{ justifyContent: 'flex-start' }}>
            GitHub
          </Button>
          <Button fullWidth variant="outlined" href="https://baah.sanmusen.top/" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />} sx={{ justifyContent: 'flex-start' }}>
            QA
          </Button>
          <Button fullWidth variant="outlined" onClick={checkVersion} startIcon={<RefreshIcon />} sx={{ justifyContent: 'flex-start' }}>
            {t(texts, 'button_check_version', 'Version')}
          </Button>
        </Box>
        {versionMessage && <Typography color="text.secondary">{versionMessage}</Typography>}

        <Box sx={{ display: 'grid', gap: 1.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 740 }}>
            {t(texts, 'config_file', 'Config files')}
          </Typography>
          <Box sx={{ display: 'grid', gap: 0.75 }}>
            {configs.map((config) => {
              const selected = config === selectedName;
              const displayName = stripConfigExtension(config);
              return (
                <Box
                  key={config}
                  onClick={() => selectConfig(config)}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    alignItems: 'center',
                    gap: 1,
                    p: 1.25,
                    border: '1px solid',
                    borderColor: selected ? 'primary.main' : 'divider',
                    borderRadius: 1,
                    bgcolor: selected ? 'action.selected' : 'background.default',
                    cursor: 'pointer',
                  }}
                >
                  <Typography sx={{ minWidth: 0, fontWeight: 700, overflowWrap: 'anywhere', color: selected ? 'primary.main' : 'text.primary' }}>{displayName}</Typography>
                  <Tooltip title={t(texts, 'button_copy', 'Copy')}>
                    <IconButton
                      size="small"
                      aria-label={`${t(texts, 'button_copy', 'Copy')} ${displayName}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        copyProfile(config);
                      }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            })}
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateConfig} sx={{ justifySelf: 'start' }}>
            {t(texts, 'button_add', 'Add')}
          </Button>
        </Box>
      </Box>

      <Box sx={{ p: 2.5 }} />
    </Box>
  );
}
