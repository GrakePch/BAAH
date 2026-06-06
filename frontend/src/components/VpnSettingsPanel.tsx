import { Box, Divider, FormControlLabel, Switch, Typography } from '@mui/material';
import type { ConfigDetail, ConfigSection, FieldSchema, JsonValue } from '../api/types';
import type { I18nTexts } from '../i18n';
import FlowActionGroupEditor from './FlowActionGroupEditor';

interface Props {
  detail: ConfigDetail;
  section: ConfigSection;
  texts: I18nTexts;
  onChange: (key: string, value: JsonValue) => void;
  hideTitle?: boolean;
}

export default function VpnSettingsPanel({ detail, section, texts, onChange, hideTitle = false }: Props) {
  const useVpnField = findField(section, 'USE_VPN');
  const closeVpnField = findField(section, 'CLOSE_VPN');
  const startFlowField = findField(section, 'OBJ_ACTIONS_VPN_START');
  const shutFlowField = findField(section, 'OBJ_ACTIONS_VPN_SHUT');

  return (
    <Box sx={{ display: 'grid', gap: 1.5, alignItems: 'start' }}>
      {!hideTitle && (
        <Typography variant="h6" sx={{ fontWeight: 700, borderBottom: '1px solid', borderColor: 'divider', pb: 1 }}>
          {section.title}
        </Typography>
      )}

      {useVpnField && (
        <FormControlLabel
          control={<Switch checked={Boolean(detail.config.USE_VPN)} onChange={(event) => onChange('USE_VPN', event.target.checked)} />}
          label={startFlowField?.label || useVpnField.label}
          sx={{ alignItems: 'flex-start', m: 0 }}
        />
      )}
      {startFlowField && <FlowActionGroupEditor field={startFlowField} value={detail.config.OBJ_ACTIONS_VPN_START} texts={texts} onChange={onChange} />}

      <Divider />

      {closeVpnField && (
        <FormControlLabel
          control={<Switch checked={Boolean(detail.config.CLOSE_VPN)} onChange={(event) => onChange('CLOSE_VPN', event.target.checked)} />}
          label={closeVpnField.label}
          sx={{ alignItems: 'flex-start', m: 0 }}
        />
      )}
      {shutFlowField && <FlowActionGroupEditor field={shutFlowField} value={detail.config.OBJ_ACTIONS_VPN_SHUT} texts={texts} onChange={onChange} />}
    </Box>
  );
}

function findField(section: ConfigSection, key: string): FieldSchema | undefined {
  return section.fields.find((field) => field.key === key);
}
