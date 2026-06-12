import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { Box, Button, CircularProgress, FormControlLabel, IconButton, Switch, TextField, Typography } from '@mui/material';
import { api, userStorageImageUrl } from '../api/client';
import type { FieldSchema, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';

type ListValue = Array<Array<JsonValue>>;
type EntryMode = 'number' | 'number-switch' | 'tuple';

export interface StructuredListConfig {
  blockLabelKey: string;
  itemLabelKey: string;
  tupleLabelKeys?: string[];
  descriptionKey?: string;
  entryMode: EntryMode;
  hasSwitch?: boolean;
  minValues?: number[];
}

interface StructuredListProps {
  field: FieldSchema;
  value: JsonValue | undefined;
  texts: I18nTexts;
  config: StructuredListConfig;
  onChange: (key: string, value: JsonValue) => void;
}

export default function StructuredListEditor({ field, value, texts, config, onChange }: StructuredListProps) {
  const list = normalizeList(value);
  const blockLabel = t(texts, config.blockLabelKey, config.blockLabelKey);
  const itemLabel = t(texts, config.itemLabelKey, config.itemLabelKey);
  const tupleLabels = (config.tupleLabelKeys ?? []).map((key) => t(texts, key, key));

  const commit = (next: ListValue) => onChange(field.key, next as JsonValue);
  const updateBlock = (blockIndex: number, nextBlock: JsonValue[]) => commit(list.map((block, index) => (index === blockIndex ? nextBlock : block)));
  const addBlock = () => commit([...list, []]);
  const deleteBlock = () => commit(list.slice(0, -1));

  return (
    <Box sx={{ gridColumn: '1 / -1', display: 'grid', gap: 1.25 }}>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {field.label}
        </Typography>
        {config.descriptionKey && (
          <Typography variant="body2" color="text.secondary">
            {t(texts, config.descriptionKey, '')}
          </Typography>
        )}
      </Box>

      {list.map((block, blockIndex) => (
        <Box key={blockIndex} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', p: 1.25, display: 'grid', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {t(texts, 'config_nth', 'No.')} {blockIndex + 1} {blockLabel}
          </Typography>
          {block.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t(texts, 'config_no_tasks_set_here', 'No tasks set here')}
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {block.map((entry, entryIndex) => (
                <ListEntryEditor
                  key={entryIndex}
                  entry={entry}
                  texts={texts}
                  entryMode={config.entryMode}
                  hasSwitch={config.hasSwitch}
                  labels={config.entryMode === 'tuple' ? tupleLabels : [itemLabel]}
                  minValues={config.minValues}
                  onChange={(nextEntry) => updateBlock(blockIndex, block.map((current, index) => (index === entryIndex ? nextEntry : current)))}
                />
              ))}
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => updateBlock(blockIndex, [...block, createEntry(block, config)])}>
              {t(texts, 'button_add', 'Add')} {itemLabel}
            </Button>
            {block.length > 0 && (
              <Button size="small" color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => updateBlock(blockIndex, block.slice(0, -1))}>
                {t(texts, 'button_delete', 'Delete')} {itemLabel}
              </Button>
            )}
          </Box>
        </Box>
      ))}

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={addBlock}>
          {t(texts, 'button_add', 'Add')} {blockLabel}
        </Button>
        {list.length > 0 && (
          <Button size="small" color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={deleteBlock}>
            {t(texts, 'button_delete', 'Delete')} {blockLabel}
          </Button>
        )}
      </Box>
    </Box>
  );
}

function ListEntryEditor({ entry, texts, entryMode, hasSwitch, labels, minValues, onChange }: { entry: JsonValue; texts: I18nTexts; entryMode: EntryMode; hasSwitch?: boolean; labels: string[]; minValues?: number[]; onChange: (value: JsonValue) => void }) {
  if (entryMode === 'tuple') {
    const values = Array.isArray(entry) ? entry : [];
    const numericCount = labels.length;
    return (
      <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        {labels.map((label, index) => (
          <NumberInput
            key={label}
            label={label}
            value={toNumber(values[index], minValues?.[index] ?? 1)}
            min={minValues?.[index]}
            onChange={(nextValue) => onChange(values.map((current, currentIndex) => (currentIndex === index ? nextValue : current)) as JsonValue)}
          />
        ))}
        {hasSwitch && values.length > numericCount && (
          <FormControlLabel
            control={<Switch size="small" checked={Boolean(values[numericCount])} onChange={(event) => onChange([...values.slice(0, numericCount), event.target.checked] as JsonValue)} />}
            label={t(texts, 'button_enable', 'Enable')}
          />
        )}
      </Box>
    );
  }

  if (Array.isArray(entry)) {
    return (
      <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1, display: 'grid', gap: 0.75 }}>
        <NumberInput label={labels[0]} value={toNumber(entry[0], 1)} min={1} onChange={(nextValue) => onChange([nextValue, ...(entry.slice(1) as JsonValue[])] as JsonValue)} />
        {hasSwitch && entry.length >= 2 && (
          <FormControlLabel control={<Switch size="small" checked={Boolean(entry[1])} onChange={(event) => onChange([entry[0], event.target.checked] as JsonValue)} />} label={t(texts, 'button_enable', 'Enable')} />
        )}
      </Box>
    );
  }

  return <NumberInput label={labels[0]} value={toNumber(entry, 1)} min={1} onChange={onChange} />;
}

function NumberInput({ label, value, min, onChange }: { label: string; value: number; min?: number; onChange: (value: number) => void }) {
  return (
    <TextField
      size="small"
      type="number"
      label={label}
      value={value}
      inputProps={{ min }}
      onChange={(event) => onChange(event.target.value === '' ? 0 : Number.parseInt(event.target.value, 10))}
      sx={{ width: 96 }}
    />
  );
}

function normalizeList(value: JsonValue | undefined): ListValue {
  return Array.isArray(value) ? value.map((block) => (Array.isArray(block) ? block : [])) : [];
}

function createEntry(block: JsonValue[], config: StructuredListConfig): JsonValue {
  if (config.entryMode === 'tuple') {
    const size = config.tupleLabelKeys?.length ?? 2;
    const values = Array.from({ length: size }, (_, index) => (config.minValues?.[index] ?? 1));
    return (config.hasSwitch ? [...values, true] : values) as JsonValue;
  }

  const last = block[block.length - 1];
  const lastValue = Array.isArray(last) ? toNumber(last[0], 0) : toNumber(last, 0);
  return config.hasSwitch ? ([lastValue + 1, true] as JsonValue) : lastValue + 1;
}

function toNumber(value: JsonValue | undefined, fallback: number): number {
  return typeof value === 'number' ? value : fallback;
}

interface PictureListProps {
  configName: string;
  field: FieldSchema;
  value: JsonValue | undefined;
  texts: I18nTexts;
  description?: string;
  onChange: (key: string, value: JsonValue) => void;
}

export function PictureListEditor({ configName, field, value, texts, description, onChange }: PictureListProps) {
  const list = Array.isArray(value) ? value : [];
  const [cuttingIndex, setCuttingIndex] = useState<number | null>(null);
  const [error, setError] = useState('');
  const commit = (next: JsonValue[]) => onChange(field.key, next as JsonValue);
  const updatePath = (index: number, path: string) => {
    commit(list.map((current, currentIndex) => (currentIndex === index ? ({ path } as JsonValue) : current)));
  };
  const screencut = async (index: number) => {
    setError('');
    setCuttingIndex(index);
    try {
      const result = await api.screencutConfigImage(configName);
      updatePath(index, result.path);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setCuttingIndex(null);
    }
  };

  return (
    <Box sx={{ gridColumn: '1 / -1', display: 'grid', gap: 1 }}>
      <Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {field.label}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      {error && (
        <Typography variant="body2" color="error">
          {error}
        </Typography>
      )}
      {list.map((item, index) => {
        const path = typeof item === 'object' && item && !Array.isArray(item) && typeof item.path === 'string' ? item.path : '';
        return (
          <Box key={index} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '96px 1fr auto auto' }, alignItems: 'center', gap: 1 }}>
            <Box
              component={path ? 'img' : 'div'}
              src={path ? userStorageImageUrl(path) : undefined}
              alt=""
              sx={{
                width: 96,
                height: 72,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'action.hover',
                objectFit: 'contain',
                display: 'block',
              }}
            />
            <TextField size="small" label={t(texts, 'text_path', 'Path')} value={path} onChange={(event) => updatePath(index, event.target.value)} sx={{ minWidth: { xs: 0, md: 320 } }} />
            <Button
              size="small"
              variant="outlined"
              startIcon={cuttingIndex === index ? <CircularProgress size={16} /> : <PhotoCameraIcon />}
              disabled={cuttingIndex !== null}
              onClick={() => void screencut(index)}
            >
              {t(texts, 'text_screenshot', 'Screenshot')}
            </Button>
            <IconButton color="error" aria-label={`${t(texts, 'button_delete', 'Delete')} ${index + 1}`} onClick={() => commit(list.filter((_, currentIndex) => currentIndex !== index))}>
              <DeleteIcon />
            </IconButton>
          </Box>
        );
      })}
      <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => commit([...list, { path: '' }])} sx={{ justifySelf: 'start' }}>
        {t(texts, 'button_add', 'Add')}
      </Button>
    </Box>
  );
}
