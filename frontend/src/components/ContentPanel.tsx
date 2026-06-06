import { Box, Typography } from '@mui/material';
import type { ConfigDetail, ConfigSection, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import LogPanel from './LogPanel';
import SectionEditor, { sectionDescription } from './SectionEditor';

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
      <Box sx={{ minWidth: 0, overflow: 'auto', p: 2, bgcolor: 'background.default' }}>
        {selectedSection && <SectionEditor section={selectedSection} detail={detail} texts={texts} onChange={onFieldChange} onRunTask={onRunTask} />}
      </Box>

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
