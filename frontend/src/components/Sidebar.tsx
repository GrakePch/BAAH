import { Box, Button, Tab, Tabs } from '@mui/material';
import type { ConfigSection } from '../api/types';
import { t, type I18nTexts } from '../i18n';

export type ConfigTabType = ConfigSection['type'];

interface Props {
  sections: ConfigSection[];
  selectedSectionId: string;
  selectedTab: ConfigTabType;
  texts: I18nTexts;
  onSectionChange: (sectionId: string) => void;
  onTabChange: (tab: ConfigTabType) => void;
}

export default function Sidebar({ sections, selectedSectionId, selectedTab, texts, onSectionChange, onTabChange }: Props) {
  return (
    <Box sx={{ borderRight: { lg: '1px solid' }, borderBottom: { xs: '1px solid', lg: 0 }, borderColor: 'divider', overflow: 'auto', bgcolor: 'background.paper' }}>
      <Tabs
        value={selectedTab}
        onChange={(_, value: ConfigTabType) => onTabChange(value)}
        variant="fullWidth"
      >
        <Tab value="basic" label="BAAH" />
        <Tab value="daily" label={t(texts, 'setting_daily', 'Daily')} />
        <Tab value="quick" label={t(texts, 'config_quick_call_task', 'Quick')} />
      </Tabs>
      <Box sx={{ display: 'grid' }}>
        {sections.map((section) => (
          <Button
            key={section.id}
            onClick={() => onSectionChange(section.id)}
            sx={{
              justifyContent: 'flex-start',
              borderRadius: 0,
              px: 2,
              py: 1.25,
              borderLeft: section.id === selectedSectionId ? '4px solid' : '4px solid transparent',
              borderColor: section.id === selectedSectionId ? 'primary.main' : 'transparent',
              bgcolor: section.id === selectedSectionId ? 'action.selected' : 'transparent',
              color: section.id === selectedSectionId ? 'primary.main' : 'text.primary',
              '&:hover': {
                bgcolor: 'action.hover',
              },
            }}
          >
            {section.title}
          </Button>
        ))}
      </Box>
    </Box>
  );
}
