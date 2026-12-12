import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, PaperProvider } from 'react-native-paper';

import { ErrorState, LoadingState } from '@/components/states';
import { ToastProvider } from '@/components/Toast';
import { AppearanceProvider, useAppearance } from '@/lib/appearance';
import { AuthProvider, useAuth } from '@/lib/auth';
import { settingsComplete, useSettings } from '@/lib/queries';
import { queryClient } from '@/lib/query-client';
import { darkTheme, lightTheme, navigationTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppearanceProvider>
        <ThemedApp />
      </AppearanceProvider>
    </QueryClientProvider>
  );
}

function ThemedApp() {
  const { isDark } = useAppearance();
  const theme = isDark ? darkTheme : lightTheme;
  return (
    <PaperProvider theme={theme}>
      <ThemeProvider value={navigationTheme(theme, isDark)}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ToastProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </PaperProvider>
  );
}

/**
 * Signed-out users see login/register; signed-in users must choose currency and
 * timezone before the rest of the app opens.
 */
function RootNavigator() {
  const { status, signOut } = useAuth();
  const signedIn = status === 'signedIn';
  const settings = useSettings(signedIn);
  const loading = status === 'restoring' || (signedIn && settings.isPending);

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync().catch(() => undefined);
  }, [loading]);

  if (loading) return <LoadingState label="Opening your finances…" />;

  if (signedIn && !settings.data) {
    return (
      <View style={styles.fill}>
        <ErrorState error={settings.error} onRetry={() => settings.refetch()} />
        <Button onPress={() => signOut()} style={styles.signOut}>
          Sign out
        </Button>
      </View>
    );
  }

  const ready = signedIn && settingsComplete(settings.data);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !ready}>
        <Stack.Screen name="setup" />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'center' },
  signOut: { alignSelf: 'center', marginBottom: 48 },
});
