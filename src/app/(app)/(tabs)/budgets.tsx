import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, FAB, Text } from 'react-native-paper';

import { MonthPicker } from '@/components/MonthPicker';
import { MoneyText } from '@/components/MoneyText';
import { ProgressRow } from '@/components/ProgressRow';
import { Screen, Section } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { formatMonth } from '@/lib/dates';
import { formatMoney, isNegative } from '@/lib/money';
import { useBudgets, usePullToRefresh, useRefreshOnFocus, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';

export default function BudgetsScreen() {
  const theme = useAppTheme();
  const { currentMonth, currency } = useUserContext();
  const [month, setMonth] = useState(currentMonth);
  const budgets = useBudgets(month);
  useRefreshOnFocus(budgets.refetch);
  const pull = usePullToRefresh(budgets.refetch);
  const muted = { color: theme.colors.onSurfaceVariant };

  const addBudget = () => router.push({ pathname: '/budget-form', params: { month } });

  let body;
  if (budgets.isPending) body = <LoadingState />;
  else if (!budgets.data) body = <ErrorState error={budgets.error} onRetry={() => budgets.refetch()} />;
  else if (budgets.data.length === 0) {
    body = (
      <EmptyState
        icon="chart-donut"
        title={`No budgets for ${formatMonth(month)}`}
        message="Set a monthly limit for an expense category to track your spending against it."
        action={<Button mode="contained" onPress={addBudget}>Add budget</Button>}
      />
    );
  } else {
    body = (
      <Section title={formatMonth(month)}>
        {budgets.data.map((budget) => {
          const over = isNegative(budget.remaining);
          return (
            <ProgressRow
              key={budget.id}
              title={budget.name}
              percentage={budget.percentage}
              over={over}
              onPress={() =>
                router.push({ pathname: '/budget-form', params: { id: String(budget.id), month } })
              }
              accessibilityLabel={`${budget.name}: spent ${formatMoney(budget.spent, currency)} of ${formatMoney(budget.amount, currency)}, ${budget.percentage}% used. Opens it for editing.`}
              caption={
                <Text variant="bodySmall" style={muted}>
                  Spent {formatMoney(budget.spent, currency)} of {formatMoney(budget.amount, currency)}
                </Text>
              }
              right={
                <View style={styles.remaining}>
                  <Text variant="labelSmall" style={muted}>
                    {over ? 'Over by' : 'Remaining'}
                  </Text>
                  <MoneyText amount={budget.remaining} currency={currency} variant="labelLarge" />
                </View>
              }
            />
          );
        })}
      </Section>
    );
  }

  return (
    <View style={styles.fill}>
      <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
        <MonthPicker month={month} onChange={setMonth} currentMonth={currentMonth} label="Budget month" />
        {budgets.isError && budgets.data ? <MessageBox>Couldn't refresh. Pull down to try again.</MessageBox> : null}
        {body}
        <Text variant="bodySmall" style={muted}>
          Spending counts this month's expenses in each category. Unused amounts don't roll over to the next month.
        </Text>
      </Screen>
      <FAB icon="plus" label="Add budget" style={styles.fab} onPress={addBudget} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  remaining: { alignItems: 'flex-end' },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
