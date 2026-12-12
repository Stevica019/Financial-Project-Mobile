import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Text, TouchableRipple } from 'react-native-paper';

import { ActivityRow } from '@/components/ActivityRow';
import { MonthPicker } from '@/components/MonthPicker';
import { MoneyText } from '@/components/MoneyText';
import { ProgressRow } from '@/components/ProgressRow';
import { Screen, Section } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { formatDate } from '@/lib/dates';
import { accountTypeLabel } from '@/lib/labels';
import { formatMoney, isNegative } from '@/lib/money';
import { useDashboard, usePullToRefresh, useRefreshOnFocus, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';

export default function OverviewScreen() {
  const theme = useAppTheme();
  const { currentMonth } = useUserContext();
  const [month, setMonth] = useState(currentMonth);
  const dashboard = useDashboard(month);
  useRefreshOnFocus(dashboard.refetch);
  const pull = usePullToRefresh(dashboard.refetch);
  const data = dashboard.data;

  if (dashboard.isPending) return <LoadingState />;
  if (!data) return <ErrorState error={dashboard.error} onRetry={() => dashboard.refetch()} />;

  const currency = data.currency;
  const muted = { color: theme.colors.onSurfaceVariant };

  return (
    <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
      {dashboard.isError ? <MessageBox>Couldn't refresh. Showing the last loaded data. Pull down to try again.</MessageBox> : null}

      <Section>
        <Text variant="labelLarge" style={muted}>
          Total balance
        </Text>
        <MoneyText amount={data.total_balance} currency={currency} variant="displaySmall" tabular={false} accessibilityRole="header" />
        <Text variant="bodySmall" style={muted}>
          Across {data.accounts.length} {data.accounts.length === 1 ? 'account' : 'accounts'}, including archived ones.
        </Text>
        <View style={styles.shortcuts}>
          <Button mode="contained-tonal" icon="plus" compact onPress={() => router.push({ pathname: '/transaction-form', params: { type: 'income' } })}>
            Income
          </Button>
          <Button mode="contained-tonal" icon="minus" compact onPress={() => router.push({ pathname: '/transaction-form', params: { type: 'expense' } })}>
            Expense
          </Button>
          <Button mode="contained-tonal" icon="swap-horizontal" compact onPress={() => router.push('/transfer-form')}>
            Transfer
          </Button>
        </View>
      </Section>

      <Section title="Monthly summary">
        <MonthPicker month={month} onChange={setMonth} currentMonth={currentMonth} label="Summary month" />
        <View style={styles.stats}>
          <Stat label="Income" amount={data.monthly.income} currency={currency} tone="income" />
          <Stat label="Expenses" amount={data.monthly.expenses} currency={currency} tone="expense" />
          <Stat label="Net cash flow" amount={data.monthly.net_cash_flow} currency={currency} tone="signed" />
        </View>
        <Text variant="bodySmall" style={muted}>
          Transfers and opening balances are not counted as income or expenses.
        </Text>
      </Section>

      <Section title="Accounts" right={<Button compact onPress={() => router.push('/accounts')}>Manage</Button>}>
        {data.accounts.length === 0 ? (
          <EmptyState
            icon="bank-outline"
            title="No accounts yet"
            message="Add an account to start recording income, expenses and transfers."
            action={<Button mode="contained" onPress={() => router.push('/account-form')}>Add account</Button>}
          />
        ) : (
          data.accounts.map((account, index) => (
            <View key={account.id}>
              {index > 0 ? <Divider /> : null}
              <TouchableRipple
                onPress={() => router.push({ pathname: '/account/[id]', params: { id: String(account.id) } })}
                accessibilityRole="button"
                accessibilityLabel={`${account.name}, ${accountTypeLabel(account.type)}${account.is_active ? '' : ', archived'}, balance ${formatMoney(account.balance, currency)}`}
                accessibilityHint="Opens the account's history">
                <View style={styles.accountRow}>
                  <View style={styles.flex}>
                    <Text variant="bodyLarge" numberOfLines={1}>
                      {account.name}
                    </Text>
                    <Text variant="bodySmall" style={muted}>
                      {accountTypeLabel(account.type)}
                      {account.is_active ? '' : ' · Archived'}
                    </Text>
                  </View>
                  <MoneyText amount={account.balance} currency={currency} variant="bodyLarge" />
                </View>
              </TouchableRipple>
            </View>
          ))
        )}
      </Section>

      <Section title="Budgets this month" right={<Button compact onPress={() => router.push('/budgets')}>Budgets</Button>}>
        {data.budgets.length === 0 ? (
          <Text variant="bodyMedium" style={muted}>
            No budgets for this month.
          </Text>
        ) : (
          data.budgets.map((budget) => (
            <ProgressRow
              key={budget.id}
              title={budget.name}
              percentage={budget.percentage}
              over={isNegative(budget.remaining)}
              caption={`${formatMoney(budget.spent, currency)} of ${formatMoney(budget.amount, currency)} · ${isNegative(budget.remaining) ? `${formatMoney(budget.remaining.replace('-', ''), currency)} over` : `${formatMoney(budget.remaining, currency)} left`}`}
            />
          ))
        )}
      </Section>

      <Section title="Active savings goals" right={<Button compact onPress={() => router.push('/goals')}>Goals</Button>}>
        {data.goals.length === 0 ? (
          <Text variant="bodyMedium" style={muted}>
            No active goals.
          </Text>
        ) : (
          data.goals.map((goal) => (
            <ProgressRow
              key={goal.id}
              title={goal.name}
              percentage={goal.percentage}
              caption={`${formatMoney(goal.current_amount, currency)} of ${formatMoney(goal.target_amount, currency)}${goal.target_date ? ` · by ${formatDate(goal.target_date)}` : ''}`}
            />
          ))
        )}
      </Section>

      <Section title="Recent activity" right={<Button compact onPress={() => router.push('/activity')}>See all</Button>}>
        {data.recent_activity.length === 0 ? (
          <Text variant="bodyMedium" style={muted}>
            Nothing recorded yet.
          </Text>
        ) : (
          <View style={styles.bleed}>
            {data.recent_activity.map((item, index) => (
              <View key={`${item.kind}-${item.id}`}>
                {index > 0 ? <Divider style={styles.inset} /> : null}
                <ActivityRow
                  item={item}
                  currency={currency}
                  onPress={() =>
                    router.push({
                      pathname: item.kind === 'transfer' ? '/transfer-form' : '/transaction-form',
                      params: { id: String(item.id) },
                    })
                  }
                />
              </View>
            ))}
          </View>
        )}
      </Section>
      {month !== currentMonth ? (
        <Chip icon="calendar" style={styles.chip} onPress={() => setMonth(currentMonth)}>
          Back to this month
        </Chip>
      ) : null}
    </Screen>
  );
}

function Stat({ label, amount, currency, tone }: {
  label: string;
  amount: string;
  currency: string | null;
  tone: 'income' | 'expense' | 'signed';
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.stat}>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>
      <MoneyText amount={amount} currency={currency} tone={tone} variant="titleMedium" showPlus={tone === 'signed'} />
    </View>
  );
}

const styles = StyleSheet.create({
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  stats: { gap: 8 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  accountRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
  flex: { flex: 1 },
  bleed: { marginHorizontal: -16 },
  inset: { marginLeft: 64 },
  chip: { alignSelf: 'center' },
});
