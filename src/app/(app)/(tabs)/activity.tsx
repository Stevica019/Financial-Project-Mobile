import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB, SegmentedButtons } from 'react-native-paper';

import { ActivityBrowser } from '@/components/ActivityBrowser';
import { useAppTheme } from '@/lib/theme';

type Tab = 'transactions' | 'transfers';

export default function ActivityScreen() {
  const theme = useAppTheme();
  const [tab, setTab] = useState<Tab>('transactions');

  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.background }]}>
      <SegmentedButtons
        style={styles.tabs}
        value={tab}
        onValueChange={(value) => setTab(value as Tab)}
        buttons={[
          { value: 'transactions', label: 'Income & expenses', icon: 'swap-vertical' },
          { value: 'transfers', label: 'Transfers', icon: 'swap-horizontal' },
        ]}
      />
      {/* Separate instances keep each list's own filters. */}
      {tab === 'transactions' ? (
        <ActivityBrowser key="transactions" scope={{ kind: 'transactions' }} exportLabel="transactions" />
      ) : (
        <ActivityBrowser key="transfers" scope={{ kind: 'transfers' }} exportLabel="transfers" />
      )}
      <FAB
        icon="plus"
        label={tab === 'transactions' ? 'Add entry' : 'Add transfer'}
        style={styles.fab}
        onPress={() => router.push(tab === 'transactions' ? '/transaction-form' : '/transfer-form')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabs: { marginHorizontal: 16, marginTop: 12 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
