import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

/** First visit from an invitation e-mail: signed in, but there is no password yet. */
export default function SetPasswordScreen() {
  const t = useT();
  const { session, recovery, clearRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (password.length < 6) {
      setError(t('auth.password_too_short'));
      return;
    }

    setBusy(true);
    // On success the session updates and the root navigator opens the app.
    const { error } = await supabase.auth.updateUser({ password, data: { needs_password: false } });
    if (error) setError(error.message);
    else clearRecovery();
    setBusy(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.form}>
          <Text variant="displaySmall" style={styles.title}>
            {t('app.name')}
          </Text>
          <Text variant="titleMedium" style={styles.title}>
            {recovery ? t('auth.reset_title') : t('auth.set_password')}
          </Text>
          <Text variant="bodyMedium" style={styles.title}>
            {t(recovery ? 'auth.reset_hint' : 'auth.set_password_hint', { email: session?.user.email ?? '' })}
          </Text>

          <TextInput
            mode="outlined"
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={submit}
          />

          {error && <HelperText type="error">{error}</HelperText>}

          <Button mode="contained" onPress={submit} loading={busy} disabled={busy || !password}>
            {t('auth.save_password')}
          </Button>
          <Button mode="text" onPress={() => supabase.auth.signOut()}>
            {t('auth.sign_out')}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  form: { width: '100%', maxWidth: 400, gap: 12 },
  title: { textAlign: 'center' },
});
