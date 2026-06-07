import AddIcon from '@mui/icons-material/Add';
import { Box, Fab, Tooltip } from '@mui/material';
import { useRef } from 'react';
import type { ConfigDetail, ConfigSection, FieldSchema, JsonValue } from '../api/types';
import { type I18nTexts } from '../i18n';
import ConfigField from './ConfigField';
import { LoginPanel, OneClickRaidPanel, ShopPanel, TimetablePanel, UserTaskPanel, renderStructuredField } from './DailySectionPanels';
import { ExplorePanel, QuickRunPanel } from './QuickSectionPanels';
import TaskOrderList, { type TaskOrderListHandle } from './TaskOrderList';
import VpnSettingsPanel from './VpnSettingsPanel';

interface Props {
  section: ConfigSection;
  detail: ConfigDetail;
  texts: I18nTexts;
  softwareFields?: FieldSchema[];
  onChange: (key: string, value: JsonValue) => void;
  onSoftwareChange?: (key: string, value: JsonValue) => void;
  onRunTask: (taskName: string) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
  logsOpen?: boolean;
  hidePanelTitle?: boolean;
}

export function sectionDescription(section: ConfigSection | undefined, texts: I18nTexts) {
  if (!section) return '';
  return section.descriptionKey ? texts[section.descriptionKey] ?? '' : '';
}

export default function SectionEditor({ section, detail, texts, softwareFields = [], onChange, onSoftwareChange, onRunTask, onOpenTaskSettings, canOpenTaskSettings, logsOpen = false, hidePanelTitle = false }: Props) {
  if (section.id === 'quick_run') {
    return <QuickRunPanel section={section} texts={texts} taskOptions={detail.schema.taskOptions ?? []} onRunTask={onRunTask} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'explore') {
    return <ExplorePanel section={section} detail={detail} texts={texts} onChange={onChange} onRunTask={onRunTask} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'vpn') {
    return <VpnSettingsPanel section={section} detail={detail} texts={texts} onChange={onChange} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'login') {
    return <LoginPanel section={section} detail={detail} texts={texts} onChange={onChange} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'timetable') {
    return <TimetablePanel section={section} detail={detail} texts={texts} onChange={onChange} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'shop') {
    return <ShopPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'oneclick_raid') {
    return <OneClickRaidPanel section={section} detail={detail} texts={texts} onChange={onChange} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'user_task') {
    return <UserTaskPanel section={section} detail={detail} texts={texts} onChange={onChange} hideTitle={hidePanelTitle} />;
  }
  if (section.id === 'task_order') {
    return <TaskOrderSectionEditor section={section} detail={detail} texts={texts} logsOpen={logsOpen} onChange={onChange} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} />;
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
      {section.fields.map((field) => {
        if (field.key === 'TASK_ORDER') {
          return <TaskOrderList key={field.key} taskOrder={detail.config.TASK_ORDER} taskActivate={detail.config.TASK_ACTIVATE} taskOptions={detail.schema.taskOptions ?? []} texts={texts} onChange={onChange} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} />;
        }
        if (field.key === 'TASK_ACTIVATE') {
          return null;
        }
        const structuredField = renderStructuredField(field, detail, texts, onChange);
        if (structuredField) {
          return structuredField;
        }
        return <ConfigField key={field.key} field={field} value={detail.config[field.key]} onChange={onChange} />;
      })}
      {section.softwareFields.map((key) => {
        const field = softwareFields.find((candidate) => candidate.key === key) ?? fallbackField(key, detail.softwareConfig[key]);
        return <ConfigField key={key} field={field} value={detail.softwareConfig[key]} onChange={(fieldKey, value) => onSoftwareChange?.(fieldKey, value)} />;
      })}
    </Box>
  );
}

function TaskOrderSectionEditor({
  section,
  detail,
  texts,
  logsOpen,
  onChange,
  onOpenTaskSettings,
  canOpenTaskSettings,
}: {
  section: ConfigSection;
  detail: ConfigDetail;
  texts: I18nTexts;
  logsOpen: boolean;
  onChange: (key: string, value: JsonValue) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
}) {
  const taskOrderListRef = useRef<TaskOrderListHandle | null>(null);
  const field = (key: string) => section.fields.find((candidate) => candidate.key === key);
  const preCommandField = field('PRE_COMMAND');
  const postCommandField = field('POST_COMMAND');

  return (
    <Box sx={{ position: 'relative', gridColumn: '1 / -1', display: 'grid', gap: 2, alignItems: 'start', pb: 9 }}>
      {preCommandField && <ConfigField field={preCommandField} value={detail.config.PRE_COMMAND} onChange={onChange} />}
      <TaskOrderList ref={taskOrderListRef} taskOrder={detail.config.TASK_ORDER} taskActivate={detail.config.TASK_ACTIVATE} taskOptions={detail.schema.taskOptions ?? []} texts={texts} onChange={onChange} onOpenTaskSettings={onOpenTaskSettings} canOpenTaskSettings={canOpenTaskSettings} />
      {postCommandField && <ConfigField field={postCommandField} value={detail.config.POST_COMMAND} onChange={onChange} />}
      <Tooltip title={`${texts.button_add ?? 'Add'} ${texts.config_task ?? 'task'}`}>
        <Fab variant="extended" color="primary" aria-label={`${texts.button_add ?? 'Add'} ${texts.config_task ?? 'task'}`} onClick={() => taskOrderListRef.current?.openTaskPicker()} sx={{ position: 'fixed', right: 24, bottom: logsOpen ? 312 : 88, zIndex: (theme) => theme.zIndex.speedDial, px: 2.25, transition: (theme) => theme.transitions.create('bottom', { duration: theme.transitions.duration.shorter }) }}>
          <AddIcon sx={{ mr: 1 }} />
          {texts.button_add ?? 'Add'} {texts.config_task ?? 'task'}
        </Fab>
      </Tooltip>
    </Box>
  );
}

function fallbackField(key: string, value: JsonValue | undefined): FieldSchema {
  const type = typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : Array.isArray(value) ? 'array' : typeof value === 'object' && value !== null ? 'object' : 'string';
  return { key, label: key, type, options: null, defaultValue: undefined };
}
