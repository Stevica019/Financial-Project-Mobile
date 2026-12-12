import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Card, Chip, FAB, Text } from 'react-native-paper';

import { ProgressRow } from '@/components/ProgressRow';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { dateOnly, formatDate } from '@/lib/dates';
import { GOAL_STATUS_LABELS } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { useGoals, usePullToRefresh, useRefreshOnFocus, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { SavingsGoal } from '@/lib/types';

const STATUS_ICONS = { active: 'progress-clock', completed: 'check-circle-outline', cancelled: 'close-circle-outline' } as const;

export default function GoalsScreen() {
  const goals = useGoals();
  useRefreshOnFocus(goals.refetch);
  const pull = usePullToRefresh(goals.refetch);

  let body;
  if (goals.isPending) body = <LoadingState />;
  else if (!goals.data) body = <ErrorState error={goals.error} onRetry={() => goals.refetch()} />;
  else if (goals.data.length === 0) {
    body = <EmptyState icon="piggy-bank-outline" title="No savings goals" message="Set a target, then update how much you've saved as you go." />;
  } else {
    body = goals.data.map((goal) => <GoalCard key={goal.id} goal={goal} />);
  }

  return (
    <View style={styles.fill}>
      <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
        <MessageBox tone="info">
          Goals only track the progress you enter. They don't move money, reserve it or change any account balance.
        </MessageBox>
        {goals.isError && goals.data ? <MessageBox>Couldn't refresh. Pull down to try again.</MessageBox> : null}
        {body}
      </Screen>
      <FAB icon="plus" label="Add goal" style={styles.fab} onPress={() => router.push('/goal-form')} />
    </View>
  );
}

function GoalCard({ goal }: { goal: SavingsGoal }) {
  const theme = useAppTheme();
  const { currency, today } = useUserContext();
  const muted = { color: theme.colors.onSurfaceVariant };
  const targetDate = dateOnly(goal.target_date);
  const overdue = goal.status === 'active' && targetDate !== null && targetDate < today;

  return (
    <Card
      mode="contained"
      style={[styles.card, goal.status === 'cancelled' && styles.dim]}
      onPress={() => router.push({ pathname: '/goal-form', params: { id: String(goal.id) } })}
      accessibilityHint="Opens the goal for editing">
      <Card.Content style={styles.content}>
        <ProgressRow
          title={goal.name}
          percentage={goal.percentage}
          caption={
            <Text variant="bodySmall" style={muted}>
              {formatMoney(goal.current_amount, currency)} of {formatMoney(goal.target_amount, currency)} · {formatMoney(goal.remaining, currency)} to go
            </Text>
          }
        />
        <View style={styles.row}>
          <Chip compact icon={STATUS_ICONS[goal.status]}>
            {GOAL_STATUS_LABELS[goal.status]}
          </Chip>
          {targetDate ? (
            <Text variant="bodySmall" style={overdue ? { color: theme.colors.error } : muted}>
              {overdue ? 'Was due' : 'Target date'} {formatDate(targetDate)}
            </Text>
          ) : null}
        </View>
        {goal.description ? (
          <Text variant="bodySmall" numberOfLines={3}>
            {goal.description}
          </Text>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 16 },
  dim: { opacity: 0.7 },
  content: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
