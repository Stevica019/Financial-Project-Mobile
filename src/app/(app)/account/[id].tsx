import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Text } from 'react-native-paper';

import { ActivityBrowser } from '@/components/ActivityBrowser';
import { confirmAction } from '@/components/confirm';
import { MoneyText } from '@/components/MoneyText';
import { ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/dates';
import { accountTypeLabel } from '@/lib/labels';
import { formatMoney } from '@/lib/money';
import { useAccount, useFinanceMutation, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { Account } from '@/lib/types';

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accountId = Number(id);
  const account = useAccount(Number.isInteger(accountId) ? accountId : null);

  if (!Number.isInteger(accountId)) return <ErrorState error={new Error('This account link is not valid.')} />;
  if (account.isPending) return <LoadingState />;
  if (!account.data) return <ErrorState error={account.error} onRetry={() => account.refetch()} />;

  return (
    <>
      <Stack.Screen options={{ title: account.data.name }} />
      <ActivityBrowser
        scope={{ kind: 'history', accountId }}
        exportLabel={`account-${accountId}-history`}
        header={<AccountHeader account={account.data} />}
      />
    </>
  );
}

function AccountHeader({ account }: { account: Account }) {
  const theme = useAppTheme();
  const toast = useToast();
  const { currency } = useUserContext();
  const muted = { color: theme.colors.onSurfaceVariant };

  const archive = useFinanceMutation({
    mutationFn: (isActive: boolean) => api.put(`/accounts/${account.id}`, { is_active: isActive }),
    onSuccess: (_data, isActive) =>
      toast.show(
        isActive
          ? 'Account unarchived. Its paused recurring rules stay paused until you resume them.'
          : 'Account archived. Its history is kept and its recurring rules are paused.',
      ),
    onError: (error) => toast.show(errorMessage(error)),
  });

  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/accounts/${account.id}`),
    onSuccess: () => {
      toast.show('Account deleted.');
      router.back();
    },
    onError: (error) => toast.show(errorMessage(error)),
  });

  const confirmArchive = async () => {
    if (!account.is_active) {
      archive.mutate(true);
      return;
    }
    const ok = await confirmAction(
      'Archive account?',
      'Archived accounts keep their history and allow corrections, but take no new activity. Its recurring rules will be paused.',
      'Archive',
    );
    if (ok) archive.mutate(false);
  };

  const confirmDelete = async () => {
    const ok = await confirmAction(
      'Delete account?',
      `"${account.name}" will be deleted. Accounts with activity or recurring rules can't be deleted; archive them instead.`,
    );
    if (ok) remove.mutate();
  };

  const busy = archive.isPending || remove.isPending;

  return (
    <Card mode="contained" style={styles.card}>
      <Card.Content style={styles.content}>
        <View style={styles.row}>
          <Chip compact icon="bank-outline">
            {accountTypeLabel(account.type)}
          </Chip>
          {!account.is_active ? (
            <Chip compact icon="archive-outline">
              Archived
            </Chip>
          ) : null}
        </View>
        <Text variant="labelLarge" style={muted}>
          Current balance
        </Text>
        <MoneyText amount={account.balance} currency={currency} variant="headlineMedium" tabular={false} />
        <Text variant="bodySmall" style={muted}>
          Opening balance {formatMoney(account.opening_balance, currency)} on {formatDate(account.opening_date)}. The balance always covers all activity, whatever filters you apply below.
        </Text>
        {account.description ? <Text variant="bodyMedium">{account.description}</Text> : null}
        <View style={styles.actions}>
          <Button
            mode="contained-tonal"
            icon="pencil"
            compact
            disabled={busy}
            onPress={() => router.push({ pathname: '/account-form', params: { id: String(account.id) } })}>
            Edit
          </Button>
          <Button mode="contained-tonal" icon={account.is_active ? 'archive-outline' : 'archive-off-outline'} compact onPress={confirmArchive} loading={archive.isPending} disabled={busy}>
            {account.is_active ? 'Archive' : 'Unarchive'}
          </Button>
          <Button mode="text" icon="delete-outline" compact textColor={theme.colors.error} onPress={confirmDelete} loading={remove.isPending} disabled={busy}>
            Delete
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16 },
  content: { gap: 6 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
