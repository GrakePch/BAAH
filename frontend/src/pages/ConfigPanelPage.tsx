import AddIcon from '@mui/icons-material/Add';
import BoltIcon from '@mui/icons-material/Bolt';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LanguageIcon from '@mui/icons-material/Language';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PersonIcon from '@mui/icons-material/Person';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StopIcon from '@mui/icons-material/Stop';
import TerminalIcon from '@mui/icons-material/Terminal';
import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  Button,
  ButtonGroup,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { api, taskLogStreamUrl } from '../api/client';
import type { ConfigDetail, ConfigSection, FieldSchema, HealthPayload, JsonValue, TaskStatusItem } from '../api/types';
import ConfigField from '../components/ConfigField';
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

const PROFILE_FIELD_KEYS = ['SERVER_TYPE', 'ADB_DIRECT_USE_SERIAL_NUMBER', 'TARGET_IP_PATH', 'TARGET_PORT', 'ADB_SEIAL_NUMBER', 'TARGET_EMULATOR_PATH', 'NEXT_CONFIG'];
const MAIN_SECTION_IDS = new Set(['task_order', 'quick_run']);
const TASK_SETTING_LABEL_KEYS: Record<string, string[]> = {
  login: ['task_login_game'],
  cafe: ['task_cafe', 'task_cafe_deprecated'],
  timetable: ['task_timetable'],
  craft: ['task_craft'],
  shop: ['task_shop'],
  buy_ap: ['task_buy_ap'],
  wanted: ['task_wanted'],
  special: ['task_special'],
  exchange: ['task_exchange'],
  event: ['task_event'],
  exam: ['task_exam'],
  assault: ['task_assault'],
  grand_assault: ['task_grand_assault'],
  oneclick_raid: ['task_oneclick_raid'],
  hard: ['task_hard'],
  normal: ['task_normal'],
  user_task: ['task_user_def_task'],
  explore: ['setting_explore', 'push_normal', 'push_hard', 'push_main_story', 'task_short_story', 'task_side_story', 'task_solve_challenge', 'task_event_recap'],
};
const TASK_SETTING_ALIASES: Record<string, string[]> = {
  login: ['登录游戏', '登陆游戏'],
  cafe: ['咖啡馆', '咖啡馆只摸头'],
  timetable: ['课程表', '日程'],
  craft: ['制造'],
  shop: ['商店'],
  buy_ap: ['购买AP', '购买体力'],
  wanted: ['悬赏通缉', '指名手配'],
  special: ['特殊任务', '委托', '依赖'],
  exchange: ['学园交流会'],
  event: ['活动关卡'],
  exam: ['战术测试', '战术考试', '火力演习'],
  assault: ['总力战'],
  grand_assault: ['大决战'],
  oneclick_raid: ['一键扫荡'],
  hard: ['困难关卡', '困难图扫荡'],
  normal: ['普通关卡', '普通图扫荡'],
  user_task: ['自定义任务'],
  explore: ['普通推图', '困难推图', '推主线剧情', '主线剧情', '短篇剧情', '支线剧情', '挑战任务', '活动一览', '推图'],
};

export default function ConfigPanelPage({ defaultView, setMode, notify }: Props) {
  const params = useParams();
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
        setSelectedSettingId((current) => (configDetail.schema.sections.some((section) => section.id === current) ? current : configDetail.schema.sections.find((section) => !MAIN_SECTION_IDS.has(section.id))?.id ?? ''));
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
    });
    return () => events.close();
  }, [selectedName]);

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

  const saveSoftwarePatch = async (patch: Record<string, JsonValue>) => {
    const nextConfig = { ...softwareConfig, ...patch };
    setSoftwareConfig(nextConfig);
    setDetail((current) => (current ? { ...current, softwareConfig: { ...current.softwareConfig, ...patch } } : current));
    const saved = await api.saveSoftwareConfig(nextConfig);
    setSoftwareConfig(saved.softwareConfig);
    setSoftwareFields(saved.schema.fields);
    setTexts(saved.texts);
    if (detail) setDetail((current) => (current ? { ...current, softwareConfig: saved.softwareConfig, texts: saved.texts } : current));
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
      notify('Select a profile first');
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
    setSelectedName(result.name);
    await loadShell();
    notify(t(uiTexts, 'notice_success', `${result.name} created`));
  };

  const copyConfig = async () => {
    const result = await api.copyConfig(copySource, copyTarget);
    setCopySource('');
    setCopyTarget('');
    setSelectedName(result.name);
    await loadShell();
    notify(t(uiTexts, 'notice_success', `${result.copiedFrom} copied to ${result.name}`));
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
      <Box sx={{ height: '100%', minHeight: 0, overflow: 'auto', pb: logsOpen ? '304px' : '80px' }}>
        {activeView === 'profile' && (
          <ProfileView
            health={health}
            configs={configs}
            detail={detail}
            loadingDetail={loadingDetail}
            selectedName={selectedName}
            softwareConfig={softwareConfig}
            texts={uiTexts}
            versionMessage={versionMessage}
            newName={newName}
            onNewNameChange={setNewName}
            onSelectProfile={setSelectedName}
            onCreateConfig={() => createConfig().catch((error: Error) => notify(error.message))}
            onCopyProfile={setCopySource}
            onCheckVersion={() => checkVersion().catch((error: Error) => notify(error.message))}
            onFieldChange={updateField}
            onSoftwarePatch={(patch) => saveSoftwarePatch(patch).catch((error: Error) => notify(error.message))}
            setMode={setMode}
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
            logsOpen={logsOpen}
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
          />
        )}
      </Box>

      <BottomCommandBar
        activeView={activeView}
        canUseProfile={Boolean(selectedName && detail)}
        logsOpen={logsOpen}
        running={Boolean(task?.running)}
        texts={uiTexts}
        onViewChange={setActiveView}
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
          height: 224,
          overflow: 'hidden',
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          transform: logsOpen ? 'translateY(0)' : 'translateY(224px)',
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
            height: 224,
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
            <EmptyState title="Select a profile" />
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

      <Dialog open={Boolean(copySource)} onClose={() => setCopySource('')} fullWidth maxWidth="xs">
        <DialogTitle>
          {t(uiTexts, 'button_copy', 'Copy')} {copySource}
        </DialogTitle>
        <DialogContent>
          <TextField fullWidth sx={{ mt: 1 }} label={t(uiTexts, 'config_file', 'New config name')} value={copyTarget} onChange={(event) => setCopyTarget(event.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCopySource('')}>{t(uiTexts, 'button_hide', 'Cancel')}</Button>
          <Button variant="contained" onClick={() => copyConfig().catch((error: Error) => notify(error.message))}>
            {t(uiTexts, 'button_save', 'Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function ProfileView({
  health,
  configs,
  detail,
  loadingDetail,
  selectedName,
  softwareConfig,
  texts,
  versionMessage,
  newName,
  onNewNameChange,
  onSelectProfile,
  onCreateConfig,
  onCopyProfile,
  onCheckVersion,
  onFieldChange,
  onSoftwarePatch,
  setMode,
}: {
  health: HealthPayload | null;
  configs: string[];
  detail: ConfigDetail | null;
  loadingDetail: boolean;
  selectedName: string;
  softwareConfig: Record<string, JsonValue>;
  texts: I18nTexts;
  versionMessage: string;
  newName: string;
  onNewNameChange: (value: string) => void;
  onSelectProfile: (name: string) => void;
  onCreateConfig: () => void;
  onCopyProfile: (name: string) => void;
  onCheckVersion: () => void;
  onFieldChange: (key: string, value: JsonValue) => void;
  onSoftwarePatch: (patch: Record<string, JsonValue>) => void;
  setMode: (mode: ThemeMode) => void;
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
        <ButtonGroup variant="outlined" size="small">
          <Button href="https://github.com/sanmusen214/BAAH" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />}>
            GitHub
          </Button>
          <Button href="https://baah.sanmusen.top/" target="_blank" rel="noreferrer" startIcon={<OpenInNewIcon />}>
            QA
          </Button>
          <Button onClick={onCheckVersion} startIcon={<RefreshIcon />}>
            {t(texts, 'button_check_version', 'Version')}
          </Button>
        </ButtonGroup>
        {versionMessage && <Typography color="text.secondary">{versionMessage}</Typography>}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr' }, gap: 1.5 }}>
          <FormControl size="small">
            <InputLabel>{t(texts, 'text_language', 'Language')}</InputLabel>
            <Select
              label={t(texts, 'text_language', 'Language')}
              value={String(softwareConfig.LANGUAGE ?? 'zh_CN')}
              startAdornment={<LanguageIcon fontSize="small" sx={{ mr: 1 }} />}
              onChange={(event) => onSoftwarePatch({ LANGUAGE: event.target.value })}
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
                const mode = normalizeThemeMode(event.target.value);
                setMode(mode);
                onSoftwarePatch({ DARK_MODE: mode });
              }}
            >
              <MenuItem value="light">{t(texts, 'text_light', 'Light')}</MenuItem>
              <MenuItem value="dark">{t(texts, 'text_dark', 'Dark')}</MenuItem>
              <MenuItem value="system">{t(texts, 'text_system', 'System')}</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>

      <Box sx={{ p: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'minmax(320px, 420px) minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
        <Box sx={{ display: 'grid', gap: 1.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 740 }}>
            {t(texts, 'config_file', 'Config files')}
          </Typography>
          <Box sx={{ display: 'grid', gap: 0.75 }}>
            {configs.map((config) => {
              const selected = config === selectedName;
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
                    bgcolor: selected ? 'action.selected' : 'background.paper',
                    cursor: 'pointer',
                  }}
                >
                  <Typography sx={{ minWidth: 0, fontWeight: 700, overflowWrap: 'anywhere', color: selected ? 'primary.main' : 'text.primary' }}>{config}</Typography>
                  <Button
                    size="small"
                    startIcon={<ContentCopyIcon />}
                    onClick={(event) => {
                      event.stopPropagation();
                      onCopyProfile(config);
                    }}
                  >
                    {t(texts, 'button_copy', 'Copy')}
                  </Button>
                </Box>
              );
            })}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField fullWidth size="small" label={t(texts, 'config_file', 'New config name')} value={newName} onChange={(event) => onNewNameChange(event.target.value)} />
            <Button variant="contained" startIcon={<AddIcon />} onClick={onCreateConfig}>
              {t(texts, 'button_add', 'Add')}
            </Button>
          </Box>
        </Box>

        <Box sx={{ minWidth: 0, display: 'grid', gap: 1.5 }}>
          <Typography variant="h5" sx={{ fontWeight: 740 }}>
            {selectedName || t(texts, 'config_file', 'Profile')}
          </Typography>
          {loadingDetail && (
            <Box sx={{ py: 6, display: 'grid', placeItems: 'center' }}>
              <CircularProgress />
            </Box>
          )}
          {!loadingDetail && !detail && <EmptyState title="Select a profile" />}
          {!loadingDetail && detail && <ProfileTargetFields detail={detail} texts={texts} onChange={onFieldChange} />}
        </Box>
      </Box>
    </Box>
  );
}

function ProfileTargetFields({ detail, texts, onChange }: { detail: ConfigDetail; texts: I18nTexts; onChange: (key: string, value: JsonValue) => void }) {
  const fields = detail.schema.sections.flatMap((section) => section.fields);
  const directAdb = Boolean(detail.config.ADB_DIRECT_USE_SERIAL_NUMBER);
  const visibleKeys = PROFILE_FIELD_KEYS.filter((key) => {
    if (directAdb) return key !== 'TARGET_IP_PATH' && key !== 'TARGET_PORT';
    return key !== 'ADB_SEIAL_NUMBER';
  });

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
      {visibleKeys.map((key) => {
        const field = fields.find((candidate) => candidate.key === key) ?? fallbackField(key, detail.config[key]);
        return <ConfigField key={key} field={field} value={detail.config[key]} onChange={onChange} />;
      })}
      <Typography variant="body2" color="text.secondary" sx={{ gridColumn: '1 / -1' }}>
        {t(texts, 'config_file', 'Profile')} scoped: server, ADB, emulator path and next config are saved in this selected profile.
      </Typography>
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
  logsOpen,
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
  logsOpen?: boolean;
}) {
  if (loading) {
    return (
      <Box sx={{ minHeight: '100%', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!detail) {
    return <EmptyState title="Select a profile" />;
  }
  if (!section) {
    return <EmptyState title="Section not found" />;
  }
  return (
    <Box sx={{ minHeight: '100%', p: 2.5, display: 'grid', gap: 2, alignContent: 'start' }}>
      <Box>
        <Typography variant="h4" sx={{ fontSize: 26, fontWeight: 760 }}>
          {title}
        </Typography>
        <Typography color="text.secondary">{detail.name}</Typography>
      </Box>
      <SectionEditor section={section} detail={detail} texts={texts} softwareFields={softwareFields} onChange={onChange} onSoftwareChange={onSoftwareChange} onRunTask={onRunTask} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} logsOpen={logsOpen} />
    </Box>
  );
}

function BottomCommandBar({
  activeView,
  canUseProfile,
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
        minHeight: 64,
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        px: 1.5,
        py: 1,
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'auto minmax(0, 1fr) auto' },
        gap: 1,
        alignItems: 'center',
        transform: logsOpen ? 'translateY(-224px)' : 'translateY(0)',
        zIndex: (theme) => theme.zIndex.drawer + 1,
        transition: (theme) =>
          theme.transitions.create('transform', {
            duration: theme.transitions.duration.shorter,
            easing: theme.transitions.easing.easeInOut,
          }),
      }}
    >
      <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'center', md: 'flex-start' } }}>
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

      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Button variant={activeView === 'profile' ? 'contained' : 'text'} startIcon={<PersonIcon />} onClick={() => onViewChange('profile')}>
          Profile 管理
        </Button>
        <Button variant={activeView === 'daily' ? 'contained' : 'text'} startIcon={<CalendarMonthIcon />} onClick={() => onViewChange('daily')}>
          每日任务
        </Button>
        <Button variant={activeView === 'quick' ? 'contained' : 'text'} startIcon={<BoltIcon />} onClick={() => onViewChange('quick')}>
          快捷任务
        </Button>
      </Box>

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

function findTaskSettingSection(taskName: string, sections: ConfigSection[], texts: I18nTexts): ConfigSection | undefined {
  const normalizedTaskName = normalizeTaskName(taskName);
  const exploreSection = sections.find((section) => section.id === 'explore');
  if (exploreSection && matchesAnyTaskCandidate(normalizedTaskName, [...labelsForSection('explore', texts), ...(TASK_SETTING_ALIASES.explore ?? [])])) {
    return exploreSection;
  }

  const titleMatch = sections.find((section) => matchesTaskCandidate(normalizedTaskName, section.title));
  if (titleMatch) return titleMatch;

  for (const section of sections) {
    const candidates = [...labelsForSection(section.id, texts), ...(TASK_SETTING_ALIASES[section.id] ?? [])];
    if (matchesAnyTaskCandidate(normalizedTaskName, candidates)) {
      return section;
    }
  }

  return undefined;
}

function buildSettingsSections(sections: ConfigSection[], texts: I18nTexts): ConfigSection[] {
  const baseSections = sections.filter((section) => !MAIN_SECTION_IDS.has(section.id));
  const taskOrderSection = sections.find((section) => section.id === 'task_order');
  const dailySettingsFields = taskOrderSection?.fields.filter((field) => field.key === 'RETRY_WHEN_ERROR' || field.key === 'RETRY_WHEN_ERROR_FROM_LAST_TASK') ?? [];
  if (!dailySettingsFields.length) return baseSections;

  const dailySettingsSection: ConfigSection = {
    id: 'daily_settings',
    title: t(texts, 'setting_daily', 'Daily'),
    type: 'daily',
    fields: dailySettingsFields,
    softwareFields: [],
  };
  const loginIndex = baseSections.findIndex((section) => section.id === 'login');
  if (loginIndex < 0) return [...baseSections, dailySettingsSection];
  return [...baseSections.slice(0, loginIndex), dailySettingsSection, ...baseSections.slice(loginIndex)];
}

function normalizeTaskName(value: string): string {
  return value.replace(/\s+/g, '').toLowerCase();
}

function labelsForSection(sectionId: string, texts: I18nTexts): string[] {
  return (TASK_SETTING_LABEL_KEYS[sectionId] ?? []).map((key) => texts[key] ?? key);
}

function matchesAnyTaskCandidate(normalizedTaskName: string, candidates: string[]): boolean {
  return candidates.some((candidate) => matchesTaskCandidate(normalizedTaskName, candidate));
}

function matchesTaskCandidate(normalizedTaskName: string, candidate: string): boolean {
  const normalizedCandidate = normalizeTaskName(candidate);
  return Boolean(normalizedCandidate && (normalizedCandidate === normalizedTaskName || normalizedCandidate.includes(normalizedTaskName) || normalizedTaskName.includes(normalizedCandidate)));
}
