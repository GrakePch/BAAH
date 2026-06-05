import { Box, CircularProgress } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { api, taskLogStreamUrl } from '../api/client';
import type { ConfigDetail, JsonValue, TaskStatusItem } from '../api/types';
import ContentPanel from '../components/ContentPanel';
import Sidebar, { type ConfigTabType } from '../components/Sidebar';
import TopBar from '../components/TopBar';

interface Props {
  notify: (message: string) => void;
}

export default function ConfigPanelPage({ notify }: Props) {
  const params = useParams();
  const name = decodeURIComponent(params.name ?? '');
  const [detail, setDetail] = useState<ConfigDetail | null>(null);
  const [selectedTab, setSelectedTab] = useState<ConfigTabType>('basic');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);
  const [task, setTask] = useState<TaskStatusItem | null>(null);

  const allSections = detail?.schema.sections ?? [];
  const sections = useMemo(() => allSections.filter((section) => section.type === selectedTab), [allSections, selectedTab]);
  const selectedSection = allSections.find((section) => section.id === selectedSectionId) ?? allSections[0];

  const load = async () => {
    const [configDetail, logPayload, statusPayload] = await Promise.all([api.getConfig(name), api.taskLogs(name), api.taskStatus(name)]);
    setDetail(configDetail);
    setLogs(logPayload.logs);
    setTask(statusPayload.tasks[0] ?? null);
    setSelectedSectionId((current) => current || configDetail.schema.sections[0]?.id || '');
  };

  useEffect(() => {
    load().catch((error: Error) => notify(error.message));
  }, [name]);

  useEffect(() => {
    if (!name) return;
    const events = new EventSource(taskLogStreamUrl(name));
    events.addEventListener('log', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as { line: string };
      setLogs((current) => [...current.slice(-999), payload.line]);
    });
    return () => events.close();
  }, [name]);

  const updateField = (key: string, value: JsonValue) => {
    setDetail((current) => {
      if (!current) return current;
      return { ...current, config: { ...current.config, [key]: value } };
    });
  };

  const save = async () => {
    if (!detail) return;
    const saved = await api.saveConfig(name, detail.config, detail.softwareConfig);
    setDetail(saved);
    notify('Saved');
  };

  const run = async (taskName?: string) => {
    await save();
    const status = await api.runTask(name, taskName);
    setTask(status.tasks[0] ?? null);
  };

  const stop = async () => {
    const status = await api.stopTask(name);
    setTask(status.tasks[0] ?? null);
  };

  if (!detail) {
    return (
      <Box sx={{ minHeight: 'calc(100vh - 53px)', display: 'grid', placeItems: 'center', bgcolor: 'background.default' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ height: 'calc(100vh - 53px)', display: 'grid', gridTemplateRows: '64px 1fr', minHeight: 0, bgcolor: 'background.default' }}>
      <TopBar detail={detail} task={task} texts={detail.texts} onFieldChange={updateField} onSave={() => save().catch((error: Error) => notify(error.message))} onRun={() => run().catch((error: Error) => notify(error.message))} onStop={() => stop().catch((error: Error) => notify(error.message))} />

      <Box sx={{ minHeight: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '260px minmax(0, 1fr) 360px' }, bgcolor: 'background.default' }}>
        <Sidebar sections={sections} selectedSectionId={selectedSection?.id ?? ''} selectedTab={selectedTab} texts={detail.texts} onSectionChange={setSelectedSectionId} onTabChange={setSelectedTab} />
        <ContentPanel detail={detail} logs={logs} selectedSection={selectedSection} texts={detail.texts} onFieldChange={updateField} onRunTask={(taskName) => run(taskName).catch((error: Error) => notify(error.message))} />
      </Box>
    </Box>
  );
}
