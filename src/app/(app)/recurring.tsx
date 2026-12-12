import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, FAB, Text } from 'react-native-paper';

import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { dateOnly, formatDate } from '@/lib/dates';
import { FREQUENCY_LABELS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { useFinanceMutation, usePullToRefresh, useRecurringRules, useRefreshOnFocus, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { RecurringRule } from '@/lib/types';

export default function RecurringScreen() {
  const theme = useAppTheme();
  const rules = useRecurringRules();
  useRefreshOnFocus(rules.refetch);
  const pull = usePullToRefresh(rules.refetch);

  let body;
  if (rules.isPending) body = <LoadingState />;
  else if (!rules.data) body = <ErrorState error={rules.error} onRetry={() => rules.refetch()} />;
  else if (rules.data.length === 0) {
    body = (
      <EmptyState
        icon="calendar-sync-outline"
        title="No recurring rules"
        message="Add a rule for salary, rent or subscriptions and the entries are created for you when due."
      />
    );
  } else {
    body = rules.data.map((rule) => <RuleCard key={rule.id} rule={rule} />);
  }

  return (
    <View style={styles.fill}>
      <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          The server creates each entry on its due date. Editing a rule changes future entries only; deleting it keeps the entries already created.
        </Text>
        {rules.isError && rules.data ? <MessageBox>Couldn't refresh. Pull down to try again.</MessageBox> : null}
        {body}
      </Screen>
      <FAB icon="plus" label="Add rule" style={styles.fab} onPress={() => router.push('/recurring-form')} />
    </View>
  );
}

function RuleCard({ rule }: { rule: RecurringRule }) {
  const theme = useAppTheme();
  const toast = useToast();
  const { currency } = useUserContext();
  const muted = { color: theme.colors.onSurfaceVariant };
  const next = dateOnly(rule.next_execution_date);
  const end = dateOnly(rule.end_date);
  const finished = !next;

  const toggle = useFinanceMutation({
    mutationFn: (active: boolean) => api.put(`/recurring-rules/${rule.id}`, { is_active: active }),
    onSuccess: (_data, active) => toast.show(active ? 'Rule resumed from its next date on or after today.' : 'Rule paused. Skipped dates are not created later.'),
    onError: (error) => toast.show(errorMessage(error)),
  });

  const status = finished ? 'Finished' : rule.is_active ? 'Active' : 'Paused';
  const amount = rule.type === 'income' ? formatMoney(rule.amount, currency, { signed: true }) : formatMoney(`-${rule.amount}`, currency);

  return (
    <Card
      mode="contained"
      style={styles.card}
      onPress={() => router.push({ pathname: '/recurring-form', params: { id: String(rule.id) } })}
      accessibilityHint="Opens the rule for editing">
      <Card.Content style={styles.content}>
        <View style={styles.row}>
          <Text variant="titleMedium" style={styles.flex} numberOfLines={1}>
            {rule.description}
          </Text>
          <Text variant="titleMedium" style={{ color: rule.type === 'income' ? theme.colors.income : theme.colors.expense }}>
            {amount}
          </Text>
        </View>
        <Text variant="bodySmall" style={muted}>
          {FREQUENCY_LABELS[rule.frequency]} · {rule.category_name} · {rule.account_name}
        </Text>
        <Text variant="bodySmall" style={muted}>
          From {formatDate(rule.start_date)}
          {end ? ` until ${formatDate(end)}` : ''}
        </Text>
        <View style={styles.row}>
          <Chip compact icon={finished ? 'flag-checkered' : rule.is_active ? 'play-circle-outline' : 'pause-circle-outline'}>
            {status}
          </Chip>
          <Text variant="bodyMedium" style={styles.flex}>
            {next ? `Next: ${formatDate(next)}` : 'No more dates'}
          </Text>
          {!finished ? (
            <Button
              compact
              mode="contained-tonal"
              icon={rule.is_active ? 'pause' : 'play'}
              loading={toggle.isPending}
              disabled={toggle.isPending}
              onPress={() => toggle.mutate(!rule.is_active)}
              accessibilityLabel={`${rule.is_active ? 'Pause' : 'Resume'} ${rule.description}`}>
              {rule.is_active ? 'Pause' : 'Resume'}
            </Button>
          ) : null}
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 16 },
  content: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
