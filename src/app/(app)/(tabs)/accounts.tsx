import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, FAB, Text } from 'react-native-paper';

import { MoneyText } from '@/components/MoneyText';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { formatDate } from '@/lib/dates';
import { accountTypeLabel } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { useAccounts, usePullToRefresh, useRefreshOnFocus, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { Account } from '@/lib/types';

export default function AccountsScreen() {
  const theme = useAppTheme();
  const { currency } = useUserContext();
  const accounts = useAccounts();
  useRefreshOnFocus(accounts.refetch);
  const pull = usePullToRefresh(accounts.refetch);

  if (accounts.isPending) return <LoadingState />;
  if (!accounts.data) return <ErrorState error={accounts.error} onRetry={() => accounts.refetch()} />;

  const active = accounts.data.filter((account) => account.is_active);
  const archived = accounts.data.filter((account) => !account.is_active);

  return (
    <View style={styles.fill}>
      <Screen refreshing={pull.refreshing} onRefresh={pull.onRefresh}>
        {accounts.isError ? <MessageBox>Couldn't refresh. Pull down to try again.</MessageBox> : null}
        {accounts.data.length === 0 ? (
          <EmptyState
            icon="bank-outline"
            title="No accounts yet"
            message="Add your cash, bank, savings, credit or wallet accounts. Your currency locks when you create the first one."
            action={<Button mode="contained" onPress={() => router.push('/account-form')}>Add account</Button>}
          />
        ) : null}
        {active.map((account) => (
          <AccountCard key={account.id} account={account} currency={currency} />
        ))}
        {archived.length > 0 ? (
          <>
            <Text variant="titleSmall" accessibilityRole="header" style={{ color: theme.colors.onSurfaceVariant }}>
              Archived
            </Text>
            {archived.map((account) => (
              <AccountCard key={account.id} account={account} currency={currency} />
            ))}
          </>
        ) : null}
      </Screen>
      <FAB icon="plus" label="Add account" style={styles.fab} onPress={() => router.push('/account-form')} />
    </View>
  );
}

function AccountCard({ account, currency }: { account: Account; currency: string | null }) {
  const theme = useAppTheme();
  const muted = { color: theme.colors.onSurfaceVariant };
  return (
    <Card
      mode="contained"
      style={[styles.card, !account.is_active && styles.archived]}
      onPress={() => router.push({ pathname: '/account/[id]', params: { id: String(account.id) } })}
      accessibilityLabel={`${account.name}, ${accountTypeLabel(account.type)}${account.is_active ? '' : ', archived'}, balance ${formatMoney(account.balance, currency)}`}
      accessibilityHint="Opens details and history">
      <Card.Content style={styles.content}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <Text variant="titleMedium" numberOfLines={1}>
              {account.name}
            </Text>
            <Text variant="bodySmall" style={muted}>
              {accountTypeLabel(account.type)}
              {account.is_active ? '' : ' · Archived'}
            </Text>
          </View>
          <MoneyText amount={account.balance} currency={currency} variant="titleMedium" />
        </View>
        <Text variant="bodySmall" style={muted}>
          Opening balance {formatMoney(account.opening_balance, currency)} on {formatDate(account.opening_date)}
        </Text>
        {account.description ? (
          <Text variant="bodySmall" numberOfLines={2}>
            {account.description}
          </Text>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 16 },
  archived: { opacity: 0.75 },
  content: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
