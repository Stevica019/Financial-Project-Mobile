import { List, SegmentedButtons, Text } from 'react-native-paper';

import { Screen, Section } from '@/components/Screen';
import { SettingsForm } from '@/components/SettingsForm';
import { ErrorState, LoadingState } from '@/components/states';
import { useAppearance, type Appearance } from '@/lib/appearance';
import { useSettings } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';

export default function SettingsScreen() {
  const theme = useAppTheme();
  const settings = useSettings();
  const { appearance, setAppearance } = useAppearance();

  if (settings.isPending) return <LoadingState />;
  if (!settings.data) return <ErrorState error={settings.error} onRetry={() => settings.refetch()} />;
  const { user } = settings.data;

  return (
    <Screen>
      <Section title="Profile">
        <List.Item title="Name" description={user.name} left={(props) => <List.Icon {...props} icon="account-outline" />} />
        <List.Item title="Email" description={user.email} left={(props) => <List.Icon {...props} icon="email-outline" />} />
      </Section>

      <Section title="Currency and timezone">
        <SettingsForm settings={settings.data} />
      </Section>

      <Section title="Appearance">
        <SegmentedButtons
          value={appearance}
          onValueChange={(value) => setAppearance(value as Appearance)}
          buttons={[
            { value: 'system', label: 'System', icon: 'theme-light-dark' },
            { value: 'light', label: 'Light', icon: 'white-balance-sunny' },
            { value: 'dark', label: 'Dark', icon: 'weather-night' },
          ]}
        />
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Saved on this phone only. System follows your phone's setting.
        </Text>
      </Section>
    </Screen>
  );
}
