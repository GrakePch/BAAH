import { Box, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';

interface Props {
  logs: string[];
  title?: string;
  showTitle?: boolean;
  autoScroll?: boolean;
}

export default function LogPanel({ logs, title = 'Log', showTitle = true, autoScroll = false }: Props) {
  const scrollRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (!autoScroll || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [autoScroll, logs.length]);

  return (
    <Box sx={{ height: '100%', minHeight: 220, minWidth: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', borderTop: '1px solid', borderColor: 'divider' }}>
      {showTitle && (
        <Typography variant="subtitle2" sx={{ px: 2, py: 1, flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider' }}>
          {title}
        </Typography>
      )}
      <Box
        ref={scrollRef}
        component="pre"
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          maxWidth: '100%',
          m: 0,
          p: 2,
          bgcolor: 'background.default',
          color: 'text.primary',
          overflowX: 'auto',
          overflowY: 'auto',
          fontSize: 12,
          lineHeight: 1.55,
          fontFamily: 'Consolas, "SFMono-Regular", monospace',
          whiteSpace: 'pre',
        }}
      >
        {logs.join('\n')}
      </Box>
    </Box>
  );
}
