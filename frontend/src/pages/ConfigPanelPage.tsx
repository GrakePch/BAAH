import AddIcon from '@mui/icons-material/Add';
import BoltIcon from '@mui/icons-material/Bolt';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StopIcon from '@mui/icons-material/Stop';
import TerminalIcon from '@mui/icons-material/Terminal';
import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { api, taskLogStreamUrl } from '../api/client';
import type { ConfigDetail, ConfigSection, FieldSchema, HealthPayload, JsonValue, TaskStatusItem } from '../api/types';
import LogPanel from '../components/LogPanel';
import SectionEditor, { sectionDescription } from '../components/SectionEditor';
import { t, type I18nTexts } from '../i18n';

type MainView = 'profile' | 'daily' | 'quick';
type ThemeMode = 'light' | 'dark' | 'system';

interface Props {
  defaultView: MainView;
  setMode: (mode: ThemeMode) => void;
  notify: (message: string) => void;
}

const MAIN_SECTION_IDS = new Set(['task_order', 'quick_run']);
const GLOBAL_SETTINGS_SECTION_ID = 'global_settings';
const BOTTOM_COMMAND_BAR_HEIGHT = 64;
const LOG_PANEL_HEIGHT = 224;
const TASK_SETTING_SECTION_BY_TASK: Record<string, string> = {
  登录游戏: 'login',
  咖啡馆: 'cafe',
  咖啡馆只摸头: 'cafe',
  课程表: 'timetable',
  制造: 'craft',
  商店: 'shop',
  购买AP: 'buy_ap',
  悬赏通缉: 'wanted',
  特殊任务: 'special',
  学园交流会: 'exchange',
  活动关卡: 'event',
  战术测试: 'exam',
  总力战: 'assault',
  大决战: 'grand_assault',
  一键扫荡: 'oneclick_raid',
  困难关卡: 'hard',
  普通关卡: 'normal',
  自定义任务: 'user_task',
  普通推图: 'explore',
  困难推图: 'explore',
};

export default function ConfigPanelPage({ defaultView, setMode, notify }: Props) {
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const paramName = params.name ? decodeURIComponent(params.name) : '';
  const theme = useTheme();
  const fullScreenSettings = useMediaQuery(theme.breakpoints.down('md'));
  const [activeView, setActiveView] = useState<MainView>(defaultView);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [configs, setConfigs] = useState<string[]>([]);
  const [selectedName, setSelectedName] = useState(paramName);
  const [detail, setDetail] = useState<ConfigDetail | null>(null);
  const [task, setTask] = useState<TaskStatusItem | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [texts, setTexts] = useState<I18nTexts>({});
  const [softwareConfig, setSoftwareConfig] = useState<Record<string, JsonValue>>({});
  const [softwareFields, setSoftwareFields] = useState<FieldSchema[]>([]);
  const [newName, setNewName] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [copySource, setCopySource] = useState('');
  const [copyTarget, setCopyTarget] = useState('');
  const [versionMessage, setVersionMessage] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedSettingId, setSelectedSettingId] = useState('');
  const [logsOpen, setLogsOpen] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [autoSaveRevision, setAutoSaveRevision] = useState(0);
  const [autoSaveTargetName, setAutoSaveTargetName] = useState('');
  const autoSaveRevisionRef = useRef(0);
  const detailRef = useRef<ConfigDetail | null>(null);

  const uiTexts = detail?.texts ?? texts;
  const sections = detail?.schema.sections ?? [];
  const dailySection = sections.find((section) => section.id === 'task_order');
  const quickSection = sections.find((section) => section.id === 'quick_run');
  const settingsSections = useMemo(() => buildSettingsSections(sections, uiTexts), [sections, uiTexts]);
  const selectedSetting = settingsSections.find((section) => section.id === selectedSettingId) ?? settingsSections[0];
  const selectedConfigDisplayName = stripConfigExtension(selectedName);
  const taskActive = isTaskActive(task);

  const loadShell = async () => {
    const [healthPayload, configPayload, softwarePayload] = await Promise.all([api.health(), api.listConfigs(), api.getSoftwareConfig()]);
    setHealth(healthPayload);
    setConfigs(configPayload.configs);
    setSoftwareConfig(softwarePayload.softwareConfig);
    setSoftwareFields(softwarePayload.schema.fields);
    setTexts(softwarePayload.texts);
    setMode(normalizeThemeMode(softwarePayload.softwareConfig.DARK_MODE));
  };

  useEffect(() => {
    loadShell().catch((error: Error) => notify(error.message));
  }, []);

  useEffect(() => {
    detailRef.current = detail;
  }, [detail]);

  useEffect(() => {
    if (!paramName) return;
    setSelectedName(paramName);
    setActiveView(defaultView);
  }, [paramName, defaultView]);

  useEffect(() => {
    if (!selectedName) {
      setDetail(null);
      setTask(null);
      setLogs([]);
      return;
    }
    let active = true;
    setLoadingDetail(true);
    Promise.all([api.getConfig(selectedName), api.taskStatus(selectedName)])
      .then(([configDetail, statusPayload]) => {
        if (!active) return;
        setDetail(configDetail);
        setSoftwareConfig(configDetail.softwareConfig);
        setTask(statusPayload.tasks[0] ?? null);
        setSelectedSettingId((current) => (current === GLOBAL_SETTINGS_SECTION_ID || configDetail.schema.sections.some((section) => section.id === current) ? current : GLOBAL_SETTINGS_SECTION_ID));
      })
      .catch((error: Error) => notify(error.message))
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [selectedName]);

  useEffect(() => {
    if (!selectedName) return;
    setLogs([]);
    const events = new EventSource(taskLogStreamUrl(selectedName));
    events.addEventListener('log', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as { line: string };
      setLogs((current) => [...current.slice(-999), payload.line]);
      if (isTaskTerminalLog(payload.line)) {
        api
          .taskStatus(selectedName)
          .then((statusPayload) => setTask(statusPayload.tasks[0] ?? null))
          .catch((error: Error) => notify(error.message));
      }
    });
    return () => events.close();
  }, [selectedName, notify]);

  useEffect(() => {
    if (!autoSaveRevision || !selectedName || autoSaveTargetName !== selectedName) return;
    const revision = autoSaveRevision;
    const timeout = window.setTimeout(() => {
      const snapshot = detailRef.current;
      if (!snapshot) return;
      const snapshotName = selectedName;
      api
        .saveConfig(snapshotName, snapshot.config, snapshot.softwareConfig)
        .then((saved) => {
          if (autoSaveRevisionRef.current !== revision || detailRef.current?.name !== snapshotName) return;
          setDetail(saved);
          setSoftwareConfig(saved.softwareConfig);
        })
        .catch((error: Error) => notify(error.message));
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [autoSaveRevision, autoSaveTargetName, selectedName]);

  const markDirty = () => {
    if (!selectedName) return;
    autoSaveRevisionRef.current += 1;
    setAutoSaveTargetName(selectedName);
    setAutoSaveRevision(autoSaveRevisionRef.current);
  };

  const selectConfig = (name: string) => {
    setSelectedName(name);
    setActiveView('profile');
    navigate(configViewPath('profile', name, location.search));
  };

  const changeView = (view: MainView) => {
    setActiveView(view);
    if (selectedName) navigate(configViewPath(view, selectedName, location.search));
  };

  const updateField = (key: string, value: JsonValue) => {
    setDetail((current) => (current ? { ...current, config: { ...current.config, [key]: value } } : current));
    markDirty();
  };

  const updateSoftwareField = (key: string, value: JsonValue) => {
    setSoftwareConfig((current) => ({ ...current, [key]: value }));
    setDetail((current) => (current ? { ...current, softwareConfig: { ...current.softwareConfig, [key]: value } } : current));
    if (key === 'DARK_MODE') setMode(normalizeThemeMode(value));
    markDirty();
  };

  const save = async (silent = false) => {
    if (!selectedName || !detail) return null;
    const saved = await api.saveConfig(selectedName, detail.config, detail.softwareConfig);
    setDetail(saved);
    setSoftwareConfig(saved.softwareConfig);
    if (!silent) notify(t(saved.texts, 'notice_success', 'Saved'));
    return saved;
  };

  const run = async (taskName?: string) => {
    if (!selectedName) {
      notify(t(uiTexts, 'config_select_profile_first', 'Select a profile first'));
      return;
    }
    await save(true);
    const status = await api.runTask(selectedName, taskName);
    setTask(status.tasks[0] ?? null);
  };

  const stop = async () => {
    if (!selectedName) return;
    const status = await api.stopTask(selectedName);
    setTask(status.tasks[0] ?? null);
  };

  const createConfig = async () => {
    const result = await api.createConfig(newName);
    setNewName('');
    setCreateOpen(false);
    selectConfig(result.name);
    await loadShell();
    notify(t(uiTexts, 'notice_success', `${result.name} created`));
  };

  const copyConfig = async () => {
    const result = await api.copyConfig(copySource, copyTarget);
    setCopySource('');
    setCopyTarget('');
    selectConfig(result.name);
    await loadShell();
    notify(t(uiTexts, 'notice_success', `${result.copiedFrom} copied to ${result.name}`));
  };

  const closeCreateDialog = () => {
    setCreateOpen(false);
    setNewName('');
  };

  const closeCopyDialog = () => {
    setCopySource('');
    setCopyTarget('');
  };

  const checkVersion = async () => {
    const result = await api.checkVersion();
    setVersionMessage(result.message || result.version || t(uiTexts, 'notice_no_new_version', 'No version information'));
  };

  const openTaskSettings = (taskName: string) => {
    const section = findTaskSettingSection(taskName, settingsSections, uiTexts);
    if (!section) {
      notify(`${taskName}: no settings page`);
      return;
    }
    setSelectedSettingId(section.id);
    setSettingsOpen(true);
  };

  const canOpenTaskSettings = (taskName: string) => Boolean(findTaskSettingSection(taskName, settingsSections, uiTexts));

  return (
    <Box sx={{ height: '100vh', minHeight: 0, bgcolor: 'background.default' }}>
      <Box sx={{ height: '100%', minHeight: 0, overflow: 'auto', pb: `${BOTTOM_COMMAND_BAR_HEIGHT + (logsOpen ? LOG_PANEL_HEIGHT : 0)}px` }}>
        {activeView === 'profile' && (
          <ProfileView
            health={health}
            configs={configs}
            selectedName={selectedName}
            texts={uiTexts}
            versionMessage={versionMessage}
            onSelectProfile={selectConfig}
            onOpenCreateConfig={() => setCreateOpen(true)}
            onCopyProfile={setCopySource}
            onCheckVersion={() => checkVersion().catch((error: Error) => notify(error.message))}
          />
        )}
        {activeView === 'daily' && (
          <MainSectionView
            detail={detail}
            section={dailySection}
            loading={loadingDetail}
            title={t(uiTexts, 'setting_daily', 'Daily')}
            texts={uiTexts}
            softwareFields={softwareFields}
            onChange={updateField}
            onSoftwareChange={updateSoftwareField}
            onRunTask={(taskName) => run(taskName).catch((error: Error) => notify(error.message))}
            onOpenTaskSettings={openTaskSettings}
            canOpenTaskSettings={canOpenTaskSettings}
          />
        )}
        {activeView === 'quick' && (
          <MainSectionView
            detail={detail}
            section={quickSection}
            loading={loadingDetail}
            title={t(uiTexts, 'config_quick_call_task', 'Quick')}
            texts={uiTexts}
            softwareFields={softwareFields}
            onChange={updateField}
            onSoftwareChange={updateSoftwareField}
            onRunTask={(taskName) => run(taskName).catch((error: Error) => notify(error.message))}
            onOpenTaskSettings={openTaskSettings}
            canOpenTaskSettings={canOpenTaskSettings}
            hidePanelTitle
          />
        )}
      </Box>

      <BottomCommandBar
        activeView={activeView}
        canUseProfile={Boolean(selectedName && detail)}
        selectedConfigName={selectedConfigDisplayName}
        logsOpen={logsOpen}
        running={taskActive}
        texts={uiTexts}
        onViewChange={changeView}
        onRun={() => run().catch((error: Error) => notify(error.message))}
        onStop={() => stop().catch((error: Error) => notify(error.message))}
        onToggleLogs={() => setLogsOpen((current) => !current)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Box
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: LOG_PANEL_HEIGHT,
          overflow: 'hidden',
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          transform: logsOpen ? 'translateY(0)' : `translateY(${LOG_PANEL_HEIGHT}px)`,
          pointerEvents: logsOpen ? 'auto' : 'none',
          zIndex: (theme) => theme.zIndex.drawer,
          transition: (theme) =>
            theme.transitions.create('transform', {
              duration: theme.transitions.duration.shorter,
              easing: theme.transitions.easing.easeInOut,
            }),
        }}
      >
        <Box
          sx={{
            height: LOG_PANEL_HEIGHT,
          }}
        >
          <LogPanel logs={logs} showTitle={false} autoScroll={logsOpen} />
        </Box>
      </Box>

      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} fullScreen={fullScreenSettings} fullWidth maxWidth="lg" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          <Typography component="span" variant="h6" sx={{ fontWeight: 740 }}>
            {t(uiTexts, 'button_setting', 'Settings')}
          </Typography>
          <Tooltip title={t(uiTexts, 'button_hide', 'Close')}>
            <IconButton edge="end" onClick={() => setSettingsOpen(false)} aria-label={t(uiTexts, 'button_hide', 'Close')}>
              <CloseIcon />
            </IconButton>
          </Tooltip>
        </DialogTitle>
        <DialogContent sx={{ p: 0, height: fullScreenSettings ? '100%' : 640, bgcolor: 'background.default' }}>
          {!detail ? (
            <EmptyState title={t(uiTexts, 'config_select_profile', 'Select a profile')} />
          ) : (
            <Box sx={{ height: '100%', minHeight: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '260px minmax(0, 1fr)' } }}>
              <Box sx={{ borderRight: { md: '1px solid' }, borderBottom: { xs: '1px solid', md: 0 }, borderColor: 'divider', overflow: 'auto', bgcolor: 'background.paper' }}>
                {settingsSections.map((section) => (
                  <Button
                    key={section.id}
                    fullWidth
                    onClick={() => setSelectedSettingId(section.id)}
                    sx={{
                      justifyContent: 'flex-start',
                      borderRadius: 0,
                      px: 2,
                      py: 1.25,
                      borderLeft: selectedSetting?.id === section.id ? '4px solid' : '4px solid transparent',
                      borderColor: selectedSetting?.id === section.id ? 'primary.main' : 'transparent',
                      bgcolor: selectedSetting?.id === section.id ? 'action.selected' : 'transparent',
                    }}
                  >
                    {section.title}
                  </Button>
                ))}
              </Box>
              <Box sx={{ minHeight: 0, overflow: 'auto', p: 2.5, bgcolor: 'background.default' }}>
                {selectedSetting && (
                  <Box sx={{ display: 'grid', gap: 2 }}>
                    <SettingHeader section={selectedSetting} texts={uiTexts} />
                    <SectionEditor
                      section={selectedSetting}
                      detail={detail}
                      texts={uiTexts}
                      softwareFields={softwareFields}
                      onChange={updateField}
                      onSoftwareChange={updateSoftwareField}
                      onRunTask={(taskName) => run(taskName).catch((error: Error) => notify(error.message))}
                      hidePanelTitle
                    />
                  </Box>
                )}
              </Box>
            </Box>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onClose={closeCreateDialog} fullWidth maxWidth="xs" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          {t(uiTexts, 'button_add', 'Add')} {t(uiTexts, 'config_file', 'Config file')}
        </DialogTitle>
        <DialogContent sx={{ bgcolor: 'background.default' }}>
          <TextField
            fullWidth
            sx={{ mt: 1 }}
            label={t(uiTexts, 'config_file_name', 'Config file name')}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') createConfig().catch((error: Error) => notify(error.message));
            }}
          />
        </DialogContent>
        <DialogActions sx={{ bgcolor: 'background.default' }}>
          <Button onClick={closeCreateDialog}>{t(uiTexts, 'button_cancel', 'Cancel')}</Button>
          <Button variant="contained" onClick={() => createConfig().catch((error: Error) => notify(error.message))}>
            {t(uiTexts, 'button_confirm', 'Confirm')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(copySource)} onClose={closeCopyDialog} fullWidth maxWidth="xs" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          {t(uiTexts, 'button_copy', 'Copy')} {copySource}
        </DialogTitle>
        <DialogContent sx={{ bgcolor: 'background.default' }}>
          <TextField fullWidth sx={{ mt: 1 }} label={t(uiTexts, 'config_file_name', 'Config file name')} value={copyTarget} onChange={(event) => setCopyTarget(event.target.value)} />
        </DialogContent>
        <DialogActions sx={{ bgcolor: 'background.default' }}>
          <Button onClick={closeCopyDialog}>{t(uiTexts, 'button_cancel', 'Cancel')}</Button>
          <Button variant="contained" onClick={() => copyConfig().catch((error: Error) => notify(error.message))}>
            {t(uiTexts, 'button_confirm', 'Confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function ProfileView({
  health,
  configs,
  selectedName,
  texts,
  versionMessage,
  onSelectProfile,
  onOpenCreateConfig,
  onCopyProfile,
  onCheckVersion,
}: {
  health: HealthPayload | null;
  configs: string[];
  selectedName: string;
  texts: I18nTexts;
  versionMessage: string;
  onSelectProfile: (name: string) => void;
  onOpenCreateConfig: () => void;
  onCopyProfile: (name: string) => void;
  onCheckVersion: () => void;
}) {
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
          <Button fullWidth variant="outlined" onClick={onCheckVersion} startIcon={<RefreshIcon />} sx={{ justifyContent: 'flex-start' }}>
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
                  onClick={() => onSelectProfile(config)}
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
                        onCopyProfile(config);
                      }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            })}
          </Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={onOpenCreateConfig} sx={{ justifySelf: 'start' }}>
            {t(texts, 'button_add', 'Add')}
          </Button>
        </Box>
      </Box>

      <Box sx={{ p: 2.5 }} />
    </Box>
  );
}

function MainSectionView({
  detail,
  section,
  loading,
  title,
  texts,
  softwareFields,
  onChange,
  onSoftwareChange,
  onRunTask,
  onOpenTaskSettings,
  canOpenTaskSettings,
  hidePanelTitle = false,
}: {
  detail: ConfigDetail | null;
  section: ConfigSection | undefined;
  loading: boolean;
  title: string;
  texts: I18nTexts;
  softwareFields: FieldSchema[];
  onChange: (key: string, value: JsonValue) => void;
  onSoftwareChange: (key: string, value: JsonValue) => void;
  onRunTask: (taskName: string) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
  hidePanelTitle?: boolean;
}) {
  if (loading) {
    return (
      <Box sx={{ minHeight: '100%', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!detail) {
    return <EmptyState title={t(texts, 'config_select_profile', 'Select a profile')} />;
  }
  if (!section) {
    return <EmptyState title={t(texts, 'config_section_not_found', 'Section not found')} />;
  }
  return (
    <Box sx={{ minHeight: '100%', p: 2.5, display: 'grid', gap: 2, alignContent: 'start' }}>
      <Box>
        <Typography variant="h4" sx={{ fontSize: 26, fontWeight: 760 }}>
          {title}
        </Typography>
      </Box>
      <SectionEditor section={section} detail={detail} texts={texts} softwareFields={softwareFields} onChange={onChange} onSoftwareChange={onSoftwareChange} onRunTask={onRunTask} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} hidePanelTitle={hidePanelTitle} />
    </Box>
  );
}

function BottomCommandBar({
  activeView,
  canUseProfile,
  selectedConfigName,
  logsOpen,
  running,
  texts,
  onViewChange,
  onRun,
  onStop,
  onToggleLogs,
  onOpenSettings,
}: {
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
}) {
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

function EmptyState({ title }: { title: string }) {
  return (
    <Box sx={{ minHeight: '100%', display: 'grid', placeItems: 'center', p: 4, color: 'text.secondary' }}>
      <Typography>{title}</Typography>
    </Box>
  );
}

function SettingHeader({ section, texts }: { section: ConfigSection; texts: I18nTexts }) {
  const description = sectionDescription(section, texts);
  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 740 }}>
        {section.title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      )}
    </Box>
  );
}

function fallbackField(key: string, value: JsonValue | undefined): FieldSchema {
  const type = typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : Array.isArray(value) ? 'array' : typeof value === 'object' && value !== null ? 'object' : 'string';
  return { key, label: key, type, options: null, defaultValue: undefined };
}

function normalizeThemeMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
}

function stripConfigExtension(name: string) {
  return name.replace(/\.json$/i, '');
}

function configViewPath(view: MainView, name: string, search = '') {
  return `/${view}/${encodeURIComponent(name)}${search}`;
}

function isTaskActive(task: TaskStatusItem | null) {
  if (!task) return false;
  const signal = Number(task.runingSignal ?? 0);
  return task.running || signal !== 0 || task.state === 'running' || task.state === 'starting';
}

function isTaskTerminalLog(line: string) {
  return line.startsWith('Finished:') || line.startsWith('Stop:');
}

function findTaskSettingSection(taskName: string, sections: ConfigSection[], _texts: I18nTexts): ConfigSection | undefined {
  const sectionId = TASK_SETTING_SECTION_BY_TASK[taskName];
  return sectionId ? sections.find((section) => section.id === sectionId) : undefined;
}

function buildSettingsSections(sections: ConfigSection[], texts: I18nTexts): ConfigSection[] {
  const globalSettingsSection: ConfigSection = {
    id: GLOBAL_SETTINGS_SECTION_ID,
    title: t(texts, 'setting_global', 'Global Settings'),
    type: 'basic',
    fields: [],
    softwareFields: ['LANGUAGE', 'DARK_MODE'],
  };
  const baseSections = sections.filter((section) => !MAIN_SECTION_IDS.has(section.id));
  const taskOrderSection = sections.find((section) => section.id === 'task_order');
  const dailySettingsFields = taskOrderSection?.fields.filter((field) => field.key === 'RETRY_WHEN_ERROR' || field.key === 'RETRY_WHEN_ERROR_FROM_LAST_TASK') ?? [];
  if (!dailySettingsFields.length) return [globalSettingsSection, ...baseSections];

  const dailySettingsSection: ConfigSection = {
    id: 'daily_settings',
    title: t(texts, 'setting_daily', 'Daily'),
    type: 'daily',
    fields: dailySettingsFields,
    softwareFields: [],
  };
  const loginIndex = baseSections.findIndex((section) => section.id === 'login');
  if (loginIndex < 0) return [globalSettingsSection, ...baseSections, dailySettingsSection];
  return [globalSettingsSection, ...baseSections.slice(0, loginIndex), dailySettingsSection, ...baseSections.slice(loginIndex)];
}
