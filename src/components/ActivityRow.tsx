import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple } from 'react-native-paper';

import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useAppTheme } from '@/lib/theme';
import type { Activity } from '@/lib/types';

/**
 * One entry or transfer. In an account's history (`accountId` set), a transfer is
 * shown as incoming or outgoing for that account.
 */
export function ActivityRow({ item, currency, accountId, onPress }: {
  item: Activity;
  currency: string | null;
  accountId?: number;
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const isTransfer = item.kind === 'transfer';
  const incoming = isTransfer && accountId !== undefined && Number(item.destination_account_id) === accountId;
  const outgoing = isTransfer && accountId !== undefined && Number(item.source_account_id) === accountId;

  let icon = 'swap-horizontal';
  let color = theme.colors.transfer;
  let amount = formatMoney(item.amount, currency);
  let kindLabel = 'Transfer';
  let detail = `${item.source_account_name} → ${item.destination_account_name}`;

  if (item.type === 'income') {
    icon = 'arrow-bottom-left';
    color = theme.colors.income;
    amount = formatMoney(item.amount, currency, { signed: true });
    kindLabel = 'Income';
    detail = `${item.category_name} · ${item.account_name}`;
  } else if (item.type === 'expense') {
    icon = 'arrow-top-right';
    color = theme.colors.expense;
    amount = formatMoney(`-${item.amount}`, currency);
    kindLabel = 'Expense';
    detail = `${item.category_name} · ${item.account_name}`;
  } else if (incoming) {
    icon = 'arrow-bottom-left';
    amount = formatMoney(item.amount, currency, { signed: true });
    kindLabel = 'Incoming transfer';
    detail = `From ${item.source_account_name}`;
  } else if (outgoing) {
    icon = 'arrow-top-right';
    amount = formatMoney(`-${item.amount}`, currency);
    kindLabel = 'Outgoing transfer';
    detail = `To ${item.destination_account_name}`;
  }

  const title = item.description || kindLabel;

  return (
    <TouchableRipple
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${kindLabel}, ${title}, ${amount}, ${formatDate(item.date)}, ${detail}`}
      accessibilityHint={onPress ? 'Opens it for editing' : undefined}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Icon source={icon} size={20} color={color} />
        </View>
        <View style={styles.text}>
          <Text variant="bodyLarge" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
            {isTransfer && item.description ? `${kindLabel} · ${detail}` : detail}
          </Text>
        </View>
        <View style={styles.amount}>
          <Text variant="bodyLarge" style={{ color, fontVariant: ['tabular-nums'] }}>
            {amount}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {formatDate(item.date)}
          </Text>
        </View>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 16 },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  amount: { alignItems: 'flex-end' },
});
