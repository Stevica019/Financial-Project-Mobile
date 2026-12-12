import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, SegmentedButtons, Text } from 'react-native-paper';

import { MonthPicker } from '@/components/MonthPicker';
import { MoneyText } from '@/components/MoneyText';
import { Screen, Section } from '@/components/Screen';
import { ErrorState, LoadingState, MessageBox } from '@/components/states';
import { TrendChart, TrendTable, type TrendMetric } from '@/components/TrendChart';
import { formatMonth } from '@/lib/dates';
import { formatMoney, isNegative, isZero, toChartNumber } from '@/lib/money';
import { usePullToRefresh, useRefreshOnFocus, useReport, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { MonthlyTotals } from '@/lib/types';

const METRIC_LABELS: Record<TrendMetric, string> = {
  income: 'Income',
  expenses: 'Expenses',
  net_cash_flow: 'Net cash flow',
};

export default function ReportsScreen() {
  const theme = useAppTheme();
  const { currentMonth } = useUserContext();
  const [month, setMonth] = useState(currentMonth);
  const [metric, setMetric] = useState<TrendMetric>('expenses');
  const [range, setRange] = useState<'6' | '12'>('6');
  const [view, setView] = useState<'chart' | 'list'>('chart');
  const report = useReport(month);
  useRefreshOnFocus(report.refetch);
  const pull = usePullToRefresh(report.refetch);
  const data = report.data;
  const muted = { color: theme.colors.onSurfaceVariant };

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <IconButton icon="refresh" accessibilityLabel="Refresh report" onPress={() => report.refetch()} disabled={report.isFetching} />
        ),
      }}
    />
  );

  if (report.isPending) return <>{header}<LoadingState /></>;
  if (!data) return <>{header}<ErrorState error={report.error} onRetry={() => report.refetch()} /></>;

  const currency = data.currency;
  const points = data.trend.slice(-Number(range));
  const totalExpenses = toChartNumber(data.monthly.expenses);

  return (
    <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh} contentStyle={{ opacity: report.isPlaceholderData ? 0.6 : 1 }}>
      {header}
      <MonthPicker month={month} onChange={setMonth} currentMonth={currentMonth} label="Report month" />
      {report.isError ? <MessageBox>Couldn't refresh. Showing the last loaded report.</MessageBox> : null}

      <Section title={formatMonth(data.month)}>
        <SummaryRow label="Income" field="income" data={data} currency={currency} upIsGood />
        <SummaryRow label="Expenses" field="expenses" data={data} currency={currency} upIsGood={false} />
        <SummaryRow label="Net cash flow" field="net_cash_flow" data={data} currency={currency} upIsGood />
        <Text variant="bodySmall" style={muted}>
          Compared with all of {formatMonth(data.previous_month)}. An unfinished month is not prorated. Transfers, opening balances and goal progress are not included.
        </Text>
      </Section>

      <Section title="Spending by category">
        {data.spending_by_category.length === 0 ? (
          <Text variant="bodyMedium" style={muted}>
            No expenses recorded in {formatMonth(data.month)}.
          </Text>
        ) : (
          data.spending_by_category.map((category) => {
            const share = totalExpenses > 0 ? (toChartNumber(category.amount) / totalExpenses) * 100 : 0;
            const shareLabel = `${share < 0.1 && share > 0 ? '<0.1' : share.toFixed(1)}%`;
            return (
              <View
                key={category.category_id}
                style={styles.category}
                accessible
                accessibilityLabel={`${category.name}: ${formatMoney(category.amount, currency)}, ${shareLabel} of expenses`}>
                <View style={styles.categoryHeader}>
                  <Text variant="bodyMedium" style={styles.flex} numberOfLines={1}>
                    {category.name}
                  </Text>
                  <MoneyText amount={category.amount} currency={currency} variant="bodyMedium" />
                </View>
                <View style={styles.shareRow}>
                  <View style={[styles.track, { backgroundColor: theme.colors.chartTrack }]}>
                    <View style={[styles.fill, { width: `${Math.min(100, share)}%`, backgroundColor: theme.colors.chartSeries }]} />
                  </View>
                  <Text variant="labelSmall" style={[styles.share, muted]}>
                    {shareLabel}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </Section>

      <Section
        title={`${METRIC_LABELS[metric]}, last ${range} months`}
        right={
          <IconButton
            icon={view === 'chart' ? 'format-list-bulleted' : 'chart-bar'}
            accessibilityLabel={view === 'chart' ? 'Show as a list' : 'Show as a chart'}
            onPress={() => setView(view === 'chart' ? 'list' : 'chart')}
          />
        }>
        <SegmentedButtons
          value={metric}
          onValueChange={(value) => setMetric(value as TrendMetric)}
          buttons={[
            { value: 'income', label: 'Income' },
            { value: 'expenses', label: 'Expenses' },
            { value: 'net_cash_flow', label: 'Net' },
          ]}
        />
        <SegmentedButtons
          value={range}
          onValueChange={(value) => setRange(value as '6' | '12')}
          buttons={[
            { value: '6', label: '6 months' },
            { value: '12', label: '12 months' },
          ]}
        />
        {view === 'chart' ? (
          <>
            <TrendChart key={`${metric}-${range}-${data.month}`} points={points} metric={metric} currency={currency} />
            <Text variant="bodySmall" style={muted}>
              Tap a column to see its value.
            </Text>
          </>
        ) : (
          <TrendTable points={points} metric={metric} currency={currency} />
        )}
      </Section>
    </Screen>
  );
}

function SummaryRow({ label, field, data, currency, upIsGood }: {
  label: string;
  field: keyof MonthlyTotals;
  data: { monthly: MonthlyTotals; change: MonthlyTotals; previous_month: string };
  currency: string | null;
  upIsGood: boolean;
}) {
  const theme = useAppTheme();
  const change = data.change[field];
  const up = !isNegative(change) && !isZero(change);
  const good = isZero(change) ? null : up === upIsGood;
  const changeColor = good === null ? theme.colors.onSurfaceVariant : good ? theme.colors.success : theme.colors.expense;
  return (
    <View style={styles.summary}>
      <View style={styles.flex}>
        <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
        <MoneyText amount={data.monthly[field]} currency={currency} variant="titleLarge" tabular={false} tone={field === 'net_cash_flow' ? 'signed' : 'plain'} showPlus={field === 'net_cash_flow'} />
      </View>
      <View style={styles.change}>
        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
          vs {formatMonth(data.previous_month, true)}
        </Text>
        <Text variant="bodyMedium" style={{ color: changeColor, fontVariant: ['tabular-nums'] }}>
          {isZero(change) ? 'No change' : formatMoney(change, currency, { signed: true })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  change: { alignItems: 'flex-end' },
  category: { gap: 4 },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shareRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  share: { width: 44, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
