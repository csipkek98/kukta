import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PaperProvider } from 'react-native-paper';

import { I18nProvider, useI18n } from '@/i18n/i18n';
import { AppearanceProvider, useAppearance, useAppTheme } from '@/lib/appearance';
import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppearanceProvider>
        <Themed>
          <AuthProvider>
            <I18nProvider>
              <RootNavigator queryClient={queryClient} />
            </I18nProvider>
          </AuthProvider>
        </Themed>
      </AppearanceProvider>
    </QueryClientProvider>
  );
}

/** Applies the chosen theme to Paper, to the navigation chrome and to the status bar. */
function Themed({ children }: { children: ReactNode }) {
  const { scheme } = useAppearance();
  const paperTheme = useAppTheme();

  const navigationTheme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    const { colors } = paperTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.onSurface,
        border: colors.outlineVariant,
        notification: colors.error,
      },
    };
  }, [scheme, paperTheme]);

  return (
    <PaperProvider theme={paperTheme}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {children}
      </ThemeProvider>
    </PaperProvider>
  );
}

function RootNavigator({ queryClient }: { queryClient: QueryClient }) {
  const { session, loading, recovery } = useAuth();
  const { ready } = useI18n();
  const userId = session?.user.id;
  // Invited users are signed in by the e-mail link but still have to pick a password.
  // A password-reset link signs the user in the same way and asks for a new password.
  const needsPassword = session?.user.user_metadata.needs_password === true || (!!session && recovery);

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
