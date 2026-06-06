import { Box } from '@mui/material';
import type { PropsWithChildren } from 'react';

export default function AppShell({ children }: PropsWithChildren) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default', color: 'text.primary' }}>
      <Box component="main" sx={{ flex: 1, minHeight: 0, bgcolor: 'background.default' }}>
        {children}
      </Box>
    </Box>
  );
}
