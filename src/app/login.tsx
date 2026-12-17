import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/i18n/i18n';
import { inviteLinkFailed, supabase } from '@/lib/supabase';

export default function LoginScreen() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function forgotPassword() {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError(t('auth.reset_need_email'));
      return;
    }
    setBusy(true);
    // The link in the e-mail brings the user back to this app (web); see docs/DEPLOY.md.
    const redirectTo = Platform.OS === 'web' ? window.location.origin : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    // Same answer for known and unknown addresses, so the form does not reveal who has an account.
    if (error && error.status !== 400) setError(t('common.error'));
    else setInfo(t('auth.reset_sent'));
    setBusy(false);
  }

  async function submit() {
    setError(null);
    setInfo(null);
    if (password.length < 6) {
      setError(t('auth.password_too_short'));
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setError(t('auth.invalid'));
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
            {t('auth.title')}
          </Text>

          <TextInput
            mode="outlined"
            label={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <TextInput
            mode="outlined"
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={submit}
          />

          {error && <HelperText type="error">{error}</HelperText>}
          {!error && inviteLinkFailed && <HelperText type="error">{t('auth.link_invalid')}</HelperText>}

          {info && <HelperText type="info">{info}</HelperText>}

          <Button mode="contained" onPress={submit} loading={busy} disabled={busy || !email}>
            {t('auth.sign_in')}
          </Button>
          <Button mode="text" onPress={forgotPassword} disabled={busy}>
            {t('auth.forgot_password')}
          </Button>
          <Text variant="bodySmall" style={styles.title}>
            {t('auth.invite_only')}
          </Text>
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
