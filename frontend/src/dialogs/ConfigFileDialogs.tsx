import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { t, type I18nTexts } from '../i18n';

interface Props {
  createOpen: boolean;
  newName: string;
  copySource: string;
  copyTarget: string;
  texts: I18nTexts;
  onNewNameChange: (name: string) => void;
  onCopyTargetChange: (name: string) => void;
  onCloseCreate: () => void;
  onCloseCopy: () => void;
  onCreate: () => void;
  onCopy: () => void;
}

export default function ConfigFileDialogs({ createOpen, newName, copySource, copyTarget, texts, onNewNameChange, onCopyTargetChange, onCloseCreate, onCloseCopy, onCreate, onCopy }: Props) {
  return (
    <>
      <Dialog open={createOpen} onClose={onCloseCreate} fullWidth maxWidth="xs" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          {t(texts, 'button_add', 'Add')} {t(texts, 'config_file', 'Config file')}
        </DialogTitle>
        <DialogContent sx={{ bgcolor: 'background.default' }}>
          <TextField
            fullWidth
            sx={{ mt: 1 }}
            label={t(texts, 'config_file_name', 'Config file name')}
            value={newName}
            onChange={(event) => onNewNameChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onCreate();
            }}
          />
        </DialogContent>
        <DialogActions sx={{ bgcolor: 'background.default' }}>
          <Button onClick={onCloseCreate}>{t(texts, 'button_cancel', 'Cancel')}</Button>
          <Button variant="contained" onClick={onCreate}>
            {t(texts, 'button_confirm', 'Confirm')}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(copySource)} onClose={onCloseCopy} fullWidth maxWidth="xs" PaperProps={{ sx: { bgcolor: 'background.default' } }}>
        <DialogTitle sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
          {t(texts, 'button_copy', 'Copy')} {copySource}
        </DialogTitle>
        <DialogContent sx={{ bgcolor: 'background.default' }}>
          <TextField fullWidth sx={{ mt: 1 }} label={t(texts, 'config_file_name', 'Config file name')} value={copyTarget} onChange={(event) => onCopyTargetChange(event.target.value)} />
        </DialogContent>
        <DialogActions sx={{ bgcolor: 'background.default' }}>
          <Button onClick={onCloseCopy}>{t(texts, 'button_cancel', 'Cancel')}</Button>
          <Button variant="contained" onClick={onCopy}>
            {t(texts, 'button_confirm', 'Confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
