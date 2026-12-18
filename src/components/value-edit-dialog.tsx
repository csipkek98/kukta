import { useState } from 'react';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { useT } from '@/i18n/i18n';

type Props = {
  visible: boolean;
  title: string;
  /** Shown above the field (e.g. the key being edited). */
  subtitle?: string;
  label: string;
  initialValue: string;
  /** A message when the value is not acceptable, else null. */
  validate: (value: string) => string | null;
  multiline?: boolean;
  numeric?: boolean;
  busy?: boolean;
  error?: string | null;
  onSubmit: (value: string) => void;
  onDismiss: () => void;
};

/** Edits one value (a number or a text). Mount it with a `key` to reset the field between uses. */
export function ValueEditDialog({
  visible,
  title,
  subtitle,
  label,
  initialValue,
  validate,
  multiline,
  numeric,
  busy,
  error,
  onSubmit,
  onDismiss,
}: Props) {
  const t = useT();
  const [value, setValue] = useState(initialValue);
  const [touched, setTouched] = useState(false);
  const problem = validate(value);

  const submit = () => {
    setTouched(true);
    if (!problem) onSubmit(value);
  };

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={() => !busy && onDismiss()}
        style={{ maxWidth: 480, width: '90%', alignSelf: 'center' }}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          {subtitle && (
            <Text variant="bodySmall" style={{ marginBottom: 8 }}>
              {subtitle}
            </Text>
          )}
          <TextInput
            mode="outlined"
            label={label}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={multiline ? undefined : submit}
            autoFocus
            multiline={multiline}
            numberOfLines={multiline ? 4 : 1}
            keyboardType={numeric ? 'number-pad' : 'default'}
            error={touched && !!problem}
          />
          {touched && problem && <HelperText type="error">{problem}</HelperText>}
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
