import CloseIcon from '@mui/icons-material/Close';
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Tooltip, Typography } from '@mui/material';
import type { ConfigDetail, ConfigSection, FieldSchema, JsonValue } from '../api/types';
import EmptyState from '../components/EmptyState';
import SectionEditor, { sectionDescription } from '../editors/SectionEditor';
import { t, type I18nTexts } from '../i18n';

interface Props {
  open: boolean;
  fullScreen: boolean;
  detail: ConfigDetail | null;
  texts: I18nTexts;
  softwareFields: FieldSchema[];
  settingsSections: ConfigSection[];
  selectedSettingId: string;
  onClose: () => void;
  onSelectSetting: (id: string) => void;
  onChange: (key: string, value: JsonValue) => void;
  onSoftwareChange: (key: string, value: JsonValue) => void;
  onRunTask: (taskName: string) => void;
}

export default function SettingsDialog({ open, fullScreen, detail, texts, softwareFields, settingsSections, selectedSettingId, onClose, onSelectSetting, onChange, onSoftwareChange, onRunTask }: Props) {
  const selectedSetting = settingsSections.find((section) => section.id === selectedSettingId) ?? settingsSections[0];

  return (
    <Dialog open={open} onClose={onClose} fullScreen={fullScreen} fullWidth maxWidth="lg" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
        <Typography component="span" variant="h6" sx={{ fontWeight: 740 }}>
          {t(texts, 'button_setting', 'Settings')}
        </Typography>
        <Tooltip title={t(texts, 'button_hide', 'Close')}>
          <IconButton edge="end" onClick={onClose} aria-label={t(texts, 'button_hide', 'Close')}>
            <CloseIcon />
          </IconButton>
        </Tooltip>
      </DialogTitle>
      <DialogContent sx={{ p: 0, height: fullScreen ? '100%' : 640, bgcolor: 'background.default' }}>
        {!detail ? (
          <EmptyState title={t(texts, 'config_select_profile', 'Select a profile')} />
        ) : (
          <Box sx={{ height: '100%', minHeight: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '260px minmax(0, 1fr)' } }}>
            <Box sx={{ borderRight: { md: '1px solid' }, borderBottom: { xs: '1px solid', md: 0 }, borderColor: 'divider', overflow: 'auto', bgcolor: 'background.paper' }}>
              {settingsSections.map((section) => (
                <Button
                  key={section.id}
                  fullWidth
                  onClick={() => onSelectSetting(section.id)}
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
                  <SettingHeader section={selectedSetting} texts={texts} />
                  <SectionEditor section={selectedSetting} detail={detail} texts={texts} softwareFields={softwareFields} onChange={onChange} onSoftwareChange={onSoftwareChange} onRunTask={onRunTask} hidePanelTitle />
                </Box>
              )}
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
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
