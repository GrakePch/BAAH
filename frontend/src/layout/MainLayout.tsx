import { Box, useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { api, taskLogStreamUrl } from '../api/client';
import type { ConfigDetail, JsonValue, TaskStatusItem } from '../api/types';
import { ConfigProvider } from '../config/ConfigContext';
import type { MainView, ThemeMode } from '../config/configTypes';
import {
  BOTTOM_COMMAND_BAR_HEIGHT,
  GLOBAL_SETTINGS_SECTION_ID,
  LOG_PANEL_HEIGHT,
  buildSettingsSections,
  findTaskSettingSection,
  isTaskActive,
  isTaskTerminalLog,
  normalizeThemeMode,
  stripConfigExtension,
} from '../config/configUtils';
import { configViewPath, parseAppRoute } from '../config/configRoutes';
import ConfigFileDialogs from '../dialogs/ConfigFileDialogs';
import SettingsDialog from '../dialogs/SettingsDialog';
import LogPanel from './LogPanel';
import BottomCommandBar from './BottomCommandBar';
import { t, type I18nTexts } from '../i18n';

interface Props {
  setMode: (mode: ThemeMode) => void;
  notify: (message: string) => void;
}

export default function MainLayout({ setMode, notify }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const fullScreenSettings = useMediaQuery(theme.breakpoints.down('md'));
  const { activeView, configName: routeConfigName } = parseAppRoute(location.pathname);
  const [health, setHealth] = useState<Awaited<ReturnType<typeof api.health>> | null>(null);
  const [configs, setConfigs] = useState<string[]>([]);
  const [selectedName, setSelectedName] = useState(routeConfigName);
  const [detail, setDetail] = useState<ConfigDetail | null>(null);
  const [task, setTask] = useState<TaskStatusItem | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [texts, setTexts] = useState<I18nTexts>({});
  const [softwareFields, setSoftwareFields] = useState<Awaited<ReturnType<typeof api.getSoftwareConfig>>['schema']['fields']>([]);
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
  const selectedConfigDisplayName = stripConfigExtension(selectedName);
  const taskActive = isTaskActive(task);

  const loadShell = async () => {
    const [healthPayload, configPayload, softwarePayload] = await Promise.all([api.health(), api.listConfigs(), api.getSoftwareConfig()]);
    setHealth(healthPayload);
    setConfigs(configPayload.configs);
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
    setSelectedName(routeConfigName);
  }, [routeConfigName]);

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
    navigate(configViewPath('profile', name, location.search));
  };

  const changeView = (view: MainView) => {
    if (selectedName) navigate(configViewPath(view, selectedName, location.search));
  };

  const updateField = (key: string, value: JsonValue) => {
    setDetail((current) => (current ? { ...current, config: { ...current.config, [key]: value } } : current));
    markDirty();
  };

  const updateSoftwareField = (key: string, value: JsonValue) => {
    setDetail((current) => (current ? { ...current, softwareConfig: { ...current.softwareConfig, [key]: value } } : current));
    if (key === 'DARK_MODE') setMode(normalizeThemeMode(value));
    markDirty();
  };

  const save = async (silent = false) => {
    if (!selectedName || !detail) return null;
    const saved = await api.saveConfig(selectedName, detail.config, detail.softwareConfig);
    setDetail(saved);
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
    const section = findTaskSettingSection(taskName, settingsSections);
    if (!section) {
      notify(`${taskName}: no settings page`);
      return;
    }
    setSelectedSettingId(section.id);
    setSettingsOpen(true);
  };

  const canOpenTaskSettings = (taskName: string) => Boolean(findTaskSettingSection(taskName, settingsSections));

  return (
    <ConfigProvider
      value={{
        activeView,
        health,
        configs,
        selectedName,
        detail,
        loadingDetail,
        texts: uiTexts,
        softwareFields,
        versionMessage,
        dailySection,
        quickSection,
        selectedConfigDisplayName,
        selectConfig,
        openCreateConfig: () => setCreateOpen(true),
        copyProfile: setCopySource,
        checkVersion: () => checkVersion().catch((error: Error) => notify(error.message)),
        updateField,
        updateSoftwareField,
        runTask: (taskName) => run(taskName).catch((error: Error) => notify(error.message)),
        openTaskSettings,
        canOpenTaskSettings,
      }}
    >
      <Box sx={{ height: '100vh', minHeight: 0, bgcolor: 'background.default' }}>
        <Box sx={{ height: '100%', minHeight: 0, overflow: 'auto', pb: `${BOTTOM_COMMAND_BAR_HEIGHT + (logsOpen ? LOG_PANEL_HEIGHT : 0)}px` }}>
          <Outlet />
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
          <Box sx={{ height: LOG_PANEL_HEIGHT }}>
            <LogPanel logs={logs} showTitle={false} autoScroll={logsOpen} />
          </Box>
        </Box>

        <SettingsDialog
          open={settingsOpen}
          fullScreen={fullScreenSettings}
          detail={detail}
          texts={uiTexts}
          softwareFields={softwareFields}
          settingsSections={settingsSections}
          selectedSettingId={selectedSettingId}
          onClose={() => setSettingsOpen(false)}
          onSelectSetting={setSelectedSettingId}
          onChange={updateField}
          onSoftwareChange={updateSoftwareField}
          onRunTask={(taskName) => run(taskName).catch((error: Error) => notify(error.message))}
        />

        <ConfigFileDialogs
          createOpen={createOpen}
          newName={newName}
          copySource={copySource}
          copyTarget={copyTarget}
          texts={uiTexts}
          onNewNameChange={setNewName}
          onCopyTargetChange={setCopyTarget}
          onCloseCreate={closeCreateDialog}
          onCloseCopy={closeCopyDialog}
          onCreate={() => createConfig().catch((error: Error) => notify(error.message))}
          onCopy={() => copyConfig().catch((error: Error) => notify(error.message))}
        />
      </Box>
    </ConfigProvider>
  );
}
