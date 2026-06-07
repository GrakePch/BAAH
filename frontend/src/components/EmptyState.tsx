import { Box, Typography } from '@mui/material';

export default function EmptyState({ title }: { title: string }) {
  return (
    <Box sx={{ minHeight: '100%', display: 'grid', placeItems: 'center', p: 4, color: 'text.secondary' }}>
      <Typography>{title}</Typography>
    </Box>
  );
}
