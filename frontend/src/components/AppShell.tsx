import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { AppBar, Box, Toolbar, Typography } from '@mui/material';
import type { PropsWithChildren } from 'react';

export default function AppShell({ children }: PropsWithChildren) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default', color: 'text.primary' }}>
      <AppBar position="sticky" elevation={0} color="default" sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar variant="dense" sx={{ minHeight: 52 }}>
          <SettingsOutlinedIcon sx={{ mr: 1 }} />
          <Typography variant="h6" sx={{ fontSize: 18, fontWeight: 700 }}>
            Blue Archive Aris Helper
          </Typography>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flex: 1, minHeight: 0, bgcolor: 'background.default' }}>
        {children}
      </Box>
    </Box>
  );
}
