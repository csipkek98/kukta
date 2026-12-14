import { useState } from 'react';
import { Button, Dialog, HelperText, Portal, Text, TextInput, useTheme } from 'react-native-paper';

import { useT } from '@/i18n/i18n';

const dialogStyle = { maxWidth: 480, width: '90%', alignSelf: 'center' } as const;

type ConfirmProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onDismiss: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  destructive,
  busy,
  error,
  onConfirm,
  onDismiss,
}: ConfirmProps) {
  const t = useT();
  const theme = useTheme();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={() => !busy && onDismiss()} style={dialogStyle}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyLarge">{message}</Text>
          {error && <HelperText type="error">{error}</HelperText>}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button
            mode="contained"
            buttonColor={destructive ? theme.colors.error : undefined}
            textColor={destructive ? theme.colors.onError : undefined}
            onPress={onConfirm}
            loading={busy}
            disabled={busy}>
            {confirmLabel}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

type PromptProps = {
  visible: boolean;
  title: string;
  label: string;
  initialValue?: string;
  busy?: boolean;
  error?: string | null;
  onSubmit: (value: string) => void;
  onDismiss: () => void;
};

/** Asks for one line of text. Mount it with a `key` to reset the field between uses. */
export function TextPromptDialog({
  visible,
  title,
  label,
  initialValue = '',
  busy,
  error,
  onSubmit,
  onDismiss,
}: PromptProps) {
  const t = useT();
  const [value, setValue] = useState(initialValue);
  const [touched, setTouched] = useState(false);
  const empty = value.trim() === '';

  const submit = () => {
    setTouched(true);
    if (!empty) onSubmit(value.trim());
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={() => !busy && onDismiss()} style={dialogStyle}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <TextInput
            mode="outlined"
            label={label}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={submit}
            autoFocus
            error={touched && empty}
          />
          {touched && empty && <HelperText type="error">{t('settings.name_required')}</HelperText>}
          {error && <HelperText type="error">{error}</HelperText>}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button mode="contained" onPress={submit} loading={busy} disabled={busy}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
