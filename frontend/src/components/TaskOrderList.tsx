import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, Button, Checkbox, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import type { JsonValue, TaskOption } from '../api/types';
import { t, type I18nTexts } from '../i18n';

interface Props {
  taskOrder: JsonValue | undefined;
  taskActivate: JsonValue | undefined;
  taskOptions: TaskOption[];
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
}

export default function TaskOrderList({ taskOrder, taskActivate, taskOptions, texts, onChange, onOpenTaskSettings, canOpenTaskSettings }: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const order = normalizeTaskOrder(taskOrder);
  const activate = normalizeTaskActivate(taskActivate, order.length);
  const options = useMemo(() => mergeTaskOptions(taskOptions, order), [taskOptions, order]);
  const optionByValue = useMemo(() => new Map(options.map((option) => [option.value, option])), [options]);

  const commit = (nextOrder: string[], nextActivate: boolean[]) => {
    onChange('TASK_ORDER', nextOrder);
    onChange('TASK_ACTIVATE', nextActivate.slice(0, nextOrder.length));
  };

  const updateActive = (index: number, checked: boolean) => {
    const nextActivate = [...activate];
    nextActivate[index] = checked;
    commit(order, nextActivate);
  };

  const addTask = (taskName: string) => {
    commit([...order, taskName], [...activate, true]);
    setTaskPickerOpen(false);
  };

  const removeTask = (index: number) => {
    commit(order.filter((_, rowIndex) => rowIndex !== index), activate.filter((_, rowIndex) => rowIndex !== index));
  };

  const moveTask = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    const nextOrder = [...order];
    const nextActivate = [...activate];
    const [task] = nextOrder.splice(fromIndex, 1);
    const [enabled] = nextActivate.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, task);
    nextActivate.splice(toIndex, 0, enabled);
    commit(nextOrder, nextActivate);
  };

  return (
    <Box sx={{ gridColumn: '1 / -1', display: 'grid', gap: 1.25 }}>
      <Dialog open={taskPickerOpen} onClose={() => setTaskPickerOpen(false)} fullWidth maxWidth="sm" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          <Typography component="span" variant="h6" sx={{ fontWeight: 740 }}>
            {`${t(texts, 'button_add', 'Add')} ${t(texts, 'config_task', 'task')}`}
          </Typography>
          <IconButton edge="end" onClick={() => setTaskPickerOpen(false)} aria-label={t(texts, 'button_hide', 'Close')}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ bgcolor: 'background.default' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1, pt: 0.5 }}>
            {options.map((option) => (
              <Button
                key={option.value}
                variant="outlined"
                onClick={() => addTask(option.value)}
                sx={{
                  minHeight: 48,
                  px: 1,
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  lineHeight: 1.25,
                  textAlign: 'left',
                  justifyContent: 'flex-start',
                }}
              >
                <Box component="span" sx={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-start', gap: 0.75 }}>
                  {option.emoji && (
                    <Box component="span" aria-hidden sx={{ flex: '0 0 auto', fontSize: 18, lineHeight: 1 }}>
                      {option.emoji}
                    </Box>
                  )}
                  <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    {option.label}
                  </Box>
                </Box>
              </Button>
            ))}
          </Box>
        </DialogContent>
      </Dialog>

      <Box sx={{ display: 'grid', gap: 0.75 }}>
        {order.map((taskName, index) => {
          const option = optionByValue.get(taskName);
          const label = option?.label ?? taskName;
          const hasSettings = Boolean(onOpenTaskSettings && canOpenTaskSettings?.(taskName));
          return (
            <Box
              key={`${taskName}-${index}`}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (dragIndex !== null) moveTask(dragIndex, index);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              sx={{
                display: 'grid',
                gridTemplateColumns: hasSettings ? '40px 32px 32px minmax(180px, 1fr) 40px 40px' : '40px 32px 32px minmax(180px, 1fr) 40px',
                alignItems: 'center',
                gap: 1,
                p: 1,
                border: '1px solid',
                borderColor: dragIndex === index ? 'primary.main' : 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
                cursor: 'grab',
                '&:hover': {
                  bgcolor: 'action.hover',
                },
              }}
            >
              <Checkbox checked={activate[index]} onChange={(event) => updateActive(index, event.target.checked)} inputProps={{ 'aria-label': `${t(texts, 'button_enable', 'Enable')} ${t(texts, 'config_task', 'task')} ${index + 1}` }} />
              <DragIndicatorIcon color="disabled" />
              <Box aria-hidden sx={{ width: 32, textAlign: 'center', fontSize: 20, lineHeight: 1 }}>
                {option?.emoji ?? ''}
              </Box>
              <Box sx={{ minWidth: 0, px: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {label}
                </Typography>
              </Box>
              {hasSettings && (
                <IconButton aria-label={`${t(texts, 'button_setting', 'Settings')} ${label}`} onClick={() => onOpenTaskSettings?.(taskName)}>
                  <SettingsOutlinedIcon />
                </IconButton>
              )}
              <IconButton color="error" aria-label={`${t(texts, 'button_delete', 'Delete')} ${t(texts, 'config_task', 'task')} ${index + 1}`} onClick={() => removeTask(index)}>
                <DeleteIcon />
              </IconButton>
            </Box>
          );
        })}
      </Box>

      <Button
        fullWidth
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => setTaskPickerOpen(true)}
        sx={{
          minHeight: 48,
          justifyContent: 'flex-start',
          px: 1.5,
          textAlign: 'left',
        }}
      >
        {`${t(texts, 'button_add', 'Add')} ${t(texts, 'config_task', 'task')}`}
      </Button>
    </Box>
  );
}

function normalizeTaskOrder(value: JsonValue | undefined): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function normalizeTaskActivate(value: JsonValue | undefined, length: number): boolean[] {
  const source = Array.isArray(value) ? value : [];
  return Array.from({ length }, (_, index) => (typeof source[index] === 'boolean' ? source[index] : true));
}

function mergeTaskOptions(taskOptions: TaskOption[], order: string[]): TaskOption[] {
  const seen = new Set<string>();
  const options: TaskOption[] = [];
  for (const option of taskOptions) {
    if (!option.value || seen.has(option.value)) continue;
    seen.add(option.value);
    options.push(option);
  }
  for (const taskName of order) {
    if (!taskName || seen.has(taskName)) continue;
    seen.add(taskName);
    options.push({ value: taskName, label: taskName, i18nKey: '' });
  }
  return options;
}
