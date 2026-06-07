import { Box, CircularProgress, Typography } from '@mui/material';
import EmptyState from '../components/EmptyState';
import { useConfig } from '../config/ConfigContext';
import SectionEditor from '../editors/SectionEditor';
import { t } from '../i18n';

interface Props {
  sectionId: 'daily' | 'quick';
}

export default function MainSectionPage({ sectionId }: Props) {
  const { detail, loadingDetail, texts, softwareFields, dailySection, quickSection, updateField, updateSoftwareField, runTask, openTaskSettings, canOpenTaskSettings } = useConfig();
  const section = sectionId === 'daily' ? dailySection : quickSection;
  const title = sectionId === 'daily' ? t(texts, 'setting_daily', 'Daily') : t(texts, 'config_quick_call_task', 'Quick');

  if (loadingDetail) {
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
      <SectionEditor section={section} detail={detail} texts={texts} softwareFields={softwareFields} onChange={updateField} onSoftwareChange={updateSoftwareField} onRunTask={runTask} onOpenTaskSettings={openTaskSettings} canOpenTaskSettings={canOpenTaskSettings} hidePanelTitle={sectionId === 'quick'} />
    </Box>
  );
}
