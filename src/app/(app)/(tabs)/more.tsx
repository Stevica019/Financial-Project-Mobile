import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Divider, List } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { Screen, Section } from '@/components/Screen';
import { useAuth } from '@/lib/auth';
import { useUserContext } from '@/lib/queries';

const LINKS: { title: string; description: string; icon: string; href: Href }[] = [
  { title: 'Reports', description: 'Monthly totals, spending by category and trends', icon: 'chart-bar', href: '/reports' },
  { title: 'Savings goals', description: 'Track progress towards targets', icon: 'piggy-bank-outline', href: '/goals' },
  { title: 'Recurring rules', description: 'Income and expenses that repeat', icon: 'calendar-sync-outline', href: '/recurring' },
  { title: 'Categories', description: 'Income and expense categories', icon: 'shape-outline', href: '/categories' },
  { title: 'Import & export', description: 'CSV files of your activity', icon: 'file-delimited-outline', href: '/csv' },
  { title: 'Settings', description: 'Currency, timezone and appearance', icon: 'cog-outline', href: '/settings' },
];

export default function MoreScreen() {
  const { signOut } = useAuth();
  const { user } = useUserContext();
  const [signingOut, setSigningOut] = useState(false);

  const confirmSignOut = async () => {
    if (!(await confirmAction('Sign out?', 'You will need your email and password to sign in again.', 'Sign out'))) return;
    setSigningOut(true);
    await signOut();
  };

  return (
    <Screen>
      <Section>
        <List.Item title={user?.name ?? ''} description={user?.email} left={(props) => <List.Icon {...props} icon="account-circle-outline" />} />
      </Section>
      <Section>
        {LINKS.map((link, index) => (
          <View key={link.title}>
            {index > 0 ? <Divider /> : null}
            <List.Item
              title={link.title}
              description={link.description}
              onPress={() => router.push(link.href)}
              left={(props) => <List.Icon {...props} icon={link.icon} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              accessibilityRole="button"
            />
          </View>
        ))}
      </Section>
      <Button mode="outlined" icon="logout" onPress={confirmSignOut} loading={signingOut} disabled={signingOut}>
        Sign out
      </Button>
    </Screen>
  );
}

