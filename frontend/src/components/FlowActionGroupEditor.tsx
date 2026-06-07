import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Box, Button, FormControl, InputLabel, MenuItem, Select, TextField, Typography } from '@mui/material';
import type { FieldSchema, JsonValue } from '../api/types';
import { t, type I18nTexts } from '../i18n';

type JsonObject = { [key: string]: JsonValue };

interface FlowGroup {
  [key: string]: JsonValue;
  a_l: FlowItem[];
}

interface FlowItem {
  [key: string]: JsonValue;
  id_n: string;
  id: string;
  i_f_o: FlowNode[];
}

type FlowNode = ActionNode | PrejudgeNode | ParamNode;

interface ActionNode {
  [key: string]: JsonValue;
  id_n: string;
  a_p: ParamNode[];
}

interface PrejudgeNode {
  [key: string]: JsonValue;
  id_n: string;
  c_obj: ActionNode | null;
  c_v: ParamNode[];
}

interface ParamNode {
  [key: string]: JsonValue;
  id_n: string;
  p_v: JsonValue;
}

type ParamKind = 'number' | 'string';
type FlowSlot = { kind: 'action'; defaultId: string } | { kind: 'prejudge'; defaultId: string } | { kind: 'param'; id: string; paramKind: ParamKind; defaultValue: JsonValue };

const ACTION_DEFINITIONS: Record<string, { params: Array<{ id: string; kind: ParamKind; defaultValue: JsonValue }>; quickEdit?: boolean; appPicker?: boolean }> = {
  click_pic_a: {
    params: [
      { id: 'picPath', kind: 'string', defaultValue: '' },
      { id: 'threshold', kind: 'number', defaultValue: 0.9 },
    ],
  },
  click_xy_a: {
    params: [
      { id: 'x', kind: 'number', defaultValue: 0 },
      { id: 'y', kind: 'number', defaultValue: 0 },
    ],
    quickEdit: true,
  },
  scroll_xyxy_a: {
    params: [
      { id: 'from_x', kind: 'number', defaultValue: 0 },
      { id: 'from_y', kind: 'number', defaultValue: 0 },
      { id: 'to_x', kind: 'number', defaultValue: 0 },
      { id: 'to_y', kind: 'number', defaultValue: 0 },
    ],
    quickEdit: true,
  },
  ocr_pic_a: {
    params: [
      { id: 'left_up_x', kind: 'number', defaultValue: 0 },
      { id: 'left_up_y', kind: 'number', defaultValue: 0 },
      { id: 'right_down_x', kind: 'number', defaultValue: 100 },
      { id: 'right_down_y', kind: 'number', defaultValue: 100 },
    ],
    quickEdit: true,
  },
  sleep_time_a: {
    params: [{ id: 'time_seconds', kind: 'number', defaultValue: 1 }],
  },
  get_pixel_color_a: {
    params: [
      { id: 'x', kind: 'number', defaultValue: 0 },
      { id: 'y', kind: 'number', defaultValue: 0 },
    ],
    quickEdit: true,
  },
  open_apk_package_a: {
    params: [{ id: 'package', kind: 'string', defaultValue: '' }],
    appPicker: true,
  },
  jump_flow_item_id_a: {
    params: [{ id: 'id', kind: 'string', defaultValue: '' }],
  },
};

const PREJUDGE_DEFINITIONS: Record<string, { compareAction: string | null; values: Array<{ id: string; kind: ParamKind; defaultValue: JsonValue }> }> = {
  num_greater_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'number', defaultValue: 0 }] },
  num_less_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'number', defaultValue: 0 }] },
  equal_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'string', defaultValue: '' }] },
  not_equal_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'string', defaultValue: '' }] },
  include_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'string', defaultValue: '' }] },
  not_include_p: { compareAction: 'ocr_pic_a', values: [{ id: 'value', kind: 'string', defaultValue: '' }] },
  pixel_similar_p: {
    compareAction: 'get_pixel_color_a',
    values: [
      { id: 'B', kind: 'number', defaultValue: 0 },
      { id: 'G', kind: 'number', defaultValue: 0 },
      { id: 'R', kind: 'number', defaultValue: 0 },
    ],
  },
  pixel_not_similar_p: {
    compareAction: 'get_pixel_color_a',
    values: [
      { id: 'B', kind: 'number', defaultValue: 0 },
      { id: 'G', kind: 'number', defaultValue: 0 },
      { id: 'R', kind: 'number', defaultValue: 0 },
    ],
  },
  img_match_p: {
    compareAction: null,
    values: [
      { id: 'picPath', kind: 'string', defaultValue: '' },
      { id: 'threshold', kind: 'number', defaultValue: 0.9 },
    ],
  },
  img_not_match_p: {
    compareAction: null,
    values: [
      { id: 'picPath', kind: 'string', defaultValue: '' },
      { id: 'threshold', kind: 'number', defaultValue: 0.9 },
    ],
  },
};

const FLOW_DEFINITIONS: Record<string, { patternKey: string; slots: FlowSlot[] }> = {
  ifelse_action_f: {
    patternKey: 'ifelse_action_f_pattern',
    slots: [
      { kind: 'prejudge', defaultId: 'equal_p' },
      { kind: 'action', defaultId: 'click_xy_a' },
      { kind: 'action', defaultId: 'click_xy_a' },
    ],
  },
  run_until_f: {
    patternKey: 'run_until_f_pattern',
    slots: [
      { kind: 'param', id: 'maxtimes', paramKind: 'number', defaultValue: 5 },
      { kind: 'action', defaultId: 'click_xy_a' },
      { kind: 'prejudge', defaultId: 'equal_p' },
    ],
  },
  do_action_f: {
    patternKey: 'do_action_f_pattern',
    slots: [{ kind: 'action', defaultId: 'click_xy_a' }],
  },
};

interface Props {
  field: FieldSchema;
  value: JsonValue | undefined;
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
}

export default function FlowActionGroupEditor({ field, value, texts, onChange }: Props) {
  const group = normalizeGroup(value);

  const commit = (nextGroup: FlowGroup) => onChange(field.key, groupToJson(nextGroup));
  const updateItem = (index: number, nextItem: FlowItem) => commit({ a_l: group.a_l.map((item, itemIndex) => (itemIndex === index ? nextItem : item)) });
  const addItem = (index: number) => {
    const nextItems = [...group.a_l];
    nextItems.splice(index, 0, createFlowItem('do_action_f'));
    commit({ a_l: nextItems });
  };
  const deleteItem = (index: number) => commit({ a_l: group.a_l.filter((_, itemIndex) => itemIndex !== index) });

  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Button startIcon={<AddIcon />} size="small" variant="outlined" onClick={() => addItem(0)}>
          {t(texts, 'button_add', 'Add')}
        </Button>
        <Button startIcon={<SaveIcon />} size="small" variant="outlined" onClick={() => downloadGroup(field.key, group)}>
          {t(texts, 'button_save', 'Save')}
        </Button>
        <Button component="label" startIcon={<UploadFileIcon />} size="small" variant="outlined">
          {t(texts, 'button_choose_file', 'Choose File')}
          <input
            hidden
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void loadGroupFile(file, commit);
              event.target.value = '';
            }}
          />
        </Button>
      </Box>

      {group.a_l.length === 0 ? (
        <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 1, p: 2, color: 'text.secondary' }}>
          <Typography variant="body2">{t(texts, 'button_add', 'Add')}</Typography>
        </Box>
      ) : (
        group.a_l.map((item, index) => (
          <FlowItemEditor
            key={`${item.id}-${index}`}
            item={item}
            index={index}
            texts={texts}
            onAddAfter={() => addItem(index + 1)}
            onDelete={() => deleteItem(index)}
            onChange={(nextItem) => updateItem(index, nextItem)}
          />
        ))
      )}
    </Box>
  );
}

function FlowItemEditor({ item, index, texts, onChange, onAddAfter, onDelete }: { item: FlowItem; index: number; texts: I18nTexts; onChange: (item: FlowItem) => void; onAddAfter: () => void; onDelete: () => void }) {
  const definition = FLOW_DEFINITIONS[item.id_n];
  if (!definition) {
    return <RawFlowItemEditor item={item} onChange={onChange} />;
  }

  const changeType = (idName: string) => onChange(createFlowItem(idName, item.id));
  const updateNode = (nodeIndex: number, node: FlowNode) => onChange({ ...item, i_f_o: item.i_f_o.map((current, currentIndex) => (currentIndex === nodeIndex ? node : current)) });

  return (
    <Box
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.paper',
        p: 1.25,
        display: 'grid',
        gap: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>{t(texts, item.id_n, item.id_n)}</InputLabel>
          <Select label={t(texts, item.id_n, item.id_n)} value={item.id_n} onChange={(event) => changeType(event.target.value)}>
            {Object.keys(FLOW_DEFINITIONS).map((option) => (
              <MenuItem key={option} value={option}>
                {t(texts, option, option)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Typography variant="body2" color="text.secondary">
          ID: {item.id || index + 1}
        </Typography>
      </Box>

      <Typography variant="body2">{patternLabel(texts, definition.patternKey)}</Typography>
      <Box sx={{ display: 'grid', gap: 1 }}>
        {definition.slots.map((slot, nodeIndex) => (
          <FlowSlotEditor
            key={`${item.id}-${nodeIndex}`}
            slot={slot}
            node={item.i_f_o[nodeIndex]}
            texts={texts}
            onChange={(node) => updateNode(nodeIndex, node)}
          />
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" variant="outlined" onClick={onAddAfter}>
          {t(texts, 'button_add', 'Add')}
        </Button>
        <Button startIcon={<DeleteIcon />} size="small" color="error" variant="outlined" onClick={onDelete}>
          {t(texts, 'button_delete', 'Delete')}
        </Button>
      </Box>
    </Box>
  );
}

function FlowSlotEditor({ slot, node, texts, onChange }: { slot: FlowSlot; node: FlowNode | undefined; texts: I18nTexts; onChange: (node: FlowNode) => void }) {
  if (slot.kind === 'param') {
    const param = isParamNode(node) && node.id_n === slot.id ? node : { id_n: slot.id, p_v: slot.defaultValue };
    return <ParamEditor param={param} kind={slot.paramKind} onChange={onChange} />;
  }

  if (slot.kind === 'prejudge') {
    const prejudge = isPrejudgeNode(node) ? node : createPrejudge(slot.defaultId);
    return <PrejudgeEditor prejudge={prejudge} texts={texts} onChange={onChange} />;
  }

  const action = isActionNode(node) ? node : createAction(slot.defaultId);
  return <ActionEditor action={action} texts={texts} onChange={onChange} />;
}

function ActionEditor({ action, texts, onChange }: { action: ActionNode; texts: I18nTexts; onChange: (action: ActionNode) => void }) {
  const definition = ACTION_DEFINITIONS[action.id_n];
  if (!definition) {
    return <RawJsonEditor label={action.id_n} value={action} onChange={(value) => isActionNode(value) && onChange(value)} />;
  }

  const updateParam = (paramId: string, nextParam: ParamNode) => {
    const knownParamIds = new Set(definition.params.map((param) => param.id));
    const preserved = action.a_p.filter((param) => !knownParamIds.has(param.id_n));
    const nextParams = definition.params.map((param) => (param.id === paramId ? nextParam : findParam(action.a_p, param.id, param.defaultValue)));
    onChange({ ...action, a_p: [...nextParams, ...preserved] });
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <FormControl size="small" sx={{ minWidth: 180 }}>
        <InputLabel>{t(texts, action.id_n, action.id_n)}</InputLabel>
        <Select label={t(texts, action.id_n, action.id_n)} value={action.id_n} onChange={(event) => onChange(createAction(event.target.value))}>
          {Object.keys(ACTION_DEFINITIONS).map((option) => (
            <MenuItem key={option} value={option}>
              {t(texts, option, option)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {definition.params.map((param) => (
        <ParamEditor key={param.id} param={findParam(action.a_p, param.id, param.defaultValue)} kind={param.kind} onChange={(nextParam) => updateParam(param.id, nextParam)} minWidth={param.id === 'package' ? 320 : 100} />
      ))}
      {definition.appPicker && (
        <>
          <Button size="small" variant="outlined" disabled>
            {t(texts, 'button_get_now_app_enter', 'Get Current App Enter Activity')}
          </Button>
          <Button size="small" variant="outlined" disabled>
            {t(texts, 'button_get_now_app', 'Get Current App Activity')}
          </Button>
        </>
      )}
      {definition.quickEdit && (
        <Button size="small" variant="outlined" disabled>
          {t(texts, 'button_edit', 'Edit')}
        </Button>
      )}
    </Box>
  );
}

function PrejudgeEditor({ prejudge, texts, onChange }: { prejudge: PrejudgeNode; texts: I18nTexts; onChange: (prejudge: PrejudgeNode) => void }) {
  const definition = PREJUDGE_DEFINITIONS[prejudge.id_n];
  if (!definition) {
    return <RawJsonEditor label={prejudge.id_n} value={prejudge} onChange={(value) => isPrejudgeNode(value) && onChange(value)} />;
  }

  const updateValue = (paramId: string, nextParam: ParamNode) => {
    const knownParamIds = new Set(definition.values.map((param) => param.id));
    const preserved = prejudge.c_v.filter((param) => !knownParamIds.has(param.id_n));
    const nextValues = definition.values.map((param) => (param.id === paramId ? nextParam : findParam(prejudge.c_v, param.id, param.defaultValue)));
    onChange({ ...prejudge, c_v: [...nextValues, ...preserved] });
  };

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>{t(texts, prejudge.id_n, prejudge.id_n)}</InputLabel>
          <Select label={t(texts, prejudge.id_n, prejudge.id_n)} value={prejudge.id_n} onChange={(event) => onChange(createPrejudge(event.target.value))}>
            {Object.keys(PREJUDGE_DEFINITIONS).map((option) => (
              <MenuItem key={option} value={option}>
                {t(texts, option, option)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {definition.values.map((param) => (
          <ParamEditor key={param.id} param={findParam(prejudge.c_v, param.id, param.defaultValue)} kind={param.kind} onChange={(nextParam) => updateValue(param.id, nextParam)} />
        ))}
      </Box>
      {definition.compareAction && <ActionEditor action={prejudge.c_obj ?? createAction(definition.compareAction)} texts={texts} onChange={(action) => onChange({ ...prejudge, c_obj: action })} />}
    </Box>
  );
}

function ParamEditor({ param, kind, onChange, minWidth = 100 }: { param: ParamNode; kind: ParamKind; onChange: (param: ParamNode) => void; minWidth?: number }) {
  return (
    <TextField
      size="small"
      type={kind === 'number' ? 'number' : 'text'}
      label={param.id_n}
      value={param.p_v ?? ''}
      onChange={(event) => {
        const rawValue = event.target.value;
        onChange({ ...param, p_v: kind === 'number' ? (rawValue === '' ? '' : Number(rawValue)) : rawValue });
      }}
      sx={{ minWidth }}
    />
  );
}

function RawFlowItemEditor({ item, onChange }: { item: FlowItem; onChange: (item: FlowItem) => void }) {
  return <RawJsonEditor label={item.id_n || 'flow'} value={item} onChange={(value) => isFlowItem(value) && onChange(value)} />;
}

function RawJsonEditor({ label, value, onChange }: { label: string; value: JsonValue; onChange: (value: JsonValue) => void }) {
  return (
    <TextField
      fullWidth
      multiline
      minRows={4}
      label={label}
      value={JSON.stringify(value, null, 2)}
      onChange={(event) => {
        try {
          onChange(JSON.parse(event.target.value) as JsonValue);
        } catch {
          // Keep the previous structured value while the JSON is temporarily invalid.
        }
      }}
    />
  );
}

function normalizeGroup(value: JsonValue | undefined): FlowGroup {
  if (!isRecord(value) || !Array.isArray(value.a_l)) return { a_l: [] };
  return { a_l: value.a_l.filter(isFlowItem).map(normalizeFlowItem) };
}

function normalizeFlowItem(item: FlowItem): FlowItem {
  const definition = FLOW_DEFINITIONS[item.id_n];
  if (!definition) return item;
  return {
    id_n: item.id_n,
    id: String(item.id || createId()),
    i_f_o: definition.slots.map((slot, index) => normalizeSlotNode(slot, item.i_f_o[index])),
  };
}

function normalizeSlotNode(slot: FlowSlot, node: FlowNode | undefined): FlowNode {
  if (slot.kind === 'param') return isParamNode(node) ? node : { id_n: slot.id, p_v: slot.defaultValue };
  if (slot.kind === 'prejudge') return isPrejudgeNode(node) ? node : createPrejudge(slot.defaultId);
  return isActionNode(node) ? node : createAction(slot.defaultId);
}

function createFlowItem(idName: string, existingId?: string): FlowItem {
  const definition = FLOW_DEFINITIONS[idName] ?? FLOW_DEFINITIONS.do_action_f;
  return {
    id_n: idName,
    id: existingId || createId(),
    i_f_o: definition.slots.map((slot) => normalizeSlotNode(slot, undefined)),
  };
}

function createAction(idName: string): ActionNode {
  const definition = ACTION_DEFINITIONS[idName] ?? ACTION_DEFINITIONS.click_xy_a;
  return {
    id_n: idName,
    a_p: definition.params.map((param) => ({ id_n: param.id, p_v: param.defaultValue })),
  };
}

function createPrejudge(idName: string): PrejudgeNode {
  const definition = PREJUDGE_DEFINITIONS[idName] ?? PREJUDGE_DEFINITIONS.equal_p;
  return {
    id_n: idName,
    c_obj: definition.compareAction ? createAction(definition.compareAction) : null,
    c_v: definition.values.map((param) => ({ id_n: param.id, p_v: param.defaultValue })),
  };
}

function findParam(params: ParamNode[], idName: string, defaultValue: JsonValue): ParamNode {
  return params.find((param) => param.id_n === idName) ?? { id_n: idName, p_v: defaultValue };
}

function groupToJson(group: FlowGroup): JsonValue {
  return { a_l: group.a_l.map((item) => itemToJson(item)) };
}

function itemToJson(item: FlowItem): JsonValue {
  return { id_n: item.id_n, id: item.id, i_f_o: item.i_f_o.map(nodeToJson) };
}

function nodeToJson(node: FlowNode): JsonValue {
  if (isActionNode(node)) return { id_n: node.id_n, a_p: node.a_p.map((param) => ({ id_n: param.id_n, p_v: param.p_v })) };
  if (isPrejudgeNode(node)) return { id_n: node.id_n, c_obj: node.c_obj ? nodeToJson(node.c_obj) : null, c_v: node.c_v.map((param) => ({ id_n: param.id_n, p_v: param.p_v })) };
  return { id_n: node.id_n, p_v: node.p_v };
}

function patternLabel(texts: I18nTexts, patternKey: string): string {
  return t(texts, patternKey, patternKey)
    .replace(/#%\d#/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function createId(): string {
  return Math.random().toString(36).slice(2, 7);
}

function downloadGroup(fieldKey: string, group: FlowGroup) {
  const blob = new Blob([JSON.stringify(groupToJson(group), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fieldKey}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function loadGroupFile(file: File, commit: (group: FlowGroup) => void) {
  const text = await file.text();
  commit(normalizeGroup(JSON.parse(text) as JsonValue));
}

function isRecord(value: JsonValue | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFlowItem(value: JsonValue): value is FlowItem {
  return isRecord(value) && typeof value.id_n === 'string' && typeof value.id === 'string' && Array.isArray(value.i_f_o);
}

function isActionNode(value: JsonValue | undefined): value is ActionNode {
  return isRecord(value) && typeof value.id_n === 'string' && Array.isArray(value.a_p);
}

function isPrejudgeNode(value: JsonValue | undefined): value is PrejudgeNode {
  return isRecord(value) && typeof value.id_n === 'string' && Array.isArray(value.c_v);
}

function isParamNode(value: JsonValue | undefined): value is ParamNode {
  return isRecord(value) && typeof value.id_n === 'string' && 'p_v' in value;
}
