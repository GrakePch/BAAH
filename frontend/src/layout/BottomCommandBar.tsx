import BoltIcon from '@mui/icons-material/Bolt';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StopIcon from '@mui/icons-material/Stop';
import TerminalIcon from '@mui/icons-material/Terminal';
import { Box, Button, IconButton, Tab, Tabs, Tooltip } from '@mui/material';
import type { MainView } from '../config/configTypes';
import { BOTTOM_COMMAND_BAR_HEIGHT, LOG_PANEL_HEIGHT } from '../config/configUtils';
import { t, type I18nTexts } from '../i18n';

interface Props {
  activeView: MainView;
  canUseProfile: boolean;
  selectedConfigName: string;
  logsOpen: boolean;
  running: boolean;
  texts: I18nTexts;
  onViewChange: (view: MainView) => void;
  onRun: () => void;
  onStop: () => void;
  onToggleLogs: () => void;
  onOpenSettings: () => void;
}

export default function BottomCommandBar({ activeView, canUseProfile, selectedConfigName, logsOpen, running, texts, onViewChange, onRun, onStop, onToggleLogs, onOpenSettings }: Props) {
  return (
    <Box
      sx={{
        height: BOTTOM_COMMAND_BAR_HEIGHT,
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        px: 1.5,
        py: 0,
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr) auto auto', md: 'auto minmax(0, 1fr) auto auto' },
        gap: 1,
        alignItems: 'center',
        transform: logsOpen ? `translateY(-${LOG_PANEL_HEIGHT}px)` : 'translateY(0)',
        zIndex: (theme) => theme.zIndex.drawer + 1,
        transition: (theme) =>
          theme.transitions.create('transform', {
            duration: theme.transitions.duration.shorter,
            easing: theme.transitions.easing.easeInOut,
          }),
      }}
    >
      <Box sx={{ minWidth: 0, height: '100%', alignSelf: 'stretch', display: 'flex', justifyContent: { xs: 'center', md: 'flex-start' } }}>
        <Tabs
          value={activeView}
          onChange={(_, value: MainView) => onViewChange(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: '100%',
            height: '100%',
            maxWidth: '100%',
            '& .MuiTabs-scroller': {
              display: 'flex',
            },
            '& .MuiTabs-flexContainer': {
              height: '100%',
            },
            '& .MuiTabs-indicator': {
              top: 0,
              bottom: 'auto',
              height: 3,
              borderRadius: 999,
            },
            '& .MuiTab-root': {
              minHeight: '100%',
              height: '100%',
              px: 1.5,
              textTransform: 'none',
              fontWeight: 700,
            },
          }}
        >
          <Tab value="profile" icon={<InsertDriveFileOutlinedIcon />} iconPosition="start" label={selectedConfigName ? `${t(texts, 'config_file', 'Config')}: ${selectedConfigName}` : t(texts, 'config_file', 'Config files')} />
          <Tab value="daily" icon={<CalendarMonthIcon />} iconPosition="start" label={t(texts, 'setting_daily', 'Daily')} />
          <Tab value="quick" icon={<BoltIcon />} iconPosition="start" label={t(texts, 'config_quick_call_task', 'Quick')} />
        </Tabs>
      </Box>

      <Box sx={{ display: { xs: 'none', md: 'block' } }} />

      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: { xs: 'center', md: 'flex-end' } }}>
        <Tooltip title={t(texts, 'text_log', 'Log')}>
          <span>
            <IconButton color={logsOpen ? 'primary' : 'default'} disabled={!canUseProfile} onClick={onToggleLogs}>
              <TerminalIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={t(texts, 'button_setting', 'Settings')}>
          <span>
            <IconButton disabled={!canUseProfile} onClick={onOpenSettings}>
              <SettingsOutlinedIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'center', md: 'flex-end' } }}>
        {running ? (
          <Button variant="contained" color="error" startIcon={<StopIcon />} disabled={!canUseProfile} onClick={onStop}>
            {t(texts, 'text_stop', 'Stop')}
          </Button>
        ) : (
          <Button variant="contained" startIcon={<PlayArrowIcon />} disabled={!canUseProfile} onClick={onRun}>
            {t(texts, 'button_save_and_run_gui', 'Run')}
          </Button>
        )}
      </Box>
    </Box>
  );
}
