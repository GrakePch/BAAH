import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import StopIcon from '@mui/icons-material/Stop';
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import type { ConfigDetail, JsonValue, TaskStatusItem } from '../api/types';
import { t, type I18nTexts } from '../i18n';
import ConfigField from './ConfigField';

interface Props {
  detail: ConfigDetail;
  task: TaskStatusItem | null;
  texts: I18nTexts;
  onFieldChange: (key: string, value: JsonValue) => void;
  onSave: () => void;
  onRun: () => void;
  onStop: () => void;
}

export default function TopBar({ detail, task, texts, onFieldChange, onSave, onRun, onStop }: Props) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Button component={RouterLink} to="/" startIcon={<ArrowBackIcon />} variant="text">
        {t(texts, 'text_back', 'Back')}
      </Button>
      <Typography sx={{ minWidth: 130, fontWeight: 760 }}>{detail.name}</Typography>
      <TopBarSelect detail={detail} keyName="SERVER_TYPE" label={t(texts, 'setting_server', 'Server')} onChange={onFieldChange} />
      <TopBarText detail={detail} keyName={detail.config.ADB_DIRECT_USE_SERIAL_NUMBER ? 'ADB_SEIAL_NUMBER' : 'TARGET_IP_PATH'} onChange={onFieldChange} />
      {!detail.config.ADB_DIRECT_USE_SERIAL_NUMBER && <TopBarText detail={detail} keyName="TARGET_PORT" onChange={onFieldChange} />}
      <TopBarText detail={detail} keyName="TARGET_EMULATOR_PATH" onChange={onFieldChange} grow />
      <Button startIcon={<SaveIcon />} variant="outlined" onClick={onSave}>
        {t(texts, 'button_save', 'Save')}
      </Button>
      {task?.running ? (
        <Button startIcon={<StopIcon />} color="error" variant="contained" onClick={onStop}>
          {t(texts, 'text_stop', 'Stop')}
        </Button>
      ) : (
        <Button startIcon={<PlayArrowIcon />} variant="contained" onClick={onRun}>
          {t(texts, 'button_save_and_run_gui', 'Run')}
        </Button>
      )}
    </Box>
  );
}

function TopBarSelect({ detail, keyName, label, onChange }: { detail: ConfigDetail; keyName: string; label: string; onChange: (key: string, value: JsonValue) => void }) {
  const field = detail.schema.sections.flatMap((section) => section.fields).find((candidate) => candidate.key === keyName);
  return (
    <FormControl size="small" sx={{ minWidth: 150 }}>
      <InputLabel>{label}</InputLabel>
      <Select label={label} value={String(detail.config[keyName] ?? '')} onChange={(event) => onChange(keyName, event.target.value)}>
        {(field?.options ?? []).map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

function TopBarText({ detail, keyName, onChange, grow = false }: { detail: ConfigDetail; keyName: string; onChange: (key: string, value: JsonValue) => void; grow?: boolean }) {
  const schemaField = detail.schema.sections.flatMap((section) => section.fields).find((candidate) => candidate.key === keyName);
  return (
    <Box sx={{ flex: grow ? 1 : '0 0 120px', minWidth: grow ? 180 : 100 }}>
      <ConfigField
        field={schemaField ?? { key: keyName, label: keyName, type: typeof detail.config[keyName] === 'number' ? 'integer' : 'string', options: null, defaultValue: undefined }}
        value={detail.config[keyName]}
        onChange={onChange}
      />
    </Box>
  );
}
