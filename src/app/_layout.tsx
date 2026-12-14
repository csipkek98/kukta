import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { I18nProvider, useI18n } from '@/i18n/i18n';
import { AuthProvider, useAuth } from '@/lib/auth';
import { darkTheme, lightTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={scheme === 'dark' ? darkTheme : lightTheme}>
        <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AuthProvider>
            <I18nProvider>
              <RootNavigator queryClient={queryClient} />
            </I18nProvider>
          </AuthProvider>
        </ThemeProvider>
      </PaperProvider>
    </QueryClientProvider>
  );
}

function RootNavigator({ queryClient }: { queryClient: QueryClient }) {
  const { session, loading } = useAuth();
  const { ready } = useI18n();
  const userId = session?.user.id;
  // Invited users are signed in by the e-mail link but still have to pick a password.
  const needsPassword = session?.user.user_metadata.needs_password === true;

  useEffect(() => {
    if (!loading && ready) SplashScreen.hideAsync();
  }, [loading, ready]);

  // Never show one user's cached data to the next user: drop the cache on sign-out.
  // (Clearing on sign-in would also drop the queries the first screen just started.)
  const previousUserId = useRef(userId);
  useEffect(() => {
    if (previousUserId.current && previousUserId.current !== userId) queryClient.clear();
    previousUserId.current = userId;
  }, [userId, queryClient]);

  if (loading || !ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session && !needsPassword} redirectTo={session ? 'set-password' : 'login'}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={needsPassword} redirectTo={session ? '(tabs)' : 'login'}>
        <Stack.Screen name="set-password" />
      </Stack.Protected>
      <Stack.Protected guard={!session} redirectTo={needsPassword ? 'set-password' : '(tabs)'}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}
