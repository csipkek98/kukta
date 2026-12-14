import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '@/i18n/i18n';
import { supabase } from '@/lib/supabase';

type Mode = 'signIn' | 'signUp';

export default function LoginScreen() {
  const t = useT();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setInfo(null);
    if (password.length < 6) {
      setError(t('auth.password_too_short'));
      return;
    }

    setBusy(true);
    const credentials = { email: email.trim(), password };
    if (mode === 'signIn') {
      const { error } = await supabase.auth.signInWithPassword(credentials);
      if (error) setError(t('auth.invalid'));
    } else {
      const { data, error } = await supabase.auth.signUp(credentials);
      if (error) setError(error.message);
      // With email confirmation on, signUp returns no session until the link is clicked.
      else if (!data.session) setInfo(t('auth.check_email'));
    }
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
            {mode === 'signIn' ? t('auth.title') : t('auth.sign_up')}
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
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
            onSubmitEditing={submit}
          />

          {error && <HelperText type="error">{error}</HelperText>}
          {info && <HelperText type="info">{info}</HelperText>}

          <Button mode="contained" onPress={submit} loading={busy} disabled={busy || !email}>
            {mode === 'signIn' ? t('auth.sign_in') : t('auth.sign_up')}
          </Button>
          <Button
            mode="text"
            onPress={() => {
              setMode(mode === 'signIn' ? 'signUp' : 'signIn');
              setError(null);
              setInfo(null);
            }}>
            {mode === 'signIn' ? t('auth.no_account') : t('auth.have_account')}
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
