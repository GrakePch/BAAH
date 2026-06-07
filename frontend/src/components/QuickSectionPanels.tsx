import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, Button, IconButton, TextField, Typography } from '@mui/material';
import { useMemo } from 'react';
import type { ConfigDetail, ConfigSection, FieldSchema, JsonValue, TaskOption } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import ConfigField from './ConfigField';

interface PanelProps {
  detail: ConfigDetail;
  section: ConfigSection;
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
  onRunTask: (taskName: string) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
  hideTitle?: boolean;
}

interface QuickRunPanelProps {
  section: ConfigSection;
  texts: I18nTexts;
  taskOptions: TaskOption[];
  onRunTask: (taskName: string) => void;
  onOpenTaskSettings?: (taskName: string) => void;
  canOpenTaskSettings?: (taskName: string) => boolean;
  hideTitle?: boolean;
}

const QUICK_TASK_ROWS: Array<Array<{ taskName: string; labelKey: string }>> = [
  [{ taskName: '清momotalk', labelKey: 'task_clear_momotalk' }],
  [
    { taskName: '主线剧情', labelKey: 'push_main_story' },
    { taskName: '短篇剧情', labelKey: 'task_short_story' },
    { taskName: '支线剧情', labelKey: 'task_side_story' },
  ],
  [{ taskName: '挑战任务', labelKey: 'task_solve_challenge' }],
  [
    { taskName: '普通推图', labelKey: 'push_normal' },
    { taskName: '困难推图', labelKey: 'push_hard' },
  ],
  [{ taskName: '活动一览', labelKey: 'task_event_recap' }],
];
const QUICK_TASKS = QUICK_TASK_ROWS.flat();

const COLORS = [
  { key: 'red', labelKey: 'team_red' },
  { key: 'yellow', labelKey: 'team_yellow' },
  { key: 'blue', labelKey: 'team_blue' },
  { key: 'purple', labelKey: 'team_purple' },
] as const;

export function QuickRunPanel({ section, texts, taskOptions, onRunTask, onOpenTaskSettings, canOpenTaskSettings, hideTitle = false }: QuickRunPanelProps) {
  const optionByValue = useMemo(() => new Map(taskOptions.map((option) => [option.value, option])), [taskOptions]);
  const optionByI18nKey = useMemo(() => new Map(taskOptions.map((option) => [option.i18nKey, option])), [taskOptions]);

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      <Typography variant="body2" color="text.secondary">
        {t(texts, 'config_desc_quick_call_task', '')}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 1.25 }}>
        {QUICK_TASKS.map((task) => {
          const hasSettings = Boolean(onOpenTaskSettings && canOpenTaskSettings?.(task.taskName));
          const emoji = optionByValue.get(task.taskName)?.emoji ?? optionByI18nKey.get(task.labelKey)?.emoji ?? '';
          const label = t(texts, task.labelKey, task.taskName);
          return (
            <Box
              key={task.taskName}
              role="button"
              tabIndex={0}
              onClick={() => onRunTask(task.taskName)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onRunTask(task.taskName);
                }
              }}
              sx={{
                minHeight: 176,
                p: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                bgcolor: 'background.paper',
                display: 'grid',
                width: '100%',
                gridTemplateRows: 'minmax(0, 1fr) auto',
                gridTemplateAreas: '"title" "action"',
                alignItems: 'stretch',
                justifyItems: 'stretch',
                justifyContent: 'stretch',
                gap: 1,
                textAlign: 'left',
                cursor: 'pointer',
                transition: (theme) => theme.transitions.create(['background-color', 'border-color', 'box-shadow'], { duration: theme.transitions.duration.shorter }),
                '&:hover': {
                  bgcolor: 'action.hover',
                  borderColor: 'primary.main',
                  boxShadow: 1,
                },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                },
              }}
            >
              <Typography sx={{ gridArea: 'title', minWidth: 0, alignSelf: 'start', justifySelf: 'start', textAlign: 'left', fontWeight: 700, overflowWrap: 'anywhere', lineHeight: 1.25, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                {emoji && (
                  <Box component="span" aria-hidden sx={{ flex: '0 0 auto', fontSize: 20, lineHeight: 1 }}>
                    {emoji}
                  </Box>
                )}
                <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  {label}
                </Box>
              </Typography>
              <Box sx={{ gridArea: 'action', display: 'flex', justifySelf: 'end', alignSelf: 'end', alignItems: 'center', gap: 1 }}>
                {hasSettings && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<SettingsOutlinedIcon />}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenTaskSettings?.(task.taskName);
                    }}
                    sx={{ minHeight: 40 }}
                  >
                    {t(texts, 'button_setting', 'Settings')}
                  </Button>
                )}
                <IconButton
                  color="primary"
                  aria-label={t(texts, 'button_save_and_run_gui', 'Run')}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRunTask(task.taskName);
                  }}
                  sx={{ width: 40, height: 40, borderRadius: 1, bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.dark' } }}
                >
                  <PlayArrowIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export function ExplorePanel({ detail, section, texts, onChange, onRunTask, hideTitle = false }: PanelProps) {
  const autoTeam = Boolean(detail.config.EXPLORE_AUTO_TEAM);
  const rainbowTeams = Boolean(detail.config.EXPLORE_RAINBOW_TEAMS);

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      <Typography variant="body2" color="text.secondary">
        {t(texts, 'desc_team_strength', '')}
      </Typography>
      <ConfigField field={fieldOrFallback(section, 'EXPLORE_AUTO_TEAM', t(texts, 'config_auto_team', 'Auto team'), 'boolean')} value={detail.config.EXPLORE_AUTO_TEAM} texts={texts} onChange={onChange} />
      {!autoTeam && <ConfigField field={fieldOrFallback(section, 'EXPLORE_RAINBOW_TEAMS', t(texts, 'config_rainbow_teams_desc', 'Rainbow teams'), 'boolean')} value={detail.config.EXPLORE_RAINBOW_TEAMS} texts={texts} onChange={onChange} />}
      {!autoTeam && !rainbowTeams && (
        <Typography variant="body2" color="error">
          {t(texts, 'desc_cli_since_manual', '')}
        </Typography>
      )}
      {!autoTeam && <TeamStrengthEditor value={detail.config.TEAM_SET_STRENGTH} texts={texts} onChange={(value) => onChange('TEAM_SET_STRENGTH', value)} />}

      <ExploreRunBlock
        title={t(texts, 'push_normal', 'Normal explore')}
        notice={t(texts, 'config_explore_attention', '')}
        taskName="普通推图"
        fields={[
          fieldOrFallback(section, 'PUSH_NORMAL_USE_SIMPLE', t(texts, 'config_use_simple_explore', 'Use simple explore'), 'boolean'),
          fieldOrFallback(section, 'PUSH_NORMAL_QUEST', t(texts, 'config_push_normal_desc', 'Normal start chapter'), 'integer'),
          fieldOrFallback(section, 'PUSH_NORMAL_QUEST_LEVEL', t(texts, 'config_level', 'Level'), 'integer'),
        ]}
        detail={detail}
        texts={texts}
        onChange={onChange}
        onRunTask={onRunTask}
      />
      <ExploreRunBlock
        title={t(texts, 'push_hard', 'Hard explore')}
        notice={t(texts, 'config_explore_attention', '')}
        taskName="困难推图"
        fields={[
          fieldOrFallback(section, 'PUSH_HARD_USE_SIMPLE', t(texts, 'config_use_simple_explore', 'Use simple explore'), 'boolean'),
          fieldOrFallback(section, 'PUSH_HARD_QUEST', t(texts, 'config_push_hard_desc', 'Hard start chapter'), 'integer'),
          fieldOrFallback(section, 'PUSH_HARD_QUEST_LEVEL', t(texts, 'config_level', 'Level'), 'integer'),
        ]}
        detail={detail}
        texts={texts}
        onChange={onChange}
        onRunTask={onRunTask}
      />
    </Box>
  );
}

function ExploreRunBlock({ title, notice, taskName, fields, detail, texts, onChange, onRunTask }: { title: string; notice: string; taskName: string; fields: FieldSchema[]; detail: ConfigDetail; texts: I18nTexts; onChange: (key: string, value: JsonValue) => void; onRunTask: (taskName: string) => void }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.25, borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      {notice && (
        <Typography variant="body2" color="text.secondary">
          {notice}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2 }}>
        {fields.map((field) => (
          <ConfigField key={field.key} field={field} value={detail.config[field.key]} texts={texts} onChange={onChange} />
        ))}
      </Box>
      <Button variant="outlined" startIcon={<PlayArrowIcon />} onClick={() => onRunTask(taskName)} sx={{ justifySelf: 'start' }}>
        {title}
      </Button>
    </Box>
  );
}

function TeamStrengthEditor({ value, texts, onChange }: { value: JsonValue | undefined; texts: I18nTexts; onChange: (value: JsonValue) => void }) {
  const teams = normalizeTeams(value);
  const updateTeam = (teamIndex: number, color: string, nextValue: number) => {
    onChange(teams.map((team, index) => (index === teamIndex ? { ...team, [color]: nextValue } : team)) as JsonValue);
  };

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      {teams.map((team, teamIndex) => (
        <Box key={teamIndex} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', p: 1.25, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 64 }}>
            队伍 {teamIndex + 1}
          </Typography>
          {COLORS.map((color) => (
            <TextField
              key={color.key}
              size="small"
              type="number"
              label={t(texts, color.labelKey, color.key)}
              value={team[color.key]}
              inputProps={{ min: 0, max: 10 }}
              onChange={(event) => updateTeam(teamIndex, color.key, clamp(Number.parseInt(event.target.value || '0', 10), 0, 10))}
              sx={{ width: 110 }}
            />
          ))}
        </Box>
      ))}
    </Box>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <Typography variant="h6" sx={{ fontWeight: 700, borderBottom: '1px solid', borderColor: 'divider', pb: 1 }}>
      {title}
    </Typography>
  );
}

function fieldOrFallback(section: ConfigSection, key: string, label: string, type: FieldSchema['type']): FieldSchema {
  return section.fields.find((field) => field.key === key) ?? { key, label, type, options: null, defaultValue: undefined };
}

function normalizeTeams(value: JsonValue | undefined): Array<Record<(typeof COLORS)[number]['key'], number>> {
  const source = Array.isArray(value) ? value : [];
  return Array.from({ length: 4 }, (_, index) => {
    const team = typeof source[index] === 'object' && source[index] !== null && !Array.isArray(source[index]) ? source[index] : {};
    return {
      red: numberFromRecord(team, 'red'),
      yellow: numberFromRecord(team, 'yellow'),
      blue: numberFromRecord(team, 'blue'),
      purple: numberFromRecord(team, 'purple'),
    };
  });
}

function numberFromRecord(record: object, key: string): number {
  const value = (record as Record<string, JsonValue>)[key];
  return typeof value === 'number' ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
