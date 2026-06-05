import { Box, Typography } from '@mui/material';

interface Props {
  logs: string[];
  title?: string;
}

export default function LogPanel({ logs, title = 'Log' }: Props) {
  return (
    <Box sx={{ height: '100%', minHeight: 220, display: 'flex', flexDirection: 'column', borderTop: '1px solid', borderColor: 'divider' }}>
      <Typography variant="subtitle2" sx={{ px: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        {title}
      </Typography>
      <Box
        component="pre"
        sx={{
          flex: 1,
          m: 0,
          p: 2,
          bgcolor: 'background.default',
          color: 'text.primary',
          overflow: 'auto',
          fontSize: 12,
          lineHeight: 1.55,
          fontFamily: 'Consolas, "SFMono-Regular", monospace',
          whiteSpace: 'pre-wrap',
        }}
      >
        {logs.join('\n')}
      </Box>
    </Box>
  );
}
