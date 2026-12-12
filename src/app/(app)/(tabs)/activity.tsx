import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB } from 'react-native-paper';

import { ActivityBrowser } from '@/components/ActivityBrowser';
import { useAppTheme } from '@/lib/theme';

/** Income, expenses and transfers across all accounts, in one list. */
export default function ActivityScreen() {
  const theme = useAppTheme();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.background }]}>
      <ActivityBrowser scope={{ kind: 'all' }} exportLabel="activity" />
      <FAB.Group
        open={addOpen}
        visible
        icon={addOpen ? 'close' : 'plus'}
        label={addOpen ? undefined : 'Add'}
        accessibilityLabel={addOpen ? 'Close' : 'Add income, an expense or a transfer'}
        actions={[
          { icon: 'cash-plus', label: 'Income or expense', onPress: () => router.push('/transaction-form') },
          { icon: 'swap-horizontal', label: 'Transfer', onPress: () => router.push('/transfer-form') },
        ]}
        onStateChange={({ open }) => setAddOpen(open)}
        // The tab bar already keeps clear of the bottom safe area.
        style={styles.group}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  group: { paddingBottom: 0 },
});
