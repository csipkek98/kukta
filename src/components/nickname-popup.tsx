import { useState } from 'react';
import { Button, Dialog, HelperText, Portal, Text, TextInput } from 'react-native-paper';

import { useUpdateProfile } from '@/hooks/use-cookbook-admin';
import { useProfile } from '@/hooks/use-cookbooks';
import { nicknameOf, useNeedsNickname } from '@/hooks/use-nickname';
import { useT } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';

/** Asks a new user for a nickname. Closing it keeps the part of the e-mail before "@". */
export function NicknamePopup() {
  const needsNickname = useNeedsNickname();
  // Mounted only once the profile is loaded, so the field starts filled in.
  return needsNickname ? <NicknameDialog /> : null;
}

function NicknameDialog() {
  const t = useT();
  const { session } = useAuth();
  const email = session?.user.email;
  const profile = useProfile().data;
  const update = useUpdateProfile();
  const [value, setValue] = useState(() => nicknameOf(profile?.display_name, email));
  const [closed, setClosed] = useState(false);
  const empty = value.trim() === '';

  if (closed) return null;

  const save = () => {
    if (!empty) update.mutate({ display_name: value.trim(), nickname_chosen: true });
  };

  const close = () => {
    if (update.isPending) return;
    // Gone at once; if saving fails, the question comes back at the next start.
    setClosed(true);
    update.mutateAsync({ display_name: nicknameOf(null, email), nickname_chosen: true }).catch(() => {});
  };

  return (
    <Portal>
      <Dialog visible onDismiss={close} style={{ maxWidth: 480, width: '90%', alignSelf: 'center' }}>
        <Dialog.Icon icon="account-outline" />
        <Dialog.Title>{t('nickname.title')}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium" style={{ marginBottom: 12 }}>
            {t('nickname.hint')}
          </Text>
          <TextInput
            mode="outlined"
            label={t('nickname.label')}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={save}
            maxLength={100}
            error={empty}
          />
          {empty && <HelperText type="error">{t('nickname.required')}</HelperText>}
          {update.isError && <HelperText type="error">{t('common.error')}</HelperText>}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={close} disabled={update.isPending}>
            {t('common.close')}
          </Button>
          <Button mode="contained" onPress={save} loading={update.isPending} disabled={update.isPending || empty}>
            {t('common.save')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
