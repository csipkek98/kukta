import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Card, HelperText, TextInput } from 'react-native-paper';

import { EMAIL, inviteErrorKey, useInviteUser } from '@/hooks/use-invite-user';
import { useT } from '@/i18n/i18n';

/** Settings card: invite someone to register. */
export function InviteUserCard() {
  const t = useT();
  const invite = useInviteUser();
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const send = async () => {
    const address = email.trim().toLowerCase();
    if (!address || invite.isPending) return;
    setResult(null);
    if (!EMAIL.test(address)) return setResult({ type: 'error', text: t('cookbook.email_invalid') });
    try {
      if ((await invite.mutateAsync(address)) === 'registered') {
        setResult({ type: 'error', text: t('invite.already_registered') });
      } else {
        setEmail('');
        setResult({ type: 'info', text: t('invite.sent', { email: address }) });
      }
    } catch (error) {
      setResult({ type: 'error', text: t(inviteErrorKey(error)) });
    }
  };

  return (
    <Card mode="outlined">
      <Card.Title title={t('invite.title')} titleVariant="titleMedium" />
      <Card.Content style={styles.gap}>
        <TextInput
          mode="outlined"
          label={t('cookbook.invite_email')}
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={send}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          error={result?.type === 'error'}
        />
        <HelperText type={result?.type ?? 'info'}>{result?.text ?? t('invite.hint')}</HelperText>
        <Button
          mode="contained"
          icon="send"
          style={styles.end}
          onPress={send}
          loading={invite.isPending}
          disabled={invite.isPending || !email.trim()}>
          {t('invite.send')}
        </Button>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 8 },
  end: { alignSelf: 'flex-end' },
});
