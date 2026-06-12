import { Box, FormControlLabel, Switch, TextField, Typography } from '@mui/material';
import type { ConfigDetail, ConfigSection, FieldSchema, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import ConfigField from './ConfigField';
import FlowActionGroupEditor from './FlowActionGroupEditor';
import StructuredListEditor, { PictureListEditor, type StructuredListConfig } from './StructuredListEditor';

interface PanelProps {
  detail: ConfigDetail;
  section: ConfigSection;
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
  hideTitle?: boolean;
}

const LIST_CONFIGS: Record<string, StructuredListConfig> = {
  TIMETABLE_TASK: {
    blockLabelKey: 'config_location',
    itemLabelKey: 'config_room',
    descriptionKey: 'config_desc_timetable',
    entryMode: 'number',
  },
  SHOP_NORMAL: {
    blockLabelKey: 'config_row',
    itemLabelKey: 'config_column',
    descriptionKey: 'config_desc_shop_edit',
    entryMode: 'number-switch',
    hasSwitch: true,
  },
  SHOP_CONTEST: {
    blockLabelKey: 'config_row',
    itemLabelKey: 'config_column',
    descriptionKey: 'config_desc_shop_edit',
    entryMode: 'number-switch',
    hasSwitch: true,
  },
  WANTED_HIGHEST_LEVEL: raidListConfig(['config_location', 'config_level', 'config_times'], [1, -1, -99]),
  SPECIAL_HIGHTEST_LEVEL: raidListConfig(['config_location', 'config_level', 'config_times'], [1, -1, -99]),
  EXCHANGE_HIGHEST_LEVEL: raidListConfig(['config_academy', 'config_level', 'config_times'], [1, -1, -99]),
  EVENT_QUEST_LEVEL: raidListConfig(['config_level', 'config_times'], [1, -99]),
  ONE_CLICK_RAID: raidListConfig(['config_task', 'config_times'], [1, -99], 'desc_one_click_raid'),
  HARD: raidListConfig(['config_location', 'config_level', 'config_times'], [1, 1, -99]),
  NORMAL: raidListConfig(['config_location', 'config_level', 'config_times'], [1, 1, -99]),
};

export function LoginPanel({ detail, section, texts, onChange, hideTitle = false }: PanelProps) {
  const enabledField = findField(section, 'USE_OBJ_FLOW_WHEN_LOGIN');
  const flowField = findField(section, 'OBJ_FLOW_WHEN_LOGIN');

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      {enabledField && (
        <FormControlLabel
          control={<Switch checked={Boolean(detail.config.USE_OBJ_FLOW_WHEN_LOGIN)} onChange={(event) => onChange('USE_OBJ_FLOW_WHEN_LOGIN', event.target.checked)} />}
          label={enabledField.label}
          sx={{ m: 0 }}
        />
      )}
      {flowField && Boolean(detail.config.USE_OBJ_FLOW_WHEN_LOGIN) && <FlowActionGroupEditor field={flowField} value={detail.config.OBJ_FLOW_WHEN_LOGIN} texts={texts} onChange={onChange} />}
    </Box>
  );
}

export function UserTaskPanel({ detail, section, texts, onChange, hideTitle = false }: PanelProps) {
  const textField = findField(section, 'USER_DEF_TASKS');
  const enabledField = findField(section, 'USE_OBJ_USER_DEFINE_TASK');
  const flowField = findField(section, 'OBJ_USER_DEFINE_TASK');
  const useFlow = Boolean(detail.config.USE_OBJ_USER_DEFINE_TASK);

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      {enabledField && (
        <FormControlLabel
          control={<Switch checked={useFlow} onChange={(event) => onChange('USE_OBJ_USER_DEFINE_TASK', event.target.checked)} />}
          label={enabledField.label}
          sx={{ m: 0 }}
        />
      )}
      {useFlow && flowField && <FlowActionGroupEditor field={flowField} value={detail.config.OBJ_USER_DEFINE_TASK} texts={texts} onChange={onChange} />}
      {!useFlow && textField && <TextField fullWidth multiline minRows={8} label={textField.label} value={String(detail.config.USER_DEF_TASKS ?? '')} onChange={(event) => onChange('USER_DEF_TASKS', event.target.value)} />}
    </Box>
  );
}

export function TimetablePanel({ detail, section, texts, onChange, hideTitle = false }: PanelProps) {
  const smartField = findField(section, 'SMART_TIMETABLE');
  const taskField = findField(section, 'TIMETABLE_TASK');
  const picField = findField(section, 'TIMETABLE_SPECIAL_STUDENT_PIC');
  const smart = Boolean(detail.config.SMART_TIMETABLE);
  const normalFields = section.fields.filter((field) => !['TIMETABLE_TASK', 'TIMETABLE_SPECIAL_STUDENT_PIC', 'SMART_TIMETABLE'].includes(field.key));

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      {smartField && <ConfigField field={smartField} value={detail.config.SMART_TIMETABLE} texts={texts} onChange={onChange} />}
      {smart ? (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2 }}>
          {normalFields.map((field) => (
            <ConfigField key={field.key} field={field} value={detail.config[field.key]} texts={texts} onChange={onChange} />
          ))}
          {picField && <PictureListEditor configName={detail.name} field={picField} value={detail.config.TIMETABLE_SPECIAL_STUDENT_PIC} texts={texts} description={t(texts, 'config_timetable_special_student_pic_desc', '')} onChange={onChange} />}
        </Box>
      ) : (
        taskField && <StructuredListEditor field={taskField} value={detail.config.TIMETABLE_TASK} texts={texts} config={LIST_CONFIGS.TIMETABLE_TASK} onChange={onChange} />
      )}
    </Box>
  );
}

export function ShopPanel({ detail, section, texts, onChange }: PanelProps) {
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <ShopBlock title={t(texts, 'config_shop_normal', 'Normal shop')} prefix="SHOP_NORMAL" detail={detail} section={section} texts={texts} onChange={onChange} />
      <ShopBlock title={t(texts, 'config_shop_contest', 'Contest shop')} prefix="SHOP_CONTEST" detail={detail} section={section} texts={texts} onChange={onChange} />
    </Box>
  );
}

export function OneClickRaidPanel({ detail, section, texts, onChange, hideTitle = false }: PanelProps) {
  const duringEvent = Boolean(detail.config.DO_ONE_CLICK_RAID_ONLY_DURING_EVENT);
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {!hideTitle && <SectionTitle title={section.title} />}
      {section.fields.map((field) => {
        if (field.key === 'DO_ONE_CLICK_RAID_ONLY_DURING_NORMAL_TRIPLE' || field.key === 'DO_ONE_CLICK_RAID_ONLY_DURING_HARD_TRIPLE') {
          return duringEvent ? <ConfigField key={field.key} field={field} value={detail.config[field.key]} texts={texts} onChange={onChange} /> : null;
        }
        if (field.key === 'ONE_CLICK_RAID') {
          return <StructuredListEditor key={field.key} field={field} value={detail.config[field.key]} texts={texts} config={LIST_CONFIGS.ONE_CLICK_RAID} onChange={onChange} />;
        }
        return <ConfigField key={field.key} field={field} value={detail.config[field.key]} texts={texts} onChange={onChange} />;
      })}
    </Box>
  );
}

export function renderStructuredField(field: FieldSchema, detail: ConfigDetail, texts: I18nTexts, onChange: (key: string, value: JsonValue) => void) {
  const config = LIST_CONFIGS[field.key];
  if (!config) return null;
  return <StructuredListEditor key={field.key} field={field} value={detail.config[field.key]} texts={texts} config={config} onChange={onChange} />;
}

function ShopBlock({ title, prefix, detail, section, texts, onChange }: { title: string; prefix: 'SHOP_NORMAL' | 'SHOP_CONTEST'; detail: ConfigDetail; section: ConfigSection; texts: I18nTexts; onChange: (key: string, value: JsonValue) => void }) {
  const switchField = findField(section, `${prefix}_SWITCH`);
  const refreshField = findField(section, `${prefix}_REFRESH_TIME`);
  const buyAllField = findField(section, `${prefix}_BUYALL`);
  const listField = findField(section, prefix);
  const buyAll = Boolean(detail.config[`${prefix}_BUYALL`]);

  return (
    <Box sx={{ display: 'grid', gap: 1.25, borderBottom: '1px solid', borderColor: 'divider', pb: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' }, gap: 2 }}>
        {switchField && <ConfigField field={switchField} value={detail.config[switchField.key]} texts={texts} onChange={onChange} />}
        {refreshField && <ConfigField field={refreshField} value={detail.config[refreshField.key]} texts={texts} onChange={onChange} />}
        {buyAllField && <ConfigField field={buyAllField} value={detail.config[buyAllField.key]} texts={texts} onChange={onChange} />}
      </Box>
      {!buyAll && listField && <StructuredListEditor field={listField} value={detail.config[prefix]} texts={texts} config={LIST_CONFIGS[prefix]} onChange={onChange} />}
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

function raidListConfig(tupleLabelKeys: string[], minValues: number[], descriptionKey = 'config_desc_list_edit'): StructuredListConfig {
  return {
    blockLabelKey: 'config_day',
    itemLabelKey: 'config_task',
    tupleLabelKeys,
    descriptionKey,
    entryMode: 'tuple',
    hasSwitch: true,
    minValues,
  };
}

function findField(section: ConfigSection, key: string): FieldSchema | undefined {
  return section.fields.find((field) => field.key === key);
}
