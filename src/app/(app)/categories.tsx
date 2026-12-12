import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, FAB, List, SegmentedButtons, Text } from 'react-native-paper';

import { Screen, Section } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { useCategories, usePullToRefresh, useRefreshOnFocus } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { EntryType } from '@/lib/types';

export default function CategoriesScreen() {
  const theme = useAppTheme();
  const [type, setType] = useState<EntryType>('expense');
  const categories = useCategories();
  useRefreshOnFocus(categories.refetch);
  const pull = usePullToRefresh(categories.refetch);

  const visible = (categories.data ?? []).filter((category) => category.type === type);

  let body;
  if (categories.isPending) body = <LoadingState />;
  else if (!categories.data) body = <ErrorState error={categories.error} onRetry={() => categories.refetch()} />;
  else if (visible.length === 0) {
    body = <EmptyState icon="shape-outline" title={`No ${type} categories`} message="Add one with the + button." />;
  } else {
    body = (
      <Section>
        {visible.map((category, index) => (
          <View key={category.id}>
            {index > 0 ? <Divider /> : null}
            <List.Item
              title={category.name}
              onPress={() => router.push({ pathname: '/category-form', params: { id: String(category.id) } })}
              right={(props) => <List.Icon {...props} icon="pencil-outline" />}
              accessibilityRole="button"
              accessibilityHint="Opens it for renaming or deleting"
            />
          </View>
        ))}
      </Section>
    );
  }

  return (
    <View style={styles.fill}>
      <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
        <SegmentedButtons
          value={type}
          onValueChange={(value) => setType(value as EntryType)}
          buttons={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        {categories.isError && categories.data ? <MessageBox>Couldn't refresh. Pull down to try again.</MessageBox> : null}
        {body}
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Names are unique per type, ignoring case. Categories used by entries, budgets or recurring rules can't be deleted or change type.
        </Text>
      </Screen>
      <FAB
        icon="plus"
        label="Add category"
        style={styles.fab}
        onPress={() => router.push({ pathname: '/category-form', params: { type } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
