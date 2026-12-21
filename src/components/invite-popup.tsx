import { useState } from 'react';
import { Button, Dialog, HelperText, Portal, Text } from 'react-native-paper';

import { useAnswerInvite, useMyInvites } from '@/hooks/use-cookbook-admin';
import { useIsReadOnly } from '@/hooks/use-cookbooks';
import { useNeedsNickname } from '@/hooks/use-nickname';
import { useT } from '@/i18n/i18n';

/**
 * Shows an open cookbook invite on whichever screen the user is on. "Later"
 * hides it until the app is restarted; it stays listed in Settings.
 */
export function InvitePopup() {
  const t = useT();
  const invites = useMyInvites();
  const answer = useAnswerInvite();
  const readOnly = useIsReadOnly();
  const needsNickname = useNeedsNickname();
  const [postponed, setPostponed] = useState<string[]>([]);

  const invite = readOnly ? undefined : invites.data?.find((i) => !postponed.includes(i.id));
  // The nickname question comes first, one dialog at a time.
  if (!invite || needsNickname) return null;

  const later = () => {
    answer.reset();
    setPostponed((ids) => [...ids, invite.id]);
  };

  return (
    <Portal>
      <Dialog visible onDismiss={later} style={{ maxWidth: 480, width: '90%', alignSelf: 'center' }}>
        <Dialog.Icon icon="email-outline" />
        <Dialog.Title>{t('settings.invites')}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyLarge">
            {t('settings.invite_from', { name: invite.invited_by_email ?? '?', cookbook: invite.cookbook_name })}
          </Text>
          <Text variant="bodySmall">{t('settings.invite_role', { role: t(`role.${invite.role}`) })}</Text>
          {answer.isError && <HelperText type="error">{t('common.error')}</HelperText>}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={later} disabled={answer.isPending}>
            {t('invite.later')}
          </Button>
          <Button onPress={() => answer.mutate({ id: invite.id, accept: false })} disabled={answer.isPending}>
            {t('settings.decline')}
          </Button>
          <Button
            mode="contained"
            onPress={() => answer.mutate({ id: invite.id, accept: true })}
            disabled={answer.isPending}>
            {t('settings.accept')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
