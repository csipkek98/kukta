import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!loading && ready) SplashScreen.hideAsync();
  }, [loading, ready]);

  // Never show one user's cached data to the next user.
  useEffect(() => {
    queryClient.clear();
  }, [userId, queryClient]);

  if (loading || !ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!session} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!session} redirectTo="/recipes">
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}
