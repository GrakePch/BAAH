import { Box, Typography } from '@mui/material';
import type { ConfigDetail, ConfigSection, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import ConfigField from './ConfigField';
import { LoginPanel, OneClickRaidPanel, ShopPanel, TimetablePanel, UserTaskPanel, renderStructuredField } from './DailySectionPanels';
import { ExplorePanel, QuickRunPanel } from './QuickSectionPanels';
import VpnSettingsPanel from './VpnSettingsPanel';
import LogPanel from './LogPanel';
import TaskOrderList from './TaskOrderList';

interface Props {
  detail: ConfigDetail;
  logs: string[];
  selectedSection: ConfigSection | undefined;
  texts: I18nTexts;
  onFieldChange: (key: string, value: JsonValue) => void;
  onRunTask: (taskName: string) => void;
}

export default function ContentPanel({ detail, logs, selectedSection, texts, onFieldChange, onRunTask }: Props) {
  return (
    <>
      <Box sx={{ minWidth: 0, overflow: 'auto', p: 2, bgcolor: 'background.default' }}>{selectedSection && <SectionEditor section={selectedSection} detail={detail} texts={texts} onChange={onFieldChange} onRunTask={onRunTask} />}</Box>

      <Box sx={{ minWidth: 0, minHeight: 0, overflow: 'hidden', display: 'grid', gridTemplateRows: 'minmax(120px, 35%) 1fr', borderLeft: { lg: '1px solid' }, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Box sx={{ p: 2, overflow: 'auto' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            {t(texts, 'text_description', 'Description')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {sectionDescription(selectedSection, texts)}
          </Typography>
        </Box>
        <LogPanel logs={logs} title={t(texts, 'text_log', 'Log')} />
      </Box>
    </>
  );
}

function sectionDescription(section: ConfigSection | undefined, texts: I18nTexts) {
  if (!section) return '';
  return section.descriptionKey ? t(texts, section.descriptionKey, section.title) : section.title;
}

function SectionEditor({ section, detail, texts, onChange, onRunTask }: { section: ConfigSection; detail: ConfigDetail; texts: I18nTexts; onChange: (key: string, value: JsonValue) => void; onRunTask: (taskName: string) => void }) {
  if (section.id === 'quick_run') {
    return <QuickRunPanel section={section} texts={texts} onRunTask={onRunTask} />;
  }
  if (section.id === 'explore') {
    return <ExplorePanel section={section} detail={detail} texts={texts} onChange={onChange} onRunTask={onRunTask} />;
  }
  if (section.id === 'vpn') {
    return <VpnSettingsPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'login') {
    return <LoginPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'timetable') {
    return <TimetablePanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'shop') {
    return <ShopPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'oneclick_raid') {
    return <OneClickRaidPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }
  if (section.id === 'user_task') {
    return <UserTaskPanel section={section} detail={detail} texts={texts} onChange={onChange} />;
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
      {section.fields.map((field) => {
        if (field.key === 'TASK_ORDER') {
          return <TaskOrderList key={field.key} taskOrder={detail.config.TASK_ORDER} taskActivate={detail.config.TASK_ACTIVATE} texts={texts} onChange={onChange} />;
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
    </Box>
  );
}
