import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import { forwardRef, useImperativeHandle, useMemo, useState } from 'react';
import type { JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';

const DEFAULT_TASK_NAMES = [
  '登录游戏',
  '清momotalk',
  '咖啡馆',
  '咖啡馆只摸头',
  '课程表',
  '社团',
  '制造',
  '商店',
  '每日免费奖励',
  '购买AP',
  '悬赏通缉',
  '特殊任务',
  '学园交流会',
  '战术测试',
  '战术大赛',
  '困难关卡',
  '活动关卡',
  '活动一览',
  '总力战',
  '大决战',
  '每日任务',
  '邮件',
  '普通关卡',
  '一键扫荡',
  '普通推图',
  '困难推图',
  '主线剧情',
  '短篇剧情',
  '支线剧情',
  '挑战任务',
  '自定义任务',
];

interface Props {
  taskOrder: JsonValue | undefined;
  taskActivate: JsonValue | undefined;
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
}

export interface TaskOrderListHandle {
  openTaskPicker: () => void;
}

const TaskOrderList = forwardRef<TaskOrderListHandle, Props>(function TaskOrderList({ taskOrder, taskActivate, texts, onChange, onOpenTaskSettings, canOpenTaskSettings }, ref) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const order = normalizeTaskOrder(taskOrder);
  const activate = normalizeTaskActivate(taskActivate, order.length);
  const options = useMemo(() => Array.from(new Set([...DEFAULT_TASK_NAMES, ...order])).filter(Boolean), [order]);

  useImperativeHandle(ref, () => ({
    openTaskPicker: () => setTaskPickerOpen(true),
  }));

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
      <Dialog open={taskPickerOpen} onClose={() => setTaskPickerOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{`${t(texts, 'button_add', 'Add')} ${t(texts, 'config_task', 'task')}`}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 1, pt: 0.5 }}>
            {options.map((option) => (
              <Button
                key={option}
                variant="outlined"
                onClick={() => addTask(option)}
                sx={{
                  minHeight: 48,
                  px: 1,
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  lineHeight: 1.25,
                  textAlign: 'center',
                }}
              >
                {option}
              </Button>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTaskPickerOpen(false)}>{t(texts, 'button_cancel', 'Cancel')}</Button>
        </DialogActions>
      </Dialog>

      <Box sx={{ display: 'grid', gap: 0.75 }}>
        {order.map((taskName, index) => {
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
                gridTemplateColumns: hasSettings ? '40px 32px minmax(180px, 1fr) 40px 40px' : '40px 32px minmax(180px, 1fr) 40px',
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
              <Box sx={{ minWidth: 0, px: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {taskName}
                </Typography>
              </Box>
              {hasSettings && (
                <IconButton aria-label={`${t(texts, 'button_setting', 'Settings')} ${taskName}`} onClick={() => onOpenTaskSettings?.(taskName)}>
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

    </Box>
  );
});

export default TaskOrderList;

function normalizeTaskOrder(value: JsonValue | undefined): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function normalizeTaskActivate(value: JsonValue | undefined, length: number): boolean[] {
  const source = Array.isArray(value) ? value : [];
  return Array.from({ length }, (_, index) => (typeof source[index] === 'boolean' ? source[index] : true));
}
