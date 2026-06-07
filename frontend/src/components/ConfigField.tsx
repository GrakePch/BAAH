import { Box, FormControl, FormControlLabel, InputLabel, MenuItem, Select, Switch, TextField, Typography } from '@mui/material';
import type { FieldSchema, JsonValue } from '../api/types';
import { optionLabel, type I18nTexts } from '../i18n';

interface Props {
  field: FieldSchema;
  value: JsonValue | undefined;
  texts?: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
}

export default function ConfigField({ field, value, texts, onChange }: Props) {
  if (field.type === 'boolean') {
    return (
      <FormControlLabel
        control={<Switch checked={Boolean(value)} onChange={(event) => onChange(field.key, event.target.checked)} />}
        label={<Box><Typography variant="body2">{field.label}</Typography></Box>}
      />
    );
  }

  if (field.type === 'enum' && field.options) {
    return (
      <FormControl fullWidth size="small">
        <InputLabel>{field.label}</InputLabel>
        <Select label={field.label} value={String(value ?? '')} onChange={(event) => onChange(field.key, event.target.value)}>
          {field.options.map((option) => (
            <MenuItem key={option} value={option}>
              {optionLabel(texts, field.key, option)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  }

  if (field.type === 'array' || field.type === 'object') {
    return (
      <TextField
        fullWidth
        multiline
        minRows={4}
        label={field.label}
        value={JSON.stringify(value ?? (field.type === 'array' ? [] : {}), null, 2)}
        onChange={(event) => {
          try {
            onChange(field.key, JSON.parse(event.target.value) as JsonValue);
          } catch {
            onChange(field.key, event.target.value);
          }
        }}
      />
    );
  }

  return (
    <TextField
      fullWidth
      size="small"
      type={field.type === 'integer' || field.type === 'number' ? 'number' : 'text'}
      label={field.label}
      value={value ?? ''}
      onChange={(event) => {
        const rawValue = event.target.value;
        if (field.type === 'integer') {
          onChange(field.key, rawValue === '' ? '' : Number.parseInt(rawValue, 10));
          return;
        }
        if (field.type === 'number') {
          onChange(field.key, rawValue === '' ? '' : Number(rawValue));
          return;
        }
        onChange(field.key, rawValue);
      }}
    />
  );
}
