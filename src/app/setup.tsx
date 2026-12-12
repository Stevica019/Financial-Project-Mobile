import { Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Screen, Section } from '@/components/Screen';
import { SettingsForm } from '@/components/SettingsForm';
import { LoadingState } from '@/components/states';
import { useAuth } from '@/lib/auth';
import { useSettings } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';

/** First-run settings: accounts can only be created after currency and timezone are set. */
export default function SetupScreen() {
  const theme = useAppTheme();
  const { signOut } = useAuth();
  const settings = useSettings();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Screen>
        <Text variant="headlineSmall" accessibilityRole="header">
          Welcome{settings.data ? `, ${settings.data.user.name}` : ''}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Before you add accounts, choose the currency for all your accounts and confirm your timezone.
        </Text>
        <Section title="Your settings">
          {settings.data ? <SettingsForm settings={settings.data} submitLabel="Save and continue" /> : <LoadingState />}
        </Section>
        <Button onPress={() => signOut()}>Sign out</Button>
      </Screen>
    </SafeAreaView>
  );
}
